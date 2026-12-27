/* Snow on request: a snowflake button on every page. It snows until the button is pressed again, also when moving between pages. */
(() => {
  const root = document.documentElement, KEY = 'chanart_snow_v1', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('a11y-reduce-motion');
  const st = document.createElement('style'); st.textContent = `
#snow-btn{--b:calc(max(20px,env(safe-area-inset-bottom,0px)) + 72px);position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:var(--b);z-index:118;width:58px;height:58px;border-radius:50%;border:0;padding:0;cursor:pointer;background:#06323B;color:#EAF6F8;display:grid;place-items:center;box-shadow:0 0 0 3px #fff,0 10px 26px rgba(0,0,0,.45);transition:transform .25s,background .25s,color .25s}
#snow-btn:hover{transform:scale(1.07)}#snow-btn svg{width:32px;height:32px}#snow-btn:focus-visible{outline:3px solid #FFB000;outline-offset:4px}
#snow-btn[aria-pressed=true]{background:#F7FCFF;color:#0B6F82;box-shadow:0 0 0 3px #19C3DC,0 10px 26px rgba(0,0,0,.45)}
#snow-cv{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:110;opacity:0;transition:opacity .9s}#snow-cv.on{opacity:1}
body:has(#nl-badge-frame) #snow-btn{--b:164px}
html.has-bar #snow-btn{--b:calc(max(12px,env(safe-area-inset-bottom,0px)) + 152px)}
@media (max-width:760px){html.has-bar #snow-btn{--b:calc(max(12px,env(safe-area-inset-bottom,0px)) + 188px)}html.has-bar body:has(#nl-badge-frame) #snow-btn{--b:238px}}
@media (max-width:760px){#snow-btn{width:48px;height:48px;margin-right:5px}#snow-btn svg{width:27px;height:27px}}
@media print{#snow-btn,#snow-cv{display:none!important}}`;
  document.head.append(st);
  const btn = document.createElement('button'); btn.id = 'snow-btn'; btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + [0, 60, 120, 180, 240, 300].map(a => '<path transform="rotate(' + a + ' 12 12)" d="M12 12V2.6M9.4 4.4L12 7l2.6-2.6M10.2 8.6L12 10.4l1.8-1.8"/>').join('') + '</svg>';
  const cv = document.createElement('canvas'); cv.id = 'snow-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.append(btn, cv);
  const c = cv.getContext('2d'); let on = false, run = 0, W = 0, H = 0, F = [], last = 0, wind = 0, aim = 0, t0 = 0;

  /* a soft flake, with a cool rim so it also shows on the light sections */
  const soft = document.createElement('canvas'); soft.width = soft.height = 32;
  { const s = soft.getContext('2d'), g = s.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(.72, 'rgba(110,175,195,.8)'); g.addColorStop(1, 'rgba(150,200,214,0)'); s.fillStyle = g; s.fillRect(0, 0, 32, 32); }
  const star = document.createElement('canvas'); star.width = star.height = 64;
  { const s = star.getContext('2d'); s.translate(32, 32); s.lineCap = 'round'; [['rgba(70,145,168,.85)', 6.5], ['#fff', 3.4]].forEach(([k, w]) => { s.strokeStyle = k; s.lineWidth = w; for (let i = 0; i < 6; i++) { s.rotate(Math.PI / 3); s.beginPath(); s.moveTo(0, 0); s.lineTo(0, -27); s.moveTo(-7, -23); s.lineTo(0, -16); s.lineTo(7, -23); s.stroke(); } }); }

  const flake = top => { const z = Math.random(); return {x: Math.random() * W, y: top ? -30 - Math.random() * H : Math.random() * H, z, s: 3 + z * z * 10, v: 28 + z * 62, p: Math.random() * 6.3, w: .5 + Math.random() * .9, star: z > .72 && Math.random() < .5, r: Math.random() * 6.3}; };
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; const n = Math.round(Math.min(240, 60 + W * H / 6500)); while (F.length > n) F.pop(); while (F.length < n) F.push(flake(true)); };
  function draw(t) {
    run = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (document.hidden) return; c.clearRect(0, 0, W, H); wind += (aim - wind) * .02;
    for (const f of F) {
      f.y += f.v * dt; f.x += (Math.sin(t / 1000 * f.w + f.p) * 14 + wind * (.4 + f.z)) * dt; f.r += dt * .5 * f.w;
      if (f.y > H + 20) Object.assign(f, flake(true), {y: -20}); if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20;
      c.globalAlpha = .45 + f.z * .55;
      if (f.star) { const q = f.s * 1.9; c.setTransform(Math.cos(f.r), Math.sin(f.r), -Math.sin(f.r), Math.cos(f.r), f.x, f.y); c.drawImage(star, -q / 2, -q / 2, q, q); c.setTransform(1, 0, 0, 1, 0, 0); }
      else c.drawImage(soft, f.x - f.s / 2, f.y - f.s / 2, f.s, f.s);
    }
    if (on || t - t0 < 1000) run = requestAnimationFrame(draw); else { c.clearRect(0, 0, W, H); F = []; }
  }
  const go = () => { if (!run && (on || F.length)) { last = performance.now(); run = requestAnimationFrame(draw); } };
  function set(v, quiet) {
    on = v; if (v) { size(); if (quiet) F.forEach(f => { f.y = Math.random() * H; }); } else t0 = performance.now(); cv.classList.toggle('on', v); go();
    btn.setAttribute('aria-pressed', v); btn.setAttribute('aria-label', 'שלג יורד'); btn.title = v ? 'לעצור את השלג' : 'להוריד שלג'; try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch (e) {}
  }
  btn.onclick = () => set(!on); addEventListener('resize', () => { if (on) size(); }); document.addEventListener('visibilitychange', go);
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') aim = (e.clientX / innerWidth - .5) * 60; }, {passive: true});
  let was = calm(); new MutationObserver(() => { const n = calm(); if (n && !was && on) set(false); was = n; }).observe(root, {attributes: true, attributeFilter: ['class']});
  let keep = false; try { keep = sessionStorage.getItem(KEY) === '1'; } catch (e) {} set(keep && !calm(), true);
})();
