-- 测试表访问权限的脚本
-- 这个脚本用于检查 ai_images_creator_credits 表是否存在以及权限是否正确

-- 1. 检查表是否存在
SELECT 
  table_name,
  table_schema
FROM information_schema.tables 
WHERE table_name = 'ai_images_creator_credits';

-- 2. 检查表的列结构
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'ai_images_creator_credits'
ORDER BY ordinal_position;

-- 3. 检查行级安全策略
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'ai_images_creator_credits';

-- 4. 检查表权限
SELECT 
  grantee,
  privilege_type,
  is_grantable
FROM information_schema.table_privileges 
WHERE table_name = 'ai_images_creator_credits';

-- 5. 检查当前用户权限
SELECT 
  current_user as current_user,
  session_user as session_user;

-- 6. 测试插入权限（使用一个测试用户ID）
-- 注意：这个查询可能会失败，但会显示具体的错误信息
DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  insert_result RECORD;
BEGIN
  -- 尝试插入测试记录
  INSERT INTO ai_images_creator_credits (user_id, credits)
  VALUES (test_user_id, 5)
  RETURNING * INTO insert_result;
  
  RAISE NOTICE '插入测试成功: %', insert_result;
  
  -- 清理测试记录
  DELETE FROM ai_images_creator_credits WHERE user_id = test_user_id;
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '插入测试失败: %', SQLERRM;
END $$;

-- 7. 检查现有数据
SELECT 
  COUNT(*) as total_records,
  MIN(created_at) as earliest_record,
  MAX(created_at) as latest_record
FROM ai_images_creator_credits;