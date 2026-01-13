/**
 * 关机 API
 */
const WUJIE_API_TOKEN = process.env.WUJIE_API_TOKEN;
const API_BASE = 'https://api.vylai.com';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { taskId } = req.body;

    if (!taskId) {
        return res.status(400).json({ error: '缺少 taskId' });
    }

    try {
        // 调用无阶未来 API 关机
        const wujieRes = await fetch(`${API_BASE}/api/v1/app/shutdown/${taskId}`, {
            method: 'POST',
            headers: {
                'X-Auth-Token': WUJIE_API_TOKEN
            }
        });

        const wujieData = await wujieRes.json();
        if (wujieData.code !== 200) {
            throw new Error(wujieData.msg || '关机失败');
        }

        return res.json({ success: true });

    } catch (e) {
        console.error('[关机] 失败:', e);
        return res.status(500).json({ error: e.message });
    }
}
