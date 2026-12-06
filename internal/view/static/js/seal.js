/*!
 * Dönen mühür — ana sayfadaki "Okulun mührü" bölümünün piksel çizimi.
 * Rektörlük binasının önündeki beton blok ve içinde kendi dikey ekseni etrafında dönen
 * bronz İ.Ü. mührü, giriş animasyonuyla aynı piksel dilinde (320x180, sert kenarlı büyütme).
 *
 * Kullanım:  Seal.draw(canvas, turn)   turn: 0 → 1 tam bir tur (kaydırma ilerlemesi).
 */
(() => {
  'use strict';

  const W = 320, H = 180;
  const CX = 165, CY = 84, R = 54, THICK = 7;            // disk merkezi, yarıçapı, kalınlığı
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

  // ---------- 3x5 piksel font: yalnızca mühürde geçen harfler (2 satır üst işaret payıyla) ----------
  const GL = {
    A: '010,101,111,101,101', B: '110,101,110,101,110', C: '011,100,100,100,011', E: '111,100,110,100,111',
    I: '111,010,010,010,111', L: '100,100,100,100,111', N: '1001,1101,1011,1001,1001', R: '110,101,110,101,101',
    S: '011,100,010,001,110', T: '111,010,010,010,010', U: '101,101,101,101,111', V: '101,101,101,010,010',
    '.': '0,0,0,0,1', 1: '010,110,010,010,111', 3: '110,001,010,001,110', 4: '101,101,111,001,001', 5: '111,100,110,001,110',
  };
  const glyph = ch => {
    const base = { 'İ': 'I', 'Ü': 'U' }[ch] || ch, rows = (GL[base] || '000,000,000,000,000').split(',');
    const mark = ch === 'İ' ? '010' : ch === 'Ü' ? '101' : null;
    return { rows, w: rows[0].length, mark };
  };

  // ---------- mühür yüzü: önce kabartma maskesi (0 dışarı, 1 zemin, 2 kabartma), sonra ışıklandırma ----------
  const N = 2 * R + 1;
  function sealFace() {
    const M = new Uint8Array(N * N);
    const set = (x, y) => { x = Math.round(x) + R; y = Math.round(y) + R; if (x >= 0 && y >= 0 && x < N && y < N && M[y * N + x]) M[y * N + x] = 2; };
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y);
      if (d <= R + 0.3) M[(y + R) * N + x + R] = (d >= R - 2.2 || (d >= 35.6 && d <= 37.2)) ? 2 : 1;
    }
    // Yazılar gerçek bir fontla (kalın, tırnaklı) 4 kat büyük bir tuvale çizilir: üstte her harf yaydaki
    // yerine döndürülür, altta "1453" düz durur. Sonra her piksel, altındaki 4x4 alanın ne kadarı
    // yazıyla doluysa ona göre yazı (3) sayılır: harfler düzgün biçimli ama keskin piksel kalır.
    const SS = 4, tc = document.createElement('canvas'); tc.width = tc.height = N * SS;
    const tx = tc.getContext('2d'), FONT = 'Georgia, "Times New Roman", serif', C0 = (R + 0.5) * SS;
    tx.fillStyle = '#fff'; tx.textAlign = 'center'; tx.textBaseline = 'alphabetic';
    tx.font = `bold ${10 * SS}px ${FONT}`;
    const TEXT = 'T.C. İSTANBUL ÜNİVERSİTESİ', RB = 40.6 * SS, TRACK = 0.7 * SS;   // RB: harflerin taban çizgisi
    const widths = [...TEXT].map(ch => tx.measureText(ch).width + TRACK);
    let along = -(widths.reduce((a, b) => a + b, 0) - TRACK) / 2;
    [...TEXT].forEach((ch, i) => {
      const phi = (along + (widths[i] - TRACK) / 2) / RB;           // 0 = tepe, saat yönünde
      tx.save(); tx.translate(C0 + Math.sin(phi) * RB, C0 - Math.cos(phi) * RB); tx.rotate(phi); tx.fillText(ch, 0, 0); tx.restore();
      along += widths[i];
    });
    const cov = tx.getImageData(0, 0, N * SS, N * SS).data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!M[y * N + x]) continue;
      let a = 0;
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) a += cov[((y * SS + j) * N * SS + x * SS + i) * 4 + 3];
      if (a / (SS * SS * 255) > 0.42) M[y * N + x] = 3;
    }
    // "1453": küçük boyutta fontla bulanıklaşıyor; elle çizilmiş piksel rakamlar, 2 kat, kalın
    let dx = -15;
    for (const ch of '1453') {
      const rows = GL[ch].split(',');
      for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 3; rx++) if (rows[ry][rx] === '1')
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const X = dx + rx * 2 + i + R, Y = 40 + ry * 2 + j + R; if (M[Y * N + X]) M[Y * N + X] = 3; }
      dx += 8;
    }
    for (const sx of [-24, 24]) for (const [dx, dy] of [[0, -2], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, -1], [0, 1], [-1, 2], [1, 2]]) set(sx + dx, 44 + dy);   // ★
    // amblem (gerçek mühürden ölçülerek): ortada üstü laleli, üst üste dizili diskler; iki yanda
    // yuvarlak başlı, kollarını V gibi kaldırmış figürler, gövdeleri birbirinden geçen kurdele
    // düğümü; altta iki loblu taban. Üstten geçen kurdele, altındakinden ince bir oluk ile ayrılır.
    const clear = (x, y) => { x = Math.round(x) + R; y = Math.round(y) + R; if (x >= 0 && y >= 0 && x < N && y < N && M[y * N + x]) M[y * N + x] = 1; };
    const blob = (cx, cy, rad, f = set) => { for (let y = -rad - 1; y <= rad + 1; y += 0.5) for (let x = -rad - 1; x <= rad + 1; x += 0.5) if (x * x + y * y <= rad * rad) f(cx + x, cy + y); };
    const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
    const strand = (p, w, over) => {
      if (over) for (let t = 0.08; t <= 0.92; t += 0.01) { const [x, y] = bez(p, t); blob(x, y, w / 2 + 1, clear); }
      for (let t = 0; t <= 1; t += 0.01) { const [x, y] = bez(p, t); blob(x, y, w / 2); }
    };
    const line = (x1, y1, x2, y2, w) => strand([[x1, y1], [x1 + (x2 - x1) / 3, y1 + (y2 - y1) / 3], [x1 + 2 * (x2 - x1) / 3, y1 + 2 * (y2 - y1) / 3], [x2, y2]], w);
    for (const sd of [-1, 1]) {
      const X = x => x * sd;
      strand([[X(15), -10], [X(27), -3], [X(25), 16], [X(9), 24]], 2.6);                 // dış kurdele: tabana iner
      strand([[X(15), -10], [X(4), -1], [X(5), 16], [X(21), 18]], 2.6, true);            // içten dönüp üstten geçen kurdele
      blob(X(22), 17, 2);                                                                 // kurdelenin kıvrık ucu
      line(X(23), -17.5, X(15.5), -10.5, 2.6); line(X(9), -17.5, X(15.5), -10.5, 2.6);   // V gibi kalkmış kollar
      blob(X(16), -22, 3.2);                                                              // baş
      line(X(1), -20.5, X(4), -26, 1.8);                                                  // lalenin kupa gibi açılan yaprakları
    }
    blob(0, -27, 1.8); line(0, -21, 0, -18.5, 2);                                         // lalenin tomurcuğu, sapı
    strand([[-14, 23], [-8, 31], [8, 31], [14, 23]], 3.2); blob(0, 26, 3);              // taban: hilal + ortada topuz
    for (let k = 0; k < 11; k++) {                                                        // diskler
      const y = Math.round(-18 + k * 3.4), hw = k % 2 ? 4.2 : 5.2;
      for (let x = -hw; x <= hw; x += 0.5) { clear(x, y - 1); set(x, y); if (Math.abs(x) < hw - 1) set(x, y + 1); }
    }

    // ışık sol üstten: kabartmanın sol üst kenarı parlar, sağ altı koyulaşır, zemine gölge düşer
    const tex = new Uint8ClampedArray(N * N * 4);
    const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? 0 : M[y * N + x];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const m = M[y * N + x], o = (y * N + x) * 4;
      if (!m) continue;
      let c;
      const d = Math.hypot(x - R, y - R);
      if (d > R - 0.8) c = '#3e2e16';
      else if (m === 3) c = at(x, y - 1) !== 3 && at(x - 1, y) !== 3 ? '#fff0b0' : '#f2cc70';
      else if (m === 2) c = at(x - 1, y - 1) !== 2 ? '#ffe39a' : at(x + 1, y + 1) !== 2 ? '#9a702c' : rnd(x * 7.1 + y * 3.3) > 0.86 ? '#e6b860' : '#d2a24a';
      else if (at(x - 1, y - 1) >= 2) c = '#3a2a12';
      else if (d > 39.5) c = rnd(x * 5.3 + y * 2.9) > 0.5 ? '#5e4420' : '#543c1c';   // yazı bandının zemini koyu: harfler öne çıkar
      else c = rnd(x * 1.7 + y * 9.1) > 0.93 ? '#6e7040' : rnd(x * 5.3 + y * 2.9) > 0.5 ? '#8a6630' : '#7c5a2a';
      const [rr, gg, bb] = hex(c);
      tex[o] = rr; tex[o + 1] = gg; tex[o + 2] = bb; tex[o + 3] = 255;
    }
    return tex;
  }
  // arka yüz: düz taş, ortada küçük bronz plaka
  function sealBack() {
    const tex = new Uint8ClampedArray(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - R, y - R), o = (y * N + x) * 4;
      if (d > R + 0.3) continue;
      let c = d > R - 0.8 ? '#4a463e' : d > R - 3 ? '#b2aca0' : rnd(x * 3.7 + y * 1.3) > 0.5 ? '#9a948a' : '#8c867c';
      if (d < 9) c = d > 7.6 ? '#5a4220' : '#b88a3c';
      const [rr, gg, bb] = hex(c);
      tex[o] = rr; tex[o + 1] = gg; tex[o + 2] = bb; tex[o + 3] = 255;
    }
    return tex;
  }

  // ---------- sabit sahne: Rektörlük cephesi, sokak, parke, çimen, beton blok, boşluk ----------
  function scene() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
    // pembe cephe + krem taş kısım (solda)
    r(0, 0, W, 112, '#e2a49a');
    for (let y = 0; y < 112; y += 4) for (let i = 0; i < W; i += 4) if (rnd(i * 3.1 + y) > 0.7) r(i, y, 1, 1, '#d8968c');
    r(0, 0, 44, 112, '#ece2cc');
    for (let y = 2; y < 112; y += 6) r(0, y, 44, 1, '#d8ccb2');
    r(0, 30, W, 4, '#f0e6d2'); r(0, 34, W, 1, '#c8b89c');                 // kat silmesi
    for (const px of [44, 96, 148, 200, 252, 304]) { r(px, 0, 8, 112, '#efe4cf'); r(px + 7, 0, 1, 112, '#cdbfa4'); }
    const win = (wx, wy, ww, wh) => {
      r(wx - 2, wy - 2, ww + 4, wh + 4, '#f2e8d4');
      r(wx, wy, ww, wh, '#34404e');
      for (let i = 0; i < ww; i++) { const a = Math.round(Math.sqrt(Math.max(0, (ww / 2) ** 2 - (i - ww / 2 + 0.5) ** 2)) * 0.6); r(wx + i, wy - a, 1, a, '#34404e'); r(wx + i, wy - a - 2, 1, 2, '#f2e8d4'); }
      r(wx + ww / 2, wy, 1, wh, '#e8dcc4'); r(wx, wy + wh * 0.45, ww, 1, '#e8dcc4');
      r(wx + 2, wy + 2, 2, wh * 0.4, '#6c7c8e'); r(wx + ww / 2 + 2, wy + wh * 0.5, 2, wh * 0.3, '#56667a');
      r(wx - 3, wy + wh + 2, ww + 6, 2, '#f2e8d4'); r(wx - 3, wy + wh + 4, ww + 6, 1, '#c8b89c');
    };
    for (const wx of [62, 114, 166, 218, 270]) { win(wx, 8, 16, 16); win(wx, 52, 16, 34); }
    win(12, 52, 20, 40); win(14, 6, 16, 18);
    // sağda ağaç (karşı kaldırımda, arabaların arkasında): aşağı doğru genişleyen gövde, dallar,
    // üst üste binen yaprak kümeleri; ışık sol üstten, aralardan arka plan görünür, yer yer sararmış
    const BARK = '#4a3a2c';
    for (let y = 50; y < 113; y++) {
      const w = 5 + (y > 102 ? (y - 102) * 0.6 : 0), bx = 298 - w / 2 + Math.sin(y / 9);
      r(bx, y, w, 1, BARK); r(bx, y, 1, 1, '#6a5640'); if (rnd(y * 3.3) > 0.6) r(bx + 2, y, 1, 1, '#3a2c20');
    }
    const branch = (x1, y1, x2, y2, w) => { for (let k = 0; k <= 1; k += 0.02) r(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, w, w, BARK); };
    branch(298, 66, 276, 38, 2); branch(299, 60, 318, 28, 2); branch(297, 78, 284, 60, 1); branch(300, 74, 314, 58, 1); branch(298, 56, 296, 18, 2);
    const CL = [[300, 30, 26], [276, 42, 18], [318, 46, 18], [288, 10, 20], [312, 8, 18], [282, 64, 12], [314, 70, 12], [300, 52, 20], [266, 26, 12]];
    const LEAF = ['#263c20', '#34502a', '#46682f', '#5c8238', '#7a9e48', '#98b85a'];
    for (let y = 0; y < 90; y++) for (let x = 248; x < W; x++) {
      let best = 0, lit = 0;
      for (const [cx, cy, cr] of CL) {
        const v = 1 - Math.hypot(x - cx, y - cy) / cr;
        if (v > best) { best = v; lit = (cx - x + cy - y) / cr; }
      }
      const n = rnd(x * 1.91 + y * 7.37), n2 = rnd(Math.floor(x / 3) * 5.1 + Math.floor(y / 3) * 2.7);
      if (best < 0.04 + n2 * 0.22) continue;                                         // taç kenarı ve aralıklar
      if (rnd(x * 3.7 + y * 1.3) > 0.985) { r(x, y, 1, 1, '#b08a3a'); continue; }    // sararmış yaprak
      const k = Math.max(0, Math.min(5, Math.round(1 + lit * 2.2 + best * 1.6 + (n - 0.5) * 1.6)));
      r(x, y, 1, 1, LEAF[k]);
    }
    // sokak + arabalar
    r(0, 112, W, 18, '#5c5c62'); r(0, 112, W, 1, '#7a7a80');
    for (let i = 0; i < W; i += 3) if (rnd(i) > 0.6) r(i, 114 + Math.floor(rnd(i + 9) * 14), 1, 1, '#66666c');
    // Park etmiş hatchback, yandan (fotoğraftaki gibi): profil sütun sütun doldurulur.
    // x0: arka tampon, dir 1 sağa / -1 sola bakar, g: tekerleklerin bastığı satır.
    const car = (x0, dir, g, [body, dark, light, shine]) => {
      const L = 54;
      const top = u => u < 6 ? g - 9 - u * 1.6 : u < 31 ? g - 19 + Math.max(0, (u - 24) * 0.08) + (u < 10 ? (10 - u) * 0.35 : 0)
        : u < 41 ? g - 19 + (u - 31) * 0.65 : g - 12.5 + (u - 41) * 0.25;                       // bagaj, tavan, ön cam, kaput
      const bot = u => (u < 2 || u > 52) ? g - 4 : g - 3;
      const X = u => dir > 0 ? x0 + u : x0 + L - 1 - u;
      const wheels = [10, 43];
      r(x0 + 2, g - 1, L - 4, 2, 'rgba(20,20,24,0.45)');                                          // gölge
      for (let u = 0; u < L; u++) {
        const t = Math.round(top(u)), b = bot(u);
        for (let y = t; y < b; y++) {
          let c = y < g - 12 ? body : y < g - 11 ? shine : y < g - 7 ? body : dark;                 // omuzda gök yansıması
          if (wheels.some(w => Math.hypot(u - w, y - (g - 4.6)) < 5.8)) continue;                       // çamurluk boşluğu
          r(X(u), y, 1, 1, c);
        }
        r(X(u), t, 1, 1, light);
      }
      for (const w of wheels) {                                                                   // çamurluk kenarı + jant
        for (let a = Math.PI; a <= Math.PI * 2; a += 0.05) r(X(Math.round(w + Math.cos(a) * 5.8)), Math.round(g - 4.6 + Math.sin(a) * 5.8), 1, 1, dark);
        for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
          const d = Math.hypot(x, y + 0.4);
          if (d > 4.7) continue;
          const ang = ((Math.atan2(y, x) % (Math.PI * 0.4)) + Math.PI * 0.4) % (Math.PI * 0.4), spoke = d > 1.4 && d < 2.9 && ang > 0.5 && ang < 1.0;   // 5 kollu jant: kollar arası koyu boşluk
          r(X(w + x), g - 5 + y, 1, 1, d > 3 ? '#18181c' : d < 1 ? '#6a6e76' : spoke ? '#5a5e66' : (x + y < 0 ? '#d4d8de' : '#a8acb4'));
        }
      }
      for (let u = 4; u < 39; u++) {                                                              // camlar
        const t = Math.round(top(u)) + 1;
        if (u >= 8 && u <= 10) continue;                                                          // C direği
        if (u === 23) continue;                                                                   // B direği
        for (let y = t; y < g - 12; y++) {
          if (u > 31 && y < g - 19 + (u - 31) * 0.65 + 1) continue;
          if (u < 8 && y < g - 9 - u * 1.6 + 1) continue;
          const k = (u + (g - 12 - y) * 1.2) % 22;
          r(X(u), y, 1, 1, k < 2 ? '#8a9aac' : y < t + 2 ? '#4e5c6c' : '#2a323c');                  // cam: koyu, çapraz yansıma
        }
      }
      for (const u of [23, 37]) for (let y = g - 12; y < g - 4; y++) r(X(u), y, 1, 1, dark);     // kapı çizgileri
      r(X(dir > 0 ? 18 : 16), g - 10, 2, 1, light); r(X(dir > 0 ? 31 : 29), g - 10, 2, 1, light); // kapı kolları
      r(X(dir > 0 ? 38 : 36), g - 13, 2, 2, dark);                                                // ayna
      r(X(dir > 0 ? 50 : 50), g - 11, 1, 2, '#f4f6f8'); r(X(dir > 0 ? 51 : 51), g - 11, 2, 2, '#e8eef4'); // far
      r(X(0), g - 11, 2, 3, '#c0303a');                                                           // stop lambası
      
    };
    car(-6, 1, 121, ['#26292f', '#16181c', '#4a4e56', '#6a7280']);                               // siyah (solda, yarısı dışarıda)
    car(42, 1, 121, ['#e6e8ea', '#b0b4ba', '#ffffff', '#ffffff']);                                // beyaz (bloğun arkasında)
    car(300, -1, 121, ['#aab0b8', '#7c828a', '#d8dce2', '#eef2f6']);                              // gümüş (sağda, yarısı dışarıda)
    car(248, -1, 121, ['#2448a8', '#162e70', '#4a70d0', '#8aa8e8']);                              // mavi
    // parke taşı + çimen + yapraklar
    r(0, 130, W, 24, '#b8b0a4');
    for (let y = 130; y < 154; y += 4) { r(0, y, W, 1, '#a69e92'); for (let i = (y / 4) % 2 ? 0 : 4; i < W; i += 8) r(i, y, 1, 4, '#a69e92'); }
    r(0, 152, W, 2, '#8a8478');
    r(0, 154, W, 26, '#5e8e40');
    for (let i = 0; i < W; i++) { if (rnd(i * 2.3) > 0.4) r(i, 154 - Math.floor(rnd(i) * 2), 1, 2, '#74a84e'); if (rnd(i * 4.1) > 0.7) r(i, 158 + Math.floor(rnd(i + 3) * 20), 1, 1, '#4a7834'); }
    for (let i = 0; i < 14; i++) r(rnd(i + 50) * W, 157 + rnd(i + 70) * 21, 2, 1, ['#c88a3a', '#a86a2a', '#d8a04a'][i % 3]);
    // beton blok: dokulu ön yüz, sağda ince yan yüz, blok gölgesi
    r(90, 152, 160, 4, 'rgba(40,30,20,0.25)');
    for (let y = 20; y < H; y++) for (let i = 98; i < 232; i++) {   // blok y=20'de başlar: üstünde Rektörlük görünür
      const n = rnd(i * 1.37 + y * 7.91);
      r(i, y, 1, 1, n > 0.82 ? '#a8a398' : n > 0.55 ? '#949086' : n > 0.2 ? '#8a867c' : '#7a766d');
    }
    r(98, 20, 134, 1, '#b4afa4'); r(98, 20, 1, H, '#a29d92');
    for (let y = 18; y < H; y++) for (let i = 232; i < 246; i++) r(i, y + Math.round((i - 232) * 0.15), 1, 1, i === 232 ? '#6e6a62' : i > 242 ? '#9a958c' : rnd(i * 3 + y) > 0.5 ? '#bab6ae' : '#b0aca4');
    // mührün boşluğu: koyu, içte mil
    for (let y = -R - 2; y <= R + 2; y++) for (let i = -R - 2; i <= R + 2; i++) {
      const d = Math.hypot(i, y);
      if (d <= R + 2) r(CX + i, CY + y, 1, 1, d > R + 1 ? '#5a564e' : (y + R) / (2 * R) * 0.6 > bayer(i, y) ? '#2a2622' : '#1c1a17');
    }
    r(CX - 1, CY - R - 1, 3, 2 * R + 2, '#4a463e'); r(CX - 1, CY - R - 1, 1, 2 * R + 2, '#6a665e');
    return x.getImageData(0, 0, W, H).data;
  }

  let BG = null, FRONT = null, BACK = null;
  function draw(canvas, turn) {
    if (!BG) { BG = scene(); FRONT = sealFace(); BACK = sealBack(); }
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(W, H), d = img.data;
    d.set(BG);
    const th = turn * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), ac = Math.abs(c);
    const put = (x, y, r0, g0, b0) => { if (x < 0 || x >= W || y < 0 || y >= H) return; const o = (y * W + x) * 4; d[o] = r0; d[o + 1] = g0; d[o + 2] = b0; };
    const xa = CX + (THICK / 2) * s, xb = CX - (THICK / 2) * s;    // ön ve arka yüzün merkezleri
    // kenar (bronz bant)
    for (let dy = -R; dy <= R; dy++) {
      const ex = Math.sqrt(R * R - dy * dy) * ac;
      const x0 = Math.floor(Math.min(xa, xb) - ex), x1 = Math.ceil(Math.max(xa, xb) + ex);
      for (let x = x0; x <= x1; x++) {
        const k = 0.55 + 0.35 * (1 - (dy + R) / (2 * R)) + (bayer(x, dy) < 0.15 ? 0.08 : 0);
        put(x, CY + dy, 150 * k, 108 * k, 48 * k);
      }
    }
    // görünen yüz
    if (ac > 0.03) {
      const front = c >= 0, tex = front ? FRONT : BACK, xf = front ? xa : xb;
      const light = 0.62 + 0.38 * ac;
      const glint = ((((th / Math.PI) % 1) + 1) % 1) * 3.2 - 1.6;     // yüzeyden kayan parıltı
      for (let dy = -R; dy <= R; dy++) {
        const ex = Math.sqrt(R * R - dy * dy) * ac;
        for (let x = Math.ceil(xf - ex); x <= Math.floor(xf + ex); x++) {
          let u = Math.round((x - xf) / ac);
          if (!front) u = -u;
          const tx = u + R, ty = dy + R;
          if (tx < 0 || tx >= N) continue;
          const o = (ty * N + tx) * 4;
          if (!tex[o + 3]) continue;
          let k = light;
          const g = Math.abs((u + dy * 0.8) / R - glint);
          if (front && g < 0.22 && (0.22 - g) / 0.22 > bayer(x, dy)) k += 0.35;
          put(x, CY + dy, tex[o] * k, tex[o + 1] * k, tex[o + 2] * k);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  window.Seal = { draw, width: W, height: H };
})();
