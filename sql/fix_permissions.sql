-- 修复 ai_images_creator_credits 表权限的脚本
-- 这个脚本用于修复权限和行级安全策略问题

-- 1. 确保表存在并检查结构
SELECT 
  'Table exists' as status,
  COUNT(*) as column_count
FROM information_schema.columns 
WHERE table_name = 'ai_images_creator_credits';

-- 2. 授予必要的权限给 authenticated 角色
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_images_creator_credits TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_images_creator_credits TO anon;

-- 3. 授予序列权限（如果使用序列）
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- 4. 确保行级安全策略正确设置
ALTER TABLE ai_images_creator_credits ENABLE ROW LEVEL SECURITY;

-- 5. 删除可能存在的旧策略
DROP POLICY IF EXISTS "Users can view own credits" ON ai_images_creator_credits;
DROP POLICY IF EXISTS "Users can update own credits" ON ai_images_creator_credits;
DROP POLICY IF EXISTS "Users can insert own credits" ON ai_images_creator_credits;

-- 6. 重新创建正确的策略
CREATE POLICY "Users can view own credits" ON ai_images_creator_credits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own credits" ON ai_images_creator_credits
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own credits" ON ai_images_creator_credits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 7. 验证权限设置
SELECT 
  'Permission check' as test,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'SELECT') as authenticated_can_select,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'INSERT') as authenticated_can_insert,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'UPDATE') as authenticated_can_update;

-- 8. 验证策略设置
SELECT 
  'Policy check' as test,
  policyname,
  cmd,
  permissive
FROM pg_policies 
WHERE tablename = 'ai_images_creator_credits'
ORDER BY policyname;

-- 9. 测试插入权限（使用一个测试用户ID）
DO $$
DECLARE
  test_user_id UUID;
  insert_result RECORD;
BEGIN
  -- 获取一个真实的用户ID进行测试
  SELECT id INTO test_user_id FROM auth.users LIMIT 1;
  
  IF test_user_id IS NOT NULL THEN
    BEGIN
      -- 尝试插入测试记录
      INSERT INTO ai_images_creator_credits (user_id, credits)
      VALUES (test_user_id, 5)
      ON CONFLICT (user_id) DO UPDATE SET credits = 5
      RETURNING * INTO insert_result;
      
      RAISE NOTICE '插入/更新测试成功: %', insert_result;
      
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE '插入/更新测试失败: %', SQLERRM;
    END;
  ELSE
    RAISE NOTICE '没有找到测试用户';
  END IF;
END $$;

-- 10. 显示修复后的状态
SELECT 
  'Final status' as status,
  COUNT(*) as total_records,
  COUNT(DISTINCT user_id) as unique_users
FROM ai_images_creator_credits;