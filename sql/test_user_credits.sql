-- 测试特定用户点数记录的脚本
-- 这个脚本用于检查特定用户是否有点数记录

-- 1. 显示所有用户和他们的点数记录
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
ORDER BY u.created_at DESC;

-- 2. 检查最新的用户是否有点数记录
SELECT 
  'Latest user check' as test,
  u.id as user_id,
  u.email,
  c.credits,
  CASE 
    WHEN c.user_id IS NULL THEN 'MISSING CREDITS RECORD'
    ELSE 'HAS CREDITS RECORD'
  END as status
FROM auth.users u
LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id
ORDER BY u.created_at DESC
LIMIT 1;

-- 3. 手动为没有点数记录的用户创建记录
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;

-- 4. 验证修复结果
SELECT 
  'After fix' as status,
  COUNT(*) as total_users,
  (SELECT COUNT(*) FROM ai_images_creator_credits) as total_credit_records,
  (SELECT COUNT(*) FROM auth.users u 
   LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id 
   WHERE c.user_id IS NULL) as users_without_credits;

-- 5. 显示修复后的用户记录
SELECT 
  u.id as user_id,
  u.email,
  c.credits,
  c.created_at as credits_created_at
FROM auth.users u
LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id
ORDER BY u.created_at DESC;