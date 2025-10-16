-- 诊断触发器问题的脚本
-- 这个脚本用于检查新用户注册触发器是否正常工作

-- 1. 检查触发器是否存在
SELECT 
  trigger_name, 
  event_manipulation, 
  action_statement,
  action_timing
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- 2. 检查触发器函数是否存在
SELECT 
  routine_name, 
  routine_type,
  routine_definition
FROM information_schema.routines 
WHERE routine_name = 'handle_new_user_credits';

-- 3. 检查现有用户和他们的点数记录
SELECT 
  u.id,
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
LIMIT 10;

-- 4. 统计信息
SELECT 
  'Total Users' as metric,
  COUNT(*) as count
FROM auth.users
UNION ALL
SELECT 
  'Total Credit Records' as metric,
  COUNT(*) as count
FROM ai_images_creator_credits
UNION ALL
SELECT 
  'Users Without Credits' as metric,
  COUNT(*) as count
FROM auth.users u
LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id
WHERE c.user_id IS NULL;

-- 5. 检查表权限
SELECT 
  table_name,
  privilege_type,
  grantee
FROM information_schema.table_privileges 
WHERE table_name = 'ai_images_creator_credits';

-- 6. 手动为没有点数记录的用户创建记录
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;

-- 7. 验证修复后的结果
SELECT 
  'After Fix - Total Users' as metric,
  COUNT(*) as count
FROM auth.users
UNION ALL
SELECT 
  'After Fix - Total Credit Records' as metric,
  COUNT(*) as count
FROM ai_images_creator_credits
UNION ALL
SELECT 
  'After Fix - Users Without Credits' as metric,
  COUNT(*) as count
FROM auth.users u
LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id
WHERE c.user_id IS NULL;