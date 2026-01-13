/**
 * 定时计费任务
 * 每分钟执行一次，扫描所有运行中的容器并扣费
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const WUJIE_API_TOKEN = process.env.WUJIE_API_TOKEN;
const API_BASE = 'https://api.vylai.com';

export default async function handler(req, res) {
    // 验证 Cron 请求
    if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    
    try {
        // 1. 查询所有运行中的容器
        const { data: sessions, error } = await supabase
            .from('comfyui_sessions')
            .select('*')
            .eq('status', 'running');

        if (error) throw error;
        if (!sessions || sessions.length === 0) {
            return res.json({ success: true, message: '没有运行中的容器' });
        }

        console.log(`[计费任务] 发现 ${sessions.length} 个运行中的容器`);

        // 2. 按用户分组
        const userSessions = {};
        for (const session of sessions) {
            if (!userSessions[session.user_id]) {
                userSessions[session.user_id] = [];
            }
            userSessions[session.user_id].push(session);
        }

        // 3. 逐个用户处理
        const results = [];
        for (const [userId, userSessionList] of Object.entries(userSessions)) {
            try {
                const result = await processUserBilling(supabase, userId, userSessionList);
                results.push(result);
            } catch (e) {
                console.error(`[计费任务] 用户 ${userId} 处理失败:`, e);
                results.push({ userId, error: e.message });
            }
        }

        return res.json({ 
            success: true, 
            processed: results.length,
            results 
        });

    } catch (e) {
        console.error('[计费任务] 执行失败:', e);
        return res.status(500).json({ error: e.message });
    }
}

/**
 * 处理单个用户的计费
 */
async function processUserBilling(supabase, userId, sessions) {
    // 1. 获取用户余额
    const { data: profile } = await supabase
        .from('profiles')
        .select('comfyui_balance')
        .eq('id', userId)
        .single();

    let balance = parseFloat(profile?.comfyui_balance || 0);
    console.log(`[计费] 用户 ${userId} 当前余额: ¥${balance.toFixed(2)}`);

    // 2. 调用无阶未来账单接口
    const taskIds = sessions.map(s => s.task_id);
    const billData = await getWujieBill(taskIds);

    if (!billData || !billData.user_bill || billData.user_bill.length === 0) {
        console.log(`[计费] 用户 ${userId} 暂无账单`);
        return { userId, balance, billed: 0 };
    }

    // 3. 计算总费用
    let totalCost = 0;
    for (const bill of billData.user_bill) {
        const amount = parseFloat(bill.standardAmountBill || 0);
        totalCost += amount;

        // 记录使用明细
        await supabase.from('comfyui_usage').insert({
            user_id: userId,
            task_id: sessions.find(s => s.task_id)?.task_id, // 简化处理
            bill_amount: amount,
            balance_after: balance - amount,
            bill_time: bill.billTime,
            resource_name: bill.resourceName,
            charge_period_start: bill.chargePeriodStartTime,
            charge_period_end: bill.chargePeriodEndTime
        });
    }

    console.log(`[计费] 用户 ${userId} 本次费用: ¥${totalCost.toFixed(2)}`);

    // 4. 扣除余额
    balance -= totalCost;
    if (balance < 0) balance = 0;

    await supabase
        .from('profiles')
        .update({ comfyui_balance: balance })
        .eq('id', userId);

    // 5. 如果余额不足，关闭所有容器
    if (balance <= 0) {
        console.log(`[计费] 用户 ${userId} 余额不足，自动关机`);
        for (const session of sessions) {
            try {
                await shutdownContainer(session.task_id);
                await supabase
                    .from('comfyui_sessions')
                    .update({ status: 'stopped', end_time: new Date().toISOString() })
                    .eq('task_id', session.task_id);
            } catch (e) {
                console.error(`[计费] 关机失败: ${session.task_id}`, e);
            }
        }
    }

    return { 
        userId, 
        balance, 
        billed: totalCost,
        shutdown: balance <= 0
    };
}

/**
 * 调用无阶未来账单接口
 */
async function getWujieBill(taskIds) {
    const res = await fetch(`${API_BASE}/api/v1/app/bill`, {
        method: 'POST',
        headers: {
            'X-Auth-Token': WUJIE_API_TOKEN,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ task_ids: taskIds })
    });

    const data = await res.json();
    if (data.code !== 200) {
        throw new Error(data.msg || '获取账单失败');
    }

    return data.data;
}

/**
 * 关闭容器
 */
async function shutdownContainer(taskId) {
    const res = await fetch(`${API_BASE}/api/v1/app/shutdown/${taskId}`, {
        method: 'POST',
        headers: {
            'X-Auth-Token': WUJIE_API_TOKEN
        }
    });

    const data = await res.json();
    if (data.code !== 200) {
        throw new Error(data.msg || '关机失败');
    }

    return data.data;
}
