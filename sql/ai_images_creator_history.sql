-- 创建图片生成历史表
CREATE TABLE IF NOT EXISTS ai_images_creator_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  image_url TEXT NOT NULL,
  task_id TEXT,
  aspect_ratio VARCHAR(10) DEFAULT '1:1',
  credits_used INTEGER DEFAULT 1,
  status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- 添加约束
  CONSTRAINT valid_credits_used CHECK (credits_used > 0)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_ai_images_creator_history_user_id ON ai_images_creator_history(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_images_creator_history_created_at ON ai_images_creator_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_images_creator_history_task_id ON ai_images_creator_history(task_id);

-- 启用行级安全策略
ALTER TABLE ai_images_creator_history ENABLE ROW LEVEL SECURITY;

-- 删除已存在的策略并重新创建
DROP POLICY IF EXISTS "Users can view own history" ON ai_images_creator_history;
DROP POLICY IF EXISTS "Users can insert own history" ON ai_images_creator_history;

-- 创建安全策略：用户只能查看自己的历史记录
CREATE POLICY "Users can view own history" ON ai_images_creator_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own history" ON ai_images_creator_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 可选：创建自动清理旧记录的策略（保留最近1000条记录）
CREATE OR REPLACE FUNCTION cleanup_old_history()
RETURNS TRIGGER AS $$
BEGIN
  -- 删除用户超过1000条的旧记录
  DELETE FROM ai_images_creator_history 
  WHERE user_id = NEW.user_id 
    AND id NOT IN (
      SELECT id FROM ai_images_creator_history 
      WHERE user_id = NEW.user_id 
      ORDER BY created_at DESC 
      LIMIT 1000
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建清理触发器
DROP TRIGGER IF EXISTS cleanup_old_history_trigger ON ai_images_creator_history;
CREATE TRIGGER cleanup_old_history_trigger
  AFTER INSERT ON ai_images_creator_history
  FOR EACH ROW EXECUTE FUNCTION cleanup_old_history();