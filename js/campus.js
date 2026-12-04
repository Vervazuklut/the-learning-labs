/* =========================================================================
   Isometric campus map — procedurally drawn inline SVG (~0 KB of assets)
   ========================================================================= */
window.Campus = (function () {
  const U = 6, C = 0.8660254 * U, S = 0.5 * U;
  const P = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z * U];
  const pt = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  const poly = (pts, cls, style) => '<polygon class="' + (cls || '') + '" points="' + pts.map(pt).join(' ') + '"' + (style ? ' style="' + style + '"' : '') + '/>';
  const mtx = (a, b, c, d, o) => 'matrix(' + [a, b, c, d, o[0], o[1]].map((n) => +n.toFixed(3)).join(',') + ')';
  // face-local transforms (u along face, v downward from top edge)
  const leftFace = (x0, y, zTop) => mtx(C, S, 0, U, P(x0, y, zTop));
  const rightFace = (x, yFront, zTop) => mtx(C, -S, 0, U, P(x, yFront, zTop));
  const topFace = (x, y, z) => mtx(C, S, -C, S, P(x, y, z));

  function box(x, y, w, d, h, z0, o) {
    o = o || {};
    const z1 = z0 + h;
    let s = '';
    s += poly([P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)], o.l || 'w-l', o.ls);
    s += poly([P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)], o.r || 'w-r', o.rs);
    if (!o.noTop) s += poly([P(x, y, z1), P(x + w, y, z1), P(x + w, y + d, z1), P(x, y + d, z1)], o.t || 'w-t', o.ts);
    return s;
  }
  // windows grid on a face (in face-local units)
  function windows(transform, len, height, cols, rows, o) {
    o = o || {};
    const padX = o.padX ?? 1.6, padTop = o.padTop ?? 2.2, padBot = o.padBot ?? 1.6, gap = o.gap ?? 1.1;
    const ww = (len - padX * 2 - gap * (cols - 1)) / cols;
    const wh = (height - padTop - padBot - gap * (rows - 1)) / rows;
    let s = '<g transform="' + transform + '">';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const lit = ((c * 7 + r * 3 + (o.seed || 0)) % 5) < 3 ? ' lit' : '';
      const x = padX + c * (ww + gap), y = padTop + r * (wh + gap);
      s += '<rect class="win' + lit + '" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + ww.toFixed(2) + '" height="' + wh.toFixed(2) + '" rx="' + (o.arch ? (ww / 2).toFixed(2) : 0.25) + '"/>';
      s += '<rect class="win-glint" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + (ww * 0.35).toFixed(2) + '" height="' + wh.toFixed(2) + '" rx="0.2"/>';
    }
    return s + '</g>';
  }
  const sign = (transform, x, y, text, size, cls) => '<g transform="' + transform + '"><text x="' + x + '" y="' + y + '" class="sign ' + (cls || '') + '" font-size="' + size + '" text-anchor="middle">' + text + '</text></g>';

  function shadow(x, y, w, d) {
    return poly([P(x + 1.5, y + d, 0), P(x + w + 4, y + d, 0), P(x + w + 4, y + 2, 0), P(x + w, y - 1, 0), P(x + w, y + d, 0)], 'shadow');
  }

  /* ---------------- buildings ---------------- */
  function classroom() {
    const x = 14, y = 12, w = 28, d = 20, h = 17, rh = 9;
    let s = '';
    s += box(x, y, w, d, h, 0);
    s += windows(leftFace(x, y + d, h), w, h, 6, 2, { arch: true, seed: 1 });
    s += windows(rightFace(x + w, y + d, h), d, h, 4, 2, { arch: true, seed: 2 });
    // gable roof (ridge along x)
    const z = h;
    s += poly([P(x - 0.6, y, z), P(x + w + 0.6, y, z), P(x + w + 0.6, y + d / 2, z + rh), P(x - 0.6, y + d / 2, z + rh)], '', 'fill:#152C5C');
    s += poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh)], 'w-r');
    s += '<g transform="' + rightFace(x + w, y + d, z) + '"><circle cx="' + d / 2 + '" cy="-3.2" r="1.6" class="win lit"/></g>';
    s += poly([P(x - 0.6, y + d + 0.4, z), P(x + w + 0.6, y + d + 0.4, z), P(x + w + 0.6, y + d / 2, z + rh), P(x - 0.6, y + d / 2, z + rh)], '', 'fill:#244786');
    s += poly([P(x - 0.6, y + d + 0.4, z), P(x + w + 0.6, y + d + 0.4, z), P(x + w + 0.6, y + d + 0.4, z - 0.6), P(x - 0.6, y + d + 0.4, z - 0.6)], '', 'fill:#0E2148');
    // steps + portico
    s += box(x + 2, y + d, w - 4, 6, 0.8, 0, { l: 'step-l', r: 'step-r', t: 'step-t' });
    s += box(x + 3, y + d, w - 6, 4.5, 1.6, 0, { l: 'step-l', r: 'step-r', t: 'step-t' });
    for (let i = 0; i < 6; i++) s += box(x + 4.2 + i * 4.1, y + d + 2.2, 1.3, 1.3, 11.4, 1.6, { l: 'col-l', r: 'col-r', t: 'col-t' });
    s += box(x + 3, y + d, w - 6, 4.5, 2.4, 13, { l: 'col-l', r: 'col-r', t: 'col-t' });
    // pediment
    s += poly([P(x + 3, y + d + 4.5, 15.4), P(x + w - 3, y + d + 4.5, 15.4), P(x + w / 2, y + d + 4.5, 21)], 'col-l');
    s += poly([P(x + 3, y + d + 4.5, 15.4), P(x + w / 2, y + d + 4.5, 21), P(x + w / 2, y + d, 21), P(x + 3, y + d, 15.4)], '', 'fill:#244786');
    s += poly([P(x + w - 3, y + d + 4.5, 15.4), P(x + w / 2, y + d + 4.5, 21), P(x + w / 2, y + d, 21), P(x + w - 3, y + d, 15.4)], '', 'fill:#1A3468');
    s += sign(leftFace(x + 3, y + d + 4.5, 15.4), (w - 6) / 2, 1.75, 'THE CLASSROOM', 1.5, 'sign-dark');
    s += '<g transform="' + leftFace(x + 3, y + d + 4.5, 21) + '"><circle cx="' + (w - 6) / 2 + '" cy="3.6" r="1" fill="#F2A93B"/></g>';
    // flag
    const fp = P(x + w / 2, y + d / 2, z + rh);
    s += '<line x1="' + fp[0] + '" y1="' + fp[1] + '" x2="' + fp[0] + '" y2="' + (fp[1] - 40) + '" class="pole"/>';
    s += '<path class="flag" d="M' + fp[0] + ',' + (fp[1] - 40) + ' q10,-4 20,2 q-10,4 -20,10z" fill="#14C2A3"/>';
    return { s, x, y, w, d, top: z + rh + 8 };
  }

  function lab() {
    const x = 62, y = 10, w = 24, d = 20, h = 21;
    let s = '';
    s += box(x, y, w, d, h, 0);
    s += box(x, y + d - 0.01, w, 0.01, 2.2, 7.5, { l: '', ls: 'fill:#14C2A3', r: '', rs: 'fill:#0F9D8A', noTop: true });
    s += windows(leftFace(x, y + d, h), w, 7.5, 5, 1, { padTop: 1.6, padBot: 1.2, seed: 3 });
    s += windows(leftFace(x, y + d, 11.3), w, 11.3, 5, 1, { padTop: 0.8, padBot: 2.4, seed: 4 });
    s += windows(rightFace(x + w, y + d, h), d, h, 4, 2, { seed: 5 });
    s += sign(leftFace(x, y + d, 9.7), w / 2, 1.55, 'LABORATORIUM', 1.45, 'sign-light');
    // parapet
    s += box(x, y, w, 0.8, 1.2, h, { t: 'w-t' });
    s += box(x, y, 0.8, d, 1.2, h, { t: 'w-t' });
    // dome tower
    const cx = x + 10, cy = y + 9, r = 5.5, base = h, th = 6;
    const rx = r * 1.2247, ry = r * 0.7071;
    const c0 = P(cx, cy, base), c1 = P(cx, cy, base + th);
    s += '<path class="w-l" d="M' + (c0[0] - rx) + ',' + c0[1] + ' A' + rx + ',' + ry + ' 0 0 0 ' + (c0[0] + rx) + ',' + c0[1] + ' L' + (c1[0] + rx) + ',' + c1[1] + ' A' + rx + ',' + ry + ' 0 0 1 ' + (c1[0] - rx) + ',' + c1[1] + 'Z"/>';
    s += '<path class="w-r" opacity=".9" d="M' + c0[0] + ',' + (c0[1] + ry) + ' A' + rx + ',' + ry + ' 0 0 0 ' + (c0[0] + rx) + ',' + c0[1] + ' L' + (c1[0] + rx) + ',' + c1[1] + ' A' + rx + ',' + ry + ' 0 0 1 ' + c1[0] + ',' + (c1[1] + ry) + 'Z"/>';
    for (let i = -2; i <= 2; i++) { const wx = c1[0] + i * rx * 0.36; s += '<rect class="win lit" x="' + (wx - 2) + '" y="' + (c1[1] + ry * Math.sqrt(1 - Math.pow(i * 0.36, 2)) * 0.6 + 6) + '" width="4" height="14" rx="2"/>'; }
    s += '<path d="M' + (c1[0] - rx) + ',' + c1[1] + ' A' + rx + ',' + (rx * 0.95) + ' 0 0 1 ' + (c1[0] + rx) + ',' + c1[1] + ' A' + rx + ',' + ry + ' 0 0 1 ' + (c1[0] - rx) + ',' + c1[1] + 'Z" fill="#14C2A3" stroke="#0E2148" stroke-width="1.5"/>';
    s += '<path d="M' + (c1[0] - rx * 0.55) + ',' + (c1[1] - rx * 0.55) + ' A' + rx + ',' + rx + ' 0 0 1 ' + (c1[0] - rx * 0.05) + ',' + (c1[1] - rx * 0.92) + '" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>';
    s += '<line x1="' + c1[0] + '" y1="' + (c1[1] - rx * 0.95) + '" x2="' + c1[0] + '" y2="' + (c1[1] - rx * 0.95 - 14) + '" class="pole"/><circle cx="' + c1[0] + '" cy="' + (c1[1] - rx * 0.95 - 16) + '" r="3.2" fill="#F2A93B" class="beacon"/>';
    // chimney with smoke
    s += box(x + 19, y + 3, 3, 3, 9, h, { t: '', ts: 'fill:#334155' });
    const sp = P(x + 20.5, y + 4.5, h + 9);
    s += '<g class="smoke">' + [0, 1, 2].map((i) => '<circle cx="' + sp[0] + '" cy="' + sp[1] + '" r="' + (4 + i) + '" style="animation-delay:' + i * 1.3 + 's"/>').join('') + '</g>';
    // flask emblem on right face
    s += '<g transform="' + rightFace(x + w, y + d, h) + '"><g transform="translate(' + (d / 2 - 2.2) + ',-6.2) scale(.19)"><path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3" fill="#14C2A3" stroke="#0B7F70" stroke-width="1.6"/></g></g>';
    return { s, x, y, w, d, top: h + th + 10 };
  }

  function quiz() {
    const x = 10, y = 60, w = 22, d = 22, h = 15;
    let s = '';
    s += box(x, y, w, d, h, 0);
    s += windows(leftFace(x, y + d, h), w, h, 5, 2, { seed: 6 });
    s += windows(rightFace(x + w, y + d, h), d, h, 5, 2, { seed: 7 });
    s += box(x, y + d - 0.01, w, 0.01, 1.4, h - 1.4, { l: '', ls: 'fill:#F2A93B', r: '', rs: 'fill:#D98E22', noTop: true });
    s += box(x + w - 0.01, y, 0.01, d, 1.4, h - 1.4, { l: '', ls: 'fill:#F2A93B', r: '', rs: 'fill:#D98E22', noTop: true });
    // door + sign
    s += '<g transform="' + leftFace(x, y + d, h) + '"><rect x="' + (w / 2 - 2) + '" y="' + (h - 5) + '" width="4" height="5" rx="1.8" class="door"/></g>';
    // clock tower on roof
    const tx = x + 4, ty = y + 4, tw = 7, th = 17;
    s += box(tx, ty, tw, tw, th, h);
    s += '<g transform="' + leftFace(tx, ty + tw, h + th) + '"><circle cx="3.5" cy="4" r="2.6" class="clock"/><line x1="3.5" y1="4" x2="3.5" y2="2.2" class="clock-hand"/><line x1="3.5" y1="4" x2="4.8" y2="4.6" class="clock-hand"/><rect x="2.3" y="8.5" width="2.4" height="6" rx="1.2" class="win lit"/></g>';
    s += '<g transform="' + rightFace(tx + tw, ty + tw, h + th) + '"><circle cx="3.5" cy="4" r="2.6" class="clock"/><line x1="3.5" y1="4" x2="3.5" y2="2.1" class="clock-hand"/><line x1="3.5" y1="4" x2="2.2" y2="4.8" class="clock-hand"/><rect x="2.3" y="8.5" width="2.4" height="6" rx="1.2" class="win"/></g>';
    const apex = P(tx + tw / 2, ty + tw / 2, h + th + 8);
    s += poly([P(tx - 0.5, ty + tw + 0.5, h + th), P(tx + tw + 0.5, ty + tw + 0.5, h + th), apex], '', 'fill:#F2A93B');
    s += poly([P(tx + tw + 0.5, ty - 0.5, h + th), P(tx + tw + 0.5, ty + tw + 0.5, h + th), apex], '', 'fill:#D98E22');
    s += '<circle cx="' + apex[0] + '" cy="' + (apex[1] - 3) + '" r="2.4" fill="#0E2148"/>';
    s += sign(rightFace(x + w, y + d, h), d / 2 + 6.5, 1.15, 'QUIZ ROOM', 1.15, 'sign-navy');
    return { s, x, y, w, d, top: h + th + 14 };
  }

  function auditorium() {
    const x = 58, y = 58, w = 28, d = 26, h = 13;
    let s = '';
    s += box(x, y, w, d, h, 0);
    // big glass front
    s += '<g transform="' + leftFace(x, y + d, h) + '"><rect x="4" y="2" width="' + (w - 8) + '" height="' + (h - 2) + '" class="glass"/>' +
      [1, 2, 3, 4, 5].map((i) => '<line x1="' + (4 + i * (w - 8) / 6) + '" y1="2" x2="' + (4 + i * (w - 8) / 6) + '" y2="' + h + '" class="mullion"/>').join('') +
      '<line x1="4" y1="' + (h / 2 + 1) + '" x2="' + (w - 4) + '" y2="' + (h / 2 + 1) + '" class="mullion"/>' +
      [[7, 9.5], [11, 4.8], [15.5, 9.5], [19.5, 4.8], [9, 4.8], [17, 9.6]].map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".75" class="person p' + (i % 3) + '"/>').join('') + '</g>';
    s += windows(rightFace(x + w, y + d, h), d, h, 5, 2, { seed: 8 });
    // upper tier + barrel roof
    const ux = x + 3, uy = y + 3, uw = w - 6, ud = d - 6, uh = 5;
    s += box(ux, uy, uw, ud, uh, h, { ts: 'fill:#7C7CF0' });
    s += windows(leftFace(ux, uy + ud, h + uh), uw, uh, 7, 1, { padTop: 1.2, padBot: 1.2, seed: 9 });
    // barrel vault approximated with strips
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      const a0 = Math.PI * i / steps, a1 = Math.PI * (i + 1) / steps;
      const y0 = uy + ud / 2 - Math.cos(a0) * ud / 2, y1 = uy + ud / 2 - Math.cos(a1) * ud / 2;
      const z0 = h + uh + Math.sin(a0) * 6, z1 = h + uh + Math.sin(a1) * 6;
      const shade = Math.round(70 + (i / steps) * 30);
      s += poly([P(ux, y0, z0), P(ux + uw, y0, z0), P(ux + uw, y1, z1), P(ux, y1, z1)], '', 'fill:hsl(240 62% ' + shade * 0.72 + '%)');
    }
    // end arch on right
    let arc = [];
    for (let i = 0; i <= steps; i++) { const a = Math.PI * i / steps; arc.push(P(ux + uw, uy + ud / 2 - Math.cos(a) * ud / 2, h + uh + Math.sin(a) * 6)); }
    s += poly(arc, 'w-r');
    s += '<g transform="' + rightFace(ux + uw, uy + ud, h + uh) + '"><path d="M' + (ud / 2 - 4) + ',0 A4,4 0 0 1 ' + (ud / 2 + 4) + ',0Z" class="win lit" transform="translate(0,-0.2)"/></g>';
    s += box(x + 4, y + d, w - 8, 3, 0.8, 0, { l: 'step-l', r: 'step-r', t: 'step-t' });
    s += sign(rightFace(x + w, y + d, h), d / 2, h + 3.4, 'AUDITORIUM', 1.4, 'sign-indigo');
    // live beacon
    const lp = P(x + w / 2, y + d / 2, h + uh + 6);
    s += '<circle cx="' + lp[0] + '" cy="' + (lp[1] - 12) + '" r="4" fill="#14C2A3"/><circle cx="' + lp[0] + '" cy="' + (lp[1] - 12) + '" r="4" fill="none" stroke="#14C2A3" stroke-width="2" class="ping"/>';
    return { s, x, y, w, d, top: h + uh + 9, lx: 40 };
  }

  function cafe() {
    const x = 34, y = 66, w = 11, d = 10, h = 7.5;
    let s = '';
    s += box(x, y, w, d, h, 0, { ts: 'fill:#E0735A' });
    s += '<g transform="' + leftFace(x, y + d, h) + '"><rect x="1.4" y="2.4" width="5" height="3.6" class="win lit"/><rect x="7.6" y="2.6" width="2.4" height="4.9" rx=".4" class="door"/></g>';
    s += '<g transform="' + rightFace(x + w, y + d, h) + '"><rect x="1.4" y="2.4" width="7.2" height="3.6" class="win lit"/></g>';
    // awning stripes
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = x + (w * i) / n, b = x + (w * (i + 1)) / n;
      s += poly([P(a, y + d, h - 0.6), P(b, y + d, h - 0.6), P(b, y + d + 2.6, h - 2.3), P(a, y + d + 2.6, h - 2.3)], '', 'fill:' + (i % 2 ? '#FFF6E6' : '#E0735A'));
    }
    s += poly([P(x, y + d + 2.6, h - 2.3), P(x + w, y + d + 2.6, h - 2.3), P(x + w, y + d + 2.6, h - 3), P(x, y + d + 2.6, h - 3)], '', 'fill:#B85A44');
    s += sign(leftFace(x, y + d, h + 3.2), w / 2, 2.4, 'CAFÉ', 1.7, 'sign-cafe');
    s += box(x + 1, y + d - 0.01, w - 2, 0.01, 3, h, { l: '', ls: 'fill:#0E2148', r: '', rs: 'fill:#0E2148', noTop: true });
    // umbrella table
    const ux = x + w + 4, uy = y + d - 1;
    const base = P(ux, uy, 0), top = P(ux, uy, 6);
    s += '<line x1="' + base[0] + '" y1="' + base[1] + '" x2="' + top[0] + '" y2="' + top[1] + '" class="pole"/>';
    s += '<ellipse cx="' + base[0] + '" cy="' + (base[1] - 6) + '" rx="10" ry="5" class="w-t"/>';
    s += '<path d="M' + (top[0] - 24) + ',' + (top[1] + 8) + ' Q' + top[0] + ',' + (top[1] - 16) + ' ' + (top[0] + 24) + ',' + (top[1] + 8) + ' Q' + top[0] + ',' + (top[1] + 16) + ' ' + (top[0] - 24) + ',' + (top[1] + 8) + 'Z" fill="#F2A93B"/>';
    s += '<path d="M' + (top[0] - 24) + ',' + (top[1] + 8) + ' Q' + top[0] + ',' + (top[1] + 16) + ' ' + (top[0] + 24) + ',' + (top[1] + 8) + '" stroke="#D98E22" stroke-width="2" fill="none"/>';
    // steam
    const sp = P(x + 3, y + 3, h);
    s += '<g class="steam"><path d="M' + sp[0] + ',' + (sp[1] - 4) + ' q-4,-6 0,-12 q4,-6 0,-12"/><path d="M' + (sp[0] + 8) + ',' + (sp[1] - 2) + ' q-4,-6 0,-12 q4,-6 0,-12"/></g>';
    return { s, x, y, w, d, top: h + 3, lx: -50 };
  }

  function tree(x, y, k) {
    const b = P(x, y, 0), t = P(x, y, 4 + (k % 3));
    const r = 9 + (k % 3) * 2.5;
    return '<g class="tree"><ellipse cx="' + (b[0] + 6) + '" cy="' + (b[1] + 2) + '" rx="' + r * 0.9 + '" ry="' + r * 0.4 + '" class="shadow"/><line x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '" class="trunk"/>' +
      '<circle cx="' + t[0] + '" cy="' + (t[1] - r * 0.6) + '" r="' + r + '" class="leaf-a"/><circle cx="' + (t[0] - r * 0.35) + '" cy="' + (t[1] - r * 0.95) + '" r="' + r * 0.55 + '" class="leaf-b"/></g>';
  }
  function lamp(x, y) {
    const b = P(x, y, 0), t = P(x, y, 5);
    return '<g class="lamp"><line x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '" class="pole thin"/><circle cx="' + t[0] + '" cy="' + t[1] + '" r="9" class="lamp-glow"/><circle cx="' + t[0] + '" cy="' + t[1] + '" r="2.4" class="lamp-bulb"/></g>';
  }

  const ROOMS = {
    classroom: { label: 'The Classroom', sub: 'Lessons & formulas', icon: 'book', code: '01', build: classroom, route: '#/classroom' },
    lab: { label: 'Laboratorium', sub: 'Virtual lab bench', icon: 'flask', code: '02', build: lab, route: '#/lab' },
    quiz: { label: 'Quiz Room', sub: 'Adaptive AI practice', icon: 'target', code: '03', build: quiz, route: '#/quiz' },
    groups: { label: 'The Auditorium', sub: 'Live study groups', icon: 'users', code: '04', build: auditorium, route: '#/groups' },
    cafe: { label: 'Boardgame Café', sub: 'Take a break', icon: 'coffee', code: '05', build: cafe, route: '#/cafe', small: true }
  };

  function render(liveCount) {
    let s = '';
    // ground slab
    s += box(-4, -4, 108, 108, 4, -4, { t: 'g-top', l: 'g-l', r: 'g-r' });
    // paths
    s += poly([P(46, -4), P(54, -4), P(54, 104), P(46, 104)], 'path');
    s += poly([P(-4, 46), P(104, 46), P(104, 54), P(-4, 54)], 'path');
    s += poly([P(26, 34), P(30, 34), P(30, 46), P(26, 46)], 'path');
    s += poly([P(54, 26), P(66, 26), P(66, 30), P(54, 30)], 'path');
    s += poly([P(32, 68), P(46, 68), P(46, 72), P(32, 72)], 'path');
    s += poly([P(68, 54), P(76, 54), P(76, 58), P(68, 58)], 'path');
    s += poly([P(18, 54), P(22, 54), P(22, 60), P(18, 60)], 'path');
    // plaza + fountain
    const pc = P(50, 50);
    s += '<ellipse cx="' + pc[0] + '" cy="' + pc[1] + '" rx="' + 12 * 1.2247 * U + '" ry="' + 12 * 0.7071 * U + '" class="plaza"/>';
    s += '<ellipse cx="' + pc[0] + '" cy="' + pc[1] + '" rx="' + 12 * 1.2247 * U * 0.82 + '" ry="' + 12 * 0.7071 * U * 0.82 + '" class="plaza-ring"/>';
    s += '<ellipse cx="' + pc[0] + '" cy="' + (pc[1] - 3) + '" rx="' + 5 * 1.2247 * U + '" ry="' + 5 * 0.7071 * U + '" class="w-r"/>';
    s += '<ellipse cx="' + pc[0] + '" cy="' + (pc[1] - 8) + '" rx="' + 5 * 1.2247 * U + '" ry="' + 5 * 0.7071 * U + '" class="w-t"/>';
    s += '<ellipse cx="' + pc[0] + '" cy="' + (pc[1] - 8) + '" rx="' + 4.2 * 1.2247 * U + '" ry="' + 4.2 * 0.7071 * U + '" fill="#0D9482" stroke="#0E2148" stroke-width="1.2"/>';
    s += '<ellipse cx="' + pc[0] + '" cy="' + (pc[1] - 8) + '" rx="10" ry="6" class="ripple"/><ellipse cx="' + pc[0] + '" cy="' + (pc[1] - 8) + '" rx="10" ry="6" class="ripple r2"/>';
    s += '<path d="M' + pc[0] + ',' + (pc[1] - 8) + ' l0,-22" class="jet"/><circle cx="' + pc[0] + '" cy="' + (pc[1] - 32) + '" r="4" class="jet-top"/>';
    // compass + sign at plaza
    // world objects with depth sorting
    const objs = [];
    Object.keys(ROOMS).forEach((k) => { const b = ROOMS[k].build(); objs.push({ key: b.x + b.w / 2 + b.y + b.d / 2, svg: '<g class="bld" data-room="' + k + '" tabindex="0" role="link" aria-label="Enter ' + ROOMS[k].label + '">' + shadow(b.x, b.y, b.w, b.d) + '<g class="bld-body">' + b.s + '</g></g>', b, k }); });
    const trees = [[4, 6], [4, 30], [8, 40], [44, 4], [57, 5], [94, 4], [96, 36], [58, 40], [94, 94], [56, 96], [4, 94], [28, 92], [96, 52], [4, 56], [40, 40], [40, 60], [90, 44], [36, 84], [24, 40], [98, 18], [50, 98], [64, 42]];
    trees.forEach((t, i) => objs.push({ key: t[0] + t[1] + 0.1, svg: tree(t[0], t[1], i) }));
    [[45, 20], [55, 80], [20, 45], [80, 55], [45, 80], [55, 20]].forEach((l) => objs.push({ key: l[0] + l[1], svg: lamp(l[0], l[1]) }));
    objs.sort((a, b) => a.key - b.key).forEach((o) => (s += o.svg));

    // walkers
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      const routes = [[P(-2, 48), P(102, 48), 26], [P(102, 52), P(-2, 52), 31], [P(48, 102), P(48, -2), 28], [P(52, -2), P(52, 102), 34], [P(20, 50), P(48, 50), 12]];
      const cols = ['#14C2A3', '#F2A93B', '#7C9CFF', '#FF7A90', '#B07CFF'];
      routes.forEach((r, i) => {
        s += '<g class="walker"><ellipse cx="0" cy="0" rx="4" ry="2" class="shadow"/><rect x="-2.6" y="-10" width="5.2" height="9" rx="2.4" fill="' + cols[i] + '"/><circle cx="0" cy="-13" r="3" class="skin"/>' +
          '<animateMotion dur="' + r[2] + 's" repeatCount="indefinite" begin="-' + i * 4 + 's" path="M' + pt(r[0]) + ' L' + pt(r[1]) + '"/></g>';
      });
    }

    // labels (always on top)
    let labels = '';
    objs.filter((o) => o.k).forEach((o) => {
      const room = ROOMS[o.k], b = o.b;
      const p = P(b.x + b.w / 2, b.y + b.d / 2, b.top + 4);
      const name = room.label;
      const wpx = Math.max(118, name.length * 8.4 + 46);
      const live = o.k === 'groups' ? '<g transform="translate(' + (wpx / 2 - 6) + ',-36)"><rect x="-26" y="-9" width="52" height="18" rx="9" fill="#14C2A3"/><text x="0" y="4" text-anchor="middle" class="tag-live">' + liveCount + ' live</text></g>' : '';
      labels += '<g class="pin" data-room="' + o.k + '" transform="translate(' + (p[0] + (b.lx || 0)).toFixed(1) + ',' + p[1].toFixed(1) + ') scale(' + (room.small ? 1.3 : 1.55) + ')">' +
        '<g class="pin-inner"><rect x="' + (-wpx / 2) + '" y="-34" width="' + wpx + '" height="30" rx="15" class="pin-bg"/>' +
        '<text x="' + (-wpx / 2 + 16) + '" y="-14" class="pin-code">' + room.code + '</text>' +
        '<text x="' + (-wpx / 2 + 38) + '" y="-14.5" class="pin-text">' + name + '</text>' +
        '<path d="M-6,-4 L0,4 L6,-4Z" class="pin-bg"/>' + live + '</g></g>';
    });
    s += '<g class="labels">' + labels + '</g>';
    return '<svg class="campus-svg" viewBox="-560 -215 1120 860" role="img" aria-label="Illustrated campus map with clickable rooms">' + s + '</svg>';
  }

  function mount(el, onEnter, liveCount) {
    el.innerHTML = render(liveCount || 27);
    const svg = el.querySelector('svg');
    const setHot = (k, on) => svg.querySelectorAll('[data-room="' + k + '"]').forEach((n) => n.classList.toggle('hot', on));
    svg.querySelectorAll('[data-room]').forEach((n) => {
      const k = n.dataset.room;
      n.addEventListener('mouseenter', () => { setHot(k, true); el.dispatchEvent(new CustomEvent('roomhover', { detail: k })); });
      n.addEventListener('mouseleave', () => { setHot(k, false); el.dispatchEvent(new CustomEvent('roomhover', { detail: null })); });
      n.addEventListener('click', () => onEnter(k));
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEnter(k); } });
    });
    return { setHot };
  }

  return { mount, ROOMS };
})();
