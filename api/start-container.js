/**
 * 开机 API
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const WUJIE_API_TOKEN = process.env.WUJIE_API_TOKEN;
const API_BASE = 'https://api.vylai.com';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { taskId, userId } = req.body;

    if (!taskId || !userId) {
        return res.status(400).json({ error: '缺少参数' });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    try {
        // 1. 检查余额
        const { data: profile } = await supabase
            .from('profiles')
            .select('comfyui_balance')
            .eq('id', userId)
            .single();

        const balance = parseFloat(profile?.comfyui_balance || 0);
        if (balance <= 0) {
            return res.status(400).json({ error: '余额不足' });
        }

        // 2. 调用无阶未来 API 开机
        const wujieRes = await fetch(`${API_BASE}/api/v1/app/startup/${taskId}`, {
            method: 'POST',
            headers: {
                'X-Auth-Token': WUJIE_API_TOKEN
            }
        });

        const wujieData = await wujieRes.json();
        if (wujieData.code !== 200) {
            throw new Error(wujieData.msg || '开机失败');
        }

        // 3. 更新数据库状态
        await supabase
            .from('comfyui_sessions')
            .update({ 
                status: 'running',
                start_time: new Date().toISOString()
            })
            .eq('task_id', taskId)
            .eq('user_id', userId);

        return res.json({ success: true });

    } catch (e) {
        console.error('[开机] 失败:', e);
        return res.status(500).json({ error: e.message });
    }
}
