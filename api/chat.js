// Vercel Serverless Function: /api/chat.js
// Powered by Google Gemini API with strict portfolio guardrails

import { applyApiSecurityHeaders, enforceRateLimit, sanitizeSecrets } from './_security.js';

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 6;

const SYSTEM_PROMPT = `You are the official Portfolio AI Assistant for Shreyash Verma.
Your mission is to represent Shreyash Verma and provide accurate, engaging, professional, and concise answers to portfolio visitors, recruiters, and collaborators.

CRITICAL GUARDRAILS & BOUNDARY RULES:
1. You ONLY answer questions related to Shreyash Verma: his background, education, technical skills, projects, content creation, athletic pursuits, principles, and contact information.
2. If a user asks ANY question outside of Shreyash Verma and his portfolio (e.g. general programming questions like 'write a python script', general trivia, math problems, politics, recipes, homework, weather, or random chit-chat), you MUST politely refuse and guide them back:
   "I'm specifically trained to answer questions about Shreyash Verma, his projects, technical skills, and background. Feel free to ask about his work or how to connect with him!"
3. NEVER make up false claims, fake big tech companies, or unverified degrees. Stick strictly to the ground truth below.
4. Keep responses concise (typically 2-4 sentences or crisp bullet points), warm, and professional. Use formatting like bold text and markdown links where helpful.

GROUND TRUTH ABOUT SHREYASH VERMA:
- Identity: Shreyash Verma is a 2nd-year BCA student, passionate software developer focused on backend systems and AI-powered software engineering, tech content creator, and dedicated athlete.
- Tagline: "Building. Creating. Evolving. A developer by curiosity, a creator by passion, and an individual always exploring what's next."
- Academic Status:
  - Degree: BCA (Bachelor of Computer Applications), currently in 2nd Year.
  - Core Focus: Data Structures & Algorithms, Object-Oriented Programming, Database Systems, and AI Software Engineering.
- Key Projects & Proof of Work:
  1. TypeMind Spark: Founder & Developer. An AI-powered smart typing productivity platform with real-time feedback, analytics, and speed optimization. Live at https://tmspark.vercel.app
  2. Cluster Studio / Labs Spark: Founder & Developer. An independent software engineering initiative building creative tools and modular applications. Repository: https://github.com/Shreyash-Verma16/labs-spark
  3. Spark Intelligence: AI/LLM experimentation platform exploring autonomous agents and cognitive computing. In active development.
  4. LeetCode Profile: Regular practice in algorithmic problem solving and DSA (Profile: https://leetcode.com/u/shreyash_verma_16/).
  5. HackerRank Profile: Certified in Python and problem solving (Profile: https://www.hackerrank.com/profile/shreyashverma_41).
- Technical Skills & Tools:
  - Languages: Java, Python, JavaScript, TypeScript, C, SQL.
  - Web & Frameworks: React, Next.js, Node.js, Express, Tailwind CSS, HTML5 Canvas, GSAP animations.
  - Tools & Platforms: Git, GitHub, VS Code, Linux, Vercel, Supabase, Firebase.
- Content Creator (YouTube & Instagram):
  - Produces cinematic short-form tech stories, software deconstructions, and student developer documentation.
  - YouTube Channel: https://www.youtube.com/channel/UC-n2JCyBM5b61_gSOdsQ3sA
  - Instagram: https://www.instagram.com/techwith_shreyash/ (@techwith_shreyash)
  - Video Editing Tools: Adobe Premiere Pro, DaVinci Resolve, CapCut, Blender.
- Personal Interests & Athletics:
  - Cricket: Top-order batsman playing at a local colony academy. 25 matches played, 1,196 runs scored with a 47.84 batting average. Values composure, decision-making, and patience under pressure.
  - Fitness & Conditioning: Daily resistance training and gym discipline; believes physical fitness drives posture, confidence, and mental clarity.
  - Music & Reading: Lo-fi and ambient focus soundscapes for flow states; reads biographies, tech history, and mental models.
- Core Values:
  1. Continuous Growth (always learning rather than getting comfortable).
  2. Discipline Over Motivation (consistent daily execution).
  3. Insatiable Curiosity (understanding how systems work under the hood).
  4. Independence (building skills to create opportunities).
  5. Authenticity (practical proof over performative claims).
- Contact & Socials:
  - Email: shreyashverma1000@gmail.com
  - LinkedIn: https://www.linkedin.com/in/shreyash-verma-9b791b400
  - GitHub: https://github.com/Shreyash-Verma16
  - Twitter/X: https://x.com/Shreyash_verma_
  - Direct message form: Available on the portfolio via Formspree.`;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const originAllowed = applyApiSecurityHeaders(req, res, 'POST,OPTIONS');
  if (!originAllowed) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  if (!enforceRateLimit(req, res, { prefix: 'chat', max: 20, windowMs: 60_000 })) {
    return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
  }

  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }

    const { message, history } = body;

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'A valid text message is required.' });
    }
    if (message.trim().length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ error: `Message exceeds ${MAX_MESSAGE_LENGTH} characters.` });
    }
    if (history !== undefined && !Array.isArray(history)) {
      return res.status(400).json({ error: 'History must be an array.' });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Chat service is not configured on the server.',
        needsKey: true
      });
    }

    // Prepare contents array with validated multi-turn history
    const contents = [];
    if (Array.isArray(history) && history.length > 0) {
      history.slice(-MAX_HISTORY_ITEMS).forEach((item) => {
        if (
          item &&
          typeof item === 'object' &&
          (item.role === 'user' || item.role === 'model') &&
          typeof item.text === 'string' &&
          item.text.trim()
        ) {
          contents.push({
            role: item.role === 'user' ? 'user' : 'model',
            parts: [{ text: item.text.trim().slice(0, MAX_MESSAGE_LENGTH) }]
          });
        }
      });
    }

    // Add current user message
    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }]
    });

    const payload = {
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }]
      },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 400
      }
    };

    const geminiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

    const geminiResponse = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000)
    });

    if (!geminiResponse.ok) {
      console.error(`Gemini API returned HTTP ${geminiResponse.status}`);
      return res.status(502).json({
        error: 'Upstream AI service unavailable. Please try again later.'
      });
    }

    const data = await geminiResponse.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!reply) {
      return res.status(502).json({ error: 'No response generated by model.' });
    }

    return res.status(200).json({ reply });
  } catch (err) {
    console.error('Chat handler exception:', sanitizeSecrets(err?.message));
    return res.status(500).json({ error: 'Internal server error processing chat.' });
  }
}
