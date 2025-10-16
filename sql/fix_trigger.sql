-- 修复触发器问题的脚本
-- 这个脚本用于修复新用户注册触发器，确保正确分配5个点数

-- 1. 删除现有的触发器（如果存在）
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. 删除现有的触发器函数（如果存在）
DROP FUNCTION IF EXISTS handle_new_user_credits();

-- 3. 重新创建触发器函数，确保分配5个点数
CREATE OR REPLACE FUNCTION handle_new_user_credits()
RETURNS TRIGGER AS $$
BEGIN
  -- 插入新用户的点数记录，确保分配5个点数
  INSERT INTO ai_images_creator_credits (user_id, credits)
  VALUES (NEW.id, 5)
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    credits = 5,  -- 确保新用户始终是5个点数
    updated_at = NOW();
  
  -- 记录成功信息
  RAISE NOTICE 'Successfully created credits record for user % with 5 credits', NEW.id;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- 记录错误但不阻止用户创建
    RAISE WARNING 'Failed to create credits for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. 重新创建触发器
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_credits();

-- 5. 为现有用户分配5个点数（如果还没有记录）
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;

-- 6. 验证触发器是否正常工作
SELECT 
  'Trigger Status' as status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.triggers 
      WHERE trigger_name = 'on_auth_user_created'
    ) THEN 'TRIGGER EXISTS'
    ELSE 'TRIGGER MISSING'
  END as trigger_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.routines 
      WHERE routine_name = 'handle_new_user_credits'
    ) THEN 'FUNCTION EXISTS'
    ELSE 'FUNCTION MISSING'
  END as function_status;

-- 7. 显示修复后的统计信息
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