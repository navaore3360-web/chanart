(() => {
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>';
  const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3h4v14H5zM11 3h4v14h-4z" fill="currentColor"/></svg>';

  /* channels, in order: category name in videos.json, address, one line about it.
     A category that is not listed here still gets its own channel, at the end. */
  const CH = [
    ['קולאור', 'kolor', 'תניא יומי וסיפורים'],
    ['פודקסתניא', 'podcastanya', 'פודקאסט על התניא'],
    ['שורה אחרונה', 'shura', ''],
    ['בית כנסת, בית חב״ד ושליחות', 'chabad', 'פעילות, שיירות ושליחות'],
    ['בית ספר', 'school', 'סיכומים, קליפים וסרטוני לימוד'],
    ['למד', 'lamed', 'פשוט להבין. פשוט לעבור.'],
    ['אתר בחנים', 'quiz', 'וורד קווסט'],
    ['סרטוני שיווק', 'ads', 'סרטונים שמספרים על מוצר או על אירוע'],
    ['סרטונים Chat GPT', 'chatgpt', 'סרטונים שנוצרו עם Chat GPT'],
    ['CHANART', 'chanart', 'כלי AI ועיצוב בתנועה'],
    ['משפחה', 'family', 'ימי הולדת ורגעים מהבית']
  ];

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-reduce-motion');
  const fmt = s => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const many = n => n === 1 ? 'סרטון אחד' : n + ' סרטונים';
  const fresh = v => Date.now() - new Date(v.added) < 14 * 864e5;
  const open = v => { location.hash = v.id; };

  let W = {}; // where each video was stopped, kept in this browser
  try { W = JSON.parse(localStorage.getItem('chanart-watch')) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem('chanart-watch', JSON.stringify(W)); } catch (e) {} };

  let L = []; // liked videos, newest first, kept in this browser
  try { L = JSON.parse(localStorage.getItem('chanart-likes')) || []; } catch (e) {}

  let all = [], chans = [], feed = [];
  const view = $('#view');

  /* newest first, but parts of one thing (part 1, part 2) stay together and in order */
  const stem = t => { const k = t.indexOf(' חלק'); if (k > 0) return t.slice(0, k); const d = t.search(/\d/); return d > 3 ? t.slice(0, d) : t; };
  const order = list => {
    const g = new Map();
    list.forEach(v => { const s = stem(v.title); g.has(s) ? g.get(s).push(v) : g.set(s, [v]); });
    return [...g.values()].flatMap(x => x.sort((a, b) => a.title.localeCompare(b.title, 'he', {numeric: true})));
  };

  /* ---------- pieces ---------- */
  function card(v) {
    const b = el('button', 'ep' + (v.orientation === 'horizontal' ? ' w' : '')), im = el('img');
    b.type = 'button'; im.src = v.poster; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    b.append(im, el('span', 'ti', v.title));
    const w = W[v.id]; if (w) { const r = el('span', 'pr'), i = el('i'); i.style.width = w.t / w.d * 100 + '%'; r.append(i); b.append(r); }
    b.onclick = () => open(v);
    if (matchMedia('(hover:hover)').matches) {
      let pv, t;
      b.onpointerenter = () => { if (calm()) return; t = setTimeout(() => { pv = el('video'); pv.muted = pv.loop = pv.playsInline = true; pv.src = v.video + '#t=2'; im.after(pv); pv.play().catch(() => {}); }, 350); };
      b.onpointerleave = () => { clearTimeout(t); if (pv) { pv.pause(); pv.removeAttribute('src'); pv.load(); pv.remove(); pv = null; } };
    }
    return b;
  }

  function rail(items, label) {
    const r = el('div', 'rail'), ul = el('ul', 'row'); ul.setAttribute('aria-label', label);
    items.forEach(x => { const li = el('li'); li.append(x); ul.append(li); });
    const mk = (c, d, t, dir) => {
      const a = el('button', 'arr ' + c); a.type = 'button'; a.setAttribute('aria-label', t + ': ' + label);
      a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      a.onclick = () => ul.scrollBy({left: dir * ul.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth'}); return a;
    };
    const pv = mk('pv', 'M9 5l7 7-7 7', 'הקודמים', 1), nx = mk('nx', 'M15 5l-7 7 7 7', 'הבאים', -1);
    const upd = () => { const x = Math.abs(ul.scrollLeft); pv.disabled = x < 8; nx.disabled = x + ul.clientWidth > ul.scrollWidth - 8; };
    ul.addEventListener('scroll', upd, {passive: true}); new ResizeObserver(upd).observe(ul);
    r.append(ul, pv, nx); return r;
  }

  function shelf(title, sub, items, href) {
    const s = el('section', 'shelf'), w = el('div', 'wrap'), h = el('div', 'shelf-h');
    s.setAttribute('aria-label', title); const t = el('h2', '', href ? null : title); if (href) { const a = el('a', '', title); a.href = href; t.append(a); } h.append(t); if (sub) h.append(el('p', '', sub));
    w.append(h, rail(items, title)); s.append(w); return s;
  }

  const avatar = c => { const a = el('span', 'av'), i = el('img'); i.src = c.list[0].poster; i.alt = ''; a.append(i); return a; };
  const wall = list => { const ul = el('ul', 'wall'); list.forEach(v => { const li = el('li'); li.append(card(v)); ul.append(li); }); return ul; };

  /* ---------- views ---------- */
  /* a removed video keeps its connection open unless it is emptied first */
  const swapView = (...n) => { view.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); view.replaceChildren(...n); };

  function home() {
    const v = all[0], s = el('section', 'prem'), bd = el('div', 'bd'), w = el('div', 'wrap'), tx = el('div'), tv = el('div', 'tv' + (v.orientation === 'horizontal' ? ' w' : ''));
    s.setAttribute('aria-label', 'הסרטון החדש'); bd.style.backgroundImage = 'url("' + v.poster + '")';
    const acts = el('div', 'acts'), go = el('button', 'go'), ch = el('a', 'pill', 'לערוץ ' + v.ch.name);
    go.type = 'button'; go.innerHTML = PLAY; go.append('לצפייה'); go.onclick = () => open(v);
    ch.href = '#' + v.ch.id; ch.style.minHeight = '54px'; acts.append(go, ch);
    tx.append(el('span', 'lab', 'חדש באתר'), el('h1', '', v.title), el('p', 'meta', '\u2068' + v.ch.name + '\u2069 · \u2068' + fmt(v.duration) + '\u2069 דקות'), acts);
    const vid = el('video'), pb = el('button'); vid.muted = vid.loop = vid.playsInline = true; vid.preload = 'metadata'; vid.poster = v.poster; vid.src = v.video;
    vid.setAttribute('aria-hidden', 'true'); vid.tabIndex = -1; pb.type = 'button';
    const sync = () => { pb.innerHTML = vid.paused ? PLAY : PAUSE; pb.setAttribute('aria-label', vid.paused ? 'הפעלת התצוגה המקדימה' : 'עצירת התצוגה המקדימה'); };
    vid.onplay = vid.onpause = sync; pb.onclick = () => vid.paused ? vid.play() : vid.pause(); sync();
    tv.append(vid, pb); w.append(tx, tv); s.append(bd, w);
    const tiles = chans.map(c => {
      const a = el('a', 'chan'); a.href = '#' + c.id; a.append(avatar(c), el('b', '', c.name), el('small', '', many(c.list.length))); return a;
    });
    swapView(s, shelf('הערוצים', '', tiles));
    const cont = all.filter(x => W[x.id]).sort((a, b) => W[b.id].at - W[a.id].at);
    if (cont.length) view.append(shelf('ממשיכים לצפות', '', cont.slice(0, 10).map(x => card(x))));
    const liked = L.map(i => all.find(x => x.id === i)).filter(Boolean);
    if (liked.length) view.append(shelf('אהבתי', 'הסרטונים ששמרתם עם לב', liked.map(x => card(x))));
    view.append(shelf('מה חדש', 'הסרטונים האחרונים שעלו', all.slice(0, 10).map(x => card(x))));
    chans.forEach(c => view.append(shelf(c.name, c.sub, c.list.map(x => card(x)), '#' + c.id)));
    const gap = el('div'); gap.style.height = '70px'; view.append(gap);
    if (!calm() && !$('#pl').open && !all.some(x => '#' + x.id === location.hash)) vid.play().catch(() => {});
  }

  function page(title, sub) {
    const s = el('section', 'page'), w = el('div', 'wrap'), b = el('a', 'pill back', '→ לכל הערוצים'), h = el('h1', '', title);
    b.href = '#'; h.tabIndex = -1; w.append(b, h); if (sub) w.append(el('p', 'sub', sub)); s.append(w); swapView(s); return w;
  }
  function channel(c) {
    const w = page(c.name, [many(c.list.length), c.sub].filter(Boolean).join(' · ')), p = el('div', 'prof'), t = el('div');
    t.append(w.querySelector('h1'), w.querySelector('.sub')); p.append(avatar(c), t); w.append(p, wall(c.list));
  }

  const norm = x => x.toLowerCase().replace(/["'״׳”“’‘`\-_.:,]/g, '').replace(/\s+/g, ' ').trim();
  function search() {
    const w = page('חיפוש'), i = el('input', 'sbox'), n = el('p', 'sub'), box = el('div');
    i.type = 'search'; i.placeholder = 'שם של סרטון או ערוץ'; i.setAttribute('aria-label', 'חיפוש סרטון'); n.setAttribute('role', 'status'); w.append(i, n, box);
    const run = () => {
      const q = norm(i.value).split(' ').filter(Boolean), r = all.filter(v => q.every(x => norm(v.title + ' ' + v.ch.name).includes(x)));
      n.textContent = !q.length ? 'כל הסרטונים, מהחדש לישן' : !r.length ? 'לא נמצא סרטון כזה. אפשר לנסות מילה אחרת.' : r.length === 1 ? 'נמצא סרטון אחד' : 'נמצאו ' + r.length + ' סרטונים';
      box.replaceChildren(wall(r));
    };
    i.oninput = run; run(); i.focus();
  }

  /* ---------- player: a feed. Swipe, wheel, arrow keys or the buttons move to the next video ---------- */
  const pl = $('#pl'), pv = $('#plV'), reel = $('#plR');
  let now = null, shown = null, locked = false, quiet = 0;
  const at = d => feed[feed.indexOf(now) + d];
  /* the title sits beside the video when there is room for it, and above it when the video is wide */
  const shape = r => { if (!(r > 0)) return; pl.style.setProperty('--ar', r); pl.classList.toggle('wide', r > .8 && (innerWidth - innerHeight * r) / 2 < 280); };
  function play(v) {
    now = null; $('#plT').textContent = v.title; $('#plCr').textContent = v.credit || ''; $('#plCr').hidden = !v.credit; $('#plC').textContent = v.ch.name; $('#plC').href = $('#plA').href = '#' + v.ch.id; $('#plA img').src = v.ch.list[0].poster;
    shape(v.orientation === 'horizontal' ? 16 / 9 : 9 / 16);
    $('#plBd').style.backgroundImage = 'url("' + v.poster + '")';
    $('#plW').href = 'https://wa.me/972524239775?text=' + encodeURIComponent('היי חנה, ראיתי באתר את הסרטון "' + v.title + '" ורציתי לכתוב לך: ');
    pv.poster = v.poster; pv.src = v.video; now = v; heart(); bar(0);
    pl.classList.remove('calm', 'paused'); clearTimeout(quiet); quiet = setTimeout(() => pl.classList.add('calm'), 4000);
    const w = W[v.id]; pv.onloadedmetadata = () => { shape(pv.videoWidth / pv.videoHeight); if (w) pv.currentTime = w.t; };
    $('#plP').disabled = !at(-1); $('#plN').disabled = !at(1);
    const bg = view.querySelector('.prem video'); if (bg) bg.pause();
    if (!pl.open) { pl.showModal(); $('#plX').focus({preventScroll: true}); }
    start();
  }
  /* with sound; a browser that refuses sound before a first tap gets a muted start and the sound button shows it */
  function start() {
    pv.play().catch(e => { if (e.name !== 'NotAllowedError' || !now) return; if (pv.muted) { pl.classList.add('paused'); return; } pv.muted = true; start(); });
  }
  const bar = p => { const k = $('#plK'); k.value = p * 1000; k.style.setProperty('--p', p * 100 + '%'); };
  const toggle = () => { pv.paused ? start() : pv.pause(); };
  reel.onclick = $('#plB').onclick = toggle;
  pv.ontimeupdate = () => { if (!pv.duration) return; bar(pv.currentTime / pv.duration); $('#plK').setAttribute('aria-valuetext', fmt(pv.currentTime) + ' מתוך ' + fmt(pv.duration)); };
  $('#plK').oninput = e => { if (pv.duration) { pv.currentTime = e.target.value / 1000 * pv.duration; bar(e.target.value / 1000); } };
  pv.onplay = () => pl.classList.remove('paused');
  pv.onvolumechange = () => { $('#plM').setAttribute('aria-pressed', pv.muted); };
  $('#plM').onclick = () => { pv.muted = !pv.muted; };
  function go(d, from) {
    const v = at(d); if (!v || locked) { reel.style.transform = ''; return; }
    mark(); history.replaceState(null, '', '#' + v.id);
    if (calm() || document.fullscreenElement) { reel.style.transform = ''; play(v); return; }
    locked = true; setTimeout(() => { locked = false; }, 650);
    reel.animate([{transform: 'translateY(' + (from || 0) + 'px)'}, {transform: 'translateY(' + -100 * d + '%)'}], {duration: 200, easing: 'ease-in', fill: 'forwards'});
    setTimeout(() => { // a timer, so the next video also loads while the window is covered
      reel.getAnimations().forEach(a => a.cancel());
      reel.style.transform = ''; if (!pl.open) return; play(v);
      reel.animate([{transform: 'translateY(' + 100 * d + '%)'}, {transform: 'none'}], {duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)'});
    }, 200);
  }
  function mark() {
    if (!now || !pv.duration || pv.readyState < 1) return;
    if (pv.currentTime >= pv.duration * .94) delete W[now.id];
    else if (pv.currentTime > 5) W[now.id] = {t: pv.currentTime, d: pv.duration, at: Date.now()};
    save();
  }
  pv.onpause = () => { mark(); if (now && !pv.ended) pl.classList.add('paused'); }; addEventListener('pagehide', mark);
  pv.onended = () => go(1);
  $('#plP').onclick = () => go(-1); $('#plN').onclick = () => go(1);
  let wheel = 0;
  pl.addEventListener('wheel', e => { e.preventDefault(); const t = Date.now(); if (Math.abs(e.deltaY) < 12 || t - wheel < 800) return; wheel = t; go(e.deltaY > 0 ? 1 : -1); }, {passive: false});
  pl.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); go(e.key === 'ArrowDown' ? 1 : -1); } else if (e.key === ' ' && !e.target.closest('button:not(#plX),a')) { e.preventDefault(); toggle(); } }, true);
  let y0 = null, dy = 0;
  reel.addEventListener('touchstart', e => { const t = e.touches[0]; y0 = e.touches.length === 1 && t.clientY < innerHeight - 90 ? t.clientY : null; dy = 0; }, {passive: true});
  reel.addEventListener('touchmove', e => { if (y0 === null || locked) return; dy = e.touches[0].clientY - y0; if (Math.abs(dy) > 10) reel.style.transform = 'translateY(' + dy + 'px)'; }, {passive: true});
  const lift = () => { if (y0 === null) return; y0 = null; if (Math.abs(dy) > 70) go(dy < 0 ? 1 : -1, dy); else reel.style.transform = ''; dy = 0; };
  reel.addEventListener('touchend', lift); reel.addEventListener('touchcancel', lift);

  const heart = () => $('#plH').setAttribute('aria-pressed', L.includes(now.id));
  $('#plH').onclick = () => {
    L = L.includes(now.id) ? L.filter(i => i !== now.id) : [now.id, ...L]; heart();
    try { localStorage.setItem('chanart-likes', JSON.stringify(L)); } catch (e) {}
    if (!calm() && L.includes(now.id)) $('#plH i').animate([{transform: 'scale(1)'}, {transform: 'scale(1.35)'}, {transform: 'scale(1)'}], {duration: 320});
  };
  const shut = () => { if (!pl.open) return; mark(); now = null; pv.pause(); pv.removeAttribute('src'); pv.load(); pl.close(); };
  const leave = () => { location.hash = shown || ''; };
  $('#plX').onclick = leave;
  pl.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  $('#plS').onclick = async () => {
    const u = location.origin + location.pathname + '#' + now.id, t = $('#plS .t');
    const say = x => { $('#copyLive').textContent = x; t.textContent = x; setTimeout(() => { t.textContent = 'שיתוף'; }, 1800); };
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { navigator.share({title: now.title, url: u}).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(u); say('הועתק ✓'); } catch (e) { say('לא הועתק'); }
  };

  /* ---------- addresses: # all channels, #kolor a channel, #search, #v-... a video ---------- */
  const scrolls = {}; let first = true;
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)), v = all.find(x => x.id === h), c = chans.find(x => x.id === h);
    if (h === 'main-content') return;
    if (v) { if (shown === null) { home(); shown = ''; } else if (!pl.open) scrolls[shown] = scrollY; first = false; play(v); return; }
    const wasOpen = pl.open, key = c ? c.id : h === 'search' ? 'search' : ''; shut();
    if (key === shown && key === 'search') return;
    const same = key === shown; if (!same && shown !== null && !wasOpen) scrolls[shown] = scrollY;
    shown = key; c ? channel(c) : key ? search() : home();
    document.title = (c ? c.name + ' | ' : '') + 'הסרטונים של CHANART';
    scrollTo({top: same || key === '' ? scrolls[key] || 0 : 0, behavior: 'instant'});
    if (!first && !same && c) view.querySelector('h1').focus({preventScroll: true});
    first = false;
  }

  fetch('videos.json', {cache: 'no-cache'}).then(r => r.json()).then(d => {
    all = d.sort((a, b) => String(b.added).localeCompare(String(a.added)));
    const names = [...CH.map(c => c[0]), ...new Set(all.map(v => v.category).filter(n => !CH.some(c => c[0] === n)))];
    chans = names.map((n, i) => ({name: n, id: CH[i] ? CH[i][1] : 'channel-' + (i + 1), sub: CH[i] ? CH[i][2] : '', list: order(all.filter(v => v.category === n))})).filter(c => c.list.length);
    chans.forEach(c => c.list.forEach(v => { v.ch = c; }));
    feed = chans.flatMap(c => c.list);
    addEventListener('hashchange', route); route();
  }).catch(e => {
    console.error(e); const p = el('p', '', 'לא הצלחנו לטעון את הסרטונים. כדאי לרענן את הדף.');
    p.style.cssText = 'padding:160px 40px;text-align:center'; view.replaceChildren(p);
  });
})();
