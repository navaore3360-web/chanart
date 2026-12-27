/* Snow on request: a snowflake button on every page. It snows until the button is pressed again, also when moving between pages. */
(() => {
  const root = document.documentElement, KEY = 'chanart_snow_v1', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('a11y-reduce-motion');
  const st = document.createElement('style'); st.textContent = `
#snow-btn{position:fixed;right:max(20px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 92px);z-index:118;width:36px;height:36px;border-radius:50%;border:0;padding:0;cursor:pointer;background:#06323B;color:#EAF6F8;display:grid;place-items:center;box-shadow:0 0 0 2px #fff,0 6px 16px rgba(0,0,0,.35);transition:transform .25s,background .25s,color .25s}
#snow-btn:hover{transform:scale(1.08)}#snow-btn svg{width:20px;height:20px}#snow-btn::after{content:"";position:absolute;inset:-5px;border-radius:50%}#snow-btn:focus-visible{outline:3px solid #FFB000;outline-offset:3px}
#snow-btn[aria-pressed=true]{background:#F7FCFF;color:#0B6F82;box-shadow:0 0 0 2px #19C3DC,0 6px 16px rgba(0,0,0,.35)}
#snow-cv{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:110;opacity:0;transition:opacity .9s}#snow-cv.on{opacity:1}
@media (max-width:760px){#snow-btn{right:14px;top:calc(env(safe-area-inset-top,0px) + 86px)}}
@media print{#snow-btn,#snow-cv{display:none!important}}`;
  document.head.append(st);
  const btn = document.createElement('button'); btn.id = 'snow-btn'; btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + [0, 60, 120, 180, 240, 300].map(a => '<path transform="rotate(' + a + ' 12 12)" d="M12 12V2.6M9.4 4.4L12 7l2.6-2.6M10.2 8.6L12 10.4l1.8-1.8"/>').join('') + '</svg>';
  const cv = document.createElement('canvas'); cv.id = 'snow-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.append(btn, cv);
  const c = cv.getContext('2d'); let on = false, run = 0, W = 0, H = 0, F = [], last = 0, wind = 0, aim = 0, t0 = 0;

  /* the colour under each part of the screen: light dots on dark, deep dots on light, in the background's own hue */
  const CELL = 42, memo = new WeakMap(); let grid = [], cols = 0, looked = -1e9, moved = false;
  const parse = s => [...s.matchAll(/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)/g)].map(m => [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]).filter(k => k[3] > .5);
  const mean = L => [0, 1, 2].map(i => L.reduce((s, k) => s + k[i], 0) / L.length);
  function under(e) {
    for (; e && e.nodeType === 1; e = e.parentElement) {
      if (memo.has(e)) { const m = memo.get(e); if (m) return m; continue; }
      let k = null;
      if (e.tagName === 'IMG' && e.complete && e.naturalWidth) { try { const q = document.createElement('canvas'); q.width = q.height = 1; const z = q.getContext('2d'); z.drawImage(e, 0, 0, 1, 1); const d = z.getImageData(0, 0, 1, 1).data; if (d[3] > 200) k = [d[0], d[1], d[2]]; } catch (_) {} }
      else if (e.tagName === 'VIDEO') k = [20, 40, 46];
      if (!k) { const s = getComputedStyle(e), txt = (s.backgroundClip || s.webkitBackgroundClip || '').includes('text'), g = !txt && s.backgroundImage.includes('gradient') ? parse(s.backgroundImage) : [], b = txt ? [] : parse(s.backgroundColor); k = g.length ? mean(g) : b.length ? b[0] : null; }
      if (e.tagName !== 'IMG' || k) memo.set(e, k); if (k) return k;
    }
    return [3, 26, 31];
  }
  function ink([r, g, b]) {
    r /= 255; g /= 255; b /= 255; const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, bright = .299 * r + .587 * g + .114 * b, grey = hi ? d / hi < .12 : true;
    let h = grey || !d ? 190 : 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4);
    const s = .68, l = bright > .56 ? .36 : .93, A = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return 255 * (l - A * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return [f(0), f(8), f(4)];
  }
  function look() { cols = Math.ceil(W / CELL); const rows = Math.ceil(H / CELL), out = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push(ink(under(document.elementFromPoint(Math.min(W - 1, (i + .5) * CELL), Math.min(H - 1, (j + .5) * CELL))))); grid = out; }
  const shade = f => grid[Math.max(0, Math.min(grid.length - 1, Math.floor(Math.max(0, f.y) / CELL) * cols + Math.max(0, Math.min(cols - 1, Math.floor(f.x / CELL)))))];

  const flake = top => { const z = Math.random(); return {x: Math.random() * W, y: top ? -30 - Math.random() * H : Math.random() * H, z, s: 1.1 + z * z * 5.2, v: 26 + z * 60, p: Math.random() * 6.3, w: .5 + Math.random() * .9, k: null}; };
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; const n = Math.round(Math.min(240, 60 + W * H / 6500)); while (F.length > n) F.pop(); while (F.length < n) F.push(flake(true)); };
  function draw(t) {
    run = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (document.hidden) return; c.clearRect(0, 0, W, H); if (t - looked > (moved ? 110 : 700)) { look(); looked = t; moved = false; } wind += (aim - wind) * .02;
    for (const f of F) {
      f.y += f.v * dt; f.x += (Math.sin(t / 1000 * f.w + f.p) * 14 + wind * (.4 + f.z)) * dt;
      if (f.y > H + 20) Object.assign(f, flake(true), {y: -12, k: null}); if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20;
      const k = shade(f); if (!f.k) f.k = k.slice(); else for (let i = 0; i < 3; i++) f.k[i] += (k[i] - f.k[i]) * Math.min(1, dt * 9);
      c.globalAlpha = .5 + f.z * .45; c.fillStyle = 'rgb(' + f.k.map(Math.round) + ')'; c.beginPath(); c.arc(f.x, f.y, f.s, 0, 6.2832); c.fill();
    }
    if (on || t - t0 < 1000) run = requestAnimationFrame(draw); else { c.clearRect(0, 0, W, H); F = []; }
  }
  const go = () => { if (!run && (on || F.length)) { last = performance.now(); run = requestAnimationFrame(draw); } };
  function set(v, quiet) {
    on = v; if (v) { size(); if (quiet) F.forEach(f => { f.y = Math.random() * H; }); } else t0 = performance.now(); cv.classList.toggle('on', v); go();
    btn.setAttribute('aria-pressed', v); btn.setAttribute('aria-label', 'שלג יורד'); btn.title = v ? 'לעצור את השלג' : 'להוריד שלג'; try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch (e) {}
  }
  addEventListener('scroll', () => { moved = true; }, {passive: true, capture: true});
  btn.onclick = () => set(!on); addEventListener('resize', () => { if (on) size(); }); document.addEventListener('visibilitychange', go);
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') aim = (e.clientX / innerWidth - .5) * 60; }, {passive: true});
  let was = calm(); new MutationObserver(() => { const n = calm(); if (n && !was && on) set(false); was = n; }).observe(root, {attributes: true, attributeFilter: ['class']});
  let keep = false; try { keep = sessionStorage.getItem(KEY) === '1'; } catch (e) {} set(keep && !calm(), true);
})();
