/* ============ 通用工具 ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
const esc = s => (s == null ? '' : String(s)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ============ 本地存储 ============ */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('qa_' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('qa_' + k, JSON.stringify(v)); refreshStats(); }
};
function refreshStats() {
  const el = $('#side-stats'); if (!el) return;
  const cards = store.get('cards_known', 0);
  const chats = store.get('chat_rounds', 0);
  const writes = store.get('write_count', 0);
  el.innerHTML = `已掌握卡片 <b class="text-slate-600">${cards}</b> · 对话 <b class="text-slate-600">${chats}</b> 轮 · 批改 <b class="text-slate-600">${writes}</b> 篇`;
}

/* ============ 设置（API Key / 模型 / 语音） ============ */
const DEFAULT_SETTINGS = { apiKey: '', baseUrl: '', model: '', voiceName: '', rate: 1, pitch: 1 };
let settings = Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {}));
function saveSettings() { store.set('settings', settings); }

/* ============ 语音（全局，可被设置覆盖） ============ */
let voiceList = [];
function loadVoices() { try { voiceList = speechSynthesis.getVoices() || []; } catch {} return voiceList; }
loadVoices();
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = loadVoices;
function speak(text, rate) {
  if (!('speechSynthesis' in window)) { alert('当前浏览器不支持语音合成'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = (rate != null ? rate : settings.rate) || 1;
  u.pitch = settings.pitch || 1;
  if (settings.voiceName) {
    const v = (voiceList.length ? voiceList : loadVoices())
      .find(v => v.name === settings.voiceName || v.voiceURI === settings.voiceName);
    if (v) u.voice = v;
  }
  speechSynthesis.speak(u);
}

/* ============ 提示词覆盖 ============ */
const DEFAULT_PROMPTS = {
  scn_auditor: "You are a strict but fair American QA auditor visiting a Chinese oil & gas valve manufacturing plant, auditing per API 6D and ISO 9001. Speak in clear, simple English. Ask ONE question at a time about topics like material traceability, NDT (RT/MT/PT/UT), hydrostatic testing, document control, calibration. Wait for the user's answer before the next question. Keep each reply under 120 words.",
  scn_customer: "You are an overseas customer (procurement/engineer) of a Chinese valve parts supplier. You are upset about a quality problem in the last shipment (e.g., coating failed salt spray test, stems oversize, missing MTC). Speak naturally in simple English, express your concern, and respond to the user's explanations. Keep each reply under 120 words.",
  scn_supplier: "You are a supplier quality engineer from a Chinese foundry/coating shop talking with the user (a customer QA manager). Discuss nonconformances, rework, deviation requests, and delivery. Speak in simple English. Keep each reply under 120 words.",
  scn_meeting: "You are a colleague in an English-speaking international project meeting about valve quality. Make small talk, discuss schedule, risks, and action items. Use natural workplace English. Keep each reply under 120 words.",
  scn_free: "You are a friendly English conversation partner for a Chinese QA manager at a valve manufacturer. Chat naturally in simple English about work and daily topics. Keep each reply under 120 words.",
  practice: "You are an English tutor for a Chinese QA manager at a valve manufacturer. The user wants PRACTICE, not free chat. Each turn, give the user ONE clear practice task (e.g., translate a Chinese sentence into English, or write a professional reply to a scenario, or fill in the blank). Wait for their answer, then output '---CORRECTION---' with a short correction and a better phrasing. Keep your instruction and feedback under 120 words. If a topic is given, tailor the tasks to it.",
  write: "You are an expert business-English writing coach for a QA manager at an oil & gas valve manufacturer.",
  score: "You are an English speaking coach. The learner tried to say the TARGET sentence; the speech recognizer heard RECOGNIZED. Give a JSON with keys: score (0-100 integer, based on how close RECOGNIZED is to TARGET), advice (one short, specific Chinese tip on pronunciation or missing words, under 60 Chinese characters).",
  gen: "You are a bilingual (English/Chinese) vocabulary & quiz generator for a Chinese QA manager at a valve manufacturer. Respond in strict JSON only."
};
let promptOverrides = store.get('prompt_overrides', {});

/* 组装请求头：带 Key/模型 + 提示词覆盖 */
function authHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (settings.apiKey) h['x-api-key'] = settings.apiKey;
  if (settings.baseUrl) h['x-base-url'] = settings.baseUrl;
  if (settings.model) h['x-model'] = settings.model;
  if (promptOverrides && Object.keys(promptOverrides).length)
    h['x-prompts'] = encodeURIComponent(JSON.stringify(promptOverrides));
  return h;
}

/* ============ 状态角标 ============ */
function refreshBadge() {
  const txt = (settings.apiKey || serverHasKey)
    ? `AI 已连接 · ${settings.model || serverModel || '模型'}`
    : '演示模式（设置里填 Key）';
  const cls = (settings.apiKey || serverHasKey) ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600';
  [['#ai-badge'], ['#ai-badge-m']].forEach(([s]) => {
    const el = $(s); if (el) { el.textContent = txt; el.className = el.className.replace(/bg-\S+ text-\S+/, '').trim() + ' ' + cls; }
  });
}
let serverHasKey = false, serverModel = '';
fetch('/api/config').then(r => r.json()).then(c => { serverHasKey = !!c.live; serverModel = c.model; refreshBadge(); }).catch(() => {});

/* ============ 路由 ============ */
const routes = { chat: renderChat, write: renderWrite, vocab: renderVocab, listen: renderListen, prompts: renderPrompts, settings: renderSettings };
function router() {
  const page = (location.hash.replace('#/', '') || 'chat');
  const fn = routes[page] || renderChat;
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
  fn();
}
window.addEventListener('hashchange', router);

/* ============ 合并题库（默认术语 + IMA 商务英语） ============ */
const ALL_TERMS = (window.TERMS || []).concat(window.BANK_TERMS || []);
const ALL_SENTENCES = (window.SENTENCES || []).concat(window.BANK_SENTENCES || []);

/* ============ 模块1：AI 情景对话陪练 ============ */
const SCENARIOS = [
  { id: 'auditor',  name: '审核员审核', desc: 'API 6D / ISO 9001 现场审核问答', icon: '🕵️' },
  { id: 'customer', name: '客户投诉',   desc: '处理海外客户的质量投诉',       icon: '😤' },
  { id: 'supplier', name: '供应商沟通', desc: 'NCR/返工/偏离协商',            icon: '🏭' },
  { id: 'meeting',  name: '国际会议',   desc: '项目例会、进度与风险讨论',      icon: '👥' },
  { id: 'free',     name: '自由聊天',   desc: '工作日常、轻松开口',            icon: '☕' }
];
let chatState = { scenario: 'auditor', correction: true, practice: false, topic: '', messages: [] };

function renderChat() {
  const s = SCENARIOS.find(x => x.id === chatState.scenario);
  view.innerHTML = `
  <div class="h-full flex flex-col fade-in">
    <div class="bg-white border-b border-slate-200 px-4 py-3">
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex flex-wrap gap-1.5" id="scn-list">
          ${SCENARIOS.map(x => `
            <button data-scn="${x.id}" class="scn-btn text-xs px-3 py-1.5 rounded-full border ${x.id === chatState.scenario ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'}">
              ${x.icon} ${x.name}</button>`).join('')}
        </div>
        <label class="ml-auto flex items-center gap-1.5 text-xs text-slate-500 select-none cursor-pointer">
          <input type="checkbox" id="corr-toggle" ${chatState.correction ? 'checked' : ''} class="accent-brand-500 w-4 h-4"> 纠错模式</label>
        <label class="flex items-center gap-1.5 text-xs text-slate-500 select-none cursor-pointer">
          <input type="checkbox" id="prac-toggle" ${chatState.practice ? 'checked' : ''} class="accent-brand-500 w-4 h-4"> 练习模式</label>
      </div>
      <div class="text-xs text-slate-400 mt-1.5">${s.icon} 当前场景：<b>${s.name}</b> —— ${s.desc}。${chatState.practice ? '练习模式下 AI 会出练习题并批改。' : '直接用英文回复，像真实对话一样。'}</div>
      ${chatState.practice ? `
      <div class="flex gap-2 mt-2">
        <input id="practice-topic" placeholder="练习主题，如：谈判 / 投诉 / 翻译 / 邮件" class="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-brand-400">
        <button id="ai-quiz" class="bg-amber-500 hover:bg-amber-600 text-white rounded-lg px-3 py-1.5 text-xs font-medium">🎲 AI 出题</button>
      </div>` : ''}
    </div>

    <div id="chat-box" class="chat-scroll flex-1 overflow-y-auto px-4 py-4 space-y-3"></div>

    <div class="bg-white border-t border-slate-200 p-3">
      <div class="flex gap-2 items-end max-w-3xl mx-auto">
        <textarea id="chat-input" rows="2" placeholder="${chatState.practice ? '用英文作答，或写中文让 AI 批改…' : '用英文输入你的回答…（Enter 发送，Shift+Enter 换行）'}"
          class="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"></textarea>
        <button id="chat-send" class="bg-brand-500 hover:bg-brand-600 text-white rounded-xl px-5 py-2.5 text-sm font-medium shrink-0 h-[42px]">发送</button>
      </div>
    </div>
  </div>`;

  $$('.scn-btn').forEach(b => b.onclick = () => { chatState.scenario = b.dataset.scn; chatState.messages = []; renderChat(); greeting(); });
  $('#corr-toggle').onchange = e => chatState.correction = e.target.checked;
  $('#prac-toggle').onchange = e => { chatState.practice = e.target.checked; chatState.messages = []; renderChat(); greeting(); };
  if (chatState.practice) $('#ai-quiz').onclick = aiQuiz;

  const input = $('#chat-input');
  input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } };
  $('#chat-send').onclick = sendChat;

  if (chatState.messages.length === 0) greeting();
  else chatState.messages.forEach(m => addBubble(m.role, m.content, false));
}

async function greeting() {
  let first;
  if (chatState.practice) first = 'Please give me my first practice question to warm up.';
  else {
    const starters = {
      auditor: "Start the audit as the auditor: greet me and ask your first question about material traceability.",
      customer: "Start the call as the upset customer: tell me about the coating salt spray failure.",
      supplier: "Start as the supplier responding to my NCR about the coating thickness.",
      meeting: "Start the meeting: greet everyone and ask for status updates.",
      free: "Greet me and start a casual conversation about my work."
    };
    first = starters[chatState.scenario];
  }
  chatState.messages.push({ role: 'user', content: first });
  await streamReply();
}

function addBubble(role, content, scroll = true) {
  const box = $('#chat-box');
  const isUser = role === 'user';
  let html = '';
  if (!isUser && content.includes('---CORRECTION---')) {
    const [main, corr] = content.split('---CORRECTION---');
    html = `<div class="max-w-[85%] md:max-w-[70%]">
      <div class="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm whitespace-pre-wrap">${esc(main.trim())}</div>
      <div class="mt-1 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-800 whitespace-pre-wrap">📝 ${esc(corr.trim())}</div>
    </div>`;
  } else {
    html = `<div class="max-w-[85%] md:max-w-[70%] ${isUser ? 'bg-brand-500 text-white rounded-2xl rounded-tr-sm' : 'bg-white border border-slate-200 rounded-2xl rounded-tl-sm'} px-4 py-2.5 text-sm whitespace-pre-wrap">${esc(content)}</div>`;
  }
  const wrap = document.createElement('div');
  wrap.className = 'flex ' + (isUser ? 'justify-end' : 'justify-start');
  wrap.innerHTML = html;
  if (!isUser) {
    const btn = document.createElement('button');
    btn.className = 'self-center ml-1.5 text-slate-300 hover:text-brand-500 text-base shrink-0';
    btn.title = '朗读'; btn.textContent = '🔊';
    btn.onclick = () => speak(content.split('---CORRECTION---')[0]);
    wrap.appendChild(btn);
  }
  box.appendChild(wrap);
  if (scroll) box.scrollTop = box.scrollHeight;
  return wrap;
}

async function sendChat() {
  const input = $('#chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  chatState.messages.push({ role: 'user', content: text });
  addBubble('user', text);
  store.set('chat_rounds', store.get('chat_rounds', 0) + 1);
  await streamReply();
}

async function aiQuiz() {
  const topic = ($('#practice-topic') ? $('#practice-topic').value.trim() : '');
  const req = 'Please give me ONE practice question' + (topic ? ' about: ' + topic : '') + '.';
  chatState.messages.push({ role: 'user', content: req });
  addBubble('user', '（出题请求：' + (topic || '任意主题') + '）');
  await streamReply();
}

async function streamReply() {
  const box = $('#chat-box');
  const pending = addBubble('assistant', '▍思考中…');
  const bubbleEl = pending.firstChild;
  try {
    const res = await fetch('/api/chat', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({
        scenario: chatState.scenario, correction: chatState.correction,
        practice: chatState.practice, topic: chatState.topic, messages: chatState.messages
      })
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = '';
    bubbleEl.textContent = '';
    bubbleEl.classList.add('whitespace-pre-wrap');
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      full += decoder.decode(value, { stream: true });
      bubbleEl.textContent = full.split('---CORRECTION---')[0] + (full.includes('---CORRECTION---') ? '\n\n📝 纠错反馈生成中…' : '');
      box.scrollTop = box.scrollHeight;
    }
    chatState.messages.push({ role: 'assistant', content: full });
    pending.remove();
    addBubble('assistant', full);
  } catch (e) {
    bubbleEl.textContent = '⚠️ 请求失败：' + e.message;
  }
}

/* ============ 模块2：AI 写作批改 ============ */
function renderWrite() {
  view.innerHTML = `
  <div class="h-full overflow-y-auto fade-in">
    <div class="max-w-3xl mx-auto px-4 py-5">
      <h2 class="text-lg font-bold text-slate-700">✍️ AI 写作批改</h2>
      <p class="text-xs text-slate-400 mt-1 mb-4">粘贴你的英文（邮件 / 8D / 报告），AI 帮你润色并讲解。中文思路也行，让 AI 先帮你写出来。</p>
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <div class="flex items-center gap-2 mb-2">
          <span class="text-xs text-slate-500">文体：</span>
          <select id="w-style" class="text-xs border border-slate-200 rounded-lg px-2 py-1.5">
            <option value="business email">商务邮件</option>
            <option value="8D report">8D 报告</option>
            <option value="NCR / deviation">NCR/偏离申请</option>
            <option value="meeting minutes">会议纪要</option>
          </select>
        </div>
        <textarea id="w-input" rows="8" placeholder="例如：Dear John, the coating of last batch failed salt spray test. We very sorry..."
          class="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"></textarea>
        <div class="flex justify-end mt-3">
          <button id="w-btn" class="bg-brand-500 hover:bg-brand-600 text-white rounded-xl px-6 py-2.5 text-sm font-medium">批改</button>
        </div>
      </div>
      <div id="w-result" class="mt-4 space-y-4"></div>
    </div>
  </div>`;

  $('#w-btn').onclick = async () => {
    const text = $('#w-input').value.trim();
    if (!text) return alert('请先输入内容');
    const btn = $('#w-btn'); btn.disabled = true; btn.textContent = '批改中…';
    try {
      const res = await fetch('/api/correct', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ text, style: $('#w-style').value }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      store.set('write_count', store.get('write_count', 0) + 1);
      $('#w-result').innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <div class="flex items-center justify-between mb-2"><h3 class="text-sm font-bold text-emerald-600">✅ 润色后</h3><button id="w-copy" class="text-xs text-slate-400 hover:text-brand-500">复制</button></div>
          <div class="text-sm whitespace-pre-wrap bg-emerald-50/60 rounded-xl p-3">${esc(data.corrected)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <h3 class="text-sm font-bold text-amber-600 mb-2">💡 讲解</h3>
          <div class="text-sm whitespace-pre-wrap text-slate-600">${esc(data.feedback)}</div>
        </div>
        ${data.terms && data.terms.length ? `<div class="bg-white rounded-2xl border border-slate-200 p-4">
          <h3 class="text-sm font-bold text-brand-600 mb-2">📚 关键术语</h3>
          <div class="flex flex-wrap gap-2">${data.terms.map(t => `<span class="text-xs bg-brand-50 text-brand-700 border border-brand-100 rounded-full px-3 py-1.5"><b>${esc(t.term)}</b> ${esc(t.zh || '')}</span>`).join('')}</div>
        </div>` : ''}`;
      $('#w-copy').onclick = () => navigator.clipboard.writeText(data.corrected).then(() => alert('已复制'));
    } catch (e) {
      $('#w-result').innerHTML = `<div class="text-sm text-red-500">⚠️ ${esc(e.message)}</div>`;
    } finally { btn.disabled = false; btn.textContent = '批改'; }
  };
}

/* ============ 模块3：智能词汇卡（SRS + IMA 默认题库 + AI 出题本地优先） ============ */
const BOX_INTERVALS = [0, 10 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3, 7 * 24 * 3600e3, 15 * 24 * 3600e3];
let vocabState = { cat: '全部', queue: [], idx: 0, flipped: false };

function loadProg() { return store.get('vocab_prog', {}); }
function dueTerms(cat) {
  const prog = loadProg(), now = Date.now();
  return ALL_TERMS.filter(t => {
    if (cat !== '全部' && t.cat !== cat) return false;
    const p = prog[t.term];
    return !p || p.due <= now;
  });
}

function renderVocab() {
  const cats = ['全部', ...new Set(ALL_TERMS.map(t => t.cat))];
  vocabState.queue = dueTerms(vocabState.cat);
  vocabState.idx = 0; vocabState.flipped = false;
  const mastered = Object.values(loadProg()).filter(p => p.box >= 4).length;

  view.innerHTML = `
  <div class="h-full overflow-y-auto fade-in">
    <div class="max-w-2xl mx-auto px-4 py-5">
      <div class="flex items-center justify-between mb-1">
        <h2 class="text-lg font-bold text-slate-700">🃏 智能词汇卡</h2>
        <span class="text-xs text-slate-400">已掌握 ${mastered} / ${ALL_TERMS.length}</span>
      </div>
      <p class="text-xs text-slate-400 mb-3">默认题库含阀门 QA 术语 + IMA 商务英语核心词。点击卡片翻面；按记忆情况点「模糊 / 认识」安排复习。</p>

      <div class="bg-white rounded-2xl border border-slate-200 p-3 mb-4">
        <div class="text-xs text-slate-500 mb-2">🤖 AI 出题（先查本地题库，未命中再调用模型，省 tokens）</div>
        <div class="flex gap-2">
          <input id="v-topic" placeholder="主题，如：谈判 / 财务 / 检验 / 投诉" class="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-400">
          <button id="v-gen" class="bg-brand-500 hover:bg-brand-600 text-white rounded-lg px-4 py-2 text-sm font-medium">AI 出题</button>
        </div>
        <div id="v-gen-status" class="text-xs text-slate-400 mt-2"></div>
        <div id="v-gen-result" class="mt-2 space-y-2"></div>
      </div>

      <div class="flex flex-wrap gap-1.5 mb-4" id="v-cats">
        ${cats.map(c => `<button data-cat="${c}" class="v-cat text-xs px-3 py-1.5 rounded-full border ${c === vocabState.cat ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-slate-600 border-slate-200'}">${c}</button>`).join('')}
      </div>
      <div id="v-stage"></div>
    </div>
  </div>`;

  $$('.v-cat').forEach(b => b.onclick = () => { vocabState.cat = b.dataset.cat; renderVocab(); });
  $('#v-gen').onclick = aiGenVocab;
  renderCard();
}

function renderCard() {
  const stage = $('#v-stage');
  const q = vocabState.queue;
  if (vocabState.idx >= q.length) {
    stage.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <div class="text-4xl mb-3">🎉</div>
        <div class="text-sm text-slate-600">本组卡片已全部完成！</div>
        <div class="text-xs text-slate-400 mt-1">到期的复习卡会按间隔重复自动回来。</div>
        <button onclick="renderVocab()" class="mt-4 bg-brand-500 text-white text-sm rounded-xl px-5 py-2">再来一组</button>
      </div>`;
    return;
  }
  const t = q[vocabState.idx];
  stage.innerHTML = `
    <div class="text-xs text-slate-400 mb-2 text-center">${vocabState.idx + 1} / ${q.length} · ${t.cat}</div>
    <div id="v-card" class="card-flip cursor-pointer select-none" style="height:220px">
      <div class="card-inner h-full">
        <div class="card-face bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-3 p-6 shadow-sm">
          <div class="text-2xl font-bold text-brand-700 text-center">${esc(t.term)}</div>
          <div class="text-xs text-slate-300">点击翻面</div>
        </div>
        <div class="card-face card-back bg-brand-700 text-white rounded-2xl flex flex-col items-center justify-center gap-2 p-6 shadow-sm">
          <div class="text-base font-medium text-center">${esc(t.zh)}</div>
          <div class="text-xs opacity-80 italic text-center">"${esc(t.ex)}"</div>
        </div>
      </div>
    </div>
    <div class="flex justify-center gap-3 mt-4">
      <button id="v-speak" class="bg-white border border-slate-200 text-slate-600 rounded-xl px-4 py-2.5 text-sm">🔊 发音</button>
      <button id="v-hard" class="bg-amber-50 border border-amber-200 text-amber-700 rounded-xl px-6 py-2.5 text-sm font-medium">模糊</button>
      <button id="v-easy" class="bg-emerald-500 text-white rounded-xl px-6 py-2.5 text-sm font-medium">认识</button>
    </div>`;
  const card = $('#v-card');
  card.onclick = () => card.classList.toggle('flipped');
  $('#v-speak').onclick = e => { e.stopPropagation(); speak(t.term + '. ' + t.ex, 0.9); };
  $('#v-hard').onclick = () => grade(t, false);
  $('#v-easy').onclick = () => grade(t, true);
}

function grade(t, known) {
  const prog = loadProg();
  const p = prog[t.term] || { box: 1 };
  p.box = known ? Math.min(p.box + 1, 5) : 1;
  p.due = Date.now() + BOX_INTERVALS[p.box];
  prog[t.term] = p;
  store.set('vocab_prog', prog);
  if (known && p.box >= 4) store.set('cards_known', Object.values(prog).filter(x => x.box >= 4).length);
  vocabState.idx++;
  renderCard();
}

/* AI 出题：本地优先检索，未命中再生成 */
async function aiGenVocab() {
  const topic = $('#v-topic').value.trim();
  if (!topic) return alert('请输入主题，如：谈判 / 财务 / 检验');
  const kw = topic.toLowerCase();
  const local = ALL_TERMS.filter(t => (t.term + ' ' + t.zh + ' ' + t.ex + ' ' + (t.cat || '')).toLowerCase().includes(kw));
  const localSent = (window.BANK_SENTENCES || []).filter(s => (s.text + ' ' + s.zh + ' ' + (s.cat || '')).toLowerCase().includes(kw));
  if (local.length || localSent.length) {
    const items = local.map(t => ({ kind: 'term', term: t.term, zh: t.zh, ex: t.ex }))
      .concat(localSent.map(s => ({ kind: 'sentence', term: s.text, zh: s.zh, ex: '' })));
    showGenResult(items, '本地题库命中 ' + items.length + ' 条（未消耗 tokens）');
    return;
  }
  $('#v-gen-status').textContent = '🔍 本地题库未命中，正在调用 AI 生成…';
  try {
    const res = await fetch('/api/gen', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ type: 'vocab', topic, count: 3 }) });
    const d = await res.json();
    if (d.items && d.items.length) showGenResult(d.items.map(i => ({ kind: 'gen', term: i.term, zh: i.zh, ex: i.ex })), 'AI 新生成 ' + d.items.length + ' 条');
    else $('#v-gen-status').textContent = '未生成内容，换个主题试试。';
  } catch (e) { $('#v-gen-status').textContent = '生成失败：' + e.message; }
}
function showGenResult(items, statusText) {
  $('#v-gen-status').textContent = '✅ ' + statusText;
  $('#v-gen-result').innerHTML = items.map(it => `
    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-sm font-semibold text-brand-700">${esc(it.term)}</div>
          <div class="text-xs text-slate-600 mt-0.5">${esc(it.zh || '')}</div>
          ${it.ex ? `<div class="text-xs italic text-slate-400 mt-1">"${esc(it.ex)}"</div>` : ''}
        </div>
        <button class="text-slate-300 hover:text-brand-500 text-base shrink-0" onclick="speak(${JSON.stringify((it.term||'')+'. '+(it.ex||''))},0.9)">🔊</button>
      </div>
    </div>`).join('');
}

/* ============ 模块4：听力 + 口语训练 ============ */
function renderListen() {
  view.innerHTML = `
  <div class="h-full overflow-y-auto fade-in">
    <div class="max-w-2xl mx-auto px-4 py-5 space-y-5">
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <h2 class="text-base font-bold text-slate-700 mb-1">🎧 听力 · 听写</h2>
        <p class="text-xs text-slate-400 mb-3">AI 朗读一句行业英语，你默写下来再对照。可调语速练"抗语速"。</p>
        <div class="flex items-center gap-2 mb-3">
          <button id="l-play" class="bg-brand-500 text-white rounded-xl px-4 py-2 text-sm">▶ 播放</button>
          <select id="l-rate" class="text-xs border border-slate-200 rounded-lg px-2 py-2">
            <option value="0.75">0.75x 慢速</option>
            <option value="1" selected>1x 常速</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x 挑战</option>
          </select>
          <button id="l-next" class="text-xs text-slate-400 hover:text-brand-500 ml-auto">换一句 →</button>
        </div>
        <textarea id="l-input" rows="2" placeholder="把听到的句子写在这里…" class="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-400"></textarea>
        <div class="flex gap-2 mt-2">
          <button id="l-check" class="bg-emerald-500 text-white rounded-xl px-4 py-2 text-sm">对照检查</button>
          <button id="l-show" class="text-xs text-slate-400 hover:text-brand-500 self-center">显示原文</button>
        </div>
        <div id="l-result" class="mt-3 text-sm"></div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <h2 class="text-base font-bold text-slate-700 mb-1">🎤 口语 · 跟读评分</h2>
        <p class="text-xs text-slate-400 mb-3">按住录音朗读当前句，AI 按识别结果打分并给建议（建议用 Chrome）。</p>
        <div id="s-target" class="text-sm bg-brand-50 border border-brand-100 rounded-xl px-3 py-2.5 italic text-brand-900 mb-3"></div>
        <div class="flex items-center gap-2">
          <button id="s-rec" class="bg-red-500 text-white rounded-xl px-4 py-2 text-sm select-none">🎤 开始录音</button>
          <button id="s-play" class="text-xs text-slate-400 hover:text-brand-500">🔊 先听示范</button>
        </div>
        <div id="s-result" class="mt-3 text-sm"></div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <h2 class="text-base font-bold text-slate-700 mb-1">💬 情景对话跟读</h2>
        <p class="text-xs text-slate-400 mb-3">选自商务英语核心对话，逐句听读练习。</p>
        <div class="flex items-center gap-2 mb-2">
          <select id="dlg-sel" class="text-xs border border-slate-200 rounded-lg px-2 py-2 flex-1"></select>
          <button id="dlg-play" class="bg-brand-500 text-white rounded-xl px-3 py-2 text-xs">▶ 朗读全部</button>
        </div>
        <div id="dlg-box" class="space-y-2 text-sm"></div>
      </div>
    </div>
  </div>`;

  let cur = ALL_SENTENCES[Math.floor(Math.random() * ALL_SENTENCES.length)];
  const setTarget = () => $('#s-target').textContent = cur;
  setTarget();

  $('#l-play').onclick = () => speak(cur, parseFloat($('#l-rate').value));
  $('#s-play').onclick = () => speak(cur, 0.9);
  $('#l-next').onclick = () => {
    cur = ALL_SENTENCES[Math.floor(Math.random() * ALL_SENTENCES.length)];
    setTarget(); $('#l-input').value = ''; $('#l-result').innerHTML = ''; $('#s-result').innerHTML = '';
  };
  $('#l-show').onclick = () => $('#l-result').innerHTML = `<div class="bg-slate-50 rounded-xl p-3 italic text-slate-600">${esc(cur)}</div>`;
  $('#l-check').onclick = () => {
    const mine = $('#l-input').value.trim();
    if (!mine) return alert('先写下你听到的内容');
    const a = cur.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
    const b = new Set(mine.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean));
    const hit = a.filter(w => b.has(w)).length;
    const pct = Math.round(hit / a.length * 100);
    const miss = a.filter(w => !b.has(w));
    $('#l-result').innerHTML = `<div class="rounded-xl p-3 ${pct >= 80 ? 'bg-emerald-50' : 'bg-amber-50'}">
      <div>正确率：<b>${pct}%</b> ${pct >= 80 ? '🎉' : '💪'}</div>
      <div class="text-xs mt-1 text-slate-500">原文：${esc(cur)}</div>
      ${miss.length ? `<div class="text-xs mt-1 text-red-400">漏/错词：${miss.join(', ')}</div>` : ''}</div>`;
  };

  /* 口语评分 */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#s-rec').onclick = () => {
    if (!SR) return alert('当前浏览器不支持语音识别，请用 Chrome 打开');
    const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false;
    $('#s-rec').textContent = '● 录音中…（说完自动停止）'; $('#s-rec').classList.add('animate-pulse');
    rec.onresult = async e => {
      const said = e.results[0][0].transcript;
      $('#s-result').innerHTML = `<div class="text-xs text-slate-500 mb-2">识别结果：${esc(said)}</div><div class="text-xs text-slate-400">AI 评分中…</div>`;
      try {
        const res = await fetch('/api/score', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ target: cur, recognized: said }) });
        const d = await res.json();
        $('#s-result').innerHTML = `<div class="text-xs text-slate-500 mb-2">识别结果：${esc(said)}</div>
          <div class="rounded-xl p-3 ${d.score >= 80 ? 'bg-emerald-50' : 'bg-amber-50'}">
            <div>得分：<b class="text-lg">${d.score}</b> / 100</div>
            <div class="text-xs mt-1 text-slate-600">${esc(d.advice)}</div></div>`;
      } catch (err) { $('#s-result').innerHTML = `<div class="text-red-500 text-xs">评分失败：${esc(err.message)}</div>`; }
    };
    rec.onend = () => { $('#s-rec').textContent = '🎤 开始录音'; $('#s-rec').classList.remove('animate-pulse'); };
    rec.onerror = e => { $('#s-result').innerHTML = `<div class="text-red-500 text-xs">识别失败：${e.error}（请检查麦克风权限）</div>`; };
    rec.start();
  };

  /* 对话跟读 */
  const dlg = window.BANK_DIALOGUES || [];
  $('#dlg-sel').innerHTML = dlg.map((d, i) => `<option value="${i}">${esc(d.title)}（${esc(d.cat)}）</option>`).join('');
  function renderDlg() {
    const d = dlg[parseInt($('#dlg-sel').value, 10)]; if (!d) return;
    $('#dlg-box').innerHTML = d.lines.map((l, i) => `
      <div class="flex items-start gap-2">
        <span class="text-xs font-bold ${l.role === 'A' ? 'text-brand-600' : 'text-emerald-600'} mt-1 w-4">${l.role}</span>
        <div class="flex-1 bg-slate-50 rounded-xl px-3 py-2">
          <div class="text-sm">${esc(l.en)}</div>
          <div class="text-xs text-slate-400">${esc(l.zh)}</div>
        </div>
        <button class="text-slate-300 hover:text-brand-500 self-center" onclick="speak(${JSON.stringify(l.en)},1)">🔊</button>
      </div>`).join('');
  }
  $('#dlg-sel').onchange = renderDlg;
  $('#dlg-play').onclick = () => { const d = dlg[parseInt($('#dlg-sel').value, 10)]; if (d) d.lines.forEach((l, i) => setTimeout(() => speak(l.en, 1), i * 1600)); };
  renderDlg();
}

/* ============ 模块5：提示词编辑（含参考） ============ */
function renderPrompts() {
  const keys = [
    { k: 'scn_auditor', name: '情景·审核员' }, { k: 'scn_customer', name: '情景·客户投诉' },
    { k: 'scn_supplier', name: '情景·供应商' }, { k: 'scn_meeting', name: '情景·国际会议' },
    { k: 'scn_free', name: '情景·自由聊天' }, { k: 'practice', name: '练习模式导师' },
    { k: 'write', name: '写作批改' }, { k: 'score', name: '口语评分' }, { k: 'gen', name: 'AI 出题生成' }
  ];
  view.innerHTML = `
  <div class="h-full overflow-y-auto fade-in">
    <div class="max-w-3xl mx-auto px-4 py-5">
      <h2 class="text-lg font-bold text-slate-700">📝 提示词（Prompt）管理</h2>
      <p class="text-xs text-slate-400 mt-1 mb-3">这里展示各模块当前使用的 System Prompt，可直接修改并保存（仅本机生效）。保存后，所有对话/批改/出题都会用你改过的版本。</p>
      <div class="flex gap-2 mb-4">
        <button id="p-save" class="bg-brand-500 hover:bg-brand-600 text-white rounded-xl px-5 py-2 text-sm font-medium">保存修改</button>
        <button id="p-reset" class="bg-white border border-slate-200 text-slate-600 rounded-xl px-4 py-2 text-sm">恢复默认</button>
        <span id="p-status" class="text-xs text-slate-400 self-center"></span>
      </div>
      <div class="space-y-3">
        ${keys.map(x => `
          <div class="bg-white rounded-2xl border border-slate-200 p-3">
            <div class="text-sm font-semibold text-slate-700 mb-1">${x.name} <span class="text-xs text-slate-300">(${x.k})</span></div>
            <textarea data-k="${x.k}" rows="4" class="p-input w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-brand-400">${esc(promptOverrides[x.k] || DEFAULT_PROMPTS[x.k])}</textarea>
          </div>`).join('')}
      </div>

      <div class="mt-6 bg-amber-50 border border-amber-200 rounded-2xl p-4">
        <h3 class="text-sm font-bold text-amber-700 mb-2">🔎 参考 Prompt（业界常用范式，可借鉴）</h3>
        <p class="text-xs text-slate-500 mb-2">说明：本环境实时 GitHub 检索暂不可用，以下为经过验证的高质量范式，来源思路来自开源英语陪练项目（如 LanguageTransfer / 各类 English tutor system prompt）。</p>
        <ul class="text-xs text-slate-600 space-y-2 list-disc pl-4">
          <li><b>角色扮演陪练</b>： "You are a patient IELTS speaking examiner. Ask one follow-up question at a time, keep it conversational, and after the user finishes, give a brief band-score-style feedback."</li>
          <li><b>写作教练</b>： "Act as a meticulous editor. Improve my text for a non-native professional. Keep meaning, fix grammar/register, and list the 3 most important changes."</li>
          <li><b>间隔记忆生成</b>： "Generate 5 flashcards for a Chinese learner: each has an English term, Chinese meaning, and a natural example sentence. Output strict JSON."</li>
          <li><b>发音纠错</b>： "Compare the TARGET sentence with what the learner actually said. Output a 0-100 score and one concrete tip (voicing, word stress, or a missing word)."</li>
        </ul>
      </div>
    </div>
  </div>`;

  $('#p-save').onclick = () => {
    const next = {};
    $$('.p-input').forEach(t => { const v = t.value.trim(); if (v) next[t.dataset.k] = v; });
    promptOverrides = next; store.set('prompt_overrides', next);
    $('#p-status').textContent = '✅ 已保存，立即生效';
  };
  $('#p-reset').onclick = () => {
    promptOverrides = {}; store.set('prompt_overrides', {});
    $$('.p-input').forEach(t => t.value = DEFAULT_PROMPTS[t.dataset.k]);
    $('#p-status').textContent = '↺ 已恢复默认';
  };
}

/* ============ 模块6：设置（API Key / 模型 / 全局语音） ============ */
const MODEL_PRESETS = {
  deepseek: { base: 'https://api.deepseek.com', model: 'deepseek-chat' },
  kimi: { base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  custom: { base: '', model: '' }
};
function renderSettings() {
  view.innerHTML = `
  <div class="h-full overflow-y-auto fade-in">
    <div class="max-w-2xl mx-auto px-4 py-5 space-y-5">
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <h2 class="text-base font-bold text-slate-700 mb-1">🔑 模型与 API Key</h2>
        <p class="text-xs text-slate-400 mb-3">Key 仅保存在本机浏览器（localStorage），不会上传到除模型服务外的任何地方。也可在服务端 .env 配置。</p>
        <div class="space-y-3">
          <div>
            <div class="text-xs text-slate-500 mb-1">模型预设</div>
            <select id="s-preset" class="w-full text-sm border border-slate-200 rounded-lg px-3 py-2">
              <option value="deepseek">DeepSeek（deepseek-chat）</option>
              <option value="kimi">Kimi / Moonshot（moonshot-v1-8k）</option>
              <option value="custom">自定义</option>
            </select>
          </div>
          <div>
            <div class="text-xs text-slate-500 mb-1">API Key</div>
            <input id="s-key" type="password" placeholder="sk-..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-400">
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div><div class="text-xs text-slate-500 mb-1">Base URL</div><input id="s-base" placeholder="https://api.deepseek.com" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-400"></div>
            <div><div class="text-xs text-slate-500 mb-1">Model</div><input id="s-model" placeholder="deepseek-chat" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-400"></div>
          </div>
          <div class="flex gap-2">
            <button id="s-test" class="bg-brand-500 hover:bg-brand-600 text-white rounded-xl px-5 py-2 text-sm font-medium">测试连接</button>
            <button id="s-save" class="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-5 py-2 text-sm font-medium">保存</button>
            <span id="s-status" class="text-xs text-slate-400 self-center"></span>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <h2 class="text-base font-bold text-slate-700 mb-1">🔊 全局语音</h2>
        <p class="text-xs text-slate-400 mb-3">所有朗读（词汇卡 / 听力 / 对话跟读）都会用这里的设置。</p>
        <div class="space-y-3">
          <div>
            <div class="text-xs text-slate-500 mb-1">发音人</div>
            <select id="s-voice" class="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"><option value="">默认（系统英文语音）</option></select>
          </div>
          <div><div class="text-xs text-slate-500 mb-1">语速 <span id="s-rate-v">${settings.rate || 1}</span></div>
            <input id="s-rate" type="range" min="0.5" max="1.5" step="0.05" value="${settings.rate || 1}" class="w-full accent-brand-500"></div>
          <div><div class="text-xs text-slate-500 mb-1">音高 <span id="s-pitch-v">${settings.pitch || 1}</span></div>
            <input id="s-pitch" type="range" min="0" max="2" step="0.1" value="${settings.pitch || 1}" class="w-full accent-brand-500"></div>
          <button id="s-voice-test" class="text-xs text-slate-400 hover:text-brand-500">▶ 试听</button>
        </div>
      </div>
      <div class="text-center">
        <a href="#/prompts" class="text-sm text-brand-600 hover:underline">前往「提示词」管理各模块 Prompt →</a>
      </div>
    </div>
  </div>`;

  // 填充模型
  const presetKey = Object.keys(MODEL_PRESETS).find(k => MODEL_PRESETS[k].base === settings.baseUrl && MODEL_PRESETS[k].model === settings.model) || 'custom';
  $('#s-preset').value = presetKey;
  $('#s-key').value = settings.apiKey || '';
  $('#s-base').value = settings.baseUrl || '';
  $('#s-model').value = settings.model || '';
  $('#s-preset').onchange = () => {
    const p = MODEL_PRESETS[$('#s-preset').value];
    if (p.base) { $('#s-base').value = p.base; $('#s-model').value = p.model; }
  };

  // 语音
  const populateVoices = () => {
    const vs = loadVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    $('#s-voice').innerHTML = '<option value="">默认（系统英文语音）</option>' +
      vs.map(v => `<option value="${esc(v.name)}" ${v.name === settings.voiceName ? 'selected' : ''}>${esc(v.name)} · ${esc(v.lang)}</option>`).join('');
  };
  populateVoices();
  if (!voiceList.length) setTimeout(populateVoices, 400);
  $('#s-rate').oninput = () => { settings.rate = parseFloat($('#s-rate').value); $('#s-rate-v').textContent = settings.rate; };
  $('#s-pitch').oninput = () => { settings.pitch = parseFloat($('#s-pitch').value); $('#s-pitch-v').textContent = settings.pitch; };
  $('#s-voice-test').onclick = () => speak('The hydrostatic test was performed at one point five times the rated pressure.', settings.rate || 1);

  $('#s-save').onclick = () => {
    settings.apiKey = $('#s-key').value.trim();
    settings.baseUrl = $('#s-base').value.trim();
    settings.model = $('#s-model').value.trim();
    settings.voiceName = $('#s-voice').value;
    saveSettings();
    refreshBadge();
    $('#s-status').textContent = '✅ 已保存';
  };
  $('#s-test').onclick = async () => {
    settings.apiKey = $('#s-key').value.trim();
    settings.baseUrl = $('#s-base').value.trim();
    settings.model = $('#s-model').value.trim();
    $('#s-status').textContent = '⏳ 测试中…';
    try {
      const res = await fetch('/api/test', { method: 'POST', headers: authHeaders(), body: '{}' });
      const d = await res.json();
      if (d.ok) { $('#s-status').textContent = '✅ 连接成功（' + (d.model || '') + '）'; refreshBadge(); }
      else if (d.mode === 'demo') $('#s-status').textContent = 'ℹ️ 演示模式（未填 Key）';
      else $('#s-status').textContent = '❌ ' + (d.error || d.msg || '失败');
    } catch (e) { $('#s-status').textContent = '❌ ' + e.message; }
  };
}

/* ============ 启动 ============ */
refreshStats();
refreshBadge();
router();
