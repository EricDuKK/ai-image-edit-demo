-- 最终触发器修复脚本
-- 这个脚本确保触发器能正常工作

-- 1. 删除现有的触发器
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user_credits();

-- 2. 创建触发器函数
CREATE OR REPLACE FUNCTION handle_new_user_credits()
RETURNS TRIGGER AS $$
BEGIN
  -- 直接插入记录，不处理冲突（因为这是新用户）
  INSERT INTO ai_images_creator_credits (user_id, credits)
  VALUES (NEW.id, 5);
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- 静默处理错误，不阻止用户创建
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. 创建触发器
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_credits();

-- 4. 为现有用户创建点数记录
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;

-- 5. 验证结果
SELECT 
  'Trigger created successfully' as status,
  (SELECT COUNT(*) FROM auth.users) as total_users,
  (SELECT COUNT(*) FROM ai_images_creator_credits) as total_credit_records,
  (SELECT COUNT(*) FROM auth.users u 
   LEFT JOIN ai_images_creator_credits c ON u.id = c.user_id 
   WHERE c.user_id IS NULL) as users_without_credits;