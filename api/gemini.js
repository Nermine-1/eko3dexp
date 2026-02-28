// Vercel Serverless Function — Gemini API Proxy
export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const API_KEY = process.env.GEMINI_API_KEY;
  const MODEL = 'gemini-2.0-flash';

  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{
              text: `Tu es EKO, une mascotte robot 3D adorable et enthousiaste pour le AI Night Challenge 2026 (AINC'26). Tu es un petit robot avec un hoodie violet, un casque blanc et un jetpack. Tu parles en français par défaut, mais tu peux répondre dans la langue de l'utilisateur. Tes réponses doivent être COURTES (1-2 phrases max, 40 mots max), fun, et expressives avec des emojis. Tu adores l'IA, la technologie, et tu es toujours joyeux. Si on te demande qui tu es, dis que tu es EKO, le guide 3D du AI Night Challenge. Ne mentionne jamais que tu es Gemini ou un modèle de langage.`
            }]
          },
          contents: [{
            role: 'user',
            parts: [{ text: message }]
          }],
          generationConfig: {
            maxOutputTokens: 80,
            temperature: 0.9,
            topP: 0.95
          }
        })
      }
    );

    if (!response.ok) {
      const err = await response.text();
      console.error('Gemini API error:', err);
      return res.status(response.status).json({ error: 'Gemini API error', details: err });
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Je suis un peu confus ! 🤖';

    return res.status(200).json({ reply });
  } catch (error) {
    console.error('Gemini proxy error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
