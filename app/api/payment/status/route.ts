import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  try {
    console.log('=== 开始查询支付状态 ===');
    
    // 检查环境变量
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('环境变量配置错误');
      return NextResponse.json({ error: '环境变量配置错误' }, { status: 500 });
    }

    // 获取查询参数
    const url = new URL(request.url);
    const orderId = url.searchParams.get('order_id');
    
    if (!orderId) {
      return NextResponse.json({ error: '缺少订单ID' }, { status: 400 });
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

    // 查询订单
    const { data: order, error: orderError } = await supabaseAdmin
      .from('payment_orders')
      .select('*')
      .eq('out_trade_no', orderId)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      console.error('订单不存在或无权访问:', orderId);
      return NextResponse.json({ error: '订单不存在' }, { status: 404 });
    }

    console.log('查询到订单状态:', order.trade_status);

    return NextResponse.json({
      order_id: order.out_trade_no,
      status: order.trade_status,
      credits: order.credits,
      money: order.money,
      created_at: order.created_at,
      paid_at: order.paid_at
    });

  } catch (error) {
    console.error('查询支付状态错误:', error);
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    
    return NextResponse.json({ 
      error: '服务器内部错误',
      details: errorMessage
    }, { status: 500 });
  }
}