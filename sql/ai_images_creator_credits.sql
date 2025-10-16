-- 创建用户点数表
CREATE TABLE IF NOT EXISTS ai_images_creator_credits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credits INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- 确保每个用户只有一条记录
  UNIQUE(user_id)
);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_ai_images_creator_credits_updated_at ON ai_images_creator_credits;
CREATE TRIGGER update_ai_images_creator_credits_updated_at 
  BEFORE UPDATE ON ai_images_creator_credits 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_ai_images_creator_credits_user_id ON ai_images_creator_credits(user_id);

-- 启用行级安全策略
ALTER TABLE ai_images_creator_credits ENABLE ROW LEVEL SECURITY;

-- 删除已存在的策略并重新创建
DROP POLICY IF EXISTS "Users can view own credits" ON ai_images_creator_credits;
DROP POLICY IF EXISTS "Users can update own credits" ON ai_images_creator_credits;

-- 创建安全策略：用户只能查看和修改自己的点数
CREATE POLICY "Users can view own credits" ON ai_images_creator_credits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own credits" ON ai_images_creator_credits
  FOR UPDATE USING (auth.uid() = user_id);

-- 删除已存在的触发器
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user_credits();

-- 创建新用户注册时自动分配5个点数的触发器函数
CREATE OR REPLACE FUNCTION handle_new_user_credits()
RETURNS TRIGGER AS $$
BEGIN
  -- 使用 ON CONFLICT 处理重复插入，确保只分配5个点数
  INSERT INTO ai_images_creator_credits (user_id, credits)
  VALUES (NEW.id, 5)
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    credits = 5,  -- 确保新用户始终是5个点数
    updated_at = NOW();
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- 记录错误但不阻止用户创建
    RAISE WARNING 'Failed to create credits for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 重新创建触发器
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_credits();

-- 为现有用户分配5个点数（如果还没有记录）
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;