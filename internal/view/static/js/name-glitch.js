/*
 * Name glitch: after the metro intro ends, graduates' names fill a black screen
 * in dense rows that slide, flicker and cycle through neon colours, then fade out.
 * Names come from window.ALUMNI_NAMES (set by main.html, only for graduates).
 * Skip with the button, a click, Esc, Enter or Space.
 */
(() => {
  'use strict';

  const NEON = ['#ff2bd6', '#00f0ff', '#39ff14', '#fff200', '#ff6a00', '#b026ff', '#ff3864', '#ffffff'];
  const DURATION = 6000; // ms
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function play(names) {
    names = names.map(n => n.toLocaleUpperCase('tr-TR'));
    const root = document.createElement('div');
    root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;cursor:pointer;transition:opacity .6s ease';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Mezunlarımız: ' + names.slice(0, 20).join(', '));
    root.innerHTML = '<canvas aria-hidden="true" style="display:block;width:100%;height:100%"></canvas>'
      + '<button type="button" style="position:absolute;right:16px;bottom:16px;font:700 12px/1 ui-monospace,Menlo,Consolas,monospace;'
      + 'letter-spacing:.08em;color:#fff;background:rgba(0,0,0,.6);border:2px solid #fff;padding:8px 12px;cursor:pointer">GEÇ ›</button>';
    document.body.appendChild(root);
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, rows = [];

    // One row = the names joined into a long band, repeated so it can slide forever.
    function layout() {
      const dpr = window.devicePixelRatio || 1;
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rows = [];
      let y = 0;
      while (y < h) {
        const size = Math.round(rand(18, 64));
        const start = Math.floor(Math.random() * names.length);
        const band = names.slice(start).concat(names.slice(0, start)).join('  ·  ') + '  ·  ';
        ctx.font = '900 ' + size + 'px "Arial Black", Impact, system-ui, sans-serif';
        rows.push({
          y: y + size * 0.85, size, band, bandW: ctx.measureText(band).width,
          x: rand(0, 1000), speed: rand(40, 260) * (Math.random() < 0.5 ? -1 : 1),
          color: pick(NEON), nextColor: 0, outline: Math.random() < 0.3,
        });
        y += size * rand(0.9, 1.15);
      }
    }
    layout();
    window.addEventListener('resize', layout);

    let done = false, raf = 0, last = null, t0 = null;
    function draw(now) {
      if (done) return;
      if (t0 === null) { t0 = now; last = now; }
      const dt = (now - last) / 1000; last = now;
      const t = now - t0;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);

      for (const row of rows) {
        row.x = (row.x + row.speed * dt) % row.bandW;
        if (now > row.nextColor) { row.color = pick(NEON); row.nextColor = now + rand(60, 320); }
        if (Math.random() < 0.06) continue; // flicker: the row blinks out for a frame

        ctx.font = '900 ' + row.size + 'px "Arial Black", Impact, system-ui, sans-serif';
        const glitch = Math.random() < 0.08;
        const jx = glitch ? rand(-40, 40) : 0;
        const startX = -((row.x % row.bandW) + row.bandW) % row.bandW + jx;

        const paint = (dx, color, mode) => {
          ctx.globalCompositeOperation = mode;
          if (row.outline) { ctx.strokeStyle = color; ctx.lineWidth = 1.5; }
          else ctx.fillStyle = color;
          for (let x = startX + dx; x < w; x += row.bandW) {
            if (row.outline) ctx.strokeText(row.band, x, row.y);
            else ctx.fillText(row.band, x, row.y);
          }
        };

        if (glitch) {
          // RGB split: cyan and magenta copies pulled apart, added on top
          paint(-4, '#00f0ff', 'lighter');
          paint(4, '#ff2bd6', 'lighter');
          // a slice of the row torn sideways
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, row.y - row.size * rand(0.3, 0.8), w, row.size * rand(0.15, 0.35));
          ctx.clip();
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = pick(NEON);
          for (let x = startX + rand(-80, 80); x < w; x += row.bandW) ctx.fillText(row.band, x, row.y);
          ctx.restore();
        } else {
          paint(0, row.color, 'source-over');
        }
      }

      // one name at a time, big and white, in the middle
      ctx.globalCompositeOperation = 'source-over';
      const big = names[Math.floor(t / 280) % names.length];
      const bs = Math.min(w / (big.length * 0.75), h * 0.16);
      ctx.font = '900 ' + bs + 'px "Arial Black", Impact, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(0, h / 2 - bs * 0.75, w, bs * 1.1);
      if (Math.random() > 0.05) {
        const s = Math.random() < 0.15 ? rand(-6, 6) : 0;
        ctx.fillStyle = '#ff2bd6'; ctx.fillText(big, w / 2 - 3 + s, h / 2 + bs * 0.18);
        ctx.fillStyle = '#00f0ff'; ctx.fillText(big, w / 2 + 3 - s, h / 2 + bs * 0.18);
        ctx.fillStyle = '#fff'; ctx.fillText(big, w / 2, h / 2 + bs * 0.18);
      }
      ctx.textAlign = 'left';

      if (t >= DURATION) { finish(); return; }
      raf = requestAnimationFrame(draw);
    }

    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
      window.removeEventListener('keydown', onKey);
      root.style.opacity = '0';
      setTimeout(() => { root.remove(); document.documentElement.style.overflow = prevOverflow; }, 600);
    }
    const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } };
    window.addEventListener('keydown', onKey);
    root.addEventListener('click', finish);
    raf = requestAnimationFrame(draw);
  }

  document.addEventListener('metrointro:end', () => {
    const names = window.ALUMNI_NAMES;
    if (Array.isArray(names) && names.length) play(names);
  });
})();
