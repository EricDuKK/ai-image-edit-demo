-- 测试前端查询的脚本
-- 这个脚本模拟前端代码中的查询，帮助诊断问题

-- 1. 检查是否有用户数据
SELECT 
  'User count' as metric,
  COUNT(*) as count
FROM auth.users;

-- 2. 检查是否有点数记录
SELECT 
  'Credit records count' as metric,
  COUNT(*) as count
FROM ai_images_creator_credits;

-- 3. 显示用户和点数记录的对应关系
SELECT 
  u.id as user_id,
  u.email,
  u.created_at as user_created_at,
  c.credits,
  c.created_at as credits_created_at,
  CASE 
    WHEN c.user_id IS NULL THEN 'NO CREDITS RECORD'
    ELSE 'HAS CREDITS RECORD'
  END as status
FROM auth.users u
LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id
ORDER BY u.created_at DESC
LIMIT 5;

-- 4. 测试前端查询（模拟单个用户查询）
DO $$
DECLARE
  test_user_id UUID;
  query_result RECORD;
  error_message TEXT;
BEGIN
  -- 获取最新的用户ID
  SELECT id INTO test_user_id FROM auth.users ORDER BY created_at DESC LIMIT 1;
  
  IF test_user_id IS NOT NULL THEN
    RAISE NOTICE 'Testing query for user: %', test_user_id;
    
    BEGIN
      -- 模拟前端的查询
      SELECT credits INTO query_result 
      FROM ai_images_creator_credits 
      WHERE user_id = test_user_id;
      
      RAISE NOTICE 'Query successful - User credits: %', query_result.credits;
      
    EXCEPTION
      WHEN no_data_found THEN
        RAISE NOTICE 'No data found for user % - This is expected if user has no credits record', test_user_id;
      WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_message = MESSAGE_TEXT;
        RAISE NOTICE 'Query failed: %', error_message;
    END;
  ELSE
    RAISE NOTICE 'No users found in auth.users table';
  END IF;
END $$;

-- 5. 测试插入操作（模拟前端创建记录）
DO $$
DECLARE
  test_user_id UUID;
  insert_result RECORD;
  error_message TEXT;
BEGIN
  -- 获取最新的用户ID
  SELECT id INTO test_user_id FROM auth.users ORDER BY created_at DESC LIMIT 1;
  
  IF test_user_id IS NOT NULL THEN
    RAISE NOTICE 'Testing insert for user: %', test_user_id;
    
    BEGIN
      -- 模拟前端的插入操作
      INSERT INTO ai_images_creator_credits (user_id, credits)
      VALUES (test_user_id, 5)
      ON CONFLICT (user_id) DO UPDATE SET 
        credits = 5,
        updated_at = NOW()
      RETURNING * INTO insert_result;
      
      RAISE NOTICE 'Insert/Update successful: %', insert_result;
      
    EXCEPTION
      WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_message = MESSAGE_TEXT;
        RAISE NOTICE 'Insert/Update failed: %', error_message;
    END;
  ELSE
    RAISE NOTICE 'No users found for insert test';
  END IF;
END $$;

-- 6. 最终状态检查
SELECT 
  'Final check' as status,
  (SELECT COUNT(*) FROM auth.users) as total_users,
  (SELECT COUNT(*) FROM ai_images_creator_credits) as total_credit_records,
  (SELECT COUNT(*) FROM auth.users u 
   LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id 
   WHERE c.user_id IS NULL) as users_without_credits;