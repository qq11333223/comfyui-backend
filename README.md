# ComfyUI 计费后端服务

基于 Vercel Serverless Functions 的 ComfyUI GPU 计费系统。

## 功能

- ✅ 创建容器（检查余额）
- ✅ 开机/关机/删除容器
- ✅ 定时计费任务（每分钟执行）
- ✅ 余额不足自动关机

## 部署步骤

### 1. 安装 Vercel CLI

```bash
npm i -g vercel
```

### 2. 登录 Vercel

```bash
vercel login
```

### 3. 部署项目

```bash
cd comfyui-backend
vercel
```

### 4. 配置环境变量

在 Vercel 项目设置中添加：

- `SUPABASE_URL` - Supabase 项目 URL
- `SUPABASE_ANON_KEY` - Supabase 匿名密钥
- `SUPABASE_SERVICE_KEY` - Supabase 服务密钥（用于定时任务）
- `WUJIE_API_TOKEN` - 无阶未来 API Token
- `CRON_SECRET` - Cron 任务密钥（随机生成）

### 5. 启用 Cron Jobs

Vercel 会自动识别 `vercel.json` 中的 cron 配置，每分钟执行一次计费任务。

## API 接口

### 创建容器
```
POST /api/create-container
Body: { userId, gpuId, gpuNum }
```

### 开机
```
POST /api/start-container
Body: { taskId, userId }
```

### 关机
```
POST /api/stop-container
Body: { taskId }
```

### 定时计费（自动执行）
```
POST /api/billing-cron
Header: Authorization: Bearer {CRON_SECRET}
```

## 本地开发

```bash
npm install
vercel dev
```

## 数据库表结构

### profiles
- `comfyui_balance` - 用户余额

### comfyui_sessions
- `task_id` - 容器 ID
- `user_id` - 用户 ID
- `gpu_type` - GPU 类型
- `status` - 状态（running/stopped）
- `start_time` - 开始时间
- `end_time` - 结束时间

### comfyui_usage
- `user_id` - 用户 ID
- `task_id` - 容器 ID
- `bill_amount` - 扣费金额
- `balance_after` - 扣费后余额
- `bill_time` - 账单时间
- `resource_name` - 资源名称
- `charge_period_start` - 计费周期开始
- `charge_period_end` - 计费周期结束
