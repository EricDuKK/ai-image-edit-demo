import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    console.log('=== 开始处理图片生成请求 ===');
    const { prompt, model, n, size } = await request.json();
    console.log('请求参数:', { prompt, model, n, size });

    if (!prompt) {
      return NextResponse.json({ error: '提示词不能为空' }, { status: 400 });
    }

    // 检查环境变量
    console.log('检查环境变量...');
    const envCheck = {
      NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      QWEN_API_KEY: !!process.env.QWEN_API_KEY
    };
    console.log('环境变量状态:', envCheck);
    
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('环境变量配置错误:', envCheck);
      return NextResponse.json({ 
        error: '环境变量配置错误',
        envStatus: envCheck
      }, { status: 500 });
    }

    const apiKey = process.env.QWEN_API_KEY;
    if (!apiKey) {
      console.error('QWEN_API_KEY未配置');
      return NextResponse.json({ error: 'API密钥未配置' }, { status: 500 });
    }

    // 创建Supabase客户端
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // 从请求头获取用户token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.error('未提供认证头');
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // 验证token并获取用户信息
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error('用户认证失败:', authError);
      return NextResponse.json({ error: '用户未登录' }, { status: 401 });
    }

    console.log('用户认证成功:', user.id);

    // 检查用户积分是否足够
    const { data: creditsData, error: creditsError } = await supabaseAdmin
      .from('ai_images_creator_credits')
      .select('credits')
      .eq('user_id', user.id)
      .single();

    if (creditsError || !creditsData) {
      console.error('获取用户积分失败:', creditsError);
      return NextResponse.json({ error: '获取用户积分失败' }, { status: 500 });
    }

    if (creditsData.credits < 1) {
      console.error('用户积分不足:', creditsData.credits);
      return NextResponse.json({ error: '积分不足，请充值' }, { status: 400 });
    }

    console.log('用户积分检查通过:', creditsData.credits);

    // 调用通义千问 API 创建任务
    console.log('开始调用通义千问API...');
    const requestBody = {
      model: model || 'wan2.2-t2i-flash',
      input: {
        prompt: prompt,
      },
      parameters: {
        size: size || '1024*1024',
        n: n || 1,
        prompt_extend: false,
        watermark: false,
      }
    };
    console.log('请求体:', JSON.stringify(requestBody, null, 2));

    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis', {
      method: 'POST',
      headers: {
        'X-DashScope-Async': 'enable',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log('通义千问API响应状态:', response.status);

    if (!response.ok) {
      const errorData = await response.text();
      console.error('通义千问 API 错误:', errorData);
      return NextResponse.json({ error: `创建任务失败: ${errorData}` }, { status: response.status });
    }

    const data = await response.json();
    console.log('通义千问API响应数据:', JSON.stringify(data, null, 2));
    
    if (data.output && data.output.task_id) {
      // 任务创建成功，扣减用户积分
      console.log('任务创建成功，开始扣减积分...');
      const newCredits = creditsData.credits - 1;
      const { error: deductError } = await supabaseAdmin
        .from('ai_images_creator_credits')
        .update({ 
          credits: newCredits,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (deductError) {
        console.error('扣减积分失败:', deductError);
        // 即使扣减积分失败，也返回任务ID，但记录错误
      } else {
        console.log('积分扣减成功');
      }

      return NextResponse.json({ 
        task_id: data.output.task_id,
        status: data.output.task_status 
      });
    } else {
      console.error('任务创建失败，响应数据:', data);
      return NextResponse.json({ error: '任务创建失败' }, { status: 500 });
    }

  } catch (error) {
    console.error('生成图片错误:', error);
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    return NextResponse.json({ 
      error: '服务器内部错误',
      details: errorMessage,
      stack: errorStack
    }, { status: 500 });
  }
}