import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { prompt, model, n, size } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: '提示词不能为空' }, { status: 400 });
    }

    const apiKey = process.env.QWEN_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'API密钥未配置' }, { status: 500 });
    }

    // 调用通义千问 API 创建任务
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis', {
      method: 'POST',
      headers: {
        'X-DashScope-Async': 'enable',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || 'wan2.2-t2i-flash',
        input: {
          prompt: prompt,
        },
        parameters: {
          size: size || '1024*1024',
          n: n || 4,
          prompt_extend: false,
          watermark: false,
        }
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('通义千问 API 错误:', errorData);
      return NextResponse.json({ error: '创建任务失败' }, { status: response.status });
    }

    const data = await response.json();
    
    if (data.output && data.output.task_id) {
      return NextResponse.json({ 
        task_id: data.output.task_id,
        status: data.output.task_status 
      });
    } else {
      return NextResponse.json({ error: '任务创建失败' }, { status: 500 });
    }

  } catch (error) {
    console.error('生成图片错误:', error);
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 });
  }
}