/**
 * 阀门 QA 职场英语 AI 学习平台 —— 后端服务（v0.2）
 * 个人自用：免登录。
 * 两种 Key 来源（优先级：前端请求头 > 服务端 .env）：
 *   - 前端在请求头带 x-api-key / x-base-url / x-model（便于在「设置」页随时切换 DeepSeek / Kimi）
 *   - 或服务端 .env 配置 DEEPSEEK_API_KEY
 * 各模块 System Prompt 可被前端 x-prompts(JSON) 覆盖，用于「提示词」页在线编辑。
 * 无 Key 时自动降级为「演示模式」（本地 mock），前端照常可跑。
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

const ENV_KEY = process.env.DEEPSEEK_API_KEY || '';
const ENV_BASE = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const ENV_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
const ENV_HAS_KEY = ENV_KEY.trim().length > 0;

let envClient = null;
if (ENV_HAS_KEY) {
  envClient = new OpenAI({ apiKey: ENV_KEY, baseURL: ENV_BASE });
  console.log(`[模型] 服务端已配置，base=${ENV_BASE} model=${ENV_MODEL}`);
} else {
  console.log('[模型] 服务端未配置 Key，进入演示模式（可在前端「设置」填写）');
}

const clientCache = new Map();

/* 解析本次请求使用的 client / model */
function resolveClient(req) {
  const key = (req.header('x-api-key') || '').trim();
  const base = (req.header('x-base-url') || '').trim() || ENV_BASE;
  const model = (req.header('x-model') || '').trim() || ENV_MODEL;
  if (key) {
    const cacheKey = `${key}|${base}|${model}`;
    if (!clientCache.has(cacheKey)) {
      clientCache.set(cacheKey, { client: new OpenAI({ apiKey: key, baseURL: base }), model });
    }
    const c = clientCache.get(cacheKey);
    return { client: c.client, model: c.model, hasKey: true };
  }
  return { client: envClient, model: ENV_MODEL, hasKey: ENV_HAS_KEY };
}

/* 解析前端覆盖的 prompts（JSON 放在 x-prompts 头，URL 编码） */
function promptOverride(req, key) {
  try {
    const raw = req.header('x-prompts');
    if (!raw) return null;
    const obj = JSON.parse(decodeURIComponent(raw));
    return (obj && obj[key]) ? obj[key] : null;
  } catch { return null; }
}

/* ---------- 默认 System Prompt（可被前端覆盖） ---------- */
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

const PRACTICE_PROMPT =
  "You are an English tutor for a Chinese QA manager at a valve manufacturer. The user wants PRACTICE, not free chat. Each turn, give the user ONE clear practice task (e.g., translate a Chinese sentence into English, or write a professional reply to a scenario, or fill in the blank). Wait for their answer, then output '---CORRECTION---' with a short correction and a better phrasing. Keep your instruction and feedback under 120 words. If a topic is given, tailor the tasks to it.";

const WRITE_PROMPT_DEFAULT =
  "You are an expert business-English writing coach for a QA manager at an oil & gas valve manufacturer.";

const SCORE_PROMPT_DEFAULT =
  "You are an English speaking coach. The learner tried to say the TARGET sentence; the speech recognizer heard RECOGNIZED. Give a JSON with keys: score (0-100 integer, based on how close RECOGNIZED is to TARGET), advice (one short, specific Chinese tip on pronunciation or missing words, under 60 Chinese characters).";

const GEN_PROMPT_DEFAULT =
  "You are a bilingual (English/Chinese) vocabulary & quiz generator for a Chinese QA manager at a valve manufacturer. Respond in strict JSON only.";

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- 拼装对话 messages ---------- */
function buildChatMessages(body, req) {
  const { scenario = 'free', correction = false, practice = false, messages = [] } = body || {};
  let system;
  if (practice) system = promptOverride(req, 'practice') || PRACTICE_PROMPT;
  else {
    const base = promptOverride(req, 'scn_' + scenario) || SCENARIOS[scenario] || SCENARIOS.free;
    system = correction ? base + CORRECTION_SUFFIX : base;
  }
  const clean = Array.isArray(messages)
    ? messages
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-20)
        .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }))
    : [];
  return [{ role: 'system', content: system }, ...clean];
}

/* ---------- 演示模式 mock ---------- */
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
    reply += "\n\n---CORRECTION---\n(演示模式) 你的表达基本清楚。建议多用被动语态和行业术语，例如把 \"we test the valve\" 改为 \"the valve is hydrostatically tested per API 598\"。";
  }
  return reply;
}
function mockPractice(topic) {
  const t = topic ? ` about "${topic}"` : '';
  return `Here is your practice task${t}:\nTranslate this into English: "我们已经对这批阀门完成了水压试验，结果全部合格。"\n\n(After you answer, I will correct it.)\n\n---CORRECTION---\n(演示模式) 参考译文：We have completed the hydrostatic test on this batch of valves, and all passed.`;
}
function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; } return h; }

/* ---------- 健康检查 & 配置 ---------- */
app.get('/api/health', (req, res) => { const { model } = resolveClient(req); res.json({ ok: true, model }); });
app.get('/api/config', (req, res) => {
  const { hasKey, model } = resolveClient(req);
  res.json({ live: hasKey, model, serverKey: ENV_HAS_KEY });
});

/* 连接测试：用当前请求头（或服务端）的 key 做一次极简补全，验证有效性 */
app.post('/api/test', async (req, res) => {
  const { client, model, hasKey } = resolveClient(req);
  if (!hasKey) return res.json({ ok: false, mode: 'demo', msg: '未配置 API Key（演示模式）' });
  try {
    const r = await client.chat.completions.create({
      model, messages: [{ role: 'user', content: 'Reply with just the word: ok' }],
      stream: false, max_tokens: 5, temperature: 0
    });
    res.json({ ok: true, mode: 'live', model, reply: (r.choices[0].message.content || '').slice(0, 20) });
  } catch (e) {
    res.json({ ok: false, mode: 'live', error: e.message });
  }
});

/* ---------- 流式对话 ---------- */
app.post('/api/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Accel-Buffering', 'no');

  const { scenario = 'free', correction = false, practice = false } = req.body || {};
  const lastUser = (req.body.messages || []).filter(m => m.role === 'user').pop();
  const { client, hasKey } = resolveClient(req);

  if (!hasKey) {
    const text = practice ? mockPractice(req.body.topic) : mockReply(lastUser ? lastUser.content : '', scenario, correction);
    for (const ch of text) { res.write(ch); await sleep(8); }
    return res.end();
  }

  try {
    const messages = buildChatMessages(req.body, req);
    const stream = await client.chat.completions.create({
      model: resolveClient(req).model,
      messages, stream: true, temperature: 0.7, max_tokens: 600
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

/* ---------- 写作批改 ---------- */
app.post('/api/correct', async (req, res) => {
  const { text = '', style = 'business email' } = req.body || {};
  if (!text.trim()) return res.status(400).json({ error: 'text is required' });
  const { client, hasKey } = resolveClient(req);

  if (!hasKey) {
    return res.json({
      corrected: "(演示模式) " + text,
      feedback: "演示模式：配置 API Key 后将返回真实批改。\n一般建议：1) 投诉回复先道歉再给行动；2) 用被动语态更正式；3) 给出明确时间点（如 within 48 hours）。",
      terms: [{ term: 'nonconformance', zh: '不合格' }, { term: 'corrective action', zh: '纠正措施' }]
    });
  }

  try {
    const sys = (promptOverride(req, 'write') || WRITE_PROMPT_DEFAULT) +
      ` Improve the user's English text (style: ${style}). Respond in JSON only with keys: corrected (the polished English text), feedback (brief Chinese explanation of the main corrections and tips, under 150 Chinese characters), terms (array of up to 5 key industry terms used, each {term, zh}).`;
    const completion = await client.chat.completions.create({
      model: resolveClient(req).model, temperature: 0.3, max_tokens: 1200,
      messages: [{ role: 'system', content: sys }, { role: 'user', content: text.slice(0, 3000) }]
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

/* ---------- 口语评分 ---------- */
app.post('/api/score', async (req, res) => {
  const { target = '', recognized = '' } = req.body || {};
  if (!target.trim()) return res.status(400).json({ error: 'target is required' });
  const { client, hasKey } = resolveClient(req);
  const local = similarity(target, recognized);

  if (!hasKey) {
    return res.json({ score: Math.round(local * 100), advice: "(演示模式) 识别到：" + (recognized || '（空）') + "。配置 API Key 后给出针对性发音/用词建议。" });
  }
  try {
    const sys = promptOverride(req, 'score') || SCORE_PROMPT_DEFAULT;
    const completion = await client.chat.completions.create({
      model: resolveClient(req).model, temperature: 0.3, max_tokens: 400,
      messages: [{ role: 'system', content: sys }, { role: 'user', content: `TARGET: ${target}\nRECOGNIZED: ${recognized}` }]
    });
    const json = safeJson(completion.choices[0].message.content || '{}');
    res.json({ score: typeof json.score === 'number' ? json.score : Math.round(local * 100), advice: json.advice || '继续练习，注意关键词发音。' });
  } catch (err) {
    res.json({ score: Math.round(local * 100), advice: '（评分服务异常，已用本地相似度）' });
  }
});

/* ---------- AI 出题（词汇卡 / 练习题 / 对话） ---------- */
app.post('/api/gen', async (req, res) => {
  const { type = 'vocab', topic = '', count = 1 } = req.body || {};
  const { client, hasKey } = resolveClient(req);

  // 演示模式：返回占位内容
  if (!hasKey) {
    if (type === 'vocab') {
      return res.json({ items: [{ term: topic || 'sample', zh: '（演示模式）在「设置」填写 Key 后可真实生成', ex: 'Please configure an API key to generate real vocabulary cards.', cat: 'AI生成' }] });
    }
    if (type === 'quiz') {
      return res.json({ items: [{ question: `Practice (demo): Translate into English — "${topic || '我们今天完成了最终检验'}"`, answer: '(demo) We completed the final inspection today.', qtype: 'translation' }] });
    }
    return res.json({ items: [{ title: 'Demo dialogue', lines: [{ role: 'A', en: 'Hello, how can I help you?', zh: '你好，有什么可以帮您？' }, { role: 'B', en: 'I need a quote for valve parts.', zh: '我需要阀门零件的报价。' }] }] });
  }

  try {
    let sys = promptOverride(req, 'gen') || GEN_PROMPT_DEFAULT;
    let user = '';
    if (type === 'vocab') {
      sys += " Generate {count} vocabulary cards about the TOPIC for a Chinese QA/valve professional. Return JSON: {items:[{term, zh(中文释义), ex(英文例句), cat(分类)}]}. Use accurate industry English.";
      user = `TOPIC: ${topic || 'general business English'}. count=${count}`;
    } else if (type === 'quiz') {
      sys += " Generate {count} English practice tasks about the TOPIC. Return JSON: {items:[{question(给用户的练习指令/题目，英文), answer(参考答案，英文), qtype('translation'|'respond'|'fillblank'|'correct'), hint(可选中文提示)}]}.";
      user = `TOPIC: ${topic || 'workplace English'}. count=${count}`;
    } else {
      sys += " Generate {count} short English-Chinese dialogues about the TOPIC for workplace practice. Return JSON: {items:[{title, lines:[{role('A'|'B'), en, zh}]}]}.";
      user = `TOPIC: ${topic || 'business meeting'}. count=${count}`;
    }
    const completion = await client.chat.completions.create({
      model: resolveClient(req).model, temperature: 0.6, max_tokens: 1200,
      messages: [{ role: 'system', content: sys }, { role: 'user', content: user }]
    });
    const json = safeJson(completion.choices[0].message.content || '{}');
    res.json({ items: Array.isArray(json.items) ? json.items : [] });
  } catch (err) {
    console.error('[gen error]', err.message);
    res.status(500).json({ error: err.message });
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
  console.log(`   模式: ${ENV_HAS_KEY ? '服务端 Key 已接入' : '演示模式（可在前端设置填 Key）'}\n`);
});
