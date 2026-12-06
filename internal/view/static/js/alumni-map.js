// Graduate map (/map): a dot-matrix world map where cities glow brighter the
// more graduates work there. Click a city to list its graduates in the side
// panel; filter by sector, graduation year or a search word.
//
// Data comes from window.ALUMNI_MAP (see alumni-map-sample.js). The page
// markup is internal/view/templates/map.html; colors follow DESIGN.md
// (ink canvas, cream and light gold on dark, no pure white).
(() => {
  'use strict';
  const DATA = window.ALUMNI_MAP;
  const root = document.getElementById('gmap');
  if (!DATA || !root) return;

  // ---------- land mask: 0.5° cells, 84°N to 58°S, one run-length row per latitude ----------
  const MASK = "k0,7l.3.2.4.2.n.bh,5i.z.y.1d.b8,58.5.2.16.9.6.2.2.3.5.2.4.1.16.bb,4y.1i.6.28.9.7.aq,4s.4.4.1d.5.1.2.27.2.i.3u.2.d.1.1o.2.4o,4o.a.4.4.2.d.1.m.5.2u.3d.3.1.1.1.4.7.6.1.1.2.5.2.3.1l.9.4l,4n.f.1.2.2.6.2.o.7.2t.1y.6.2.6.17.4.8.1.5.5.1v.b.4l,4o.i.1.r.1.2.d.2j.1.2.1m.5.2.1.2.3.2.h.3l.h.4g,45.5.i.2.1.e.2.k.i.2l.1o.9.1.6.8.3.3w.a.4.3.4a,3u.2.c.8.4.2.7.c.1.p.8.2s.1t.i.4f.9.46,3s.5.a.1.3.6.3.6.6.3.3.1.2.o.6.2v.3.1.1s.3.2.7.3.5.49.9.48,3n.1.2.6.r.6.b.4.1.f.e.2t.1x.9.5.7.4f.1.47,3d.7.l.2.s.1.5.h.h.2w.1u.6.a.1.4d.8.45,3a.a.d.2.o.6.6.1.1.n.g.2p.5.1.1x.2.2q.6.1s.c.2.6.3u,37.7.2.1.3.7.5.4.7.4.1.3.1.5.5.3.1.5.j.3.l.b.1.2e.2.1.4f.e.1p.s.3r,3e.2.3.a.5.7.5.b.5.1.5.5.a.6.19.27.4c.d.1i.17.18.1.3.6.1.3.1.3.1z,3h.n.3.1.7.5.3.6.2.q.16.24.1.1.1.2.45.a.1i.1e.1b.g.3.7.1o,3o.7.t.5.3.o.1a.23.47.8.1h.1f.1g.3.i.3.1o,33.a.2.2.3e.22.45.7.1k.1b.4.2.1j.1.26,34.g.j.3.8.8.3.a.6.4.5.3.2.1.1c.1z.45.7.1h.1d.3.7.3.1.h.2.v.5.22,33.l.c.7.7.7.4.8.5.6.1.i.16.1v.47.6.r.3.i.1h.2.l.a.b.p.4.21,32.m.1.4.2.3.2.5.6.c.2.7.5.6.2.a.2.1.1.4.17.1u.46.6.q.7.5.1.7.1.2.2p.o.5.21,31.c.2.k.1.6.7.a.3.2.8.7.2.a.1.a.13.1v.45.6.q.8.5.1.3.6.4.2n.j.f.1.4.1q,33.8.3.m.1.6.9.6.3.3.8.8.1.n.11.1u.44.8.q.8.2.4.1.2y.7.1.d.l.1o,0.4.16.2.1t.3.8.r.g.7.7.10.11.1j.1.7.44.1.1.6.l.a.3.6.1.b.2.2k.5.13.1j.2,15.e.1x.s.f.8.7.14.t.4.2.1g.3.5.2g.1.3.2.1.1.1.5.1d.6.k.b.3.i.1.48.15,10.t.13.2.m.t.a.9.9.h.1.m.q.1o.2l.h.1k.2.f.b.3.4s.14,y.17.i.c.3.1.3.4.8.t.1.2.6.1.3.7.e.4.1.1.5.1.5.j.p.6.1.1l.2b.2.1.p.1i.7.8.b.2.4u.5.2.7.3.3.c.7,x.1e.6.y.5.i.1.9.6.6.4.7.2.1.7.8.5.1.5.i.w.1g.2c.12.p.3.l.a.5.9.3.59.5.h.1,0.2.q.2v.2.9.3.4.e.6.2.1.1.6.1.4.5.8.a.1.2.e.y.1e.29.4.1.15.m.2.6.3.7.3.2.f.3.9.2.5.1.5p,0.5.m.2x.b.8.c.3.5.d.4.7.c.3.3.e.q.1c.2h.1d.9.5.8.1a.2.5v,0.9.m.2u.2.7.2.k.1.3.1.f.3.a.8.5.1.2.2.g.m.15.2o.1g.6.3.6.1d.3.5v,0.a.m.34.1.14.1.b.9.3.6.j.i.15.2o.1i.5.3.5.1c.4.5w,0.b.1.5.k.4f.i.n.g.13.2n.1j.7.1i.3.5y,0.j.9.4.5.47.2.2.j.e.2.9.h.11.p.1.b.3.1k.16.4.8.3.4.1.7k,0.1.2.g.6.4c.1.5.1.2.m.c.5.6.j.t.1.2.q.5.2.c.1i.k.1.1.2.l.a.7s,0.1.7.8.b.4f.2.4.d.l.4.3.m.p.10.h.1f.j.8.i.b.7s,a.5.c.a.1.43.2.9.8.p.r.n.z.i.1e.l.6.l.3.5.2.7q.2,12.42.3.a.8.2.7.g.q.n.11.e.1f.m.5.o.4.7t.3,12.3y.6.6.3.4.h.f.q.m.13.8.1h.m.5.8n.3,j.3.9.1.2.41.a.2.c.2.c.7.2.4.s.k.2q.m.6.8q.2,u.42.h.3.m.8.3.1.t.h.2q.m.6.8t.1,t.41.i.2.6.1.3.a.9.5.w.g.2n.o.7.7w.2.o.8,s.41.r.1.3.c.19.e.2n.p.8.7l.3.7.2.k.c,t.3z.w.d.19.d.2n.o.9.7i.7.3.5.h.f,u.q.2.5.4.2w.x.h.18.1.2.6.2o.p.8.7h.e.h.h,q.3.1.p.2.7.7.2s.y.g.9.1.13.4.2o.r.7.7.7.70.e.7.1.2.6.1.j,w.1.3.i.3.3.i.2.1.2h.z.g.8.3.3u.s.i.71.d.5.x,10.g.5.1.o.2g.y.h.8.4.3t.1.1.p.a.6n.6.1.a.7.a.6.y,10.2.3.1.1.a.v.2f.1.1.u.k.4.7.3t.8.3.d.a.1.1.6l.z.6.z,19.7.2.1.w.2f.v.u.33.1.2.4.k.4.6.a.b.2.3.6h.z.7.10,19.4.4.2.w.5.1.2a.v.u.35.3.2.1.t.9.4.1.b.6f.y.c.y,17.4.4.3.z.1.1.1.1.2a.2.2.s.u.32.9.n.2.3.9.3.1.6.3.2.6f.z.c.y,15.4.19.2l.o.u.33.7.m.4.4.8.9.6j.z.e.y,13.4.1e.2j.h.1.5.u.34.5.m.5.4.7.a.6i.z.e.1.1.x,10.5.1g.2.1.2k.i.x.32.7.k.4.2.3.1.3.d.6g.11.d.10,y.2.1l.3.1.2p.a.10.2x.1.1.1.2.7.k.2.1.2.1.1.i.6e.13.d.10,v.2.1t.2p.6.17.2r.6.4.5.j.3.2.2.a.3.3.6f.4.1.z.d.10,2r.2o.6.18.2o.8.4.6.j.4.2.3.4.6r.4.2.5.1.q.9.13,q.1.1v.2.3.2p.6.12.1.6.2l.8.6.6.f.1.1.76.1.5.4.1.q.8.14,2n.1.6.2m.1.1.4.1a.2l.7.3.a.a.7k.1.3.p.8.14,2o.1.5.2m.6.1a.2l.7.4.b.6.7l.2.3.p.5.17,2v.2m.6.1a.2j.7.4.c.6.7p.r.4.17,2w.2n.3.1a.2k.3.7.c.6.7m.2.3.q.3.18,2x.3v.2.3.2v.b.3.7o.2.3.q.2.19,2w.2.1.3r.4.2.2v.8.4.7q.3.3.21,2w.3h.1.2.1.7.5.2.2u.2.c.7q.3.4.n.1.1c,2y.4.1.37.6.2.a.4.35.7s.3.4.20,30.4.2.32.3.3.4.2.8.9.2w.7w.3.4.20,32.3.2.2z.2.7.c.9.2s.2.3.7w.3.2.22,33.2.2.2y.1.9.b.b.2q.81.4.1.23,33.3b.b.d.2r.7y.5.1.23,33.3b.j.1.2.2.2t.7v.6.2.22,34.3a.1.1.6.1.e.1.2u.25.4.o.5.4r.7.3.21,34.3c.1.2.2.3.39.1s.3.6.6.m.8.4q.8.1.23,34.3e.1.1.1.3.3a.1q.6.4.6.l.9.4p.2d,34.38.2.7.3d.r.2.w.7.7.1.l.8.4r.9.2.23,34.36.3.5.3g.r.5.s.9.2.6.j.8.4r.a.3.8.1.1t,34.32.6.3.3i.k.2.6.5.r.k.h.7.4r.b.4.21,34.30.8.2.36.1.c.j.4.6.5.q.m.g.7.4p.c.7.1y,33.30.3f.p.4.2.8.7.6.m.o.f.8.4m.c.a.1x,33.2z.3g.o.c.1.3.6.8.k.r.c.a.4e.3.1.d.8.20,33.2z.3g.p.a.2.4.6.9.i.r.d.9.4c.j.1.4.2.21,34.2z.3f.o.b.2.5.8.7.h.9.6.c.e.8.1.2.48.k.2.26,34.2w.3i.m.m.7.6.j.5.b.8.g.b.47.m.1.25,33.2w.3k.j.f.2.9.8.3.9.4.3.3.15.7.3s.2.f.l.3.25,33.2t.3m.j.g.2.b.4.1.2.2.6.1.2.5.1a.6.3s.3.d.n.4.24,34.2s.3m.i.5.2.a.2.d.1.7.6.6.1b.8.3o.4.4.2.6.p.4.24,34.2r.3m.i.i.2.d.2.7.5.6.1.1.19.8.3n.5.2.6.4.p.4.24,35.2p.3n.j.w.1.9.5.7.18.a.3j.f.6.n.4.25,36.2l.1.2.3o.h.w.2.a.5.5.19.a.3k.e.7.m.3.26,37.2k.1.1.3p.g.r.6.c.4.7.18.a.3m.3.1.b.5.k.4.26,37.2k.3r.f.l.2.7.3.d.3.9.1a.7.3m.2.5.8.6.i.5.26,38.2k.3v.8.b.4.1.b.7.1.f.1.a.5.2.14.2.3u.a.6.e.9.26,38.2k.3w.1.c.k.12.2.4.3.4.4p.c.6.d.9.27,39.2j.3w.1.a.n.1e.4o.d.6.d.9.27,3a.2h.3x.3.1.2.3.p.p.5.e.2.4.4n.e.6.6.g.27,3b.2g.3w.z.17.2.5.4n.e.2.9.9.1.3.2b,3d.2c.3y.x.1f.4q.l.4.1.2.1.3.2f,3f.28.3y.10.1e.4q.k.1.3.4.2.1.2g,3h.25.3x.14.1b.4s.h.5.1.2.2l,3i.22.3y.1a.e.4.o.4s.j.3.2o,3i.21.3y.1e.9.7.n.4t.h.3.2p,3j.1z.3z.1e.9.a.j.4u.h.3.2p,3j.3.3.1s.3z.1i.6.g.4.4.4.4v.i.1.2q,3k.3.3.1r.3z.1k.4.5n.39,3k.3.3.1b.7.9.40.7a.39,3l.3.3.11.1.8.8.1.3.5.3y.38.5.3z.38,3m.3.2.z.8.2.1.1.c.4.3x.2e.1.u.5.3z.38,3n.3.2.x.q.4.3v.3b.5.3x.39,3o.2.3.u.r.5.3j.1.a.3c.5.3x.39,3m.5.4.r.t.4.3r.2l.4.r.6.3t.3b,3n.5.3.q.u.5.3p.2n.3.s.7.3r.3b,3p.4.4.o.v.4.3p.2n.4.s.7.4.3.3i.3c,3r.2.4.p.u.4.3n.2p.5.r.e.3h.3d,3s.2.3.p.v.3.3n.2q.5.q.2.1.9.1.2.3g.3d,3s.2.5.m.x.1.3n.2s.4.t.8.2.8.6.2.1.3.2x.3e,3s.3.5.l.12.1.3i.2s.5.s.6.4.l.2v.5.2.38,3t.2.6.k.4k.2u.4.s.5.6.l.2t.5.2.39,3v.2.5.j.4j.2v.6.13.k.2r.5.3.39,3w.1.6.i.4j.2v.6.15.j.2o.7.3.39,44.g.s.9.3i.2x.6.15.l.2j.9.2.3a,45.f.r.2.3.7.3g.2y.5.16.i.18.2.17.e.1.3a,45.g.t.1.5.5.3d.30.4.15.k.5.1.x.6.14.3s,45.g.f.6.h.4.3b.30.4.14.m.4.1.t.a.v.4.2.3v,1b.1.2t.h.d.7.i.6.39.2z.5.12.o.1.4.s.b.s.6.2.3v,45.i.c.6.k.6.38.2z.6.10.t.s.d.r.7.1.3v,1c.2.2r.i.c.6.t.5.30.30.6.z.t.r.f.p.6.4.3u,1c.2.2s.i.a.7.t.7.2y.30.7.y.u.o.h.p.5.4.3v,48.i.7.8.u.8.2x.2z.7.w.w.n.j.o.5.4.3v,49.i.1.c.k.3.5.6.1.1.6.3.2r.31.6.u.x.m.l.n.t.4.37,4d.r.40.32.6.r.z.l.m.o.s.3.38,4e.q.40.32.7.p.10.j.o.p.r.4.37,4g.n.40.33.7.m.14.i.o.q.q.4.37,4j.7.1.c.40.34.7.j.16.g.p.4.3.l.p.3.38,4m.2.5.j.3r.34.6.j.17.e.y.m.n.3.39,4u.j.3p.36.5.i.19.c.z.n.m.3.39,4v.j.3o.38.4.d.1d.c.10.m.m.3.39,4w.i.3o.39.3.c.1f.b.10.m.n.3.1.1.36,50.d.3q.39.2.9.1i.b.10.n.n.1.1.3.1.1.33,52.2.1.8.3q.3a.1.5.1m.c.10.3.2.h.m.2.3.2.34,55.8.3p.3c.1.2.1p.a.11.3.2.h.n.1.39,56.7.n.2.31.3c.1r.a.11.3.5.e.u.2.31,57.6.m.2.34.39.f.1.1d.9.11.3.6.c.q.1.5.1.31,58.4.k.4.2.5.2y.3a.a.5.1d.9.11.2.7.c.q.2.3.2.31,58.5.g.f.a.1.2.1.2l.39.3.b.1e.8.11.2.8.9.m.1.5.3.2.1.32,58.6.f.7.1.c.2.4.2.1.2l.3n.1e.7.12.1.b.5.o.1.7.2.34,59.1.1.3.f.7.2.j.2n.3m.1f.5.13.1.c.3.w.2.1.1.33,5c.3.4.5.4.u.2n.3k.1g.5.2.2.z.3.a.2.o.1.9.1.4.1.30,5d.8.1.3.2.v.2o.3j.1g.3.4.2.y.4.z.1.d.4.2z,5e.5.4.12.2l.3i.1i.2.4.3.y.4.19.7.2z,5h.3.3.13.2k.3i.1n.4.z.3.17.9.2z,5o.13.2l.3f.1p.4.z.2.17.1.3.5.2z,5p.13.2l.3e.1p.4.10.3.u.2.d.3.31,5p.14.2m.p.5.2h.1q.3.11.4.s.3.d.3.31,5p.1b.2g.m.8.2g.2v.4.r.5.3f,5p.1e.2e.h.d.2e.2l.5.6.5.p.7.3e,5p.1f.2f.4.o.2d.2n.5.5.6.m.8.3f,5p.1g.3d.26.2o.5.4.6.l.8.3g,5q.1g.3d.24.2q.5.4.5.k.8.3h,5p.1h.3e.22.2s.5.3.5.j.9.3h,5o.1i.3e.21.2u.5.3.4.g.d.3g,5n.1k.3d.20.2w.5.3.4.e.e.k.1.2v,5m.1m.3b.1z.2z.7.2.2.a.3.1.e.j.1.2w,5m.1m.3b.1x.2y.1.3.7.d.k.4.1.6.1.5.2.2v,5k.1n.3c.1w.30.1.2.8.c.i.4.9.6.2.2v,5k.1o.3b.1v.35.8.b.h.c.1.7.1.2w,4x.1.l.1m.1.5.38.1u.37.7.b.h.4.1.f.1.5.1.2q,4x.1.l.1s.1.2.34.1u.38.7.c.g.4.1.5.2.g.5.2k,5i.1s.1.6.31.1u.35.1.3.8.b.e.5.2.1.3.1.1.f.6.2k,5i.1r.1.9.30.1s.3a.8.2.1.8.d.6.5.5.1.e.4.6.3.2b,5i.21.30.1r.3c.8.1.2.7.d.5.6.l.3.5.6.29,5j.25.2w.1p.3e.a.2.1.4.d.5.3.1.2.k.5.3.b.25,5k.2a.2r.1n.3f.9.c.2.1.5.6.3.1.3.7.2.2.5.4.5.1.e.23,5i.2d.2r.1m.3g.8.h.2.1.1.6.2.1.3.8.1.c.1.1.k.20,5i.2e.2r.1k.3i.7.r.2.2.3.o.k.f.1.1i,5h.2g.2r.1j.3k.5.r.2.2.1.1.1.r.i.c.2.1j,5i.2j.2n.1i.3m.4.r.2.4.1.t.h.a.2.1k,5i.2k.2m.1i.5i.i.3.6.6.1.1e,5i.2k.2n.1h.3q.4.1g.1.8.j.3.2.9.1.1d,5k.2i.2n.1i.3o.7.3.3.18.1.8.i.g.1.1c,5l.2h.2o.1h.3q.e.1e.h.1u,5l.2h.2o.1h.3t.1.1.b.x.1.d.c.2.5.1t,5m.2g.2p.1g.3z.9.4.2.c.1.p.3.2.7.5.4.1s,5m.2g.2o.1h.49.6.2.4.6.4.r.6.6.4.o.1.12,5n.2e.2p.1h.4p.3.w.1.1.1.8.5.1p,5n.2d.2q.1i.4e.3.6.3.19.5.k.1.13,5o.2c.2r.1h.4g.1.6.1.1e.3.1n,5o.2a.2t.1i.7r,5p.29.2u.1h.53.1.j.2.22,5q.27.2u.1i.50.2.2.2.h.2.22,5q.26.2v.1i.h.1.4j.c.9.3.22,5r.25.2u.1j.h.2.4h.c.a.4.21,5r.23.2v.1k.g.3.4g.c.b.4.21,5r.23.2v.1k.f.4.4g.c.b.4.21,5s.22.2v.1k.f.4.48.3.4.d.b.5.20,5s.22.2u.1m.d.6.45.6.3.c.c.7.1y,5t.21.2u.1l.d.7.45.m.b.8.16.1.q,5v.1z.2u.1l.b.7.1.1.44.p.9.8.1x,5x.1x.2u.1k.9.b.45.q.8.8.1x,5z.1v.2u.1j.a.b.41.1.1.u.5.9.1u.2.1,61.1t.2t.1h.c.b.41.z.3.a.1w,62.1s.2t.1g.d.b.41.1c.1r.2.3,63.1q.2v.1e.e.b.41.1c.1w,63.1q.2w.1c.f.a.41.1e.1v,63.1q.2w.1a.i.9.41.1f.1u,64.1o.2y.18.j.9.3z.1j.1s,64.1o.2y.18.i.9.i.1.3d.1o.1r,64.1n.30.17.i.9.3s.1t.v.1.u,64.1m.31.17.h.a.e.1.3b.1w.v.1.t,64.1m.32.17.g.9.3q.1x.w.2.r,63.1m.34.16.f.a.3o.1z.y.1.q,63.1l.35.16.g.9.3n.23.1m,63.1g.3a.16.g.9.3n.23.1m,63.1e.3c.16.g.8.3o.24.1l,63.1b.3f.16.g.8.3o.25.1k,63.1a.3g.15.i.6.3p.26.1j,63.19.3i.11.m.3.3s.26.1i,63.18.3j.10.4i.26.1i,63.18.3j.10.4i.26.1i,62.19.3j.10.4h.27.1i,62.19.3k.z.4i.27.1h,62.19.3k.y.4j.27.1h,62.19.3l.x.4k.26.1h,61.19.3n.v.4l.26.1h,61.18.3p.t.4n.25.1h,61.17.3q.s.4o.25.1h,61.17.3q.s.4o.24.1i,61.14.3u.q.4p.24.1i,61.14.3v.o.4r.23.1i,61.13.3w.n.4s.r.5.17.1i,61.13.3x.l.4t.o.c.12.1j,61.12.3x.l.4u.j.i.10.1k,61.11.3y.j.4w.h.l.6.1.r.1l,60.11.40.g.4x.i.m.4.1.s.1l,60.r.1.9.41.6.56.9.w.1.3.r.1m,60.s.3.4.44.1.5c.5.y.1.3.1.1.p.1m,5z.u.aw.o.19.3.b,5z.u.as.2.3.n.1a.2.b,5y.w.ax.l.1c.1.b,5y.x.ax.k.1d.1.a,5x.x.ay.k.1d.3.8,5x.w.b0.i.1f.3.2.2.3,5x.v.b3.6.1.5.1i.8.3,5x.s.b9.2.4.1.1k.7.4,5x.n.d4.6.6,5x.n.d5.5.6,5w.n.bp.1.1h.4.6,5w.n.d2.1.4.3.7,5w.i.bn.8.1b.5.1.2.8,5w.1.1.g.bo.7.1a.5.c,5w.1.2.g.1.1.bm.5.1b.5.c,5w.1.1.h.1.1.bm.5.1a.5.d,5v.2.1.g.bq.2.1a.6.e,5y.g.d0.8.e,5y.f.cz.7.h,5v.1.1.g.cy.7.i,5v.1.1.d.d0.8.i,5v.e.d0.8.j,5u.f.d1.6.k,5u.g.dq,5v.h.do,5v.h.do,5t.j.do,5t.h.dq,5t.g.7l.3.63,5t.2.1.d.dr,5t.1.1.c.dt,5u.c.du,5v.b.du,5w.a.h.5.d8,5w.b.dt,5x.6.1.3.dt,5y.4.1.4.dt,5x.5.2.5.dr,60.3.1.6.1o.1.c1,61.c.1m.1.c0,64.5.dr,k0,k0,k0,k0,k0";
  const RES = 0.5, LAT_TOP = 84, COLS = 720;
  const ROW_STRINGS = MASK.split(',');
  const ROWS = ROW_STRINGS.length;
  const LAND = new Uint8Array(COLS * ROWS);
  ROW_STRINGS.forEach((row, r) => {
    let c = 0, v = 0;
    for (const n of row.split('.')) { const k = parseInt(n, 36); if (v) LAND.fill(1, r * COLS + c, r * COLS + c + k); c += k; v ^= 1; }
  });
  const landAt = (r, c) => r >= 0 && r < ROWS && LAND[r * COLS + ((c % COLS) + COLS) % COLS] === 1;

  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const up = s => String(s).toLocaleUpperCase('tr-TR');
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const $ = sel => root.querySelector(sel);

  const canvas = $('canvas'), ctx = canvas.getContext('2d'), stage = $('.gmap-stage'), tip = $('.gmap-tip');
  const panelHead = $('.gmap-panel-head'), panelBody = $('.gmap-panel-body');
  const fSector = $('#gmap-sector'), fYear = $('#gmap-year'), fSearch = $('#gmap-search');

  const REGIONS = [
    ['Dünya', 15, 22, 1], ['Avrupa', 14, 50, 4.2], ['Türkiye', 35, 39, 9],
    ['Kuzey Amerika', -92, 43, 3], ['Asya', 95, 25, 2.4],
  ];
  const view = { lon: 15, lat: 22, z: 1 };
  let target = null, cw = 0, ch = 0, dpr = 1, dirty = true;
  let filtered = [], cities = [], maxCount = 1, selected = null, hover = null;

  // ---------- filters ----------
  const sectors = [...new Set(DATA.graduates.map(g => g.sector))].sort((a, b) => a.localeCompare(b, 'tr'));
  for (const s of sectors) { const o = document.createElement('option'); o.value = s; o.textContent = s; fSector.appendChild(o); }

  function countBy(list, key) {
    const m = new Map();
    for (const x of list) m.set(x[key], (m.get(x[key]) || 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  }

  function applyFilters() {
    const sector = fSector.value, yr = fYear.value, q = up(fSearch.value.trim());
    const [y0, y1] = yr ? yr.split('-').map(Number) : [0, 9999];
    filtered = DATA.graduates.filter(g =>
      (!sector || g.sector === sector) && g.graduationYear >= y0 && g.graduationYear <= y1 &&
      (!q || up(`${g.name} ${g.employer} ${g.title} ${g.city}`).includes(q)));
    const byCity = new Map();
    for (const g of filtered) {
      if (!DATA.cities[g.city]) continue;
      if (!byCity.has(g.city)) byCity.set(g.city, []);
      byCity.get(g.city).push(g);
    }
    cities = [...byCity].map(([name, list]) => {
      const [lat, lon, country] = DATA.cities[name];
      return { name, lat, lon, country, list, count: list.length, seed: (name.charCodeAt(0) * 7 + name.length * 13) % 100 / 100 };
    }).sort((a, b) => b.count - a.count);
    maxCount = cities.length ? cities[0].count : 1;
    for (const c of cities) c.w = Math.log(1 + c.count) / Math.log(1 + maxCount);
    if (selected) selected = cities.find(c => c.name === selected.name) || null;
    $('[data-stat=graduates]').textContent = filtered.length;
    $('[data-stat=cities]').textContent = cities.length;
    $('[data-stat=countries]').textContent = new Set(cities.map(c => c.country)).size;
    renderPanel();
    dirty = true;
  }
  fSector.addEventListener('change', applyFilters);
  fYear.addEventListener('change', applyFilters);
  fSearch.addEventListener('input', applyFilters);

  // ---------- region buttons ----------
  const regionBox = $('.gmap-regions');
  REGIONS.forEach(([name, lon, lat, z], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.addEventListener('click', () => { flyTo(lon, lat, z); setRegion(b); });
    regionBox.appendChild(b);
  });
  function setRegion(btn) { for (const b of regionBox.children) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); }

  // ---------- projection (equirectangular) ----------
  const zMin = () => Math.max(1, (ch / 148) / (cw / 360));
  const K = () => (cw / 360) * view.z;
  const toX = lon => (lon - view.lon) * K() + cw / 2;
  const toY = lat => (view.lat - lat) * K() + ch / 2;
  const toLon = x => (x - cw / 2) / K() + view.lon;
  const toLat = y => view.lat - (y - ch / 2) / K();
  function clampView(v) {
    v.z = Math.max(zMin(), Math.min(16, v.z));
    const k = (cw / 360) * v.z, halfH = ch / 2 / k, halfW = cw / 2 / k;
    const top = LAT_TOP, bottom = LAT_TOP - ROWS * RES;
    v.lat = top - bottom <= 2 * halfH ? (top + bottom) / 2 + 8 : Math.max(bottom + halfH, Math.min(top - halfH, v.lat));
    v.lon = halfW >= 180 ? 0 : Math.max(-180 + halfW, Math.min(180 - halfW, v.lon));
    return v;
  }
  function flyTo(lon, lat, z) {
    target = clampView({ lon, lat, z });
    if (reduceMotion) { Object.assign(view, target); target = null; dirty = true; }
  }

  // ---------- color ramp: ink → dim gold → light gold → cream ----------
  const RAMP = [[0, [52, 45, 39]], [0.3, [112, 84, 36]], [0.62, [226, 194, 124]], [1, [244, 236, 226]]];
  function ramp(b) {
    for (let i = 1; i < RAMP.length; i++) if (b <= RAMP[i][0]) {
      const [a0, c0] = RAMP[i - 1], [a1, c1] = RAMP[i], k = (b - a0) / (a1 - a0);
      return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',')})`;
    }
    return 'rgb(244,236,226)';
  }

  // ---------- static layer: land dots and glow, redrawn only when the view or filters change ----------
  const layer = document.createElement('canvas'), lctx = layer.getContext('2d');
  function drawLayer() {
    layer.width = canvas.width; layer.height = canvas.height;
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.fillStyle = '#211c18'; lctx.fillRect(0, 0, cw, ch);
    const k = K();
    let step = 1; while (RES * step * k < 5 && step < 8) step++;
    const size = Math.max(1.5, RES * step * k * 0.7);
    const c0 = Math.floor((toLon(0) + 180) / RES / step) * step, c1 = Math.ceil((toLon(cw) + 180) / RES);
    const r0 = Math.max(0, Math.floor((LAT_TOP - toLat(0)) / RES / step) * step), r1 = Math.min(ROWS, Math.ceil((LAT_TOP - toLat(ch)) / RES));
    const spread = Math.min(2.4, Math.sqrt(view.z)) * Math.max(0.45, Math.min(1, cw / 900));
    const glows = cities.map(c => ({ x: toX(c.lon), y: toY(c.lat), w: c.w, s: (5 + 20 * c.w) * spread }));
    for (let r = r0; r < r1; r += step) {
      const y = toY(LAT_TOP - (r + step / 2) * RES);
      for (let c = c0; c < c1; c += step) {
        const x = toX((c + step / 2) * RES - 180);
        const land = landAt(r + (step >> 1), c + (step >> 1));
        let b = 0;
        for (const p of glows) {
          const dx = x - p.x, dy = y - p.y, lim = p.s * 3;
          if (dx > lim || dx < -lim || dy > lim || dy < -lim) continue;
          b += p.w * Math.exp(-(dx * dx + dy * dy) / (2 * p.s * p.s));
        }
        b = Math.min(1, b);
        if (land) { lctx.fillStyle = ramp(b * 0.95); lctx.fillRect(x - size / 2, y - size / 2, size, size); }
        else if (b > 0.14) { lctx.fillStyle = ramp(b * 0.42); lctx.fillRect(x - size / 4, y - size / 4, size / 2, size / 2); }
      }
    }
  }

  // ---------- every frame: city points, pulses and labels on top of the layer ----------
  function frame(now) {
    if (target) {
      const e = 0.14;
      view.lon += (target.lon - view.lon) * e; view.lat += (target.lat - view.lat) * e; view.z += (target.z - view.z) * e;
      if (Math.abs(target.z - view.z) < 0.004 && Math.abs(target.lon - view.lon) < 0.02 && Math.abs(target.lat - view.lat) < 0.02) { Object.assign(view, target); target = null; }
      dirty = true;
    }
    if (dirty) { clampView(view); drawLayer(); dirty = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = now / 1000, core = Math.max(3, Math.min(9, RES * K() * 1.3));

    for (const c of cities) {
      const x = toX(c.lon), y = toY(c.lat);
      if (x < -30 || y < -30 || x > cw + 30 || y > ch + 30) continue;
      if (!reduceMotion) {
        const ph = (t * 0.4 + c.seed) % 1, rr = core + ph * (10 + 18 * c.w);
        ctx.globalAlpha = (1 - ph) * (0.2 + 0.5 * c.w);
        ctx.strokeStyle = '#e2c27c'; ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x - rr) + 0.5, Math.round(y - rr) + 0.5, Math.round(rr * 2), Math.round(rr * 2));
        ctx.globalAlpha = 1;
      }
      const s = core * (0.6 + 0.4 * c.w);
      ctx.fillStyle = '#f4ece2';
      ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.round(s), Math.round(s));
      if (c === selected || c === hover) {
        const q = s + 8;
        ctx.strokeStyle = c === selected ? '#e2c27c' : 'rgba(244,236,226,0.7)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(Math.round(x - q / 2) + 0.5, Math.round(y - q / 2) + 0.5, Math.round(q), Math.round(q));
      }
    }

    // Labels: the biggest cities first, skipping any that would overlap one already placed.
    const zoomed = view.z >= 3, placed = [];
    ctx.font = `500 ${zoomed && cw >= 600 ? 12 : 10}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    let n = 0;
    for (const c of cities) {
      if (n >= (zoomed ? 40 : 10)) break;
      if (!zoomed && c.w < 0.45) continue;
      const name = up(c.name), count = ' ' + c.count;
      const wName = ctx.measureText(name).width, w = wName + ctx.measureText(count).width;
      const x = Math.round(toX(c.lon) + core / 2 + 6), y = Math.round(toY(c.lat));
      if (x > cw || y > ch + 10 || x + w < 0 || y < -10) continue;
      const box = [x - 4, y - 9, w + 8, 18];
      if (placed.some(b => box[0] < b[0] + b[2] && box[0] + box[2] > b[0] && box[1] < b[1] + b[3] && box[1] + box[3] > b[1])) continue;
      placed.push(box); n++;
      ctx.fillStyle = 'rgba(33,28,24,0.82)'; ctx.fillRect(box[0], box[1], box[2], box[3]);
      ctx.fillStyle = '#f4ece2'; ctx.fillText(name, x, y + 0.5);
      ctx.fillStyle = '#e2c27c'; ctx.fillText(count, x + wName, y + 0.5);
    }
    requestAnimationFrame(frame);
  }

  // ---------- size ----------
  function resize() {
    cw = stage.clientWidth;
    ch = Math.round(Math.max(300, Math.min(600, cw * 0.5)));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.height = ch + 'px';
    root.style.setProperty('--gmap-h', ch + 'px');
    clampView(view); dirty = true;
  }
  new ResizeObserver(resize).observe(stage);

  // ---------- pointer: hover, click, drag, wheel ----------
  function cityAt(mx, my) {
    let best = null, bd = 16 * 16;
    for (const c of cities) { const dx = toX(c.lon) - mx, dy = toY(c.lat) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = c; } }
    return best;
  }
  let drag = null, moved = false;
  canvas.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, lon: view.lon, lat: view.lat }; moved = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      if (moved) {
        target = null; canvas.classList.add('dragging');
        view.lon = drag.lon - dx / K(); view.lat = drag.lat + dy / K(); dirty = true;
        tip.hidden = true; return;
      }
    }
    const c = cityAt(mx, my);
    hover = c; canvas.classList.toggle('over-city', !!c);
    if (c) {
      const top = countBy(c.list, 'sector')[0];
      tip.innerHTML = `<b>${esc(c.name)}</b>, ${esc(c.country)}<br>${c.count} mezun · en çok ${esc(top[0])}`;
      tip.style.left = toX(c.lon) + 'px'; tip.style.top = toY(c.lat) + 'px'; tip.hidden = false;
    } else tip.hidden = true;
  });
  canvas.addEventListener('pointerup', e => {
    canvas.classList.remove('dragging');
    if (!moved) {
      const rect = canvas.getBoundingClientRect();
      selectCity(cityAt(e.clientX - rect.left, e.clientY - rect.top), false);
    }
    drag = null;
  });
  canvas.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const lon = toLon(mx), lat = toLat(my), base = target || view;
    const nz = Math.max(zMin(), Math.min(16, base.z * Math.exp(-e.deltaY * 0.0015))), k = (cw / 360) * nz;
    flyTo(lon - (mx - cw / 2) / k, lat + (my - ch / 2) / k, nz);
    setRegion(null);
  }, { passive: false });
  $('[data-zoom=in]').addEventListener('click', () => { const b = target || view; flyTo(b.lon, b.lat, b.z * 1.6); setRegion(null); });
  $('[data-zoom=out]').addEventListener('click', () => { const b = target || view; flyTo(b.lon, b.lat, b.z / 1.6); setRegion(null); });

  function selectCity(c, fly) {
    selected = c;
    if (c && fly) { const b = target || view; flyTo(c.lon, c.lat, Math.max(b.z, 5)); setRegion(null); }
    renderPanel();
  }

  // ---------- side panel: ruled rows, as DESIGN.md asks for lists of records ----------
  function bars(entries, max, cityLinks) {
    return '<ul class="gmap-bars">' + entries.map(([label, n, key]) => `
      <li>${cityLinks ? `<button type="button" data-city="${esc(key)}">` : '<span>'}
        <span class="gmap-bar-name">${esc(label)}</span><span class="gmap-bar-count">${n}</span>
        <span class="gmap-bar" aria-hidden="true"><i style="width:${Math.max(3, n / max * 100)}%"></i></span>
      ${cityLinks ? '</button>' : '</span>'}</li>`).join('') + '</ul>';
  }
  function renderPanel() {
    if (!selected) {
      panelHead.innerHTML = `<span class="label">Şehirler</span><h2>En kalabalık şehirler</h2><p>Bir şehre tıklayın, orada çalışan mezunları görün.</p>`;
      if (!cities.length) { panelBody.innerHTML = `<p class="gmap-empty">Bu filtrelere uyan mezun yok.</p>`; return; }
      const countries = [...cities.reduce((m, c) => m.set(c.country, (m.get(c.country) || 0) + c.count), new Map())].sort((a, b) => b[1] - a[1]);
      panelBody.innerHTML = bars(cities.slice(0, 10).map(c => [`${c.name}, ${c.country}`, c.count, c.name]), maxCount, true)
        + `<span class="label gmap-sub">Ülkeler</span>`
        + bars(countries.slice(0, 8), countries[0][1], false);
      panelBody.querySelectorAll('[data-city]').forEach(b =>
        b.addEventListener('click', () => selectCity(cities.find(c => c.name === b.dataset.city), true)));
      return;
    }
    const c = selected, secs = countBy(c.list, 'sector');
    panelHead.innerHTML = `<button type="button" class="gmap-back">← Tüm şehirler</button>
      <span class="label">${esc(c.country)}</span><h2>${esc(c.name)} <em>${c.count}</em></h2>`;
    panelHead.querySelector('.gmap-back').addEventListener('click', () => selectCity(null));
    panelBody.innerHTML = `<span class="label gmap-sub gmap-sub-first">Sektörler</span>` + bars(secs.slice(0, 5), secs[0][1], false)
      + `<span class="label gmap-sub">Mezunlar</span><ul class="gmap-people">`
      + [...c.list].sort((a, b) => b.graduationYear - a.graduationYear).map(g => `
        <li><b>${esc(g.name)}</b><span>${esc(g.title)} · ${esc(g.employer)}</span>
        <span class="gmap-meta"><span class="tag">${esc(g.sector)}</span>${g.graduationYear} mezunu</span></li>`).join('')
      + '</ul>';
  }

  applyFilters();
  resize();
  requestAnimationFrame(frame);
})();
