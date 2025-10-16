import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  try {
    // 检查环境变量
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: '环境变量配置错误' }, { status: 500 });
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
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // 验证token并获取用户信息
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return NextResponse.json({ error: '用户未登录' }, { status: 401 });
    }

    // 使用admin client查询用户图片历史
    const { data: imagesData, error: imagesError } = await supabaseAdmin
      .from('ai_images_creator_history')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .order('created_at', { ascending: false });

    if (imagesError) {
      return NextResponse.json({ error: '获取用户图片历史失败' }, { status: 500 });
    }

    // 转换数据格式以匹配前端期望的格式
    const formattedImages = imagesData.map(image => ({
      id: image.id,
      prompt: image.prompt,
      imageUrl: image.image_url,
      aspectRatio: image.aspect_ratio,
      createdAt: new Date(image.created_at),
      taskId: image.task_id
    }));

    return NextResponse.json({ images: formattedImages });

  } catch (error) {
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // 检查环境变量
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: '环境变量配置错误' }, { status: 500 });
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
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // 验证token并获取用户信息
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return NextResponse.json({ error: '用户未登录' }, { status: 401 });
    }

    // 获取请求体中的图片数据
    const { prompt, imageUrl, taskId, aspectRatio = '1:1', creditsUsed = 1 } = await request.json();

    if (!prompt || !imageUrl) {
      return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
    }

    // 使用admin client保存图片历史
    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('ai_images_creator_history')
      .insert({
        user_id: user.id,
        prompt,
        image_url: imageUrl,
        task_id: taskId,
        aspect_ratio: aspectRatio,
        credits_used: creditsUsed,
        status: 'completed'
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: '保存图片历史失败' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      image: {
        id: insertData.id,
        prompt: insertData.prompt,
        imageUrl: insertData.image_url,
        aspectRatio: insertData.aspect_ratio,
        createdAt: new Date(insertData.created_at),
        taskId: insertData.task_id
      }
    });

  } catch (error) {
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}