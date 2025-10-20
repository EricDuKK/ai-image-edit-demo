import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// 定义支付数据类型
interface PaymentData {
  pid?: string;
  name: string;
  money: number;
  type: string;
  notify_url: string;
  return_url: string;
  out_trade_no: string;
  param: string;
  sign?: string;
  sign_type?: string;
}

// 定义通用对象类型
interface StringRecord {
  [key: string]: string | number | undefined;
}

export async function POST(request: NextRequest) {
  try {
    console.log('=== 开始处理支付URL请求 ===');
    
    // 检查环境变量
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('环境变量配置错误');
      return NextResponse.json({ error: '环境变量配置错误' }, { status: 500 });
    }

    if (!process.env.ZPAY_PID || !process.env.ZPAY_KEY) {
      console.error('支付平台配置错误');
      return NextResponse.json({ error: '支付平台配置错误' }, { status: 500 });
    }

    const { credits, type } = await request.json();
    
    if (!credits || !type) {
      return NextResponse.json({ error: '参数不完整' }, { status: 400 });
    }

    // 验证积分数量
    const validCredits = [1, 5];
    if (!validCredits.includes(credits)) {
      return NextResponse.json({ error: '无效的积分数量' }, { status: 400 });
    }

    // 验证支付方式
    const validTypes = ['alipay'];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: '无效的支付方式' }, { status: 400 });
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

    // 生成订单号
    const outTradeNo = `${Date.now()}${Math.random().toString(36).substr(2, 9)}`;
    
    // 计算金额和商品名称
    const money = credits === 1 ? '0.1' : '0.2';
    const name = `AI图片生成点数-${credits}点`;
    
    // 构建回调URL
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const notifyUrl = `${baseUrl}/api/payment/webhook`;
    const returnUrl = `${baseUrl}/api/payment/webhook`;

    // 构建支付参数
    const paymentData: PaymentData = {
      pid: process.env.ZPAY_PID,
      name: name,
      money: parseFloat(money),
      type: type,
      out_trade_no: outTradeNo,
      notify_url: notifyUrl,
      return_url: returnUrl,
      param: JSON.stringify({ user_id: user.id, credits: credits })
    } as PaymentData;

    // 生成签名
    const sign = generateSign(paymentData as unknown as StringRecord, process.env.ZPAY_KEY!);
    paymentData.sign = sign;
    paymentData.sign_type = 'MD5';

    // 保存订单到数据库
    const { data: orderData, error: orderError } = await supabaseAdmin
      .from('payment_orders')
      .insert({
        user_id: user.id,
        out_trade_no: outTradeNo,
        name: name,
        money: parseFloat(money),
        credits: credits,
        type: type,
        trade_status: 'PENDING',
        param: paymentData.param,
        notify_url: notifyUrl,
        return_url: returnUrl
      })
      .select()
      .single();

    if (orderError) {
      console.error('保存订单失败:', orderError);
      return NextResponse.json({ error: '创建订单失败' }, { status: 500 });
    }

    console.log('订单创建成功:', orderData.id);

    // 构建支付URL
    const paymentUrl = `https://zpayz.cn/submit.php?${buildQueryString(paymentData as unknown as StringRecord)}`;

    return NextResponse.json({ 
      payment_url: paymentUrl,
      order_id: outTradeNo
    });

  } catch (error) {
    console.error('创建支付URL错误:', error);
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    
    return NextResponse.json({ 
      error: '服务器内部错误',
      details: errorMessage
    }, { status: 500 });
  }
}

// 生成签名
function generateSign(data: StringRecord, key: string): string {
  // 过滤掉空值、sign和sign_type参数
  const filteredData: StringRecord = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== null && v !== undefined && v !== '' && k !== 'sign' && k !== 'sign_type') {
      filteredData[k] = v;
    }
  }

  // 按参数名ASCII码从小到大排序
  const sortedKeys = Object.keys(filteredData).sort();
  
  // 拼接成URL键值对格式
  const queryString = sortedKeys
    .map(k => `${k}=${filteredData[k]}`)
    .join('&');

  // 与密钥拼接后进行MD5加密
  const signString = queryString + key;
  return crypto.createHash('md5').update(signString).digest('hex');
}

// 构建查询字符串
function buildQueryString(data: StringRecord): string {
  return Object.keys(data)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(String(data[key] || ''))}`)
    .join('&');
}