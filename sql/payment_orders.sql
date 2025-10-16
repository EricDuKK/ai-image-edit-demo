-- 创建支付订单表
CREATE TABLE IF NOT EXISTS payment_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  out_trade_no VARCHAR(50) NOT NULL UNIQUE, -- 商户订单号
  trade_no VARCHAR(50), -- 支付平台订单号
  name VARCHAR(100) NOT NULL, -- 商品名称
  money DECIMAL(10,2) NOT NULL, -- 订单金额
  credits INTEGER NOT NULL, -- 购买的点数
  type VARCHAR(20) NOT NULL, -- 支付方式: alipay, wxpay
  trade_status VARCHAR(20) DEFAULT 'PENDING', -- 支付状态: PENDING, SUCCESS, FAILED, CANCELLED
  param TEXT, -- 附加参数
  notify_url TEXT NOT NULL, -- 异步通知地址
  return_url TEXT NOT NULL, -- 跳转地址
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  paid_at TIMESTAMP WITH TIME ZONE, -- 支付完成时间
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 minutes') -- 订单过期时间
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_payment_orders_user_id ON payment_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_out_trade_no ON payment_orders(out_trade_no);
CREATE INDEX IF NOT EXISTS idx_payment_orders_trade_no ON payment_orders(trade_no);
CREATE INDEX IF NOT EXISTS idx_payment_orders_trade_status ON payment_orders(trade_status);
CREATE INDEX IF NOT EXISTS idx_payment_orders_created_at ON payment_orders(created_at);

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_payment_orders_updated_at ON payment_orders;
CREATE TRIGGER update_payment_orders_updated_at 
  BEFORE UPDATE ON payment_orders 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 启用行级安全策略
ALTER TABLE payment_orders ENABLE ROW LEVEL SECURITY;

-- 创建安全策略：用户只能查看自己的订单
CREATE POLICY "Users can view own orders" ON payment_orders
  FOR SELECT USING (auth.uid() = user_id);

-- 创建安全策略：用户只能插入自己的订单
CREATE POLICY "Users can insert own orders" ON payment_orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 创建安全策略：用户只能更新自己的订单
CREATE POLICY "Users can update own orders" ON payment_orders
  FOR UPDATE USING (auth.uid() = user_id);

-- 创建支付成功后的积分增加函数
CREATE OR REPLACE FUNCTION add_credits_on_payment_success()
RETURNS TRIGGER AS $$
BEGIN
  -- 只有当支付状态从非SUCCESS变为SUCCESS时才执行
  IF NEW.trade_status = 'SUCCESS' AND (OLD.trade_status IS NULL OR OLD.trade_status != 'SUCCESS') THEN
    -- 增加用户积分
    INSERT INTO ai_images_creator_credits (user_id, credits)
    VALUES (NEW.user_id, NEW.credits)
    ON CONFLICT (user_id) 
    DO UPDATE SET 
      credits = ai_images_creator_credits.credits + NEW.credits,
      updated_at = NOW();
    
    -- 设置支付完成时间
    NEW.paid_at = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 创建触发器：支付成功后自动增加积分
DROP TRIGGER IF EXISTS trigger_add_credits_on_payment_success ON payment_orders;
CREATE TRIGGER trigger_add_credits_on_payment_success
  BEFORE UPDATE ON payment_orders
  FOR EACH ROW EXECUTE FUNCTION add_credits_on_payment_success();