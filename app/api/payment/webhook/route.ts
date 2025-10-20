import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// 定义支付回调参数类型
interface PaymentParams {
  [key: string]: string | number | undefined;
  sign?: string;
  sign_type?: string;
}

// 定义订单更新数据类型
interface OrderUpdateData {
  trade_no: string;
  trade_status: string;
  updated_at: string;
  paid_at?: string;
}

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
    const updateData: OrderUpdateData = {
      trade_no: params.trade_no as string,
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

    // 如果支付成功，返回自动跳转页面
    if (params.trade_status === 'TRADE_SUCCESS') {
      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
      const redirectUrl = `${baseUrl}/protected`;
      
      const html = `
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>支付成功</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            }
            .container {
              text-align: center;
              background: white;
              padding: 2rem;
              border-radius: 12px;
              box-shadow: 0 10px 25px rgba(0,0,0,0.1);
              max-width: 400px;
              width: 90%;
            }
            .success-icon {
              font-size: 4rem;
              color: #10b981;
              margin-bottom: 1rem;
            }
            h1 {
              color: #1f2937;
              margin-bottom: 0.5rem;
            }
            p {
              color: #6b7280;
              margin-bottom: 2rem;
            }
            .loading {
              display: inline-block;
              width: 20px;
              height: 20px;
              border: 3px solid #f3f3f3;
              border-top: 3px solid #10b981;
              border-radius: 50%;
              animation: spin 1s linear infinite;
              margin-right: 8px;
            }
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
            .redirect-info {
              background: #f3f4f6;
              padding: 1rem;
              border-radius: 8px;
              font-size: 0.9rem;
              color: #4b5563;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="success-icon">✓</div>
            <h1>支付成功！</h1>
            <p>您的点数已到账，正在跳转...</p>
            <div class="redirect-info">
              <div class="loading"></div>
              正在跳转到主页面...
            </div>
          </div>
          <script>
            // 3秒后自动跳转
            setTimeout(() => {
              window.location.href = '${redirectUrl}';
            }, 3000);
            
            // 也可以点击页面立即跳转
            document.addEventListener('click', () => {
              window.location.href = '${redirectUrl}';
            });
          </script>
        </body>
        </html>
      `;
      
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }

    // 返回成功响应
    return new Response('SUCCESS', { status: 200 });

  } catch (error) {
    console.error('处理支付回调错误:', error);
    return new Response('FAIL', { status: 500 });
  }
}

// 验证签名
function verifySign(params: PaymentParams, key: string): boolean {
  try {
    const receivedSign = params.sign;
    delete params.sign;
    delete params.sign_type;

    // 过滤掉空值
    const filteredParams: PaymentParams = {};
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