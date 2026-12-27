/* The home page's motion, for the other pages: mouse ring, floating pixels that answer the mouse, magnetic buttons,
   card glow, shining headline, content that rises on scroll, reading progress. Stops with "reduce motion". */
(() => {
  const root = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)'), FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const off = () => RM.matches || root.classList.contains('a11y-reduce-motion');
  const BRAND = ['#19C3DC', '#8FE6F0', '#0E8FA6', '#E2BC72', '#F4FAFB'], DPR = Math.min(2, devicePixelRatio || 1), P = {x: -200, y: -200, on: false};
  const st = document.createElement('style'); st.textContent = `
.mo-ring,.mo-dot{position:fixed;top:0;left:0;pointer-events:none;z-index:250;border-radius:50%;opacity:0;transform:translate3d(-100px,-100px,0);transition:opacity .3s}
.mo-ring{width:38px;height:38px;margin:-19px 0 0 -19px;border:1.5px solid rgba(143,230,240,.6);transition:opacity .3s,width .3s,height .3s,margin .3s,background .3s,border-color .3s}
.mo-dot{width:6px;height:6px;margin:-3px 0 0 -3px;background:#E2BC72}
.mo-on .mo-ring,.mo-on .mo-dot{opacity:1}
.mo-ring.big{width:70px;height:70px;margin:-35px 0 0 -35px;background:rgba(25,195,220,.12);border-color:rgba(143,230,240,.85)}
.mo-ring.day{border-color:#0B6F82}.mo-dot.day{background:#0B6F82}
.mo-field{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
.hero>.wrap{position:relative;z-index:2}
.mo-soft{position:absolute;inset:0 0 auto;height:520px;width:100%;z-index:-1;opacity:.5}
.mo-prog{position:fixed;top:0;left:0;right:0;height:3px;z-index:130;transform:scaleX(0);transform-origin:right;background:linear-gradient(90deg,#8FE6F0,#19C3DC);pointer-events:none}
@media (prefers-reduced-motion:no-preference){
.mo-h{animation:mo-up 1s cubic-bezier(.2,.8,.2,1) both}
.mo-h1{animation-delay:.1s}.mo-h2{animation-delay:.2s}.mo-h3{animation-delay:.3s}.mo-h4{animation-delay:.4s}
@keyframes mo-up{from{opacity:0;transform:translateY(34px)}}
.mo-rv{opacity:0;transform:translateY(40px)}
.mo-rv.mo-in{opacity:1;transform:none;transition:opacity .8s cubic-bezier(.2,.8,.2,1) var(--mo-d,0s),transform .8s cubic-bezier(.2,.8,.2,1) var(--mo-d,0s)}
html:not([class*=a11y-contrast]) .hero h1 b{background:linear-gradient(100deg,#8FE6F0 25%,#F4FAFB 50%,#8FE6F0 75%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:mo-shine 6s linear infinite}
@keyframes mo-shine{to{background-position:-250% 0}}
}
.pal,.tune{position:relative}
.mo-glow::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(260px circle at var(--gx,50%) var(--gy,50%),rgba(25,195,220,.2),transparent 70%)}
.mo-glow:hover::after{opacity:1}
html.a11y-reduce-motion :is(.mo-h,.mo-rv){opacity:1!important;transform:none!important;animation:none!important}
html.a11y-reduce-motion .hero h1 b{color:#8FE6F0!important;background:none!important}
html.a11y-reduce-motion :is(.mo-ring,.mo-dot,.mo-field),html:is(.a11y-cursor-big,.a11y-cursor-black) :is(.mo-ring,.mo-dot){display:none!important}
@media (forced-colors:active){.hero h1 b{color:CanvasText!important;background:none!important}.mo-ring,.mo-dot,.mo-field{display:none}}
@media (prefers-reduced-motion:reduce){.mo-ring,.mo-dot,.mo-field{display:none}}
@media print{.mo-rv,.mo-h{opacity:1!important;transform:none!important}.mo-ring,.mo-dot,.mo-field,.mo-prog{display:none}}`;
  document.head.append(st);
  const add = (t, c) => { const e = document.createElement(t); e.className = c; e.setAttribute('aria-hidden', 'true'); return e; };

  /* mouse ring: runs only while it still has to catch up */
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; P.x = e.clientX; P.y = e.clientY; P.on = true; }, {passive: true});
  if (FINE) {
    const ring = add('div', 'mo-ring'), dot = add('div', 'mo-dot'); document.body.append(ring, dot); let rx = null, ry = 0, run = 0;
    const loop = () => { rx += (P.x - rx) * .18; ry += (P.y - ry) * .18; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; run = Math.hypot(P.x - rx, P.y - ry) > .3 ? requestAnimationFrame(loop) : 0; };
    addEventListener('pointermove', e => { if (e.pointerType === 'touch' || off()) return; if (rx === null) { rx = P.x; ry = P.y; } root.classList.add('mo-on'); dot.style.transform = `translate3d(${P.x}px,${P.y}px,0)`; if (!run) run = requestAnimationFrame(loop); }, {passive: true});
    document.addEventListener('pointerover', e => { const t = e.target; if (!t.closest) return; ring.classList.toggle('big', !!t.closest('a,button,summary,[role=button],label')); const day = !!t.closest('.slide.light,header.top,body>header,#ag-panel,#a11y-panel') && !t.closest('header.top .tab,header.top .side'); ring.classList.toggle('day', day); dot.classList.toggle('day', day); });
    root.addEventListener('pointerleave', () => { root.classList.remove('mo-on'); P.on = false; });

    /* magnetic buttons and the glow inside cards */
    let mag = null; const free = () => { if (mag) mag.style.transform = ''; mag = null; };
    document.addEventListener('pointermove', e => {
      const t = e.target; if (!t.closest || off()) return free();
      const b = t.closest('.jump a,.go,.pill,.talk'); if (b !== mag) free();
      if (b) { const r = b.getBoundingClientRect(); mag = b; b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 10}px,${((e.clientY - r.top) / r.height - .5) * 8}px)`; }
      const g = t.closest('.mo-glow'); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--gx', e.clientX - r.left + 'px'); g.style.setProperty('--gy', e.clientY - r.top + 'px'); }
    }, {passive: true});
    root.addEventListener('pointerleave', free);
  }

  /* floating pixels in the top part of the page */
  function field(host, soft) {
    if (host.querySelector(':scope>.mo-field')) return;
    const cv = add('canvas', 'mo-field' + (soft ? ' mo-soft' : '')), c = cv.getContext('2d'); let W = 0, H = 0, D = [], vis = false, run = 0;
    host.prepend(cv);
    const size = () => { const r = cv.getBoundingClientRect(); if (!r.width || (Math.round(r.width * DPR) === W && Math.abs(r.height * DPR - H) < 90)) return; W = cv.width = Math.round(r.width * DPR); H = cv.height = Math.round(r.height * DPR);
      D = Array.from({length: Math.round(Math.min(130, r.width * r.height / 9000))}, () => ({x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25 * DPR, vy: (-.1 - Math.random() * .35) * DPR, s: (1.5 + Math.random() * 4.5) * DPR, c: BRAND[Math.random() * BRAND.length | 0], a: .2 + Math.random() * .45, ox: 0, oy: 0})); };
    const draw = () => {
      run = 0; if (!cv.isConnected) { io.disconnect(); ro.disconnect(); return; } if (!vis || off() || document.hidden) return;
      const r = cv.getBoundingClientRect(), mx = (P.x - r.left) * DPR, my = (P.y - r.top) * DPR, R = 140 * DPR, near = []; c.clearRect(0, 0, W, H);
      for (const d of D) {
        d.x += d.vx; d.y += d.vy; if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; } if (d.x < -10) d.x = W + 10; if (d.x > W + 10) d.x = -10;
        const dx = d.x - mx, dy = d.y - my, q = Math.hypot(dx, dy) || 1, hit = P.on && q < R, f = hit ? (1 - q / R) * 26 * DPR : 0;
        if (hit) { d.ox += (dx / q * f - d.ox) * .2; d.oy += (dy / q * f - d.oy) * .2; } else { d.ox *= .92; d.oy *= .92; }
        if (P.on && q < R * 1.4) near.push(d);
        c.globalAlpha = Math.min(1, d.a + (P.on && q < R * 1.6 ? (1 - q / (R * 1.6)) * .6 : 0)); c.fillStyle = d.c; c.fillRect(d.x + d.ox, d.y + d.oy, d.s, d.s);
      }
      if (FINE && near.length > 1) { c.globalAlpha = .18; c.strokeStyle = '#E2BC72'; c.lineWidth = DPR * .8; c.beginPath(); near.forEach((a, i) => near.slice(i + 1).forEach(b => { if (Math.hypot(a.x - b.x, a.y - b.y) < 90 * DPR) { c.moveTo(a.x + a.ox, a.y + a.oy); c.lineTo(b.x + b.ox, b.y + b.oy); } })); c.stroke(); }
      run = requestAnimationFrame(draw);
    };
    const wake = () => { if (!run) run = requestAnimationFrame(draw); };
    const io = new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; if (vis) { size(); wake(); } }), ro = new ResizeObserver(() => { size(); wake(); });
    io.observe(cv); ro.observe(host); document.addEventListener('visibilitychange', wake); new MutationObserver(wake).observe(root, {attributes: true, attributeFilter: ['class']});
  }

  /* what rises on scroll; only things still below the screen, so nothing visible blinks */
  const RISE = '.s-head,.pal,.tune,.slide tbody tr,.slide details,.lic,.shelf,.page .prof,.page .wall>li,main.mo-text>*', CARDS = '.pal,.tune';
  const show = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const t = e.target; show.unobserve(t); t.classList.add('mo-in'); setTimeout(() => { t.classList.remove('mo-rv', 'mo-in'); t.style.removeProperty('--mo-d'); }, 1300); }), {rootMargin: '0px 0px -6% 0px'});
  const seen = new WeakSet();
  const each = (n, s, f) => { if (n.matches(s)) f(n); n.querySelectorAll(s).forEach(f); };
  function scan(n) {
    each(n, '.hero,.prem', h => { field(h); const copy = h.querySelector('.wrap'); if (copy && !seen.has(copy) && !off()) { seen.add(copy); const k = h.matches('.prem') ? [...copy.children].flatMap(x => x.querySelector('h1') ? [...x.children] : [x]) : [...copy.children]; k.forEach((x, i) => { if (x.matches('.sr')) return; x.classList.add('mo-h', 'mo-h' + Math.min(4, i)); x.addEventListener('animationend', e => { if (e.target === x) x.classList.remove('mo-h', 'mo-h' + Math.min(4, i)); }); }); } });
    if (FINE) each(n, CARDS, x => x.classList.add('mo-glow'));
    if (off()) return;
    const L = []; each(n, RISE, x => { if (!seen.has(x)) { seen.add(x); L.push(x); } });
    const tops = L.map(x => x.getBoundingClientRect().top);
    L.forEach((x, i) => { if (tops[i] < innerHeight * .92 && tops[i] !== 0) return; x.classList.add('mo-rv'); if (x.previousElementSibling && x.matches('.pal,.tune,li')) x.style.setProperty('--mo-d', [...x.parentNode.children].indexOf(x) % 2 * .1 + 's'); show.observe(x); });
  }
  const main = document.querySelector('main');
  if (!document.querySelector('.hero') && !document.querySelector('#view')) { main.classList.add('mo-text'); document.body.style.position = 'relative'; document.body.style.isolation = 'isolate'; field(document.body, true); }
  scan(main); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.isConnected && !n.matches('.mo-field')) scan(n); }))).observe(main, {childList: true, subtree: true});

  const bar = add('div', 'mo-prog'); document.body.append(bar);
  const prog = () => { const h = root.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; }; addEventListener('scroll', prog, {passive: true}); addEventListener('resize', prog); prog();
})();
