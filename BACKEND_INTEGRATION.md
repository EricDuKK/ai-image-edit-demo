# 后端功能集成说明

## 已完成的功能

### 1. 用户点数管理
- ✅ 创建了 `/api/user/credits` API接口
- ✅ 支持获取和更新用户点数
- ✅ 使用 SUPABASE_SERVICE_ROLE_KEY 进行数据库操作
- ✅ 用户身份验证使用 NEXT_PUBLIC_SUPABASE_ANON_KEY

### 2. 图片历史管理
- ✅ 创建了 `/api/user/images` API接口
- ✅ 支持获取和保存用户图片历史
- ✅ 图片生成成功后自动保存到数据库
- ✅ 按日期分组显示图片历史

### 3. 前端集成
- ✅ 移除了mock数据，使用真实数据库数据
- ✅ 集成了新的API接口
- ✅ 保留了本地存储作为备用方案
- ✅ 优化了错误处理和用户体验

## 环境变量配置

请确保以下环境变量已正确配置：

```env
# Supabase配置
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Qwen API配置
QWEN_API_KEY=your_qwen_api_key
```

## 数据库设置

请按以下顺序执行SQL脚本：

1. **ai_images_creator_credits.sql** - 创建用户点数表
2. **ai_images_creator_history.sql** - 创建图片历史表
3. **simple_trigger_fix.sql** - 修复触发器（如果需要）

## API接口说明

### GET /api/user/credits
获取用户当前点数
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ credits: number }`

### PUT /api/user/credits
更新用户点数
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ creditChange: number }`
- **Response**: `{ credits: number }`

### GET /api/user/images
获取用户图片历史
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ images: GeneratedImage[] }`

### POST /api/user/images
保存图片到历史记录
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ prompt, imageUrl, taskId, aspectRatio, creditsUsed }`
- **Response**: `{ success: boolean, image: GeneratedImage }`

## 功能特点

1. **安全性**: 使用服务角色密钥进行数据库操作，确保数据安全
2. **容错性**: API失败时自动降级到本地存储
3. **用户体验**: 图片生成成功后自动保存到数据库
4. **数据一致性**: 点数和图片历史数据都从数据库获取
5. **性能优化**: 并行加载用户点数和图片历史数据

## 注意事项

- 确保 SUPABASE_SERVICE_ROLE_KEY 有足够的权限访问数据库
- 触发器会自动为新用户分配5个点数
- 图片历史记录会自动清理，保留最近1000条记录
- 所有API都包含完整的错误处理机制