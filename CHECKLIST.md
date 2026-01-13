# 计费系统检查清单

## ✅ 系统架构确认

### 前端模块
- [x] `wujie-api.js` - 无阶未来 API 封装
- [x] `backend-config.js` - 后端配置
- [x] `vylai-api.js` - 兼容层（转发到 wujie-api）
- [x] `editor.html` - 脚本加载顺序正确

### 后端模块
- [x] `api/billing-cron.js` - 定时计费任务
- [x] `api/create-container.js` - 创建容器（检查余额）
- [x] `api/start-container.js` - 开机（检查余额）
- [x] `api/stop-container.js` - 关机
- [x] `vercel.json` - Cron 配置
- [x] `package.json` - 依赖配置

### 数据库表
- [ ] `comfyui_sessions` - 容器会话记录
- [ ] `comfyui_usage` - 使用明细
- [ ] `profiles.comfyui_balance` - 用户余额字段

---

## 🔧 部署步骤

### 1. 数据库准备
- [ ] 在 Supabase SQL Editor 中执行 `SUPABASE_TABLES.sql`
- [ ] 确认 3 个表创建成功
- [ ] 确认 RLS 策略已启用

### 2. Vercel 部署
- [ ] 部署 `comfyui-backend/` 到 Vercel
- [ ] 配置 5 个环境变量（见 DEPLOY.md）
- [ ] 确认 Cron Jobs 已启用
- [ ] 记录 Vercel 部署的 URL

### 3. 前端配置
- [ ] 在 `backend-config.js` 中填入 Vercel URL
- [ ] 刷新页面，检查控制台是否有加载日志：
  - `🚀 [WujieAPI] 已加载`
  - `✅ [后端配置] Vercel API 已配置`
  - `🔄 [VylaiAPI兼容层] 已加载`

---

## 🧪 功能测试

### 测试 1：创建容器
- [ ] 用户余额 > 0
- [ ] 创建容器成功
- [ ] `comfyui_sessions` 表有新记录

### 测试 2：开机
- [ ] 用户余额 > 0
- [ ] 开机成功
- [ ] `comfyui_sessions` 表状态更新为 `running`

### 测试 3：计费扣除
- [ ] 等待 1 分钟
- [ ] 查看 Vercel 日志，确认计费任务执行
- [ ] `profiles.comfyui_balance` 余额减少
- [ ] `comfyui_usage` 表有使用记录

### 测试 4：余额不足自动关机
- [ ] 将用户余额设为 0
- [ ] 等待 1 分钟
- [ ] 容器自动关机
- [ ] `comfyui_sessions` 表状态更新为 `stopped`

### 测试 5：充值
- [ ] 在 Supabase 后台修改 `comfyui_balance`
- [ ] 用户刷新页面，余额显示正确

---

## 🔍 问题排查

### 前端报错
| 错误信息 | 原因 | 解决方案 |
|---------|------|---------|
| `未配置 API Token` | 用户未输入自定义 API，系统也没配置 | 在设置中输入无阶未来 API |
| `未配置 Vercel API` | `backend-config.js` 中 URL 为空 | 填入 Vercel 部署的 URL |
| `余额不足` | 用户余额 <= 0 | 后台充值 |

### 后端报错
| 错误信息 | 原因 | 解决方案 |
|---------|------|---------|
| `Unauthorized` | Cron 密钥错误 | 检查 `CRON_SECRET` 环境变量 |
| `获取账单失败` | 无阶未来 API Token 错误 | 检查 `WUJIE_API_TOKEN` |
| `数据库连接失败` | Supabase 配置错误 | 检查 `SUPABASE_URL` 和 `SUPABASE_SERVICE_KEY` |

### 计费不准确
- [ ] 检查 Vercel 日志，确认每分钟执行一次
- [ ] 检查无阶未来账单接口返回的数据
- [ ] 检查 `comfyui_usage` 表的记录是否正确

---

## 📊 监控指标

### 每日检查
- [ ] Vercel Cron 执行次数（应为 1440 次/天）
- [ ] 计费任务成功率（应 > 99%）
- [ ] 用户余额变化是否合理

### 每周检查
- [ ] `comfyui_usage` 表数据量（清理 30 天前的记录）
- [ ] Vercel 使用量（确保在免费额度内）
- [ ] Supabase 数据库大小

---

## 🚨 紧急情况处理

### 计费异常
1. 立即停止所有容器
2. 检查 Vercel 日志，找出异常原因
3. 修复后重新部署
4. 手动补偿用户余额

### 自动关机失败
1. 手动关闭容器
2. 检查无阶未来 API 是否正常
3. 检查 `billing-cron.js` 中的关机逻辑

### 数据库故障
1. 检查 Supabase 项目状态
2. 如果暂停，重新启动
3. 检查 RLS 策略是否正确

---

## 📝 维护记录

| 日期 | 操作 | 结果 |
|------|------|------|
| 2026-01-13 | 初始部署 | ✅ |
|  |  |  |
|  |  |  |
