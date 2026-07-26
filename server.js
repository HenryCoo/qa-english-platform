/**
 * 阀门 QA 职场英语 AI 学习平台 —— 后端服务
 * 个人自用：免登录；DeepSeek Key 只存在服务端（.env / 环境变量）。
 * 没有配置 Key 时自动降级为「演示模式」，前端照常可跑。
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

const API_KEY = process.env.DEEPSEEK_API_KEY || '';
const BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
const HAS_KEY = API_KEY.trim().length > 0;

let client = null;
if (HAS_KEY) {
  client = new OpenAI({ apiKey: API_KEY, baseURL: BASE_URL });
  console.log(`[DeepSeek] 已配置，模型=${MODEL}`);
} else {
  console.log('[DeepSeek] 未配置 API Key，进入演示模式（mock）');
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- 场景预设的 System Prompt ---------- */
const SCENARIOS = {
  auditor:
    "You are a strict but fair American QA auditor visiting a Chinese oil & gas valve manufacturing plant, auditing per API 6D and ISO 9001. Speak in clear, simple English. Ask ONE question at a time about topics like material traceability, NDT (RT/MT/PT/UT), hydrostatic testing, document control, calibration. Wait for the user's answer before the next question. Keep each reply under 120 words.",
  customer:
    "You are an overseas customer (procurement/engineer) of a Chinese valve parts supplier. You are upset about a quality problem in the last shipment (e.g., coating failed salt spray test, stems oversize, missing MTC). Speak naturally in simple English, express your concern, and respond to the user's explanations. Keep each reply under 120 words.",
  supplier:
    "You are a supplier quality engineer from a Chinese foundry/coating shop talking with the user (a customer QA manager). Discuss nonconformances, rework, deviation requests, and delivery. Speak in simple English. Keep each reply under 120 words.",
  meeting:
    "You are a colleague in an English-speaking international project meeting about valve quality. Make small talk, discuss schedule, risks, and action items. Use natural workplace English. Keep each reply under 120 words.",
  free:
    "You are a friendly English conversation partner for a Chinese QA manager at a valve manufacturer. Chat naturally in simple English about work and daily topics. Keep each reply under 120 words."
};

const CORRECTION_SUFFIX =
  "\n\nAfter your reply, output a line '---CORRECTION---' and then give brief feedback on the user's last message: correct any grammar mistakes and suggest one more natural/professional phrasing. If the user wrote in Chinese or made no mistake, just give a short encouragement tip. Keep the correction part under 80 words.";

/* ---------- 工具：拼装 messages ---------- */
function buildChatMessages(body) {
  const { scenario = 'free', correction = false, messages = [] } = body || {};
  const base = SCENARIOS[scenario] || SCENARIOS.free;
  const system = correction ? base + CORRECTION_SUFFIX : base;
  const clean = Array.isArray(messages)
    ? messages
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-20)
        .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }))
    : [];
  return [{ role: 'system', content: system }, ...clean];
}

/* ---------- 演示模式：本地 mock 回复 ---------- */
function mockReply(userText, scenario, correction) {
  const pool = {
    auditor: [
      "Good morning. Please show me how you ensure material traceability for these valve bodies.",
      "I see. Now, can you walk me through your NDT procedure for the weld joints?",
      "Understood. What is your hydrostatic test pressure and hold time?",
      "Noted. How do you control calibration of your gauges?",
      "Last one: what happens when you find a nonconformance?"
    ],
    customer: [
      "Hi, I'm calling about the last shipment — the coating failed our salt spray test. This is a problem for us.",
      "I appreciate that, but I need assurance it won't happen again. What's the root cause?",
      "OK. When can you send replacements?",
      "Alright. Please send the 8D report as soon as possible."
    ],
    supplier: [
      "Hello. About the NCR you raised — we checked the foundry records.",
      "We can rework those parts within one week. Is that acceptable?",
      "Understood. We'll improve the process control."
    ],
    meeting: [
      "Hi! How's everything going with the API audit preparation?",
      "Sounds good. Any risks we should flag before the client visit?",
      "Let's assign action items before we wrap up."
    ],
    free: [
      "Nice to chat with you! How is your work going this week?",
      "That sounds interesting. Tell me more about it.",
      "I see. What do you usually do to improve your English?"
    ]
  };
  const list = pool[scenario] || pool.free;
  const idx = Math.abs(hash(userText || String(Date.now()))) % list.length;
  let reply = list[idx];
  if (correction) {
    reply +=
      "\n\n---CORRECTION---\n(演示模式) 你的表达基本清楚。建议多用被动语态和行业术语，例如把 \"we test the valve\" 改为 \"the valve is hydrostatically tested per API 598\"。";
  }
  return reply;
}
function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; } return h; }

/* ---------- 健康检查 & 配置 ---------- */
app.get('/api/health', (req, res) => res.json({ ok: true, model: MODEL, deepseek: HAS_KEY }));
app.get('/api/config', (req, res) => res.json({ deepseek: HAS_KEY, model: MODEL }));

/* ---------- 流式对话 ---------- */
app.post('/api/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Accel-Buffering', 'no');

  const { scenario = 'free', correction = false } = req.body || {};
  const lastUser = (req.body.messages || []).filter(m => m.role === 'user').pop();

  if (!HAS_KEY) {
    const text = mockReply(lastUser ? lastUser.content : '', scenario, correction);
    // 模拟打字机输出
    for (const ch of text) {
      res.write(ch);
      await sleep(8);
    }
    return res.end();
  }

  try {
    const messages = buildChatMessages(req.body);
    const stream = await client.chat.completions.create({
      model: MODEL,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 600
    });
    for await (const chunk of stream) {
      const delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
      const piece = delta && delta.content;
      if (piece) res.write(piece);
    }
    res.end();
  } catch (err) {
    console.error('[chat error]', err.message);
    if (!res.headersSent) res.status(500);
    res.write(`\n\n[服务错误] ${err.message}`);
    res.end();
  }
});

/* ---------- 写作批改（非流式，返回 JSON） ---------- */
app.post('/api/correct', async (req, res) => {
  const { text = '', style = 'business email' } = req.body || {};
  if (!text.trim()) return res.status(400).json({ error: 'text is required' });

  if (!HAS_KEY) {
    return res.json({
      corrected: "(演示模式) " + text,
      feedback:
        "演示模式：配置 DEEPSEEK_API_KEY 后将返回真实批改。\n一般建议：1) 投诉回复先道歉再给行动；2) 用被动语态更正式；3) 给出明确时间点（如 within 48 hours）。",
      terms: [
        { term: 'nonconformance', zh: '不合格' },
        { term: 'corrective action', zh: '纠正措施' }
      ]
    });
  }

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 1200,
      messages: [
        {
          role: 'system',
          content:
            "You are an expert business-English writing coach for a QA manager at an oil & gas valve manufacturer. Improve the user's English text (style: " +
            style +
            "). Respond in JSON only with keys: corrected (the polished English text), feedback (brief Chinese explanation of the main corrections and tips, under 150 Chinese characters), terms (array of up to 5 key industry terms used, each {term, zh})."
        },
        { role: 'user', content: text.slice(0, 3000) }
      ]
    });
    const raw = completion.choices[0].message.content || '{}';
    const json = safeJson(raw);
    res.json({
      corrected: json.corrected || raw,
      feedback: json.feedback || '（未能解析反馈，请重试）',
      terms: Array.isArray(json.terms) ? json.terms : []
    });
  } catch (err) {
    console.error('[correct error]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- 口语评分（对比目标句 vs 识别结果） ---------- */
app.post('/api/score', async (req, res) => {
  const { target = '', recognized = '' } = req.body || {};
  if (!target.trim()) return res.status(400).json({ error: 'target is required' });

  // 本地先算一个简单相似度，保证无 Key 也有反馈
  const local = similarity(target, recognized);

  if (!HAS_KEY) {
    return res.json({
      score: Math.round(local * 100),
      advice:
        "(演示模式) 识别到：" + (recognized || '（空）') +
        "。配置 DEEPSEEK_API_KEY 后给出针对性发音/用词建议。"
    });
  }

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content:
            "You are an English speaking coach. The learner tried to say the TARGET sentence; the speech recognizer heard RECOGNIZED. Give a JSON with keys: score (0-100 integer, based on how close RECOGNIZED is to TARGET), advice (one short, specific Chinese tip on pronunciation or missing words, under 60 Chinese characters)."
        },
        { role: 'user', content: `TARGET: ${target}\nRECOGNIZED: ${recognized}` }
      ]
    });
    const json = safeJson(completion.choices[0].message.content || '{}');
    res.json({
      score: typeof json.score === 'number' ? json.score : Math.round(local * 100),
      advice: json.advice || '继续练习，注意关键词发音。'
    });
  } catch (err) {
    res.json({ score: Math.round(local * 100), advice: '（评分服务异常，已用本地相似度）' });
  }
});

/* ---------- 工具函数 ---------- */
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function safeJson(s) {
  try { return JSON.parse(s); } catch (e) {}
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (e) {} }
  return {};
}
function similarity(a, b) {
  const A = a.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const B = b.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  if (!A.length) return 0;
  const setB = new Set(B);
  const hit = A.filter(w => setB.has(w)).length;
  return hit / A.length;
}

app.listen(PORT, () => {
  console.log(`\n✅ 阀门 QA 英语学习平台已启动: http://localhost:${PORT}`);
  console.log(`   模式: ${HAS_KEY ? 'DeepSeek 已接入' : '演示模式（未配置 Key）'}\n`);
});
