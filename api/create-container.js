/**
 * 创建容器 API
 * 检查用户余额后创建容器
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const WUJIE_API_TOKEN = process.env.WUJIE_API_TOKEN;
const API_BASE = 'https://api.vylai.com';
const APP_ID = '31da';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { userId, gpuId = 13, gpuNum = 1 } = req.body;

    if (!userId) {
        return res.status(400).json({ error: '缺少 userId' });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    try {
        // 1. 检查用户余额
        const { data: profile } = await supabase
            .from('profiles')
            .select('comfyui_balance')
            .eq('id', userId)
            .single();

        const balance = parseFloat(profile?.comfyui_balance || 0);
        
        // 预估 1 小时费用（5090: 2.88/h, 4090: 1.98/h）
        const estimatedCost = gpuId === 13 ? 2.88 : 1.98;
        
        if (balance < estimatedCost) {
            return res.status(400).json({ 
                error: '余额不足',
                balance,
                required: estimatedCost
            });
        }

        // 2. 调用无阶未来 API 创建容器
        const taskId = `comfyui-${Date.now()}`;
        const wujieRes = await fetch(`${API_BASE}/api/v1/app/create`, {
            method: 'POST',
            headers: {
                'X-Auth-Token': WUJIE_API_TOKEN,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                task_id: taskId,
                app_id: APP_ID,
                gpu_id: gpuId,
                gpu_num: gpuNum
            })
        });

        const wujieData = await wujieRes.json();
        if (wujieData.code !== 200) {
            throw new Error(wujieData.msg || '创建容器失败');
        }

        // 3. 记录到数据库
        await supabase.from('comfyui_sessions').insert({
            task_id: taskId,
            user_id: userId,
            gpu_type: gpuId === 13 ? '5090' : '4090',
            status: 'created',
            created_at: new Date().toISOString()
        });

        return res.json({
            success: true,
            taskId,
            balance
        });

    } catch (e) {
        console.error('[创建容器] 失败:', e);
        return res.status(500).json({ error: e.message });
    }
}
