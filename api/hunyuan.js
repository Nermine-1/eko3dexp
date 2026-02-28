// Vercel Serverless API proxy for Hunyuan3D-2.1
// Calls: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { imageData } = req.body;

        if (!imageData) {
            return res.status(400).json({ error: 'No image data provided' });
        }

        const HF_TOKEN = process.env.VITE_HF_TOKEN;
        console.log('[Hunyuan Proxy] Token configured:', HF_TOKEN ? HF_TOKEN.substring(0, 10) + '...' : 'MISSING');

        console.log('[Hunyuan Proxy] Calling Hunyuan3D-2.1 API...');

        // Hunyuan3D-2.1 expects image data as input
        const response = await fetch(
            'https://api-inference.huggingface.co/models/tencent/Hunyuan3D-2.1',
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${HF_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    inputs: imageData
                }),
            }
        );

        console.log('[Hunyuan Proxy] API Response status:', response.status);
        const contentType = response.headers.get('content-type');
        console.log('[Hunyuan Proxy] Response type:', contentType);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[Hunyuan Proxy] Error response:', response.status, errorText);
            return res.status(response.status).json({
                error: `Hunyuan3D API error`,
                status: response.status,
                message: errorText.substring(0, 500)
            });
        }

        // Response should be binary GLB data
        const buffer = await response.arrayBuffer();
        console.log('[Hunyuan Proxy] Response size:', buffer.byteLength, 'bytes');

        if (buffer.byteLength === 0) {
            return res.status(500).json({ error: 'Empty response from API' });
        }

        // Return as binary data with proper headers
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Length', buffer.byteLength);
        res.send(Buffer.from(buffer));

    } catch (error) {
        console.error('[Hunyuan Proxy] Error:', error.message);
        res.status(500).json({
            error: 'API call failed',
            message: error.message
        });
    }
}
