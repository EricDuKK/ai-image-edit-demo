-- 检查 ai_images_creator_credits 表权限的脚本
-- 这个脚本用于诊断权限和行级安全策略问题

-- 1. 检查当前用户身份
SELECT 
  current_user as current_user,
  session_user as session_user,
  current_setting('role') as current_role;

-- 2. 检查表的所有者
SELECT 
  schemaname,
  tablename,
  tableowner
FROM pg_tables 
WHERE tablename = 'ai_images_creator_credits';

-- 3. 检查行级安全策略状态
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'ai_images_creator_credits';

-- 4. 检查具体的行级安全策略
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

-- 5. 检查表权限
SELECT 
  grantee,
  privilege_type,
  is_grantable
FROM information_schema.table_privileges 
WHERE table_name = 'ai_images_creator_credits'
ORDER BY grantee, privilege_type;

-- 6. 检查列权限
SELECT 
  grantee,
  column_name,
  privilege_type,
  is_grantable
FROM information_schema.column_privileges 
WHERE table_name = 'ai_images_creator_credits'
ORDER BY grantee, column_name, privilege_type;

-- 7. 检查当前用户是否有权限
SELECT 
  has_table_privilege(current_user, 'ai_images_creator_credits', 'SELECT') as can_select,
  has_table_privilege(current_user, 'ai_images_creator_credits', 'INSERT') as can_insert,
  has_table_privilege(current_user, 'ai_images_creator_credits', 'UPDATE') as can_update,
  has_table_privilege(current_user, 'ai_images_creator_credits', 'DELETE') as can_delete;

-- 8. 检查认证用户权限（Supabase 使用 authenticated 角色）
SELECT 
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'SELECT') as authenticated_can_select,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'INSERT') as authenticated_can_insert,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'UPDATE') as authenticated_can_update,
  has_table_privilege('authenticated', 'ai_images_creator_credits', 'DELETE') as authenticated_can_delete;

-- 9. 检查匿名用户权限
SELECT 
  has_table_privilege('anon', 'ai_images_creator_credits', 'SELECT') as anon_can_select,
  has_table_privilege('anon', 'ai_images_creator_credits', 'INSERT') as anon_can_insert,
  has_table_privilege('anon', 'ai_images_creator_credits', 'UPDATE') as anon_can_update,
  has_table_privilege('anon', 'ai_images_creator_credits', 'DELETE') as anon_can_delete;

-- 10. 测试查询（模拟前端查询）
-- 这个查询可能会失败，但会显示具体的错误信息
DO $$
DECLARE
  test_user_id UUID;
  query_result RECORD;
BEGIN
  -- 获取一个真实的用户ID进行测试
  SELECT id INTO test_user_id FROM auth.users LIMIT 1;
  
  IF test_user_id IS NOT NULL THEN
    BEGIN
      -- 尝试执行与前端相同的查询
      SELECT credits INTO query_result 
      FROM ai_images_creator_credits 
      WHERE user_id = test_user_id;
      
      RAISE NOTICE '查询成功，用户 % 的点数: %', test_user_id, query_result.credits;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE '查询失败: %', SQLERRM;
    END;
  ELSE
    RAISE NOTICE '没有找到测试用户';
  END IF;
END $$;