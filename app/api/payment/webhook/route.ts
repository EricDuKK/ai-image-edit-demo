import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export async function GET(request: NextRequest) {
  try {
    console.log('=== 开始处理支付回调 ===');
    
    // 检查环境变量
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('环境变量配置错误');
      return new Response('FAIL', { status: 500 });
    }

    if (!process.env.ZPAY_PID || !process.env.ZPAY_KEY) {
      console.error('支付平台配置错误');
      return new Response('FAIL', { status: 500 });
    }

    // 获取查询参数
    const url = new URL(request.url);
    const params = Object.fromEntries(url.searchParams.entries());
    
    console.log('回调参数:', params);

    // 验证必要参数
    const requiredParams = ['pid', 'name', 'money', 'out_trade_no', 'trade_no', 'trade_status', 'type', 'sign'];
    for (const param of requiredParams) {
      if (!params[param]) {
        console.error(`缺少必要参数: ${param}`);
        return new Response('FAIL', { status: 400 });
      }
    }

    // 验证商户ID
    if (params.pid !== process.env.ZPAY_PID) {
      console.error('商户ID不匹配');
      return new Response('FAIL', { status: 400 });
    }

    // 验证签名
    const isValidSign = verifySign(params, process.env.ZPAY_KEY!);
    if (!isValidSign) {
      console.error('签名验证失败');
      return new Response('FAIL', { status: 400 });
    }

    console.log('签名验证成功');

    // 创建Supabase客户端
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // 查找订单
    const { data: order, error: orderError } = await supabaseAdmin
      .from('payment_orders')
      .select('*')
      .eq('out_trade_no', params.out_trade_no)
      .single();

    if (orderError || !order) {
      console.error('订单不存在:', params.out_trade_no);
      return new Response('FAIL', { status: 404 });
    }

    console.log('找到订单:', order.id);

    // 检查订单是否已经处理过
    if (order.trade_status === 'SUCCESS') {
      console.log('订单已经处理过');
      return new Response('SUCCESS', { status: 200 });
    }

    // 验证订单金额（转换为数字比较，避免格式差异）
    const expectedMoney = parseFloat(order.money.toString());
    const receivedMoney = parseFloat(params.money);
    if (receivedMoney !== expectedMoney) {
      console.error('订单金额不匹配:', params.money, '!=', order.money);
      return new Response('FAIL', { status: 400 });
    }

    // 更新订单状态
    const updateData: any = {
      trade_no: params.trade_no,
      trade_status: params.trade_status === 'TRADE_SUCCESS' ? 'SUCCESS' : 'FAILED',
      updated_at: new Date().toISOString()
    };

    if (params.trade_status === 'TRADE_SUCCESS') {
      updateData.paid_at = new Date().toISOString();
    }

    const { error: updateError } = await supabaseAdmin
      .from('payment_orders')
      .update(updateData)
      .eq('id', order.id);

    if (updateError) {
      console.error('更新订单失败:', updateError);
      return new Response('FAIL', { status: 500 });
    }

    console.log('订单更新成功:', updateData.trade_status);

    // 返回成功响应
    return new Response('SUCCESS', { status: 200 });

  } catch (error) {
    console.error('处理支付回调错误:', error);
    return new Response('FAIL', { status: 500 });
  }
}

// 验证签名
function verifySign(params: any, key: string): boolean {
  try {
    const receivedSign = params.sign;
    delete params.sign;
    delete params.sign_type;

    // 过滤掉空值
    const filteredParams: any = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== null && v !== undefined && v !== '') {
        filteredParams[k] = v;
      }
    }

    // 按参数名ASCII码从小到大排序
    const sortedKeys = Object.keys(filteredParams).sort();
    
    // 拼接成URL键值对格式
    const queryString = sortedKeys
      .map(k => `${k}=${filteredParams[k]}`)
      .join('&');

    // 与密钥拼接后进行MD5加密
    const signString = queryString + key;
    const calculatedSign = crypto.createHash('md5').update(signString).digest('hex');

    console.log('计算签名:', calculatedSign);
    console.log('接收签名:', receivedSign);

    return calculatedSign === receivedSign;
  } catch (error) {
    console.error('签名验证过程出错:', error);
    return false;
  }
}