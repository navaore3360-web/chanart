/* The melody agent: a round button on every page (like the accessibility button) that opens a chat.
   It talks to our own small server; when that can't answer, a word search in the page steps in and says so. */
(() => {
  const API = /netlify\.app$/.test(location.hostname) ? '/api/melody-agent' : (window.CHANART_AGENT_API || 'https://chanart-agent.navaore3360.workers.dev/');
  const BASE = document.currentScript.src.replace(/agent\.js.*$/, ''), KEY = 'chanart_agent_chat_v1', root = document.documentElement;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const css = `
#ag-open{position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:max(20px,env(safe-area-inset-bottom,0px));z-index:119;width:58px;height:58px;border-radius:50%;border:0;padding:0;cursor:pointer;background:linear-gradient(135deg,#19C3DC 0%,#8FE6F0 100%);color:#062B33;display:grid;place-items:center;box-shadow:0 0 0 3px #fff,0 10px 26px rgba(0,0,0,.45);transition:transform .25s}
#ag-open:hover{transform:scale(1.07)}#ag-open svg{width:34px;height:34px}
#ag-open:focus-visible,#ag-panel :focus-visible{outline:3px solid #FFB000;outline-offset:2px}
#ag-panel{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 72px);z-index:122;width:min(410px,calc(100vw - 32px));height:min(640px,calc(100dvh - 124px));display:flex;flex-direction:column;background:#F7F8F4;color:#0F2A33;border-radius:24px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.55);font:400 16px/1.6 'Heebo','Segoe UI',Arial,sans-serif;direction:rtl;text-align:right}
#ag-panel[hidden]{display:none}#ag-panel *{box-sizing:border-box}
#ag-panel button{font:inherit;cursor:pointer}
#ag-panel .hd{display:flex;align-items:center;gap:8px;background:#06323B;color:#fff;padding:12px 18px 12px 12px;flex:none}
#ag-panel h2{flex:1;margin:0;font:300 21px/1.3 'Rubik','Segoe UI',Arial,sans-serif;color:#fff}#ag-panel h2 b{font-weight:700;color:#8FE6F0}
#ag-panel .hd button{border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:999px;min-height:44px;min-width:44px;padding:0 14px;font-size:15px;line-height:1.2}
#ag-panel .hd .x{font-size:24px;padding:0}
#ag-panel .lg{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 16px;display:flex;flex-direction:column;gap:14px}
#ag-panel p{margin:0;white-space:pre-line;overflow-wrap:anywhere;color:inherit;font-size:16px;max-width:none}
#ag-panel .u{align-self:flex-start;max-width:86%;background:#0B6F82;color:#fff;border-radius:18px 4px 18px 18px;padding:9px 15px}
#ag-panel .a{align-self:stretch}
#ag-panel .soft{color:#4A6168}
#ag-panel .ex{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
#ag-panel .ex button{border:1.5px solid #0B6F82;background:none;color:#0B6F82;border-radius:999px;min-height:44px;padding:6px 15px;font-size:15px;line-height:1.35;text-align:right}
#ag-panel .ex button:hover{background:#0B6F82;color:#fff}
#ag-panel ul{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:10px}
#ag-panel li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;margin:0;padding:12px;border-radius:18px;background:#fff;border:1.5px solid #D5E3E5}
#ag-panel li.on{border-color:#0B6F82}
#ag-panel .pb{width:48px;height:48px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;background:linear-gradient(135deg,#19C3DC,#8FE6F0);color:#062B33}
#ag-panel .pb svg{width:21px;height:21px;fill:currentColor}#ag-panel .pb .pa,#ag-panel li.on .pb .pl{display:none}#ag-panel li.on .pb .pa{display:block}
#ag-panel li b,#ag-panel li span{display:block;line-height:1.4}#ag-panel li b{font:600 17px/1.35 'Rubik','Segoe UI',Arial,sans-serif}
#ag-panel li .n{color:#0B6F82;font-size:15px}#ag-panel li .w{color:#3D5257;font-size:15px}
#ag-panel .cp{border:0;border-radius:999px;background:#06323B;color:#fff;min-height:44px;min-width:76px;padding:0 13px;font-size:15px;font-weight:600}
#ag-panel form{display:flex;gap:8px;padding:12px;border-top:1px solid #D5E3E5;background:#fff;flex:none;margin:0}
#ag-panel textarea{flex:1;min-width:0;height:50px;max-height:120px;resize:none;border:1.5px solid #0B6F82;border-radius:16px;background:#fff;color:#0F2A33;font:400 16px/1.45 'Heebo','Segoe UI',Arial,sans-serif;padding:12px 15px}
#ag-panel textarea::placeholder{color:#4A6168;opacity:1}
#ag-panel form button{border:0;border-radius:16px;background:#0B6F82;color:#fff;font-weight:600;min-width:76px;min-height:50px}
#ag-panel form button[aria-disabled=true]{opacity:.55;cursor:default}
#ag-panel .ti{padding:0 16px 12px;background:#fff;font-size:14px;line-height:1.4;color:#4A6168;flex:none}
#ag-panel .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
body:has(#nl-badge-frame) #ag-open{bottom:92px}body:has(#nl-badge-frame) #ag-panel{bottom:164px;height:min(640px,calc(100dvh - 190px))}
html.has-bar #ag-open{bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 80px)}html.has-bar #ag-panel{bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 152px);height:min(640px,calc(100dvh - 250px))}
@media (max-width:760px){html.has-bar #ag-open{bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 116px)}html.has-bar body:has(#nl-badge-frame) #ag-open{bottom:166px}}
@media (max-width:560px){html #ag-panel,html.has-bar #ag-panel,html.has-bar body:has(#nl-badge-frame) #ag-panel,body:has(#nl-badge-frame) #ag-panel{inset:auto 0 0 0;width:100%;height:min(88dvh,100%);border-radius:24px 24px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}#ag-panel li{grid-template-columns:auto minmax(0,1fr)}#ag-panel .cp{grid-column:1/-1}}
html.a11y-text-115 #ag-panel :is(.lg,textarea){zoom:1.12}html.a11y-text-130 #ag-panel :is(.lg,textarea){zoom:1.25}html.a11y-text-150 #ag-panel :is(.lg,textarea){zoom:1.4}
@media print{#ag-open,#ag-panel{display:none!important}}`;
  const st = el('style'); st.textContent = css; document.head.append(st);

  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M7 4.5v15l12.5-7.5z"/><path class="pa" d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z"/></svg>';
  const btn = el('button'); btn.id = 'ag-open'; btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'ag-panel'); btn.setAttribute('aria-label', 'שיחה עם סוכן המנגינות'); btn.title = 'סוכן המנגינות';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h16a1.6 1.6 0 0 1 1.6 1.6v9.8a1.6 1.6 0 0 1-1.6 1.6h-8.2L7 21.2v-3.7H4a1.6 1.6 0 0 1-1.6-1.6V6.1A1.6 1.6 0 0 1 4 4.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10.4 13.2V8l4.6-1v5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="9.1" cy="13.2" r="1.5" fill="currentColor"/><circle cx="13.7" cy="12.1" r="1.5" fill="currentColor"/></svg>';
  const box = el('div'); box.id = 'ag-panel'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'ag-t');
  box.innerHTML = '<div class="hd"><h2 id="ag-t">סוכן <b>המנגינות</b></h2><button class="nw" type="button" hidden>שיחה חדשה</button><button class="x" type="button" aria-label="סגירת השיחה">×</button></div><div class="lg" role="log" aria-live="polite" tabindex="0" aria-label="השיחה"></div><form><textarea rows="1" maxlength="600" aria-label="הודעה לסוכן" placeholder="כותבים כאן…"></textarea><button type="submit">שליחה</button></form><p class="ti">זו בינה מלאכותית, והיא יכולה לטעות. לא כותבים פרטים אישיים.</p><span class="sr" role="status"></span>';
  document.body.append(btn, box);
  const $ = s => box.querySelector(s), log = $('.lg'), ta = $('textarea'), go = $('form button'), nw = $('.nw'), live = $('.sr');
  let data = null, chat = [], busy = false, turn = 0, onLi = null; const au = new Audio(); au.preload = 'none';
  try { const s = JSON.parse(sessionStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) chat = s.filter(m => m && typeof m.text === 'string'); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(chat.slice(-30))); } catch (e) {} };
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const load = async () => data || (data = await (await fetch(BASE + 'melodies.json', {cache: 'no-cache'})).json());

  /* playing: one tune at a time, and the page's own player stops */
  const paint = () => box.querySelectorAll('li').forEach(li => { const me = li === onLi && !au.paused; li.classList.toggle('on', me); li.querySelector('.pb').setAttribute('aria-label', (me ? 'עצירת ' : 'ניגון ') + li._t.nick); });
  ['play', 'pause', 'ended'].forEach(e => au.addEventListener(e, paint));
  addEventListener('chanart-play', e => { if (e.detail !== 'agent') au.pause(); });
  function play(li) {
    if (onLi === li && !au.paused) return au.pause();
    if (!onLi || onLi._t !== li._t) au.src = BASE + 'tunes/' + li._t.slug + '.m4a'; onLi = li;
    dispatchEvent(new CustomEvent('chanart-play', {detail: 'agent'})); document.querySelectorAll('video').forEach(v => { if (!v.muted) v.pause(); });
    au.play().catch(e => { if (e.name !== 'AbortError') live.textContent = 'המנגינה לא נטענה. אפשר לנסות שוב.'; paint(); });
  }
  const promptText = t => { const g = data.groups.find(x => x.id === t.group), site = 'https://navaore3360-web.github.io/chanart/';
    return ['המנגינה: "' + t.name + '" (' + t.nick + '), של Kevin MacLeod.', 'סגנון: ' + (g ? g.thin + ' ' + g.bold : '') + '. אורך: ' + mmss(t.sec) + (t.bpm ? '. קצב: ' + t.bpm + ' BPM' : '') + '. מתאימה ל: ' + t.use + '.', 'קובץ להורדה: ' + site + 'tunes/' + t.slug + '.m4a', 'הקובץ המקורי, באיכות מלאה: ' + t.orig, '',
      'אני רוצה להשתמש במנגינה הזאת בסרטון שלי.', '1. אם יש לך גישה למחשב שלי: חפש את הקובץ "' + t.name + '.mp3" בתיקייה "מנגינות CHANART" שבתיקיית ההורדות. אם לא, הורד מהקישור או תדריך אותי איך לצרף אותו.', '2. אל תחליף אותה במנגינה אחרת בלי לומר לי.', '3. התאם את האורך לסרטון, עם כניסה ויציאה הדרגתיות. אם יש קריינות, המנגינה צריכה להיות שקטה ממנה.', '4. חובה לכתוב קרדיט בסוף הסרטון או בתיאור שלו, בדיוק כך:',
      '"' + t.name + '" Kevin MacLeod (incompetech.com)\nLicensed under Creative Commons: By Attribution 4.0 License\nhttp://creativecommons.org/licenses/by/4.0/'].join('\n'); };
  async function copy(t, b) {
    let ok = false; const text = promptText(t);
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { const a = el('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (e2) {} a.remove(); b.focus(); }
    b.textContent = ok ? 'הועתק ✓' : 'לא הועתק'; live.textContent = ok ? 'המנגינה ' + t.nick + ' וההנחיה לצ׳אט הועתקו' : 'ההעתקה לא הצליחה'; setTimeout(() => b.textContent = 'העתקה', 1600);
  }
  const tune = (t, why) => { const li = el('li'), p = el('button', 'pb'), d = el('div'), n = el('span', 'n'), nm = el('bdi', '', t.name), c = el('button', 'cp', 'העתקה'); li._t = t; p.type = c.type = 'button'; p.innerHTML = PLAY; p.setAttribute('aria-label', 'ניגון ' + t.nick); p.onclick = () => play(li);
    nm.dir = 'ltr'; nm.lang = 'en'; n.append(nm, ' · ' + mmss(t.sec)); d.append(el('b', '', t.nick), n, el('span', 'w', why)); c.setAttribute('aria-label', 'העתקת ' + t.nick + ' עם הנחיה לצ׳אט'); c.onclick = () => copy(t, c); li.append(p, d, c); return li; };

  const bubble = m => { const b = el('div', m.role === 'user' ? 'u' : 'a'); b.append(el('p', '', m.text)); const T = (m.picks || []).map(p => [data && data.tunes.find(t => t.slug === p.slug), p.why]).filter(x => x[0]); if (T.length) { const ul = el('ul'); T.forEach(x => ul.append(tune(...x))); b.append(ul); } log.append(b); return b; };
  function hello() {
    const b = el('div', 'a'), ex = el('div', 'ex'); b.append(el('p', '', 'שלום! אני עוזר לבחור מנגינה לסרטון. ספרו לי מה אתם מכינים, ואפשר גם פשוט להתייעץ.'));
    ['אני מכין סרטון ולא יודע איזו מוזיקה מתאימה', 'רוצה פתיחה מותחת לחדר בריחה', 'איך שמים מוזיקה בלי להפריע לקריינות?'].forEach(x => { const c = el('button', '', x); c.type = 'button'; c.onclick = () => { ta.focus({preventScroll: true}); send(x); }; ex.append(c); }); b.append(ex); log.append(b);
  }
  const render = () => { log.replaceChildren(); if (!chat.length) hello(); chat.forEach(bubble); nw.hidden = !chat.length; log.scrollTop = log.scrollHeight; };

  const HINTS = [[/מתח|מותח|דרמ|טריילר|מרדף|פעולה|בריחה|משימה/, 'drama', 3], [/בלש|תעלומ|חיד|מסתור|סוד|מוזר|קסם|קסומ|בריחה/, 'mystery', 2], [/מרגש|אהב|סבת|סבא|געגוע|תודה|זיכר|פריד|אמא|אבא|נוגע/, 'heart', 3], [/רגוע|שקט|קריינות|לימוד|טבע|נוף|נינוח|תפיל/, 'calm', 3], [/ילד|גן |מועדון|משחק|מצחיק|הומור|בדיח|שטות|חידון/, 'kids', 3], [/שמח|יום הולדת|חגיג|מסיב|טיול|קיץ|משפח|כיף|קליל/, 'happy', 2], [/חתונ|כליזמר|חסיד|יהוד|תנ״?ך|תנך|עתיק|מדבר|ריקוד|חנוכ|פורים|התוועד/, 'folk', 3], [/גיבור|ניצחון|נצחון|אפי|הכרז|חגיגי|ענק|סיום/, 'epic', 2], [/עסק|שיווק|מוצר|טכנולוג|קורס|בינה|השק|פרסומ|אפליקצ| ai/, 'tech', 3], [/אוכל|מסעד|אירוח|ערב|ג׳אז|גאז|אלגנט|מלון/, 'jazz', 3]];
  const norm = x => x.toLowerCase().replace(/["'״׳”“’‘`.,?!]/g, '').replace(/[־\-]/g, ' ').replace(/\s+/g, ' ').trim();
  function local(text) {
    const s = ' ' + text.toLowerCase() + ' ', words = norm(text).split(' ').filter(w => w.length > 2), used = new Set(chat.flatMap(m => (m.picks || []).map(p => p.slug)));
    const picks = data.tunes.map((t, i) => { let n = 0; HINTS.forEach(h => { if (h[1] === t.group && h[0].test(s)) n += h[2]; }); const hay = norm([t.name, t.nick, t.use, t.inst].join(' ')); words.forEach(w => { if (hay.includes(w) || (w.length > 3 && /^[ולבהמש]/.test(w) && hay.includes(w.slice(1)))) n += 2; }); return {t, i, n: used.has(t.slug) ? 0 : n}; }).filter(x => x.n).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 3).map(x => ({slug: x.t.slug, why: 'מתאימה ל: ' + x.t.use}));
    return {picks, reply: picks.length ? 'אני לא זמין לשיחה כרגע, אז חיפשתי לפי המילים שכתבתם. אלה הקרובות ביותר:' : 'אני לא זמין לשיחה כרגע, וגם לפי המילים לא מצאתי. אפשר לנסות מילה כמו "רגוע", "שמח" או "מתח", או לחזור מאוחר יותר.'};
  }
  async function send(text) {
    text = text.trim(); if (!text || busy) return; busy = true; const mine = ++turn; go.setAttribute('aria-disabled', 'true'); ta.value = ''; ta.style.height = '';
    if (!chat.length) log.querySelector('.ex')?.remove(); nw.hidden = false; const m = {role: 'user', text}; chat.push(m); save(); const asked = bubble(m), wait = bubble({role: 'assistant', text: 'חושב…'}); wait.firstChild.className = 'soft'; log.scrollTop = log.scrollHeight; let a = null;
    try { await load(); const r = await fetch(API, {method: 'POST', headers: {'content-type': 'application/json'}, signal: AbortSignal.timeout(45000), body: JSON.stringify({messages: chat.slice(-13).map(x => ({role: x.role, text: x.text.slice(0, 900), picks: (x.picks || []).map(p => p.slug)}))})});
      if (r.ok) { a = await r.json(); if (typeof a.reply !== 'string' || !a.reply.trim() || !Array.isArray(a.picks)) a = null; } } catch (e) {}
    if (mine !== turn) return; wait.remove();
    if (!a) a = data ? local(text) : {reply: 'אין חיבור כרגע. כדאי לבדוק את האינטרנט ולנסות שוב.', picks: []};
    const out = {role: 'assistant', text: a.reply.trim(), picks: a.picks}; chat.push(out); save(); bubble(out); paint(); busy = false; go.removeAttribute('aria-disabled');
    log.scrollTop += asked.getBoundingClientRect().top - log.getBoundingClientRect().top - 14;
  }
  const open = async () => { box.hidden = false; btn.setAttribute('aria-expanded', 'true'); try { await load(); } catch (e) {} if (!busy) render(); paint(); if (matchMedia('(hover:hover)').matches) ta.focus({preventScroll: true}); else $('.x').focus({preventScroll: true}); };
  const close = () => { box.hidden = true; au.pause(); btn.setAttribute('aria-expanded', 'false'); btn.focus({preventScroll: true}); };
  btn.onclick = () => box.hidden ? open() : close(); $('.x').onclick = close;
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta.value); } });
  ta.addEventListener('input', () => { ta.style.height = ''; ta.style.height = Math.min(120, ta.scrollHeight + 3) + 'px'; });
  $('form').onsubmit = e => { e.preventDefault(); send(ta.value); };
  nw.onclick = () => { turn++; busy = false; go.removeAttribute('aria-disabled'); au.pause(); onLi = null; chat = []; save(); render(); ta.focus({preventScroll: true}); };
  document.addEventListener('click', e => { if (e.target.closest('[data-open-agent]')) { e.preventDefault(); if (box.hidden) open(); } });
})();
