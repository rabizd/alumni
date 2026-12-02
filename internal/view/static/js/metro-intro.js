/*!
 * Metro Intro — M2 Yenikapı → Vezneciler–İstanbul Ü. piksel giriş animasyonu
 *
 * Kullanım: sayfanın en altına (body kapanmadan önce) önce ayar objesini,
 * sonra bu dosyayı ekleyin. Ayarlar (hepsi isteğe bağlı):
 *   window.METRO_INTRO_CONFIG = {
 *     siteName: 'MEZUNLAR AĞI',      // son karttaki site adı
 *     title: 'HOŞ GELDİN, MEZUN!',   // son karttaki başlık
 *     from: 'halic',                 // 'halic' (köprü manzarası) veya 'yenikapi'
 *     oncePerSession: true,          // aynı sekmede bir kez göster
 *     speed: 1,                      // 1.3 → %30 daha hızlı
 *     respectReducedMotion: true,    // "hareketi azalt" açıksa gösterme
 *     onEnd: function () {}          // animasyon bitince / geçilince
 *   };
 *
 * Elle oynatmak için:  MetroIntro.play()   Atlamak için: MetroIntro.skip()
 * Bitince document üzerinde 'metrointro:end' olayı da tetiklenir.
 */
(() => {
  'use strict';

  const CFG = Object.assign({
    siteName: 'MEZUNLAR AĞI',
    title: 'HOŞ GELDİN, MEZUN!',
    from: 'halic',          // 'halic' veya 'yenikapi'
    speed: 1,
    oncePerSession: false,
    autostart: true,
    respectReducedMotion: true,
    names: null,            // mezun adları: LED tabelalarda kayar
    onEnd: null,
  }, window.METRO_INTRO_CONFIG || {});

  const W = 320, H = 180;
  let ctx = null;

  // ---------- yardımcılar ----------
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const easeIn = k => k * k * k;
  const easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const easeOutBack = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const FROM_HALIC = CFG.from !== 'yenikapi';
  const ROUTE = FROM_HALIC
    ? { start: 'HALİÇ', header: 'HACIOSMAN - YENİKAPI', target: 3,
        stations: [['TAKSİM', 40], ['ŞİŞHANE', 100], ['HALİÇ', 160], ['VEZNECİLER', 220], ['YENİKAPI', 280]] }
    : { start: 'YENİKAPI', header: 'YENİKAPI - HACIOSMAN', target: 1,
        stations: [['YENİKAPI', 40], ['VEZNECİLER', 100], ['HALİÇ', 160], ['ŞİŞHANE', 220], ['TAKSİM', 280]] };
  const TRAIN_IN = FROM_HALIC ? 1.4 : 0.6; // trenin perona girdiği an
  let VIEW_END = -Infinity;                 // vagon camında manzaranın bittiği nokta
  const walkFrame = t => ['a', 'idle', 'b', 'idle'][Math.floor(t * 7) % 4];

  // ---------- 3x5 piksel font (Türkçe karakterli) ----------
  const GSRC = {
    A: '010,101,111,101,101', B: '110,101,110,101,110', C: '011,100,100,100,011', D: '110,101,101,101,110',
    E: '111,100,110,100,111', F: '111,100,110,100,100', G: '011,100,101,101,011', H: '101,101,111,101,101',
    I: '111,010,010,010,111', J: '001,001,001,101,010', K: '101,101,110,101,101', L: '100,100,100,100,111',
    M: '10001,11011,10101,10001,10001', N: '1001,1101,1011,1001,1001', O: '010,101,101,101,010',
    P: '110,101,110,100,100', Q: '010,101,101,110,011', R: '110,101,110,101,101', S: '011,100,010,001,110',
    T: '111,010,010,010,010', U: '101,101,101,101,111', V: '101,101,101,010,010', W: '10001,10001,10101,11011,10001',
    X: '101,101,010,101,101', Y: '101,101,010,010,010', Z: '111,001,010,100,111',
    0: '111,101,101,101,111', 1: '010,110,010,010,111', 2: '111,001,111,100,111', 3: '110,001,010,001,110',
    4: '101,101,111,001,001', 5: '111,100,110,001,110', 6: '011,100,111,101,111', 7: '111,001,010,010,010',
    8: '111,101,111,101,111', 9: '111,101,111,001,110',
    '-': '000,000,111,000,000', '.': '0,0,0,0,1', ',': '0,0,0,1,1', '!': '1,1,1,0,1', ':': '0,1,0,1,0',
    "'": '1,1,0,0,0', '?': '110,001,010,000,010', '/': '001,001,010,100,100',
  };
  const GL = {};
  for (const k in GSRC) { const rows = GSRC[k].split(','); GL[k] = { rows, w: rows[0].length }; }
  const MARKS = { 'İ': ['I', 'dot'], 'Ü': ['U', 'uml'], 'Ö': ['O', 'uml'], 'Ç': ['C', 'ced'], 'Ş': ['S', 'ced'], 'Ğ': ['G', 'brv'] };
  const up = s => String(s).toLocaleUpperCase('tr-TR');
  const glyphOf = ch => { const m = MARKS[ch]; return { g: GL[m ? m[0] : ch], mark: m && m[1] }; };

  function textW(s, sc = 1) {
    let w = 0;
    for (const ch of up(s)) {
      if (ch === ' ') { w += 3 * sc; continue; }
      const { g } = glyphOf(ch);
      w += ((g ? g.w : 3) + 1) * sc;
    }
    return Math.max(0, w - sc);
  }
  function text(s, x, y, sc = 1, c = '#fff', align = 'left') {
    s = up(s);
    if (align === 'center') x -= Math.floor(textW(s, sc) / 2);
    else if (align === 'right') x -= textW(s, sc);
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = c;
    for (const ch of s) {
      if (ch === ' ') { x += 3 * sc; continue; }
      const { g, mark } = glyphOf(ch);
      if (!g) { x += 4 * sc; continue; }
      for (let ry = 0; ry < 5; ry++) {
        const row = g.rows[ry];
        for (let rx = 0; rx < g.w; rx++) if (row[rx] === '1') ctx.fillRect(x + rx * sc, y + ry * sc, sc, sc);
      }
      if (mark) {
        const mid = Math.floor(g.w / 2);
        const px = (a, b) => ctx.fillRect(x + a * sc, y + b * sc, sc, sc);
        if (mark === 'dot') px(mid, -2);
        else if (mark === 'uml') { px(0, -2); px(g.w - 1, -2); }
        else if (mark === 'ced') px(mid, 5);
        else if (mark === 'brv') { px(0, -2); px(g.w - 1, -2); px(mid, -1); }
      }
      x += (g.w + 1) * sc;
    }
  }

  // ---------- karakter spriteları (12 px genişlik) ----------
  const PAL = {
    h: '#2b1d16', H: '#4a3226', s: '#eab68c', S: '#c98e66', e: '#1a1a1a', w: '#ffffff',
    o: '#d9573b', O: '#a83e2a', b: '#2f4a7a', B: '#213659', j: '#3b5f9e', J: '#2c4777',
    k: '#26262b', K: '#e9e9e9', g: '#1c1c26', G: '#3a3a52', c: '#121218', t: '#f2c230',
    d: '#f5f0e1', r: '#c0262d', m: '#9b4a3a', v: '#8a1c2b',
  };

  const BACK_TOP = [
    '....hhhh....',
    '...hhhhhh...',
    '..hhhhhhhh..',
    '..hhhhhhhh..',
    '..hhhhhhhh..',
    '..hhhhhhhh..',
    '..shhhhhhs..',
    '...hhhhhh...',
    '....SSSS....',
    '..oooooooo..',
    '.oobbbbbboo.',
    '.obbbbbbbbo.',
    '.obBBBBBBbo.',
    '.obbbbbbbbo.',
    '.obbbbbbbbo.',
    '.obbBBBBbbo.',
    '.obbbbbbbbo.',
    '.s.bbbbbb.s.',
    '...oooooo...',
    '...jjjjjj...',
    '...jjjjjj...',
    '...jjJjjj...',
  ];
  const LEGS_BACK = {
    idle: ['...jj..jj...', '...jj..jj...', '...jj..jj...', '...jJ..Jj...', '...kk..kk...', '..kkk..kkk..'],
    a: ['...jj..jj...', '...jj..jj...', '...jJ..jj...', '...kk..Jj...', '...KK..kk...', '.......kkk..'],
    b: ['...jj..jj...', '...jj..jj...', '...jj..Jj...', '...jJ..kk...', '...kk..KK...', '..kkk.......'],
  };

  const FRONT_TOP = [
    '....hhhh....',
    '...hhhhhh...',
    '..hhhhhhhh..',
    '..hhhhhhhh..',
    '..hhsssshh..',
    '..ssessess..',
    '..ssssssss..',
    '...ssmmss...',
    '....SSSS....',
    '..oooooooo..',
    '.oobooooboo.',
    '.oobooooboo.',
    '.oobooooboo.',
    '.oobOOOOboo.',
    '.oobOooOboo.',
    '.ooOOOOOOoo.',
    '.oooooooooo.',
    '.s.oooooo.s.',
    '...oooooo...',
    '...jjjjjj...',
    '...jjjjjj...',
    '...jjJjjj...',
  ];
  const LEGS_FRONT = {
    idle: LEGS_BACK.idle,
    a: ['...jj..jj...', '...jj..jj...', '...jj..jJ...', '...jJ..kk...', '...kk.......', '..kkk.......'],
    b: ['...jj..jj...', '...jj..jj...', '...Jj..jj...', '...kk..Jj...', '.......kk...', '.......kkk..'],
  };

  // Mezun (önden): kep + cübbe + stol
  const GRAD_FRONT = [
    '.cccccccccc.',
    'ccccccccccct',
    '...cccccc..t',
    '..hhhhhhhh.t',
    '..hhsssshh.t',
    '..ssessess..',
    '..ssssssss..',
    '...smmmms...',
    '....SSSS....',
    '..gvggggvg..',
    '.ggvggggvgg.',
    '.ggvggggvgg.',
    '.ggvggggvgg.',
    '.gGvggggvGg.',
    '.ggvggggvgg.',
    '.gggggggggg.',
    '.gggggggggg.',
    '.s.gggggg.s.',
    '..gggggggg..',
    '..gggggggg..',
    '..gGggggGg..',
    '..gggggggg..',
    '..gggggggg..',
    '..gggggggg..',
    '..gggggggg..',
    '...gggggg...',
  ];
  const LEGS_GRAD = {
    idle: ['...kk..kk...', '..kkk..kkk..'],
    a: ['...kk.......', '..kkk..kk...'],
    b: ['.......kk...', '...kk..kkk..'],
  };

  // Mezun (yandan, sağa yürüyor)
  const GRAD_SIDE = [
    '..ccccccccc.',
    '.ccccccccccc',
    '.t..cccccc..',
    '.t.hhhhhhh..',
    '.t.hhhhsss..',
    '...hhhhsess.',
    '...hhhsssss.',
    '....hsssmS..',
    '.....SSS....',
    '....ggvgg...',
    '...gggvggg..',
    '...gggvggg..',
    '...gGggvgg..',
    '...gGggvgg..',
    '...gGggggg..',
    '...gGgggsd..',
    '...gGggggd..',
    '...ggggggg..',
    '..gggggggg..',
    '..gggggggg..',
    '..gggggggg..',
    '..gggggggg..',
    '..ggggggggg.',
    '..ggggggggg.',
    '..ggggggggg.',
    '...gggggg...',
  ];
  const LEGS_SIDE = {
    idle: ['....kk......', '....kkkk....'],
    a: ['..kk...kk...', '.kkk...kkkk.'],
    b: ['....kkk.....', '....kkkk....'],
  };

  const CAP_A = ['.cccccccccc.', 'ccccccccccct', '...cccccc..t', '...........t'];
  const CAP_B = ['.....cc.....', '...cccccc...', '.cccccccccc.', '...cccccc...', '.....cc.t...', '........t...'];

  function spr(rows, x, y, sc, skip, color) {
    for (let ry = 0; ry < rows.length; ry++) {
      const row = rows[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === '.' || (skip && skip.indexOf(ch) >= 0)) continue;
        ctx.fillStyle = color || PAL[ch];
        ctx.fillRect(x + rx * sc, y + ry * sc, sc, sc);
      }
    }
  }

  function student(kind, x, feetY, sc, o = {}) {
    const f = o.frame || 'idle';
    let rows;
    if (kind === 'back') rows = BACK_TOP.concat(LEGS_BACK[f]);
    else if (kind === 'front') rows = FRONT_TOP.concat(LEGS_FRONT[f]);
    else if (kind === 'grad') rows = GRAD_FRONT.concat(LEGS_GRAD[f]);
    else rows = GRAD_SIDE.concat(LEGS_SIDE[f]);
    x = Math.round(x);
    const y = Math.round(feetY - rows.length * sc);
    if (kind === 'back' && o.lookUp) {
      const d = o.lookUp * sc;
      spr(rows.slice(8), x, y + 8 * sc, sc, o.skip, o.color);
      r(x + 4 * sc, y + 7 * sc, 4 * sc, sc, PAL.S);
      spr(rows.slice(0, 8), x, y - d, sc, o.skip, o.color);
      return;
    }
    spr(rows, x, y, sc, o.skip, o.color);
    if (kind === 'grad' && !o.color) { // diploma
      r(x + 11 * sc, y + 13 * sc, sc, 6 * sc, PAL.d);
      r(x + 11 * sc, y + 15 * sc, sc, sc, PAL.r);
    }
  }

  // ---------- LED tabela (kayan yazı) ----------
  let clock = 0; // renderFrame'in genel zamanı: tabela sahneler arasında kaldığı yerden kayar
  const LED_MSG = (Array.isArray(CFG.names) && CFG.names.length
    ? 'MEZUNLARIMIZ - ' + CFG.names.join(' - ') + ' - '
    : 'MEZUNLAR AĞINA HOŞ GELDİNİZ - ');
  const LED_W = textW(LED_MSG, 1) + 3; // sondaki boşluk dahil bir tur
  function ledBoard(x, y, w, h) {
    r(x - 1, y - 1, w + 2, h + 2, '#55595f');
    r(x, y, w, h, '#0a0a0a');
    ctx.save(); ctx.beginPath(); ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.clip();
    const ty = y + Math.floor((h - 5) / 2);
    for (let sx = x - ((clock * 26) % LED_W); sx < x + w; sx += LED_W) text(LED_MSG, sx, ty, 1, '#ffb000');
    ctx.restore();
    // nokta matris dokusu
    for (let gy = y + 1; gy < y + h - 1; gy += 2) r(x + 1, gy, w - 2, 1, 'rgba(0,0,0,0.35)');
  }

  // ---------- istasyon ----------
  function drawWall(name, sub) {
    r(0, 0, W, 26, '#2b2e35');
    r(20, 0, 1, 5, '#555'); r(80, 0, 1, 5, '#555'); ledBoard(8, 5, 84, 11);
    for (const x of [10, 90, 170, 250]) { r(x, 20, 60, 3, '#fff4d6'); r(x, 23, 60, 1, '#8c8778'); }
    r(0, 26, W, 102, '#dcd6c6');
    for (let y = 26; y < 128; y += 8) {
      r(0, y, W, 1, '#c9c2ae');
      const o = ((y - 26) / 8) % 2 ? 8 : 0;
      for (let x = o; x < W; x += 16) r(x, y, 1, 8, '#c9c2ae');
    }
    r(0, 40, W, 5, '#1f9a4a'); r(0, 45, W, 1, '#15753a');
    const pw = Math.max(textW(name, 3), sub ? textW(sub, 1) : 0) + 24;
    const px = Math.round(160 - pw / 2), ph = sub ? 40 : 30;
    r(px, 60, pw, ph, '#1d3557'); r(px, 60, pw, 1, '#36507a'); r(px, 60 + ph - 1, pw, 1, '#0f1f36');
    text(name, 160, 68, 3, '#ffffff', 'center');
    if (sub) text(sub, 160, 90, 1, '#cfe3ff', 'center');
    r(0, 124, W, 16, '#25221e'); r(0, 124, W, 1, '#3a3630');
    r(0, 131, W, 1, '#8a847b'); r(0, 136, W, 1, '#6c665e');
  }
  function drawPlatform() {
    r(0, 140, W, 40, '#a49e92');
    r(0, 140, W, 6, '#e6c02c');
    for (let x = 1; x < W; x += 4) { r(x, 141, 1, 1, '#bf9a1c'); r(x + 2, 143, 1, 1, '#bf9a1c'); }
    r(0, 146, W, 2, '#8c867a');
    for (const y of [158, 172]) r(0, y, W, 1, '#958f83');
    for (let x = 0; x < W; x += 40) r(x, 148, 1, 32, '#958f83');
  }
  function drawSign(name) {
    const w = textW(name, 1) + 30, x = Math.round(160 - w / 2);
    r(x + 10, 0, 1, 6, '#555'); r(x + w - 11, 0, 1, 6, '#555');
    r(x, 6, w, 14, '#1d3557'); r(x, 6, w, 1, '#36507a'); r(x, 19, w, 1, '#0f1f36');
    r(x + 4, 9, 14, 8, '#1f9a4a'); text('M2', x + 11, 11, 1, '#fff', 'center');
    text(name, x + 22, 11, 1, '#fff');
  }

  // ---------- Haliç köprüsü manzarası ----------
  const SKY = [[0, '#28284f'], [14, '#3d3263'], [28, '#6a3f78'], [42, '#a3507a'], [56, '#d8705f'], [70, '#f19a55'], [84, '#f8c873']];
  const SIL = '#3a2c48', SIL2 = '#2f2340', LIT = '#ffcf6e';
  function semi(cx, by, rad, c) { for (let dy = 0; dy < rad; dy++) { const w = Math.round(Math.sqrt(rad * rad - dy * dy)); r(cx - w, by - dy - 1, w * 2, 1, c); } }
  function minaret(x, top, base, c) { r(x, top, 2, base - top, c); r(x - 1, top + 6, 4, 1, c); r(x - 1, top + 12, 4, 1, c); r(x, top - 3, 1, 3, c); r(x + 1, top - 2, 1, 2, c); }
  function drawHalicView(t) {
    for (let y = 0; y < 100; y++) {
      let c = SKY[0][1], nx = null;
      for (let i = 0; i < SKY.length; i++) if (y >= SKY[i][0]) { c = SKY[i][1]; nx = SKY[i + 1]; }
      r(0, y, W, 1, c);
      if (nx && nx[0] - y > 0 && nx[0] - y <= 2) for (let x = y % 2; x < W; x += 2) r(x, y, 1, 1, nx[1]);
    }
    for (let dy = -11; dy <= 11; dy++) { const w = Math.round(Math.sqrt(121 - dy * dy)); r(226 - w, 86 + dy, w * 2, 1, '#fff0b8'); }
    for (let i = 0; i < 5; i++) {
      const x = (rnd(i) * W + t * (8 + i * 3)) % (W + 20) - 10, y = 30 + rnd(i + 5) * 26 + Math.sin(t * 2 + i) * 2;
      const f = Math.floor(t * 6 + i) % 2;
      r(x - 2, y - f, 2, 1, '#ffffff'); r(x, y, 1, 1, '#ffffff'); r(x + 1, y - f, 2, 1, '#ffffff');
    }
    // Beyoğlu yamacı + Galata Kulesi
    for (let x = 0; x < 160; x++) {
      const top = Math.round(80 + 5 * Math.sin(x / 23) + (x > 120 ? (x - 120) * 0.45 : 0));
      r(x, top, 1, 101 - top, SIL);
      if (rnd(x * 3.1) > 0.55) { const bh = 2 + Math.floor(rnd(x * 7.7) * 7); r(x, top - bh, 1, bh, SIL); }
      if (rnd(x * 5.3) > 0.9) r(x, top + 3 + Math.floor(rnd(x) * 12), 1, 1, LIT);
    }
    r(58, 52, 9, 30, SIL); r(56, 57, 13, 2, SIL);
    for (let i = 0; i < 10; i++) { const w = 1 + i; r(62.5 - w / 2, 42 + i, w, 1, SIL); }
    r(60, 61, 1, 2, LIT); r(64, 61, 1, 2, LIT); r(62, 68, 1, 2, LIT);
    // Tarihi yarımada: Süleymaniye + Yeni Cami
    for (let x = 160; x < W; x++) {
      const top = Math.round(84 - (x - 160) * 0.06 + 3 * Math.sin(x / 17));
      r(x, top, 1, 101 - top, SIL);
      if (rnd(x * 2.3) > 0.6) { const bh = 2 + Math.floor(rnd(x * 4.1) * 5); r(x, top - bh, 1, bh, SIL); }
      if (rnd(x * 6.7) > 0.9) r(x, top + 3 + Math.floor(rnd(x + 1) * 10), 1, 1, LIT);
    }
    r(248, 70, 29, 10, SIL2); semi(262, 70, 13, SIL2); r(261, 53, 2, 4, SIL2);
    semi(246, 76, 7, SIL2); semi(278, 76, 7, SIL2); semi(240, 80, 4, SIL2); semi(284, 80, 4, SIL2);
    minaret(234, 42, 80, SIL2); minaret(240, 50, 80, SIL2); minaret(284, 50, 80, SIL2); minaret(290, 42, 80, SIL2);
    r(186, 88, 22, 12, SIL2); semi(197, 88, 8, SIL2); semi(188, 92, 4, SIL2); semi(206, 92, 4, SIL2);
    minaret(181, 68, 98, SIL2); minaret(212, 68, 98, SIL2);
    // su, Galata Köprüsü, vapur
    r(0, 100, W, 24, '#3d3f74');
    r(110, 100, 110, 2, '#2a2038'); for (let x = 114; x < 220; x += 12) r(x, 102, 2, 3, '#2a2038');
    for (let i = 0; i < 14; i++) {
      const y = 104 + Math.floor(rnd(i) * 19), x = ((rnd(i + 3) * W + t * 6 * (i % 3 + 1)) % W);
      r(x, y, 6 + Math.floor(rnd(i + 9) * 10), 1, '#565a95');
    }
    for (let y = 102; y < 124; y++) {
      const spread = 4 + (y - 102) * 0.7;
      const x = 226 + (rnd(y * 7 + Math.floor(t * 6)) - 0.5) * spread * 2;
      r(x, y, 3, 1, '#f8d27f');
    }
    const fx = ((40 + t * 9) % (W + 40)) - 20;
    r(fx, 112, 18, 3, '#f4f1e8'); r(fx + 1, 115, 16, 1, '#2a2038'); r(fx + 3, 108, 11, 4, '#f4f1e8');
    r(fx + 4, 109, 9, 1, '#2a3a58'); r(fx + 8, 104, 2, 4, '#1b1b22'); r(fx + 8, 105, 2, 1, '#f2c230');
    // köprünün beyaz pilonu ve askı kabloları
    r(298, 0, 4, 112, '#eef1f4'); r(301, 0, 1, 112, '#c4cad1');
    for (let i = 0; i < 4; i++) {
      const y0 = 6 + i * 8, x1 = 150 + i * 30;
      const n = 298 - x1;
      for (let k = 0; k < n; k++) r(298 - k, y0 + Math.round(k * (112 - y0) / n), 1, 1, 'rgba(223,227,232,0.5)');
    }
    // istasyon çatısı
    r(0, 0, W, 8, '#e9ecef'); r(0, 8, W, 2, '#b7bec6');
    for (let x = 3; x < W; x += 6) r(x, 0, 1, 8, '#cfd5db');
    r(20, 10, 1, 3, '#555'); r(80, 10, 1, 3, '#555'); ledBoard(8, 13, 84, 11);
    // korkuluk + ray yatağı
    r(0, 112, W, 12, 'rgba(169,196,214,0.28)'); r(0, 112, W, 2, '#e8ecef');
    for (let x = 0; x < W; x += 24) r(x, 112, 2, 12, '#d0d6db');
    r(0, 124, W, 16, '#25221e'); r(0, 124, W, 1, '#3a3630');
    r(0, 131, W, 1, '#8a847b'); r(0, 136, W, 1, '#6c665e');
  }

  // ---------- tren ----------
  const CAR_W = 260, CAR_STEP = 266, NCARS = 4, DOORS = [50, 176], DOOR_W = 34;
  const TARGET = CAR_STEP + 50 + 17; // 2. vagonun 1. kapısının ortası

  function drawCab(edge, dy, dir) {
    const L = 22;
    for (let i = 0; i < L; i++) {
      const j = L - 1 - i; // uca uzaklık
      const cx = dir < 0 ? edge - 1 - i : edge + i;
      const top = 59 + Math.max(0, 5 - j) * 2, bot = 138 - Math.max(0, 3 - j) * 2;
      r(cx, top + dy, 1, bot - top, '#cdd1d7');
      r(cx, top + dy, 1, 1, '#7a7f87');
      r(cx, 104 + dy, 1, 4, '#1f9a4a');
      if (bot > 126) r(cx, 126 + dy, 1, bot - 126, '#9ca2aa');
      if (j >= 3 && j <= 17) r(cx, 66 + dy, 1, 26, '#1b2633');
      if (j >= 6 && j <= 8) r(cx, 70 + dy + (j - 6) * 3, 1, 6, '#4b5d70');
      if (j >= 5 && j <= 15) { r(cx, 61 + dy, 1, 3, '#111'); if (j % 2) r(cx, 62 + dy, 1, 1, '#ffb000'); }
      if (j >= 1 && j <= 4) r(cx, 116 + dy, 1, 3, dir < 0 ? '#ffe680' : '#e03030');
    }
  }
  function drawDoorInterior(x, y) {
    r(x, y, 34, 64, '#e4dcc0'); r(x, y, 34, 3, '#fffbe8');
    r(x + 5, y + 12, 24, 16, '#26323d'); r(x + 5, y + 12, 24, 1, '#6d737b');
    r(x, y + 30, 5, 14, '#2b6e58'); r(x + 29, y + 30, 5, 14, '#2b6e58');
    r(x, y + 50, 34, 14, '#8b8f96'); r(x, y + 50, 34, 1, '#767a81');
    r(x + 7, y, 1, 50, '#a9aeb6'); r(x + 26, y, 1, 50, '#a9aeb6');
  }
  function drawLeaf(x, y) {
    r(x, y, 17, 64, '#bcc1c8'); r(x, y, 1, 64, '#e2e5e9'); r(x + 16, y, 1, 64, '#8e949c');
    r(x + 3, y + 6, 11, 26, '#6d737b');
    r(x + 4, y + 7, 9, 24, '#c9c2a4'); r(x + 4, y + 7, 9, 3, '#fff6d8');
    r(x + 4, y + 13, 9, 8, '#26323d'); r(x + 4, y + 21, 9, 10, '#2b6e58');
    r(x + 1, y + 44, 15, 2, '#e6c02c');
  }
  function drawCar(cx, dy, k, open, hook) {
    if (k > 0) r(cx - 6, 64 + dy, 6, 70, '#3b3e44');
    if (k === 0) drawCab(cx, dy, -1);
    if (k === NCARS - 1) drawCab(cx + CAR_W, dy, 1);
    r(cx, 52 + dy, CAR_W, 3, '#5f646b'); r(cx, 55 + dy, CAR_W, 4, '#7a7f87');
    r(cx, 59 + dy, CAR_W, 79, '#cdd1d7'); r(cx, 59 + dy, CAR_W, 2, '#e6e9ed');
    r(cx, 104 + dy, CAR_W, 4, '#1f9a4a'); r(cx, 108 + dy, CAR_W, 1, '#15753a');
    r(cx, 126 + dy, CAR_W, 12, '#9ca2aa'); r(cx, 126 + dy, CAR_W, 1, '#80868e');
    for (const [wx, ww] of [[8, 34], [92, 36], [132, 36], [218, 34]]) {
      const x = cx + wx, y = 67 + dy;
      r(x - 1, y - 1, ww + 2, 32, '#6d737b');
      r(x, y, ww, 30, '#c9c2a4'); r(x, y, ww, 3, '#fff6d8');
      r(x, y + 9, ww, 12, '#26323d'); r(x, y + 21, ww, 9, '#2b6e58');
      r(x + 3, y + 4, 1, 12, 'rgba(255,255,255,0.35)'); r(x + 5, y + 4, 1, 7, 'rgba(255,255,255,0.25)');
    }
    for (let di = 0; di < DOORS.length; di++) {
      const dx = cx + DOORS[di], y = 74 + dy;
      r(dx - 2, y - 2, DOOR_W + 4, 66, '#7d838b');
      drawDoorInterior(dx, y);
      if (hook && k === 1 && di === 0) hook(dx, dy);
      const o = Math.round(open * 16);
      drawLeaf(dx - o, y); drawLeaf(dx + 17 + o, y);
    }
  }
  function drawTrain(tx, open, dy, hook) {
    const base = Math.round(tx - TARGET);
    for (let k = 0; k < NCARS; k++) {
      const cx = base + k * CAR_STEP;
      if (cx > W + 40 || cx + CAR_W < -40) continue;
      drawCar(cx, dy, k, open, hook);
    }
  }

  // ---------- vagon içi ----------
  function viewColumn(sx, wy, wh, off) {
    const vx = Math.floor(sx + off * 0.12), hz = wy + Math.floor(wh * 0.55);
    const a = Math.floor(wh * 0.2);
    r(sx, wy, 1, a, '#6a3f78'); r(sx, wy + a, 1, a, '#d8705f'); r(sx, wy + 2 * a, 1, hz - wy - 2 * a, '#f3a65a');
    const sh = 4 + Math.floor(3 * Math.sin(vx / 13) + 2 * Math.sin(vx / 5.3));
    r(sx, hz - sh, 1, sh, SIL);
    const m = ((vx % 61) + 61) % 61;
    if (m === 0 || m === 9) r(sx, hz - sh - 10, 1, 10, SIL);
    if (m >= 2 && m <= 7) { const d = 4 - Math.abs(m - 4.5); r(sx, hz - sh - d, 1, d, SIL); }
    r(sx, hz, 1, wy + wh - hz, '#3d3f74');
    if (rnd(vx * 3 + Math.floor(off / 30)) > 0.82) r(sx, hz + 2 + Math.floor(rnd(vx) * (wy + wh - hz - 3)), 1, 1, '#f8c873');
    r(sx, wy + wh - 6, 1, 1, '#e8ecef');
    if (((Math.floor(sx + off) % 46) + 46) % 46 < 2) r(sx, wy, 1, wh, '#e8ecef');
  }
  function outsideColumn(sx, wy, wh, wx, speed, W0, S0) {
    if (wx < VIEW_END) { viewColumn(sx, wy, wh, wx - sx); return; }
    if (wx >= W0) {
      r(sx, wy, 1, wh, '#d9d3c2');
      for (const gy of [12, 24, 36]) if (gy < wh) r(sx, wy + gy, 1, 1, '#c3bca8');
      if (wx % 12 === 0) r(sx, wy, 1, wh, '#c3bca8');
      r(sx, wy + 6, 1, 3, '#1f9a4a');
      if (S0 != null && wx >= S0 && wx < S0 + 52) r(sx, wy + 15, 1, 16, '#1d3557');
      r(sx, wy + wh - 7, 1, 7, '#a39d91');
    } else {
      r(sx, wy, 1, wh, '#11151b');
      r(sx, wy + 8, 1, 1, '#252c35'); r(sx, wy + 12, 1, 1, '#1d232b');
      const len = 2 + speed / 18, m = ((wx % 64) + 64) % 64;
      if (m < len) r(sx, wy + Math.floor(wh * 0.45), 1, 2, '#ffe2a0');
      if (((((wx + 31) % 97) + 97) % 97) < len * 0.6) r(sx, wy + wh - 10, 1, 1, '#8a6d3a');
    }
  }
  function windowPane(x, y, w, h, off, speed, W0, S0) {
    r(x - 2, y - 2, w + 4, h + 4, '#9aa0a8');
    for (let sx = x; sx < x + w; sx++) outsideColumn(sx, y, h, Math.floor(sx + off), speed, W0, S0);
    r(x, y, w, 1, 'rgba(255,255,255,0.18)');
  }
  function drawMiniMap(x, y, t) {
    r(x, y, 88, 12, '#1b2027'); r(x, y, 88, 1, '#3a414b');
    r(x + 6, y + 6, 76, 1, '#1f9a4a');
    const blink = Math.floor(t * 4) % 2 === 0;
    for (let i = 0; i < 5; i++) {
      const sx = x + 8 + i * 18;
      const T = ROUTE.target;
      r(sx - 1, y + 5, 3, 3, i < T ? '#6b7280' : i === T ? (blink ? '#ff4d3d' : '#7a2018') : '#e8e8e8');
    }
    const p = (t * 0.6) % 1;
    r(x + 9 + (ROUTE.target - 1) * 18 + p * 16, y + 3, 1, 1, '#ffe066');
  }
  function drawInterior(off, speed, W0, S0, t) {
    r(0, 0, W, H, '#e7e3d8');
    r(0, 0, W, 18, '#d3cfc3'); r(0, 18, W, 1, '#b9b5a9');
    r(16, 6, 128, 4, '#fffbea'); r(176, 6, 128, 4, '#fffbea');
    r(16, 10, 128, 1, '#e5e0cf'); r(176, 10, 128, 1, '#e5e0cf');
    r(26, 24, 92, 14, '#cfcabd'); text('OKU - ÜRET - PAYLAŞ', 72, 29, 1, '#4b4f57', 'center');
    ledBoard(208, 25, 86, 12);
    windowPane(26, 46, 92, 50, off, speed, W0, S0);
    windowPane(202, 46, 92, 50, off, speed, W0, S0);
    r(136, 34, 48, 118, '#8d939b');
    r(138, 36, 22, 116, '#c3c8cf'); r(160, 36, 22, 116, '#b9bec6'); r(159, 36, 2, 116, '#6f757d');
    windowPane(143, 50, 12, 44, off, speed, W0, S0);
    windowPane(165, 50, 12, 44, off, speed, W0, S0);
    r(140, 104, 40, 2, '#e6c02c');
    if (S0 != null) {
      ctx.save(); ctx.beginPath();
      ctx.rect(26, 46, 92, 50); ctx.rect(202, 46, 92, 50); ctx.rect(143, 50, 12, 44); ctx.rect(165, 50, 12, 44);
      ctx.clip();
      const cx = S0 - off + 26;
      text('VEZNECİLER', cx, 64, 1, '#ffffff', 'center');
      text('İSTANBUL Ü.', cx, 72, 1, '#cfe3ff', 'center');
      ctx.restore();
    }
    drawMiniMap(116, 22, t);
    for (const x of [22, 198]) {
      r(x, 104, 100, 30, '#2c6f59'); r(x, 104, 100, 3, '#3c8a70'); r(x, 134, 100, 6, '#1f4f40');
    }
    r(0, 150, W, 30, '#7f838a'); r(0, 150, W, 2, '#6b6f76');
    for (let i = 0; i < 40; i++) r(rnd(i) * W, 153 + rnd(i + 99) * 26, 1, 1, '#9a9ea5');
    r(190, 18, 3, 162, '#c3c8cf'); r(190, 18, 1, 162, '#eef0f3'); r(192, 18, 1, 162, '#9aa0a8');
  }

  // ---------- efektler ----------
  function burst(cx, cy, dt) {
    if (dt < 0 || dt > 0.8) return;
    ctx.globalAlpha = 1 - dt / 0.8;
    const rad = 6 + dt * 60;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      r(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.8, 2, 2, '#fff6c0');
    }
    for (let i = 0; i < 14; i++) {
      const a = rnd(i) * Math.PI * 2, sp = 30 + rnd(i + 7) * 50;
      const x = cx + Math.cos(a) * sp * dt, y = cy + Math.sin(a) * sp * dt + 30 * dt * dt;
      const c = i % 3 ? '#f2c230' : '#ffffff';
      r(x, y, 1, 1, c); r(x - 1, y, 1, 1, c); r(x + 1, y, 1, 1, c); r(x, y - 1, 1, 1, c); r(x, y + 1, 1, 1, c);
    }
    ctx.globalAlpha = 1;
  }
  const CONF = ['#f2c230', '#1f9a4a', '#e0302a', '#3b82f6', '#ffffff', '#d9573b'];
  function confetti(t0, t, cx, cy, n, seed) {
    const dt = t - t0;
    if (dt < 0 || dt > 3.5) return;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (rnd(i + seed) - 0.5) * 2.2, sp = 50 + rnd(i + seed + 50) * 70;
      const x = cx + Math.cos(a) * sp * dt + Math.sin(dt * 6 + i) * 3;
      const y = cy + Math.sin(a) * sp * dt + 60 * dt * dt;
      if (y > H) continue;
      r(x, y, i % 3 === 0 ? 2 : 1, Math.floor(dt * 10 + i) % 2 ? 2 : 1, CONF[i % CONF.length]);
    }
  }
  function corners(x, y, w, h, len, c) {
    r(x, y, len, 2, c); r(x, y, 2, len, c);
    r(x + w - len, y, len, 2, c); r(x + w - 2, y, 2, len, c);
    r(x, y + h - 2, len, 2, c); r(x, y + h - len, 2, len, c);
    r(x + w - len, y + h - 2, len, 2, c); r(x + w - 2, y + h - len, 2, len, c);
  }

  // ---------- sahneler ----------
  // 1) Yenikapı: arkadan, tren gelir, biner
  function sceneYenikapi(t) {
    if (FROM_HALIC) drawHalicView(t); else drawWall('YENİKAPI');
    const tx = t < TRAIN_IN ? 1260 : lerp(1260, 160, easeOut(prog(t, TRAIN_IN, 3.0)));
    const open = t < 3.0 ? 0 : t < 3.5 ? easeInOut(prog(t, 3.0, 3.5)) : t < 5.0 ? 1 : 1 - easeInOut(prog(t, 5.0, 5.5));
    const feet = t > 3.6 ? Math.round(lerp(176, 137, prog(t, 3.6, 4.9))) : 176;
    const frame = t > 3.6 && t < 4.9 ? walkFrame(t) : 'idle';
    const inside = feet < 141;
    drawTrain(tx, open, 0, inside ? (dx, dy) => {
      ctx.save(); ctx.beginPath(); ctx.rect(dx, 74 + dy, 34, 64); ctx.clip();
      student('back', 148, feet, 2, { frame });
      ctx.restore();
    } : null);
    drawPlatform();
    if (!inside) student('back', 148, feet, 2, { frame });
    drawSign(ROUTE.start);
  }

  // 2) Vagon içi: arkadan, başını kaldırır
  function sceneRide(t) {
    if (FROM_HALIC) {           // köprüden yavaşça çıkıp tünele girer
      VIEW_END = 560;
      drawInterior(80 * t + 140 * t * t, 80 + 280 * t, Infinity, null, t);
      VIEW_END = -Infinity;
    } else drawInterior(400 * t, 400, Infinity, null, t);
    student('back', 142, 190, 3, { lookUp: t > 0.8 ? 1 : 0 });
  }

  // 3) Yüz yakın plan
  function sceneFace(t) {
    r(0, 0, W, H, '#e7e3d8');
    r(0, 0, W, 18, '#d3cfc3'); r(16, 6, 128, 4, '#fffbea'); r(176, 6, 128, 4, '#fffbea');
    windowPane(16, 36, 288, 60, 400 * (t + 1.7), 400, Infinity, null);
    r(0, 112, W, 68, '#2c6f59'); r(0, 112, W, 3, '#3c8a70');

    const S = 4, ox = 112, oy = 74;
    const look = easeInOut(prog(t, 0.55, 0.8));
    const lift = look > 0.5 ? 1 : 0;
    const focus = prog(t, 1.3, 1.45);
    const P = (x, y, w, h, c) => r(ox + x * S, oy + y * S, w * S, h * S, c);
    const Ph = (x, y, w, h, c) => r(ox + x * S, oy + (y - lift) * S, w * S, h * S, c);
    const HC = PAL.h, SK = PAL.s, SD = PAL.S;

    P(1, 21, 22, 6, '#d9573b'); P(0, 23, 24, 4, '#d9573b');
    P(2, 22, 2, 5, '#2f4a7a'); P(20, 22, 2, 5, '#2f4a7a');
    P(9, 18, 6, 4, SD);
    P(5, 20, 14, 2, '#a83e2a'); P(7, 22, 10, 1, '#a83e2a');
    P(9, 22, 1, 4, '#f3efe6'); P(14, 22, 1, 4, '#f3efe6');

    Ph(5, 5, 14, 15, SK);
    Ph(4, 10, 1, 4, SD); Ph(19, 10, 1, 4, SD);
    Ph(7, 0, 10, 1, HC); Ph(5, 1, 14, 1, HC); Ph(4, 2, 16, 4, HC); Ph(3, 4, 2, 6, HC); Ph(19, 4, 2, 6, HC);
    Ph(5, 6, 3, 1, HC); Ph(9, 6, 4, 1, HC); Ph(14, 6, 4, 1, HC); Ph(5, 7, 1, 1, HC); Ph(11, 7, 1, 1, HC); Ph(17, 7, 1, 1, HC);
    Ph(8, 1, 4, 1, PAL.H); Ph(6, 2, 3, 1, PAL.H);

    const by = look > 0.6 ? 8 : 9;
    Ph(7, by, 3, 1, HC); Ph(14, by, 3, 1, HC);
    if (focus > 0.5) { Ph(9, by + 1, 1, 1, HC); Ph(14, by + 1, 1, 1, HC); }

    const blink = t > 0.25 && t < 0.37;
    if (blink) { Ph(7, 12, 3, 1, '#3a2a22'); Ph(14, 12, 3, 1, '#3a2a22'); }
    else {
      Ph(7, 11, 3, 2, '#ffffff'); Ph(14, 11, 3, 2, '#ffffff');
      const py = look > 0.5 ? 11 : 12;
      Ph(8, py, 1, 1, '#1a1a1a'); Ph(15, py, 1, 1, '#1a1a1a');
      const gy = oy + (py - lift) * S;
      r(ox + 8 * S, gy, 1, 1, '#ffffff'); r(ox + 15 * S, gy, 1, 1, '#ffffff');
      if (look > 0.5) { r(ox + 8 * S + 2, gy + 2, 1, 1, '#3fd07a'); r(ox + 15 * S + 2, gy + 2, 1, 1, '#3fd07a'); }
      if (focus > 0.5) { Ph(7, 12, 3, 1, SK); Ph(14, 12, 3, 1, SK); }
    }
    Ph(11, 14, 2, 1, SD); Ph(12, 13, 1, 1, SD);
    Ph(6, 14, 2, 1, '#e8977a'); Ph(16, 14, 2, 1, '#e8977a');
    Ph(10, 16, 4, 1, PAL.m);
    if (focus > 0.5) Ph(14, 15, 1, 1, PAL.m);
    Ph(7, 19, 10, 1, '#d9a07a');
  }

  // 4) Hat haritası: Vezneciler'i gözüne kestirir
  function sceneMap(t) {
    r(0, 0, W, H, '#e7e3d8');
    r(12, 30, 296, 122, '#8d939b'); r(14, 32, 292, 118, '#f6f5f0');
    r(14, 32, 292, 18, '#1f9a4a');
    r(20, 36, 16, 10, '#ffffff'); text('M2', 28, 39, 1, '#1f9a4a', 'center');
    text(ROUTE.header, 42, 39, 1, '#ffffff');
    const ly = 92, T = ROUTE.target, tx = ROUTE.stations[T][1], px = ROUTE.stations[T - 1][1];
    r(30, ly - 2, 268, 4, '#1f9a4a');
    r(298, ly - 3, 2, 6, '#1f9a4a'); r(300, ly - 2, 2, 4, '#1f9a4a'); r(302, ly - 1, 2, 2, '#1f9a4a');
    ROUTE.stations.forEach(([n, x], i) => {
      r(x - 3, ly - 3, 7, 7, '#1f9a4a');
      r(x - 2, ly - 2, 5, 5, i < T ? '#b8bcc2' : '#ffffff');
      text(n, x, ly + 9, 1, i < T ? '#9aa0a8' : '#2a2f36', 'center');
    });
    text('İSTANBUL Ü.', tx, ly + 17, 1, '#2a2f36', 'center');
    if (Math.floor(t * 4) % 2 === 0) r(tx - 2, ly - 2, 5, 5, '#ff4d3d');
    const p = (t * 0.4) % 1;
    r(lerp(px + 4, tx - 6, p), ly - 1, 2, 2, '#ffe066');

    if (t > 0.3) {
      const k = easeOutBack(prog(t, 0.3, 1.1));
      const bx = lerp(20, tx - 26, k), by = lerp(36, 82, k), bw = lerp(280, 52, k), bh = lerp(110, 38, k);
      corners(bx, by, bw, bh, 6, '#e0302a');
    }
    if (t > 1.1) {
      const dt = (t - 1.1) % 0.8, rad = 4 + dt * 18;
      ctx.globalAlpha = 1 - dt / 0.8;
      r(tx - rad, ly - rad, rad * 2 + 1, 1, '#e0302a'); r(tx - rad, ly + rad, rad * 2 + 1, 1, '#e0302a');
      r(tx - rad, ly - rad, 1, rad * 2 + 1, '#e0302a'); r(tx + rad, ly - rad, 1, rad * 2 + 1, '#e0302a');
      ctx.globalAlpha = 1;
    }
    if (t > 1.4) {
      r(tx - 28, 66, 56, 11, '#e0302a'); r(tx - 2, 77, 4, 2, '#e0302a');
      text('SONRAKİ DURAK', tx, 69, 1, '#ffffff', 'center');
    }
  }

  // 5) Yavaşlama + anons
  function sceneArrive(t) {
    const T = 3, tt = Math.min(t, T);
    const speed = 400 * (1 - tt / T);
    const off = 3000 + 400 * (tt - (tt * tt) / (2 * T));
    const shake = t > 3.0 && t < 3.12 ? 1 : 0;
    ctx.setTransform(1, 0, 0, 1, shake, 0);
    drawInterior(off, speed, 3610, 3810, t);
    student('back', 142, 190, 3, {});
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    if (t > 0.3) {
      const y = Math.round(lerp(-32, 3, easeOut(prog(t, 0.3, 0.55))));
      r(14, y, 292, 31, '#0f151c'); r(14, y, 292, 1, '#1f9a4a'); r(14, y + 30, 292, 1, '#1f9a4a');
      r(22, y + 12, 3, 6, '#f2c230'); r(25, y + 10, 3, 10, '#f2c230');
      if (Math.floor(t * 6) % 2) { r(30, y + 11, 1, 8, '#f2c230'); r(33, y + 9, 1, 12, '#f2c230'); }
      text('SONRAKİ İSTASYON', 42, y + 7, 1, '#f2c230');
      const full = 'VEZNECİLER - İSTANBUL Ü.';
      const n = Math.floor(clamp((t - 0.6) * 18, 0, full.length));
      text(full.slice(0, n), 42, y + 17, 2, '#ffffff');
    }
  }

  // 6) Vezneciler: önden — mezun olarak iner, çıkar, tren gider
  const TC = 1.4 + 1.2 * (5 / 24); // eşikten geçtiği an
  function sceneVezneciler(t) {
    drawWall('VEZNECİLER', 'İSTANBUL ÜNİVERSİTESİ');
    const dy = t < 0.12 ? 1 : 0;
    const tx = t > 6.8 ? 160 - 1500 * easeIn(prog(t, 6.8, 9.0)) : 160;
    const open = t < 0.6 ? 0 : t < 1.1 ? easeInOut(prog(t, 0.6, 1.1)) : t < 6.0 ? 1 : 1 - easeInOut(prog(t, 6.0, 6.5));

    let feet = 136, x = 148, view = 'front', frame = 'idle';
    if (t >= 1.4) feet = Math.round(lerp(136, 160, prog(t, 1.4, 2.6)));
    if (t > 1.4 && t < 2.6) frame = walkFrame(t);
    const hop = t > 2.75 && t < 3.05 ? Math.round(Math.sin(Math.PI * prog(t, 2.75, 3.05)) * 4) : 0;
    if (t >= 3.8) { view = 'side'; x = Math.round(lerp(148, 350, prog(t, 3.8, 6.0))); frame = walkFrame(t); }
    const inside = feet < 141;

    drawTrain(tx, open, dy, inside ? (dx, ddy) => {
      ctx.save(); ctx.beginPath(); ctx.rect(dx, 74 + ddy, 34, 64); ctx.clip();
      student('front', x, feet, 2, { frame });
      ctx.restore();
    } : null);
    drawPlatform();

    const dt = t - TC;
    if (!inside && x < W + 30) {
      let grad = true, white = false;
      if (dt < 0.36) { grad = Math.floor(dt / 0.06) % 2 === 1; white = dt < 0.08; }
      const capAir = t > 2.8 && t < 3.7;
      if (view === 'side') student('side', x, feet, 2, { frame });
      else if (grad) student('grad', x, feet - hop, 2, { frame, skip: capAir ? 'ct' : null, color: white ? '#ffffff' : null });
      else student('front', x, feet, 2, { frame, color: white ? '#ffffff' : null });
      if (capAir) {
        const cy = feet - 56 - hop - Math.sin(Math.PI * prog(t, 2.8, 3.7)) * 40;
        spr(Math.floor(t * 10) % 2 ? CAP_B : CAP_A, x, Math.round(cy), 2);
      }
    }
    burst(160, feet - 30, dt);
    confetti(2.95, t, 160, 70, 46, 7);
    drawSign('VEZNECİLER - İSTANBUL Ü.');
  }

  // 7) Kapanış kartı
  function sceneTitle(t) {
    r(0, 0, W, H, '#0d1016');
    for (let i = 0; i < 36; i++) {
      const x = (rnd(i) * W + Math.sin(t * 2 + i) * 4) | 0;
      const y = ((t * (18 + rnd(i + 3) * 20) + rnd(i + 9) * 200) % 200) - 10;
      r(x, y, 1, 2, CONF[i % CONF.length]);
    }
    ctx.globalAlpha = prog(t, 0.1, 0.6);
    spr(CAP_A, 148, 46, 2, null, '#e8e8e8'); r(170, 48, 2, 6, '#f2c230');
    text(CFG.title, 160, 70, 3, '#f2c230', 'center');
    text(CFG.siteName, 160, 100, 2, '#e8e8e8', 'center');
    r(110, 116, 100, 2, '#1f9a4a');
    text(ROUTE.start + ' - VEZNECİLER', 160, 124, 1, '#8a919c', 'center');
    ctx.globalAlpha = 1;
  }

  // ---------- zaman çizelgesi ----------
  const TOTAL = 29.2;
  // Sahne bazında tempo: [bitiş zamanı, hız çarpanı]. Toplam ≈ 15.5 sn.
  const PACE = [...(FROM_HALIC ? [[1.4, 1.0]] : []), [5.9, 2.0], [7.6, 1.7], [9.6, 1.5], [12.6, 2.0], [15.8, 1.8], [19.6, 1.45], [22.6, 1.9], [26.0, 2.2], [99, 1.6]];
  const pace = t => { for (const [end, k] of PACE) if (t < end) return k; return 1; };
  function renderFrame(t) {
    clock = t;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (t < 5.9) sceneYenikapi(t);
    else if (t < 7.6) sceneRide(t - 5.9);
    else if (t < 9.6) sceneFace(t - 7.6);
    else if (t < 12.6) sceneMap(t - 9.6);
    else if (t < 15.8) sceneArrive(t - 12.6);
    else if (t < 26.0) sceneVezneciler(t - 15.8);
    else sceneTitle(t - 26.0);
    let a = t < 0.7 ? 1 - t / 0.7 : 0;
    for (const c of [5.9, 12.6, 15.8, 26.0]) { const d = Math.abs(t - c); if (d < 0.2) a = Math.max(a, 1 - d / 0.2); }
    if (a > 0) r(0, 0, W, H, 'rgba(0,0,0,' + a.toFixed(3) + ')');
  }

  // ---------- ses (isteğe bağlı) ----------
  let actx = null, rumbleGain = null, master = null, soundOn = false;
  function initAudio() {
    if (actx) return;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain(); master.gain.value = 0.8; master.connect(actx.destination);
      const len = actx.sampleRate * 2, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      const src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      rumbleGain = actx.createGain(); rumbleGain.gain.value = 0;
      src.connect(lp); lp.connect(rumbleGain); rumbleGain.connect(master); src.start();
    } catch (e) { actx = null; }
  }
  function tone(freq, start, dur, vol = 0.18, type = 'sine') {
    if (!actx || !soundOn) return;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    const t0 = actx.currentTime + start;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const chime = () => { tone(659, 0, 0.5); tone(523, 0.28, 0.7); };
  const sparkle = () => { [880, 1175, 1568, 2093].forEach((f, i) => tone(f, i * 0.06, 0.35, 0.08, 'triangle')); };
  const pop = () => { tone(392, 0, 0.15, 0.12, 'square'); tone(784, 0.08, 0.3, 0.08, 'triangle'); };
  // Kadın Türkçe ses seçimi: bilinen kadın sesleri önce, erkek sesler en son.
  const FEMALE = /yelda|emel|seda|filiz|zeynep|google t[üu]rk|female|kad[ıi]n/i;
  const MALE = /tolga|ahmet|cem|male|erkek/i;
  let voices = [];
  const loadVoices = () => { try { voices = speechSynthesis.getVoices() || []; } catch (e) {} };
  if ('speechSynthesis' in window) {
    loadVoices();
    try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) {}
  }
  function pickVoice() {
    const tr = voices.filter(v => /^tr/i.test(v.lang));
    return tr.find(v => FEMALE.test(v.name)) || tr.find(v => !MALE.test(v.name)) || tr[0] || null;
  }
  function announce() {
    if (!soundOn || !('speechSynthesis' in window)) return;
    try {
      loadVoices();
      const u = new SpeechSynthesisUtterance('Sonraki istasyon: Vezneciler, İstanbul Üniversitesi.');
      u.lang = 'tr-TR'; u.rate = 1.0;
      const v = pickVoice();
      if (v) u.voice = v;
      // Kadın sesi bulunamazsa sesi inceltir
      u.pitch = v && FEMALE.test(v.name) ? 1.05 : 1.35;
      speechSynthesis.speak(u);
    } catch (e) { /* yoksay */ }
  }
  function rumbleLevel(t) {
    if (t < 5.9) return t < TRAIN_IN ? 0.05 : t < 3.0 ? 0.9 * (1 - prog(t, TRAIN_IN, 3.0)) + 0.05 : 0.05;
    if (t < 12.6) return t < 7.6 ? 1 : 0.6;
    if (t < 15.8) return 1 - prog(t, 12.6, 15.6) * 0.95;
    if (t < 26) { const tt = t - 15.8; return tt > 6.8 && tt < 9.6 ? Math.sin(Math.PI * prog(tt, 6.8, 9.6)) * 0.9 : 0.05; }
    return 0;
  }
  const EVENTS = [
    { t: 3.0, f: chime }, { t: 5.0, f: chime }, { t: 13.0, f: announce },
    { t: 15.8 + 0.6, f: chime }, { t: 15.8 + TC, f: sparkle }, { t: 15.8 + 2.8, f: pop }, { t: 15.8 + 6.0, f: chime },
  ];

  // ---------- DOM / oynatıcı ----------
  let root = null, raf = 0, running = false, done = false, prevOverflow = '';
  const CSS = `
#metro-intro{position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:center;justify-content:center;transition:opacity .6s ease}
#metro-intro canvas{width:min(100vw,calc(100vh*16/9));height:min(100vh,calc(100vw*9/16));image-rendering:crisp-edges;image-rendering:pixelated;display:block}
#metro-intro .mi-btn{position:absolute;bottom:16px;font:700 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;color:#fff;background:rgba(0,0,0,.55);border:2px solid rgba(255,255,255,.85);padding:8px 12px;cursor:pointer;border-radius:0}
#metro-intro .mi-btn:hover{background:#1f9a4a}
#metro-intro .mi-skip{right:16px}#metro-intro .mi-sound{left:16px}`;

  function finish() {
    if (done) return;
    done = true; running = false;
    cancelAnimationFrame(raf);
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
    try { if (actx) actx.close(); } catch (e) {}
    actx = null; rumbleGain = null;
    if (root) {
      root.style.opacity = '0';
      const el = root;
      setTimeout(() => {
        el.remove();
        document.documentElement.style.overflow = prevOverflow;
        if (typeof CFG.onEnd === 'function') CFG.onEnd();
        document.dispatchEvent(new CustomEvent('metrointro:end'));
      }, 600);
    }
    window.removeEventListener('keydown', onKey);
  }
  const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } };

  function play() {
    if (running) return;
    running = true; done = false;
    if (!document.getElementById('metro-intro-css')) {
      const st = document.createElement('style'); st.id = 'metro-intro-css'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    root = document.createElement('div');
    root.id = 'metro-intro';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Giriş animasyonu');
    root.innerHTML = `<canvas width="${W}" height="${H}" aria-hidden="true"></canvas>
      <button class="mi-btn mi-skip" type="button">GEÇ ›</button>`;
    document.body.appendChild(root);
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    ctx = root.querySelector('canvas').getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Ses şimdilik kapalı: "SESİ AÇ" düğmesi yok, soundOn false kalır.
    root.querySelector('.mi-skip').addEventListener('click', finish);
    window.addEventListener('keydown', onKey);

    let t = 0, last = null;
    const loop = now => {
      if (done) return;
      if (last === null) last = now;
      const dt = Math.min(0.1, (now - last) / 1000) * CFG.speed;
      last = now;
      const prev = t; t += dt * pace(t);
      renderFrame(Math.min(t, TOTAL));
      for (const ev of EVENTS) if (prev < ev.t && t >= ev.t) ev.f();
      if (rumbleGain && actx) rumbleGain.gain.setTargetAtTime(soundOn ? rumbleLevel(t) * 0.35 : 0, actx.currentTime, 0.08);
      if (t >= TOTAL - 0.6) { finish(); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function auto() {
    if (!CFG.autostart) return;
    if (CFG.respectReducedMotion && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (CFG.oncePerSession) {
      try { if (sessionStorage.getItem('metroIntroSeen')) return; sessionStorage.setItem('metroIntroSeen', '1'); } catch (e) {}
    }
    play();
  }

  window.MetroIntro = {
    play, skip: finish, duration: TOTAL,
    // test/önizleme için: verilen 2D context'e t saniyesindeki kareyi çizer
    _render(c, t) { ctx = c; renderFrame(t); },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})();
