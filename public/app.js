/* ============ 通用工具 ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function speak(text, rate = 1) {
  if (!('speechSynthesis' in window)) return alert('当前浏览器不支持语音合成');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate;
  const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('en'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* 本地统计（连续天数/累计分钟/背卡数） */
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

/* DeepSeek 状态角标 */
fetch('/api/config').then(r => r.json()).then(c => {
  const txt = c.deepseek ? `DeepSeek 已接入 · ${c.model}` : '演示模式（未配置 Key）';
  const cls = c.deepseek ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600';
  [['#ai-badge'], ['#ai-badge-m']].forEach(([s]) => {
    const el = $(s); if (el) { el.textContent = txt; el.className = el.className.replace(/bg-\S+ text-\S+/, '') + ' ' + cls; }
  });
}).catch(() => {});

/* ============ 路由 ============ */
const routes = { chat: renderChat, write: renderWrite, vocab: renderVocab, listen: renderListen };
function router() {
  const page = (location.hash.replace('#/', '') || 'chat');
  const fn = routes[page] || renderChat;
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
  fn();
}
window.addEventListener('hashchange', router);

/* ============ 模块1：AI 情景对话陪练 ============ */
const SCENARIOS = [
  { id: 'auditor',  name: '审核员审核', desc: 'API 6D / ISO 9001 现场审核问答', icon: '🕵️' },
  { id: 'customer', name: '客户投诉',   desc: '处理海外客户的质量投诉',       icon: '😤' },
  { id: 'supplier', name: '供应商沟通', desc: 'NCR/返工/偏离协商',            icon: '🏭' },
  { id: 'meeting',  name: '国际会议',   desc: '项目例会、进度与风险讨论',      icon: '👥' },
  { id: 'free',     name: '自由聊天',   desc: '工作日常、轻松开口',            icon: '☕' }
];
let chatState = { scenario: 'auditor', correction: true, messages: [] };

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
          <input type="checkbox" id="corr-toggle" ${chatState.correction ? 'checked' : ''} class="accent-brand-500 w-4 h-4">
          纠错模式
        </label>
      </div>
      <div class="text-xs text-slate-400 mt-1.5">${s.icon} 当前场景：<b>${s.name}</b> —— ${s.desc}。直接用英文回复，像真实对话一样。</div>
    </div>

    <div id="chat-box" class="chat-scroll flex-1 overflow-y-auto px-4 py-4 space-y-3"></div>

    <div class="bg-white border-t border-slate-200 p-3">
      <div class="flex gap-2 items-end max-w-3xl mx-auto">
        <textarea id="chat-input" rows="2" placeholder="用英文输入你的回答…（Enter 发送，Shift+Enter 换行）"
          class="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"></textarea>
        <button id="chat-send" class="bg-brand-500 hover:bg-brand-600 text-white rounded-xl px-5 py-2.5 text-sm font-medium shrink-0 h-[42px]">发送</button>
      </div>
    </div>
  </div>`;

  $$('.scn-btn').forEach(b => b.onclick = () => {
    chatState.scenario = b.dataset.scn;
    chatState.messages = [];
    renderChat();
    greeting();
  });
  $('#corr-toggle').onchange = e => chatState.correction = e.target.checked;

  const input = $('#chat-input');
  input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } };
  $('#chat-send').onclick = sendChat;

  if (chatState.messages.length === 0) greeting();
  else chatState.messages.forEach(m => addBubble(m.role, m.content, false));
}

async function greeting() {
  const starters = {
    auditor: "Start the audit as the auditor: greet me and ask your first question about material traceability.",
    customer: "Start the call as the upset customer: tell me about the coating salt spray failure.",
    supplier: "Start as the supplier responding to my NCR about the coating thickness.",
    meeting: "Start the meeting: greet everyone and ask for status updates.",
    free: "Greet me and start a casual conversation about my work."
  };
  await askAI(starters[chatState.scenario], true);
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
    btn.title = '朗读';
    btn.textContent = '🔊';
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
  await askAI(text, false);
}

async function askAI(userText, isSystem) {
  const box = $('#chat-box');
  if (!isSystem) {
    chatState.messages.push({ role: 'user', content: userText });
    addBubble('user', userText);
    store.set('chat_rounds', store.get('chat_rounds', 0) + 1);
  }
  const pending = addBubble('assistant', '▍思考中…');
  const bubbleEl = pending.firstChild;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenario: chatState.scenario,
        correction: chatState.correction,
        messages: chatState.messages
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
    // 用带纠错卡片的格式重绘这条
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
    const btn = $('#w-btn');
    btn.disabled = true; btn.textContent = '批改中…';
    try {
      const res = await fetch('/api/correct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, style: $('#w-style').value })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      store.set('write_count', store.get('write_count', 0) + 1);
      $('#w-result').innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-sm font-bold text-emerald-600">✅ 润色后</h3>
            <button id="w-copy" class="text-xs text-slate-400 hover:text-brand-500">复制</button>
          </div>
          <div class="text-sm whitespace-pre-wrap bg-emerald-50/60 rounded-xl p-3">${esc(data.corrected)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <h3 class="text-sm font-bold text-amber-600 mb-2">💡 讲解</h3>
          <div class="text-sm whitespace-pre-wrap text-slate-600">${esc(data.feedback)}</div>
        </div>
        ${data.terms && data.terms.length ? `
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <h3 class="text-sm font-bold text-brand-600 mb-2">📚 关键术语</h3>
          <div class="flex flex-wrap gap-2">
            ${data.terms.map(t => `<span class="text-xs bg-brand-50 text-brand-700 border border-brand-100 rounded-full px-3 py-1.5"><b>${esc(t.term)}</b> ${esc(t.zh || '')}</span>`).join('')}
          </div>
        </div>` : ''}`;
      $('#w-copy').onclick = () => navigator.clipboard.writeText(data.corrected).then(() => alert('已复制'));
    } catch (e) {
      $('#w-result').innerHTML = `<div class="text-sm text-red-500">⚠️ ${esc(e.message)}</div>`;
    } finally {
      btn.disabled = false; btn.textContent = '批改';
    }
  };
}

/* ============ 模块3：智能词汇卡（SRS 简化版） ============ */
/* 进度结构：{ term: { box: 1-5, due: timestamp } }，答"认识"升 box，"模糊"回到 1 */
const BOX_INTERVALS = [0, 10 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3, 7 * 24 * 3600e3, 15 * 24 * 3600e3];
let vocabState = { cat: '全部', queue: [], idx: 0, flipped: false };

function loadProg() { return store.get('vocab_prog', {}); }
function dueTerms(cat) {
  const prog = loadProg(), now = Date.now();
  return window.TERMS.filter(t => {
    if (cat !== '全部' && t.cat !== cat) return false;
    const p = prog[t.term];
    return !p || p.due <= now;   // 新卡或到期卡
  });
}

function renderVocab() {
  const cats = ['全部', ...new Set(window.TERMS.map(t => t.cat))];
  vocabState.queue = dueTerms(vocabState.cat);
  vocabState.idx = 0; vocabState.flipped = false;
  const mastered = Object.values(loadProg()).filter(p => p.box >= 4).length;

  view.innerHTML = `
  <div class="h-full overflow-y-auto fade-in">
    <div class="max-w-2xl mx-auto px-4 py-5">
      <div class="flex items-center justify-between mb-1">
        <h2 class="text-lg font-bold text-slate-700">🃏 智能词汇卡</h2>
        <span class="text-xs text-slate-400">已掌握 ${mastered} / ${window.TERMS.length}</span>
      </div>
      <p class="text-xs text-slate-400 mb-3">点击卡片翻面看释义与例句；按记忆情况点「模糊 / 认识」，系统按间隔重复安排复习。</p>
      <div class="flex flex-wrap gap-1.5 mb-4" id="v-cats">
        ${cats.map(c => `<button data-cat="${c}" class="v-cat text-xs px-3 py-1.5 rounded-full border ${c === vocabState.cat ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-slate-600 border-slate-200'}">${c}</button>`).join('')}
      </div>
      <div id="v-stage"></div>
    </div>
  </div>`;

  $$('.v-cat').forEach(b => b.onclick = () => { vocabState.cat = b.dataset.cat; renderVocab(); });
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
        <textarea id="l-input" rows="2" placeholder="把听到的句子写在这里…"
          class="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-400"></textarea>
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

    </div>
  </div>`;

  let cur = window.SENTENCES[Math.floor(Math.random() * window.SENTENCES.length)];
  const setTarget = () => $('#s-target').textContent = cur;
  setTarget();

  $('#l-play').onclick = () => speak(cur, parseFloat($('#l-rate').value));
  $('#s-play').onclick = () => speak(cur, 0.9);
  $('#l-next').onclick = () => {
    cur = window.SENTENCES[Math.floor(Math.random() * window.SENTENCES.length)];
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
    $('#l-result').innerHTML = `
      <div class="rounded-xl p-3 ${pct >= 80 ? 'bg-emerald-50' : 'bg-amber-50'}">
        <div>正确率：<b>${pct}%</b> ${pct >= 80 ? '🎉' : '💪'}</div>
        <div class="text-xs mt-1 text-slate-500">原文：${esc(cur)}</div>
        ${miss.length ? `<div class="text-xs mt-1 text-red-400">漏/错词：${miss.join(', ')}</div>` : ''}
      </div>`;
  };

  /* 口语评分 */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#s-rec').onclick = () => {
    if (!SR) return alert('当前浏览器不支持语音识别，请用 Chrome 打开');
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    $('#s-rec').textContent = '● 录音中…（说完自动停止）';
    $('#s-rec').classList.add('animate-pulse');
    rec.onresult = async e => {
      const said = e.results[0][0].transcript;
      $('#s-result').innerHTML = `<div class="text-xs text-slate-500 mb-2">识别结果：${esc(said)}</div><div class="text-xs text-slate-400">AI 评分中…</div>`;
      try {
        const res = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: cur, recognized: said })
        });
        const d = await res.json();
        $('#s-result').innerHTML = `
          <div class="text-xs text-slate-500 mb-2">识别结果：${esc(said)}</div>
          <div class="rounded-xl p-3 ${d.score >= 80 ? 'bg-emerald-50' : 'bg-amber-50'}">
            <div>得分：<b class="text-lg">${d.score}</b> / 100</div>
            <div class="text-xs mt-1 text-slate-600">${esc(d.advice)}</div>
          </div>`;
      } catch (err) {
        $('#s-result').innerHTML = `<div class="text-red-500 text-xs">评分失败：${esc(err.message)}</div>`;
      }
    };
    rec.onend = () => { $('#s-rec').textContent = '🎤 开始录音'; $('#s-rec').classList.remove('animate-pulse'); };
    rec.onerror = e => { $('#s-result').innerHTML = `<div class="text-red-500 text-xs">识别失败：${e.error}（请检查麦克风权限）</div>`; };
    rec.start();
  };
}

/* ============ 启动 ============ */
refreshStats();
router();
