-- 简化的修复脚本
-- 这个脚本专注于修复权限问题，避免复杂的查询

-- 1. 授予基本权限
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_images_creator_credits TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_images_creator_credits TO anon;

-- 2. 授予序列权限
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- 3. 确保行级安全策略启用
ALTER TABLE ai_images_creator_credits ENABLE ROW LEVEL SECURITY;

-- 4. 删除旧策略
DROP POLICY IF EXISTS "Users can view own credits" ON ai_images_creator_credits;
DROP POLICY IF EXISTS "Users can update own credits" ON ai_images_creator_credits;
DROP POLICY IF EXISTS "Users can insert own credits" ON ai_images_creator_credits;

-- 5. 创建新策略
CREATE POLICY "Users can view own credits" ON ai_images_creator_credits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own credits" ON ai_images_creator_credits
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own credits" ON ai_images_creator_credits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 6. 验证权限
SELECT 
  'Permission check' as test,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'SELECT') as can_select,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'INSERT') as can_insert,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'UPDATE') as can_update;

-- 7. 为现有用户创建点数记录
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;

-- 8. 显示结果
SELECT 
  'Final status' as status,
  (SELECT COUNT(*) FROM auth.users) as total_users,
  (SELECT COUNT(*) FROM ai_images_creator_credits) as total_credit_records;