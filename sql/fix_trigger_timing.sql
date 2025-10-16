-- 修复触发器时序问题的脚本
-- 这个脚本确保触发器能立即创建记录，避免前端查询时的延迟

-- 1. 删除现有的触发器
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user_credits();

-- 2. 创建更可靠的触发器函数
CREATE OR REPLACE FUNCTION handle_new_user_credits()
RETURNS TRIGGER AS $$
BEGIN
  -- 立即插入记录，不使用 ON CONFLICT，因为这是新用户
  INSERT INTO ai_images_creator_credits (user_id, credits)
  VALUES (NEW.id, 5);
  
  -- 记录成功信息
  RAISE NOTICE 'Successfully created credits record for new user % with 5 credits', NEW.id;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- 记录错误但不阻止用户创建
    RAISE WARNING 'Failed to create credits for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. 重新创建触发器，使用 BEFORE INSERT 确保记录在用户创建前就存在
CREATE TRIGGER on_auth_user_created
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_credits();

-- 4. 为现有用户创建点数记录（如果还没有）
INSERT INTO ai_images_creator_credits (user_id, credits)
SELECT id, 5
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM ai_images_creator_credits)
ON CONFLICT (user_id) DO NOTHING;

-- 5. 验证触发器设置
SELECT 
  'Trigger status' as status,
  trigger_name,
  event_manipulation,
  action_timing
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- 6. 显示修复后的统计
SELECT 
  'Final status' as status,
  (SELECT COUNT(*) FROM auth.users) as total_users,
  (SELECT COUNT(*) FROM ai_images_creator_credits) as total_credit_records;