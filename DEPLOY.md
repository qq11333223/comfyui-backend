# ComfyUI 后端部署指南

## 前置准备

1. **Vercel 账号**：https://vercel.com
2. **Supabase 项目**：https://supabase.com
3. **无阶未来 API Token**：从无阶未来获取

---

## 第一步：创建数据库表

1. 打开 Supabase 项目控制台
2. 进入 SQL Editor
3. 复制 `SUPABASE_TABLES.sql` 中的所有内容
4. 执行 SQL，创建以下表：
   - `comfyui_sessions`（容器会话记录）
   - `comfyui_usage`（使用明细）
   - 确保 `profiles` 表有 `comfyui_balance` 字段

---

## 第二步：部署到 Vercel

### 方式一：通过 Vercel CLI（推荐）

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 进入项目目录
cd comfyui-backend

# 3. 登录 Vercel
vercel login

# 4. 部署
vercel
```

### 方式二：通过 GitHub

1. 将 `comfyui-backend/` 目录推送到 GitHub 仓库
2. 在 Vercel 控制台导入该仓库
3. 选择 `comfyui-backend` 作为根目录
4. 点击 Deploy

---

## 第三步：配置环境变量

在 Vercel 项目设置中添加以下环境变量：

| 变量名 | 说明 | 获取方式 |
|--------|------|----------|
| `SUPABASE_URL` | Supabase 项目 URL | Supabase 控制台 → Settings → API |
| `SUPABASE_SERVICE_KEY` | Supabase Service Role Key | Supabase 控制台 → Settings → API → service_role key |
| `SUPABASE_ANON_KEY` | Supabase Anon Key | Supabase 控制台 → Settings → API → anon key |
| `WUJIE_API_TOKEN` | 无阶未来 API Token | 从无阶未来获取 |
| `CRON_SECRET` | Cron 任务密钥 | 自己生成一个随机字符串，如 `openssl rand -hex 32` |

配置完成后，点击 **Redeploy** 重新部署。

---

## 第四步：配置 Vercel Cron

1. 确认 `vercel.json` 中已配置 Cron：
```json
{
  "crons": [{
    "path": "/api/billing-cron",
    "schedule": "* * * * *"
  }]
}
```

2. Vercel 会自动每分钟调用 `/api/billing-cron` 进行计费

---

## 第五步：配置前端

1. 打开 `refactored/js/config/backend-config.js`
2. 填入 Vercel 部署的 URL：
```javascript
const VERCEL_API_URL = 'https://your-project.vercel.app';
```

3. 保存后刷新页面即可生效

---

## 测试计费功能

### 1. 测试创建容器
```bash
curl -X POST https://your-project.vercel.app/api/create-container \
  -H "Content-Type: application/json" \
  -d '{"userId":"your-user-id","gpuId":13,"gpuNum":1}'
```

### 2. 测试开机
```bash
curl -X POST https://your-project.vercel.app/api/start-container \
  -H "Content-Type: application/json" \
  -d '{"taskId":"comfyui-xxx","userId":"your-user-id"}'
```

### 3. 测试计费任务
```bash
curl -X POST https://your-project.vercel.app/api/billing-cron \
  -H "Authorization: Bearer your-cron-secret"
```

### 4. 检查余额扣除
- 在 Supabase 控制台查看 `profiles` 表的 `comfyui_balance` 字段
- 查看 `comfyui_usage` 表的使用明细

---

## 常见问题

### Q: Cron 任务没有执行？
A: 检查 Vercel 项目设置 → Cron Jobs，确认任务已启用

### Q: 计费不准确？
A: 检查 `billing-cron.js` 中的日志，确认是否正确调用了无阶未来账单接口

### Q: 余额不足但没有自动关机？
A: 检查 `billing-cron.js` 中的关机逻辑，确认是否正确调用了无阶未来关机接口

### Q: 前端报错 "未配置 Vercel API"？
A: 检查 `backend-config.js` 中的 `VERCEL_API_URL` 是否正确填写

---

## 监控和日志

- **Vercel 日志**：Vercel 控制台 → Deployments → 点击部署 → Functions
- **Supabase 日志**：Supabase 控制台 → Logs
- **前端日志**：浏览器控制台（F12）

---

## 充值方式

继续使用现有的 Supabase 后台充值系统：
1. 登录 Supabase 控制台
2. 进入 Table Editor → profiles
3. 找到用户记录，修改 `comfyui_balance` 字段
4. 用户刷新页面即可看到新余额
