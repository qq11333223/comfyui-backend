-- ComfyUI 计费系统数据库表
-- 在 Supabase SQL Editor 中执行

-- 1. comfyui_sessions 表（容器会话记录）
CREATE TABLE IF NOT EXISTS comfyui_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id TEXT NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    gpu_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'created',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ
);

-- 索引优化
CREATE INDEX IF NOT EXISTS idx_comfyui_sessions_user_id ON comfyui_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_comfyui_sessions_status ON comfyui_sessions(status);
CREATE INDEX IF NOT EXISTS idx_comfyui_sessions_task_id ON comfyui_sessions(task_id);

-- 2. comfyui_usage 表（使用明细记录）
CREATE TABLE IF NOT EXISTS comfyui_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id TEXT NOT NULL,
    bill_amount NUMERIC(10, 4) NOT NULL,
    balance_after NUMERIC(10, 2) NOT NULL,
    bill_time TIMESTAMPTZ NOT NULL,
    resource_name TEXT,
    charge_period_start TIMESTAMPTZ,
    charge_period_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 索引优化
CREATE INDEX IF NOT EXISTS idx_comfyui_usage_user_id ON comfyui_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_comfyui_usage_bill_time ON comfyui_usage(bill_time);

-- 3. 确保 profiles 表有 comfyui_balance 字段
-- 如果已存在则跳过
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'comfyui_balance'
    ) THEN
        ALTER TABLE profiles ADD COLUMN comfyui_balance NUMERIC(10, 2) DEFAULT 0;
    END IF;
END $$;

-- 4. RLS 策略（Row Level Security）
ALTER TABLE comfyui_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comfyui_usage ENABLE ROW LEVEL SECURITY;

-- 用户只能查看自己的记录
CREATE POLICY "Users can view own sessions" ON comfyui_sessions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view own usage" ON comfyui_usage
    FOR SELECT USING (auth.uid() = user_id);

-- 服务端可以操作所有记录（使用 service_role key）
CREATE POLICY "Service role can manage sessions" ON comfyui_sessions
    FOR ALL USING (true);

CREATE POLICY "Service role can manage usage" ON comfyui_usage
    FOR ALL USING (true);
