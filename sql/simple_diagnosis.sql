-- 简化的诊断脚本
-- 这个脚本避免使用可能不兼容的列，专注于核心问题诊断

-- 1. 检查当前用户身份
SELECT 
  current_user as current_user,
  session_user as session_user;

-- 2. 检查表是否存在
SELECT 
  'Table exists' as status,
  table_name,
  table_schema
FROM information_schema.tables 
WHERE table_name = 'ai_images_creator_credits';

-- 3. 检查表的列结构
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'ai_images_creator_credits'
ORDER BY ordinal_position;

-- 4. 检查行级安全策略
SELECT 
  policyname,
  cmd,
  permissive,
  roles
FROM pg_policies 
WHERE tablename = 'ai_images_creator_credits';

-- 5. 检查表权限
SELECT 
  grantee,
  privilege_type
FROM information_schema.table_privileges 
WHERE table_name = 'ai_images_creator_credits'
ORDER BY grantee, privilege_type;

-- 6. 检查当前用户权限
SELECT 
  has_table_privilege(current_user, 'ai_images_creator_credits', 'SELECT') as can_select,
  has_table_privilege(current_user, 'ai_images_creator_credits', 'INSERT') as can_insert,
  has_table_privilege(current_user, 'ai_images_creator_credits', 'UPDATE') as can_update;

-- 7. 检查认证用户权限
SELECT 
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'SELECT') as authenticated_can_select,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'INSERT') as authenticated_can_insert,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'UPDATE') as authenticated_can_update;

-- 8. 检查现有数据
SELECT 
  COUNT(*) as total_records
FROM ai_images_creator_credits;

-- 9. 检查用户数据
SELECT 
  COUNT(*) as total_users
FROM auth.users;

-- 10. 测试简单查询
SELECT 
  'Test query' as test,
  COUNT(*) as record_count
FROM ai_images_creator_credits;