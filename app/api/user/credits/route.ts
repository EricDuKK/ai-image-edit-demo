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

    // 使用admin client查询用户点数
    const { data: creditsData, error: creditsError } = await supabaseAdmin
      .from('ai_images_creator_credits')
      .select('credits')
      .eq('user_id', user.id)
      .single();

    if (creditsError) {
      // 如果用户没有点数记录，创建一条记录
      const { data: insertData, error: insertError } = await supabaseAdmin
        .from('ai_images_creator_credits')
        .insert({ user_id: user.id, credits: 5 })
        .select()
        .single();

      if (insertError) {
        return NextResponse.json({ error: '获取用户点数失败' }, { status: 500 });
      }

      return NextResponse.json({ credits: insertData.credits });
    }

    return NextResponse.json({ credits: creditsData.credits });

  } catch {
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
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

    // 获取请求体中的点数变化
    const { creditChange } = await request.json();

    if (typeof creditChange !== 'number') {
      return NextResponse.json({ error: '无效的点数变化' }, { status: 400 });
    }

    // 使用admin client更新用户点数
    const { data: updateData, error: updateError } = await supabaseAdmin
      .from('ai_images_creator_credits')
      .update({ 
        updated_at: new Date().toISOString()
      })
      .eq('user_id', user.id)
      .select()
      .single();

    // 使用SQL函数更新积分
    await supabaseAdmin.rpc('increment_credits', { 
      user_id: user.id, 
      credit_change: creditChange 
    });

    if (updateError) {
      return NextResponse.json({ error: '更新用户点数失败' }, { status: 500 });
    }

    return NextResponse.json({ credits: updateData.credits });

  } catch {
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}