/* ToonKit — shared "ligne claire" 3D look for The Learning Labs merge prototypes.
   Three.js r147 (classic script, global THREE). Flat pastel cel shading + inverted-hull ink outlines
   + crease lines, seafoam sky, flat cartoon clouds. Every prototype builds its scene from these parts
   so the 3D style stays identical everywhere. */
window.ToonKit = (function () {
  var T = THREE;

  var C = {
    ink: 0x2b3540, sky: 0x8edccb, skyTop: 0x5fc4b2, horizon: 0xd8efe6,
    grass: 0x9cc48a, grassDk: 0x86b077, road: 0x6f7a82, roadLine: 0xf3ead2, curb: 0xd9d3c3,
    wall: 0xece3cf, wall2: 0xd6ccb6, brick: 0xc9866c, roof: 0x55697a, roof2: 0x7a6255,
    glass: 0xc6ecf2, teal: 0x5fd6c1, mustard: 0xe9b04a, red: 0xcf5c45, cream: 0xfff6e2,
    wood: 0xb08159, leaf: 0x86b874, leaf2: 0x6fa463, white: 0xffffff, slate: 0x3f505d,
    copper: 0xcb8650, skin: 0xf2caa6, hair: 0x3b2d27, coat: 0xf4efe4, pants: 0x4a5866,
    sand: 0xf0cf8f, wing: 0xd9a75a, beak: 0xf08a3c, stone: 0xc9c3b4, water: 0x8fd8e6
  };

  /* ---------- materials ---------- */
  var gradTex = (function () {
    var d = new Uint8Array([168, 168, 168, 255, 218, 218, 218, 255, 255, 255, 255, 255]);
    var t = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    t.minFilter = T.NearestFilter; t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  })();
  var matCache = {};
  function mat(color, opts) {
    var key = color + JSON.stringify(opts || {});
    if (!opts && matCache[key]) return matCache[key];
    var m = new T.MeshToonMaterial(Object.assign({ color: color, gradientMap: gradTex }, opts || {}));
    if (!opts) matCache[key] = m;
    return m;
  }
  function inkMat(t) {
    var m = new T.MeshBasicMaterial({ color: C.ink, side: T.BackSide });
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * ' + t.toFixed(4) + ';');
    };
    m.customProgramCacheKey = function () { return 'ink' + t; };
    return m;
  }
  var lineMat = new T.LineBasicMaterial({ color: C.ink });

  /* ---------- outline helpers ---------- */
  function outline(mesh, t) {
    t = t == null ? 0.09 : t;
    var g = mesh.geometry, o;
    if (g.type === 'BoxGeometry') {
      var p = g.parameters;
      o = new T.Mesh(g, new T.MeshBasicMaterial({ color: C.ink, side: T.BackSide }));
      o.scale.set((p.width + 2 * t) / p.width, (p.height + 2 * t) / p.height, (p.depth + 2 * t) / p.depth);
    } else {
      o = new T.Mesh(g, inkMat(t));
    }
    o.userData.isInk = true;
    o.raycast = function () {};
    mesh.add(o);
    return mesh;
  }
  function creases(mesh, angle) {
    var e = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, angle || 35), lineMat);
    e.raycast = function () {};
    mesh.add(e);
    return mesh;
  }
  /* mesh(geometry, color, {ink, lines, shadow, opts}) */
  function mesh(geom, color, o) {
    o = o || {};
    var m = new T.Mesh(geom, o.material || mat(color, o.matOpts));
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    if (o.ink !== false) outline(m, o.ink);
    if (o.lines) creases(m, o.lines === true ? 35 : o.lines);
    return m;
  }
  function box(w, h, d, color, o) { return mesh(new T.BoxGeometry(w, h, d), color, Object.assign({ lines: true }, o)); }
  function cyl(rt, rb, h, color, seg, o) { return mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), color, o); }
  function sph(r, color, o, ws, hs) { return mesh(new T.SphereGeometry(r, ws || 20, hs || 14), color, o); }
  function at(obj, x, y, z, ry) { obj.position.set(x || 0, y || 0, z || 0); if (ry) obj.rotation.y = ry; return obj; }

  /* ---------- canvas sign texture ---------- */
  function signTex(text, o) {
    o = o || {};
    var w = o.w || 512, h = o.h || 128;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = o.bg || '#fff6e2'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#2b3540'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = o.fg || '#2b3540';
    x.font = (o.weight || 800) + ' ' + (o.size || 64) + 'px "Bricolage Grotesque", "Figtree", system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 4);
    var t = new T.CanvasTexture(c); t.anisotropy = 4;
    return t;
  }
  function sign(text, w, h, o) {
    o = o || {};
    var g = new T.Group();
    var board = box(w, h, 0.12, 0xfff6e2, { ink: 0.04 });
    g.add(board);
    var face = new T.Mesh(new T.PlaneGeometry(w * 0.98, h * 0.94), new T.MeshBasicMaterial({ map: signTex(text, { w: Math.round(256 * w / h), h: 256, size: o.size || 150, bg: o.bg, fg: o.fg }) }));
    face.position.z = 0.065;
    g.add(face);
    return g;
  }

  /* ---------- sky + clouds ---------- */
  function sky(scene, o) {
    o = o || {};
    var g = new T.SphereGeometry(o.r || 400, 32, 16);
    var m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: { top: { value: new T.Color(o.top || C.skyTop) }, mid: { value: new T.Color(o.mid || C.sky) }, bot: { value: new T.Color(o.bottom || C.horizon) } },
      vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying float vy; void main(){ vec3 c = vy < 0.08 ? mix(bot, mid, smoothstep(-0.05, 0.08, vy)) : mix(mid, top, smoothstep(0.08, 0.6, vy)); gl_FragColor = vec4(c,1.0); }'
    });
    var s = new T.Mesh(g, m); s.raycast = function () {};
    scene.add(s);
    scene.fog = new T.Fog(o.bottom || C.horizon, o.fogNear || 80, o.fogFar || 260);
    return s;
  }
  function cloud(scale) {
    var g = new T.Group();
    var parts = [[0, 0, 0, 2.2], [2.1, -0.3, 0.2, 1.6], [-2.2, -0.4, 0, 1.5], [0.9, 0.9, -0.2, 1.4], [-1, 0.7, 0.3, 1.3]];
    parts.forEach(function (p) {
      var m = sph(p[3], 0xffffff, { ink: 0.09, shadow: false, matOpts: { emissive: 0x9ad8cc, emissiveIntensity: 0.18 } }, 14, 10);
      m.position.set(p[0], p[1], p[2]); m.scale.y = 0.72; g.add(m);
    });
    var base = mesh(new T.CylinderGeometry(3.6, 3.6, 0.5, 24), 0xe4f4f0, { ink: 0.09, shadow: false });
    base.position.y = -0.9; base.scale.z = 0.55; g.add(base);
    g.scale.setScalar(scale || 1);
    return g;
  }
  function clouds(scene, n, radius, height) {
    var arr = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      var c = cloud(1.2 + Math.random() * 1.4);
      c.position.set(Math.cos(a) * radius, height + Math.random() * 12, Math.sin(a) * radius);
      c.lookAt(0, c.position.y, 0);
      scene.add(c); arr.push(c);
    }
    return arr;
  }

  /* ---------- lights ---------- */
  function lights(scene, o) {
    o = o || {};
    // Flat-colour budget: ambient + sun ~= 1.0 on lit faces, so materials show their true palette colour.
    var hemi = new T.HemisphereLight(0xeaf8ff, 0xc9dcb8, 0.18);
    scene.add(hemi);
    var sun = new T.DirectionalLight(0xfff1dc, 0.42);
    sun.position.set(o.x || 30, o.y || 50, o.z || 22);
    sun.castShadow = true;
    var s = o.shadowSize || 60;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -s; sun.shadow.camera.right = s; sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 200;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
    scene.add(sun); scene.add(sun.target);
    var amb = new T.AmbientLight(0xffffff, 0.46);
    scene.add(amb);
    return { hemi: hemi, sun: sun, amb: amb };
  }

  /* ---------- ground + road ---------- */
  function ground(size, color) {
    var m = new T.Mesh(new T.PlaneGeometry(size, size), mat(color || C.grass));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
    return m;
  }
  /* Flat ribbon along a closed or open CatmullRom path of [x,z] points. */
  function road(points, width, o) {
    o = o || {};
    var curve = new T.CatmullRomCurve3(points.map(function (p) { return new T.Vector3(p[0], 0, p[1]); }), !!o.closed, 'catmullrom', 0.5);
    var g = new T.Group();
    function ribbon(w, y, color, dashed) {
      var N = o.segments || 220, pos = [], idx = [];
      for (var i = 0; i <= N; i++) {
        var t = i / N, p = curve.getPointAt(t % 1), tan = curve.getTangentAt(t % 1);
        var nx = -tan.z, nz = tan.x;
        pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2);
        if (i < N && (!dashed || (i % 6) < 3)) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      var m = new T.Mesh(geo, mat(color, { side: T.DoubleSide })); m.receiveShadow = true;
      return m;
    }
    g.add(ribbon(width + 1.6, 0.02, C.curb));
    g.add(ribbon(width + 1.9, 0.01, C.ink));
    g.add(ribbon(width, 0.04, C.road));
    if (o.center !== false) g.add(ribbon(0.22, 0.06, C.roadLine, true));
    g.userData.curve = curve;
    return g;
  }

  /* ---------- props ---------- */
  function tree(s) {
    s = s || 1;
    var g = new T.Group();
    var trunk = cyl(0.22, 0.3, 2, C.wood, 8); trunk.position.y = 1; g.add(trunk);
    var a = mesh(new T.IcosahedronGeometry(1.5, 0), C.leaf, { matOpts: { flatShading: true } }); a.position.y = 2.8; g.add(a);
    var b = mesh(new T.IcosahedronGeometry(1.1, 0), C.leaf2, { matOpts: { flatShading: true } }); b.position.set(0.7, 3.6, 0.2); g.add(b);
    var c = mesh(new T.IcosahedronGeometry(0.9, 0), C.leaf, { matOpts: { flatShading: true } }); c.position.set(-0.6, 3.5, -0.3); g.add(c);
    g.scale.setScalar(s); g.rotation.y = Math.random() * 6;
    return g;
  }
  function bush(s) {
    var g = new T.Group();
    [[0, 0.5, 0, 0.75], [0.7, 0.4, 0.1, 0.55], [-0.6, 0.4, -0.1, 0.6]].forEach(function (p) {
      var m = mesh(new T.IcosahedronGeometry(p[3], 0), C.leaf2, { matOpts: { flatShading: true } }); m.position.set(p[0], p[1], p[2]); g.add(m);
    });
    g.scale.setScalar(s || 1);
    return g;
  }
  function lamp() {
    var g = new T.Group();
    var p = cyl(0.08, 0.1, 4, C.slate, 8); p.position.y = 2; g.add(p);
    var arm = box(0.9, 0.1, 0.1, C.slate); arm.position.set(0.4, 3.95, 0); g.add(arm);
    var head = cyl(0.12, 0.38, 0.35, C.slate, 12); head.position.set(0.8, 3.8, 0); g.add(head);
    var bulb = sph(0.18, 0xffe9a8, { ink: 0.03, matOpts: { emissive: 0xffd36b, emissiveIntensity: 0.6 } }); bulb.position.set(0.8, 3.62, 0); g.add(bulb);
    return g;
  }
  function bench() {
    var g = new T.Group();
    var seat = box(2, 0.12, 0.6, C.wood); seat.position.y = 0.55; g.add(seat);
    var back = box(2, 0.5, 0.1, C.wood); back.position.set(0, 0.9, -0.27); g.add(back);
    [-0.85, 0.85].forEach(function (x) { var l = box(0.1, 0.55, 0.55, C.slate); l.position.set(x, 0.27, 0); g.add(l); });
    return g;
  }
  function vending() {
    var g = new T.Group();
    var b = box(1.3, 2.3, 0.9, C.teal); b.position.y = 1.15; g.add(b);
    var win = box(0.95, 1.4, 0.05, 0xeefcf9, { lines: false }); win.position.set(-0.08, 1.4, 0.46); g.add(win);
    var cols = [C.red, C.mustard, 0x7fb6e6, C.leaf, 0xe58fb0, C.copper];
    for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) {
      var bt = box(0.13, 0.22, 0.05, cols[(r + k) % cols.length], { ink: 0.015, lines: false }); bt.position.set(-0.43 + k * 0.23, 1.9 - r * 0.33, 0.5); g.add(bt);
    }
    var slot = box(0.8, 0.22, 0.06, C.slate, { lines: false }); slot.position.set(-0.08, 0.45, 0.47); g.add(slot);
    return g;
  }
  function cone() {
    var g = new T.Group();
    var c = mesh(new T.ConeGeometry(0.28, 0.75, 14), C.red); c.position.y = 0.42; g.add(c);
    var b = box(0.6, 0.06, 0.6, C.red); b.position.y = 0.03; g.add(b);
    var s = cyl(0.17, 0.21, 0.12, 0xffffff, 14, { ink: false }); s.position.y = 0.45; g.add(s);
    return g;
  }
  function signpost(labels) {
    var g = new T.Group();
    var p = cyl(0.1, 0.12, 3.4, C.wood, 8); p.position.y = 1.7; g.add(p);
    labels.forEach(function (l, i) {
      var s = sign(l.text, 2.2, 0.5, { size: 120, bg: l.bg || '#e9b04a' });
      s.position.set(l.flip ? -1.1 : 1.1, 3.0 - i * 0.62, 0); s.rotation.y = l.ry || 0; g.add(s);
    });
    return g;
  }

  /* ---------- buildings (each ~8-12 units, front faces +Z) ---------- */
  function windowsRow(g, n, y, w, z, color) {
    for (var i = 0; i < n; i++) {
      var x = -((n - 1) * w) / 2 + i * w;
      var fr = box(1.05, 1.3, 0.1, C.white, { ink: 0.035, lines: false }); fr.position.set(x, y, z); g.add(fr);
      var gl = box(0.8, 1.05, 0.08, color || C.glass, { ink: false, lines: false }); gl.position.set(x, y, z + 0.04); g.add(gl);
      var bar = box(0.06, 1.05, 0.1, C.white, { ink: false, lines: false }); bar.position.set(x, y, z + 0.06); g.add(bar);
    }
  }
  function gable(w, h, d, color) {
    var s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
    var geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
    return mesh(geo, color, { lines: 20 });
  }
  function door(g, x, z, color) {
    var d = box(1.4, 2.2, 0.12, color || C.wood, { ink: 0.04 }); d.position.set(x, 1.1, z); g.add(d);
    var k = sph(0.07, C.mustard, { ink: 0.02 }); k.position.set(x + 0.45, 1.1, z + 0.1); g.add(k);
    var step = box(2.2, 0.25, 0.9, C.stone); step.position.set(x, 0.12, z + 0.4); g.add(step);
  }
  var buildings = {
    classroom: function () {
      var g = new T.Group();
      var body = box(10, 5.2, 6.5, C.wall); body.position.y = 2.6; g.add(body);
      var trim = box(10.4, 0.35, 6.9, C.wall2); trim.position.y = 5.3; g.add(trim);
      var roof = gable(11, 3.2, 7.2, C.roof); roof.position.y = 5.45; g.add(roof);
      var chim = box(0.9, 2, 0.9, C.brick); chim.position.set(3, 7.3, -1); g.add(chim);
      windowsRow(g, 4, 3.5, 2.3, 3.3);
      door(g, 0, 3.3, C.red);
      var s = sign('CLASSROOM', 4.2, 0.9); s.position.set(0, 6.4, 3.65); g.add(s);
      return g;
    },
    lab: function () {
      var g = new T.Group();
      var base = cyl(4.2, 4.4, 3.4, C.wall2, 28, { lines: 50 }); base.position.y = 1.7; g.add(base);
      var ring = cyl(4.5, 4.5, 0.35, C.slate, 28); ring.position.y = 3.5; g.add(ring);
      var dome = mesh(new T.SphereGeometry(4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), C.glass, { matOpts: { transparent: true, opacity: 0.78 } });
      dome.position.y = 3.6; g.add(dome);
      for (var i = 0; i < 6; i++) { var rib = mesh(new T.TorusGeometry(4.02, 0.06, 6, 28, Math.PI), C.slate, { ink: 0.02 }); rib.position.y = 3.6; rib.rotation.y = i * Math.PI / 6; g.add(rib); }
      var flask = mesh(new T.SphereGeometry(1.4, 18, 14), 0x7fe0b3, { matOpts: { emissive: 0x3fbf86, emissiveIntensity: 0.25 } }); flask.position.y = 4.6; g.add(flask);
      var neck = cyl(0.45, 0.45, 1.6, 0xd8f4ec, 12); neck.position.y = 6.4; g.add(neck);
      var path = new T.CatmullRomCurve3([new T.Vector3(3.5, 1, -2), new T.Vector3(5, 3, -2), new T.Vector3(5, 7, -1), new T.Vector3(3.2, 8.2, 0), new T.Vector3(1.4, 7.6, 0)]);
      var pipe = mesh(new T.TubeGeometry(path, 40, 0.28, 10), C.copper); g.add(pipe);
      var tank = cyl(0.9, 0.9, 2.6, C.copper, 16); tank.position.set(-4.6, 1.3, -1.5); g.add(tank);
      door(g, 0, 4.2, C.teal);
      var s = sign('LAB', 2.2, 0.8); s.position.set(0, 3.0, 4.45); g.add(s);
      return g;
    },
    tower: function () {
      var g = new T.Group();
      var b = box(4, 11, 4, C.brick); b.position.y = 5.5; g.add(b);
      var band = box(4.4, 0.4, 4.4, C.wall); band.position.y = 8; g.add(band);
      var top = box(4.4, 2.6, 4.4, C.wall); top.position.y = 12.3; g.add(top);
      var roof = mesh(new T.ConeGeometry(3.6, 3.6, 4), C.roof, { lines: true }); roof.position.y = 15.4; roof.rotation.y = Math.PI / 4; g.add(roof);
      var face = cyl(1.3, 1.3, 0.2, C.cream, 28); face.rotation.x = Math.PI / 2; face.position.set(0, 12.3, 2.25); g.add(face);
      var hh = box(0.12, 0.8, 0.06, C.ink, { ink: false, lines: false }); hh.position.set(0, 12.6, 2.38); g.add(hh);
      var mh = box(0.1, 1.1, 0.06, C.ink, { ink: false, lines: false }); mh.position.set(0.35, 12.3, 2.38); mh.rotation.z = -1.2; g.add(mh);
      g.userData.hands = [hh, mh];
      windowsRow(g, 1, 5, 2, 2.05);
      door(g, 0, 2.05, C.slate);
      var s = sign('QUIZ', 2.4, 0.8); s.position.set(0, 9.2, 2.25); g.add(s);
      return g;
    },
    hall: function () {
      var g = new T.Group();
      var body = box(12, 5, 7, C.wall2); body.position.y = 2.5; g.add(body);
      var steps = box(9, 0.5, 2, C.stone); steps.position.set(0, 0.25, 4.3); g.add(steps);
      var porch = box(9.6, 0.4, 2.6, C.wall); porch.position.set(0, 5.9, 4.2); g.add(porch);
      for (var i = 0; i < 5; i++) { var c = cyl(0.32, 0.36, 5.2, C.white, 14); c.position.set(-4 + i * 2, 3.1, 5); g.add(c); }
      var ped = gable(10.4, 2.2, 2.8, C.wall); ped.position.set(0, 6.1, 4.2); g.add(ped);
      var roof = box(12.6, 0.5, 7.6, C.roof); roof.position.y = 5.25; g.add(roof);
      windowsRow(g, 3, 3, 2.6, 3.55, 0xffe3a3);
      var s = sign('STUDY ROOMS', 4.6, 0.8); s.position.set(0, 7.0, 5.65); g.add(s);
      return g;
    },
    library: function () {
      var g = new T.Group();
      var body = box(8, 4.6, 6, C.wall); body.position.y = 2.3; g.add(body);
      var drum = cyl(2.4, 2.4, 2, C.wall2, 24, { lines: 50 }); drum.position.y = 5.6; g.add(drum);
      var dome = mesh(new T.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C.teal, { lines: 50 }); dome.position.y = 6.6; g.add(dome);
      var scope = cyl(0.35, 0.5, 3, C.slate, 12); scope.position.set(0.8, 8.4, 0.4); scope.rotation.z = -0.7; g.add(scope);
      var awn = box(8.4, 0.3, 1.4, C.mustard); awn.position.set(0, 4.3, 3.5); awn.rotation.x = 0.25; g.add(awn);
      windowsRow(g, 3, 2.8, 2.4, 3.05);
      var s = sign('INDEX', 2.6, 0.8); s.position.set(0, 5.05, 3.1); g.add(s);
      return g;
    }
  };
  function building(type) { return buildings[type](); }

  /* ---------- characters ---------- */
  function pip() {
    var g = new T.Group();
    var body = sph(0.55, C.sand, { ink: 0.035 }, 22, 16); body.scale.set(1, 1.12, 0.95); body.position.y = 0.62; g.add(body);
    var belly = sph(0.36, 0xfff1d6, { ink: false }, 16, 12); belly.scale.set(1, 0.8, 0.5); belly.position.set(0, 0.42, 0.37); g.add(belly);
    var face = sph(0.4, 0xfff8ea, { ink: 0.025 }, 18, 12); face.scale.set(1.15, 0.85, 0.42); face.position.set(0, 0.8, 0.38); g.add(face);
    [-0.2, 0.2].forEach(function (x) {
      var rim = mesh(new T.TorusGeometry(0.15, 0.055, 8, 20), C.teal, { ink: 0.02 }); rim.position.set(x, 0.82, 0.55); g.add(rim);
      var lens = mesh(new T.CircleGeometry(0.13, 18), 0xeffcf9, { ink: false, shadow: false }); lens.position.set(x, 0.82, 0.555); g.add(lens);
      var eye = sph(0.055, C.ink, { ink: false, shadow: false }, 10, 8); eye.position.set(x, 0.82, 0.58); g.add(eye);
    });
    var strap = mesh(new T.TorusGeometry(0.52, 0.03, 6, 30), C.ink, { ink: false, shadow: false }); strap.position.y = 0.82; strap.rotation.x = Math.PI / 2; strap.scale.set(1, 0.92, 1); g.add(strap);
    var beak = mesh(new T.ConeGeometry(0.07, 0.17, 4), C.beak, { ink: 0.02 }); beak.position.set(0, 0.66, 0.6); beak.rotation.x = Math.PI / 2 + 0.3; g.add(beak);
    [-1, 1].forEach(function (s) {
      var tuft = mesh(new T.ConeGeometry(0.12, 0.32, 4), C.wing, { ink: 0.025 }); tuft.position.set(s * 0.3, 1.22, 0); tuft.rotation.z = -s * 0.35; g.add(tuft);
      var w = sph(0.26, C.wing, { ink: 0.03 }, 14, 10); w.scale.set(0.4, 1, 0.75); w.position.set(s * 0.55, 0.55, 0); g.add(w);
      g.userData[s < 0 ? 'wingL' : 'wingR'] = w;
      var foot = box(0.14, 0.05, 0.16, C.beak, { ink: 0.015, lines: false }); foot.position.set(s * 0.17, 0.03, 0.12); g.add(foot);
    });
    g.userData.flap = function (t, speed) {
      var a = Math.sin(t * (speed || 14)) * 0.55;
      g.userData.wingL.rotation.z = 0.3 + a; g.userData.wingR.rotation.z = -0.3 - a;
    };
    return g;
  }
  function courier(opts) {
    opts = opts || {};
    var coatCol = opts.coat != null ? opts.coat : C.coat;
    var pantsCol = opts.pants != null ? opts.pants : C.pants;
    var hairCol = opts.hair != null ? opts.hair : C.hair;
    var shoesCol = opts.shoes != null ? opts.shoes : C.red;
    var skinCol = opts.skin != null ? opts.skin : C.skin;
    var collarCol = opts.collar != null ? opts.collar : C.teal;

    var g = new T.Group();
    var bodyRoot = new T.Group();
    g.add(bodyRoot);

    var legs = [];
    [-0.17, 0.17].forEach(function (x) {
      var pivot = new T.Group(); pivot.position.set(x, 0.85, 0);
      var leg = mesh(new T.CapsuleGeometry(0.13, 0.55, 4, 8), pantsCol, { ink: 0.03 }); leg.position.y = -0.42; pivot.add(leg);
      var shoe = box(0.26, 0.16, 0.4, shoesCol, { ink: 0.025, lines: false }); shoe.position.set(0, -0.8, 0.06); pivot.add(shoe);
      bodyRoot.add(pivot); legs.push(pivot);
    });
    var coat = mesh(new T.CylinderGeometry(0.34, 0.46, 0.95, 16), coatCol, { ink: 0.035 }); coat.position.y = 1.25; bodyRoot.add(coat);
    var collar = mesh(new T.TorusGeometry(0.22, 0.07, 6, 16), collarCol, { ink: 0.02 }); collar.position.y = 1.72; collar.rotation.x = Math.PI / 2; bodyRoot.add(collar);

    var arms = [];
    var sparkFlask = null;
    var sparkBubble = null;
    [-1, 1].forEach(function (s) {
      var pivot = new T.Group(); pivot.position.set(s * 0.43, 1.62, 0);
      var arm = mesh(new T.CapsuleGeometry(0.1, 0.5, 4, 8), coatCol, { ink: 0.03 }); arm.position.y = -0.35; pivot.add(arm);
      var hand = sph(0.1, skinCol, { ink: 0.02 }, 10, 8); hand.position.y = -0.72; pivot.add(hand);
      if (s < 0) {
        sparkFlask = new T.Group();
        sparkFlask.position.set(0, -0.78, 0.14);
        sparkFlask.rotation.set(1.35, 0, 0);
        var fBulb = sph(0.16, C.teal, { ink: 0.022, shadow: false, matOpts: { emissive: 0x2de0c0, emissiveIntensity: 0.55 } }, 12, 10);
        sparkFlask.add(fBulb);
        var fNeck = cyl(0.055, 0.06, 0.18, 0xe8fcf8, 10, { ink: 0.018, shadow: false });
        fNeck.position.y = 0.18; sparkFlask.add(fNeck);
        var fRim = mesh(new T.TorusGeometry(0.065, 0.016, 6, 12), 0xffffff, { ink: false, shadow: false });
        fRim.position.y = 0.27; fRim.rotation.x = Math.PI / 2; sparkFlask.add(fRim);
        sparkBubble = sph(0.055, 0xfff5a8, { ink: false, shadow: false, matOpts: { emissive: 0xffe066, emissiveIntensity: 0.75 } }, 8, 6);
        sparkBubble.position.set(0, 0.34, 0); sparkFlask.add(sparkBubble);
        sparkFlask.visible = false;
        pivot.add(sparkFlask);
      }
      pivot.rotation.z = s * 0.12; bodyRoot.add(pivot); arms.push(pivot);
    });

    var headPivot = new T.Group();
    headPivot.position.set(0, 2.1, 0);
    bodyRoot.add(headPivot);

    var head = sph(0.36, skinCol, { ink: 0.035 }, 20, 14); headPivot.add(head);
    var hair = sph(0.4, hairCol, { ink: 0.035 }, 16, 12); hair.scale.set(1.02, 0.75, 1.05); hair.position.set(0, 0.18, -0.06); headPivot.add(hair);
    [-0.13, 0.13].forEach(function (x) { var gg = mesh(new T.TorusGeometry(0.1, 0.035, 6, 14), C.copper, { ink: 0.015 }); gg.position.set(x, 0.33, 0.3); gg.rotation.x = -0.5; headPivot.add(gg); });
    var band = mesh(new T.TorusGeometry(0.37, 0.03, 6, 24), C.slate, { ink: false }); band.position.y = 0.28; band.rotation.x = Math.PI / 2 - 0.25; headPivot.add(band);

    // Expressive face on +Z front of head
    [-1, 1].forEach(function (s) {
      var ex = s * 0.125;
      var eye = sph(0.05, C.ink, { ink: false, shadow: false }, 12, 10);
      eye.scale.set(0.9, 1.15, 0.45);
      eye.position.set(ex, 0.02, 0.335);
      headPivot.add(eye);

      var glint = sph(0.017, C.white, { ink: false, shadow: false, matOpts: { emissive: 0xffffff, emissiveIntensity: 0.45 } }, 8, 6);
      glint.position.set(ex + 0.015, 0.042, 0.354);
      headPivot.add(glint);

      var brow = box(0.095, 0.022, 0.022, hairCol, { ink: false, lines: false, shadow: false });
      brow.position.set(ex, 0.115, 0.322);
      brow.rotation.z = -s * 0.1;
      brow.rotation.y = s * 0.26;
      headPivot.add(brow);

      var cheek = sph(0.046, 0xf2958d, { ink: false, shadow: false }, 10, 8);
      cheek.scale.set(1.12, 0.72, 0.38);
      cheek.position.set(s * 0.2, -0.07, 0.302);
      cheek.rotation.y = s * 0.5;
      headPivot.add(cheek);
    });
    var smile = mesh(new T.TorusGeometry(0.068, 0.015, 8, 16, Math.PI * 0.72), C.ink, { ink: false, shadow: false });
    smile.position.set(0, -0.058, 0.345);
    smile.rotation.z = Math.PI + Math.PI * 0.14;
    headPivot.add(smile);

    var bag = box(0.42, 0.34, 0.16, C.wood, { ink: 0.025 }); bag.position.set(0.38, 1.0, 0.12); bag.rotation.y = 0.2; bodyRoot.add(bag);
    var strapG = mesh(new T.TorusGeometry(0.48, 0.03, 4, 20, Math.PI * 0.9), C.wood, { ink: false }); strapG.position.set(0.05, 1.35, 0); strapG.rotation.set(0, 0, -0.9); bodyRoot.add(strapG);

    g.userData.sparkFlask = sparkFlask;
    g.userData._emoting = false;
    g.userData.walk = function (t, amount) {
      var a = Math.sin(t * 9) * 0.6 * amount;
      legs[0].rotation.x = a; legs[1].rotation.x = -a;
      arms[0].rotation.x = -a * 0.8; arms[1].rotation.x = a * 0.8;
    };
    g.userData.emote = function (kind, elapsed) {
      var t = elapsed || 0;
      if (!kind) {
        if (g.userData._emoting) {
          bodyRoot.position.set(0, 0, 0);
          bodyRoot.rotation.set(0, 0, 0);
          headPivot.rotation.set(0, 0, 0);
          arms[0].rotation.set(0, 0, -0.12);
          arms[1].rotation.set(0, 0, 0.12);
          legs[0].rotation.z = 0; legs[1].rotation.z = 0;
          sparkFlask.visible = false;
          g.userData._emoting = false;
        }
        return;
      }
      g.userData._emoting = true;
      bodyRoot.position.set(0, 0, 0);
      bodyRoot.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      sparkFlask.visible = false;

      if (kind === 'wave') {
        arms[0].rotation.set(-0.22, 0, -2.55 + Math.sin(t * 13) * 0.42);
        arms[1].rotation.set(0.08, 0, 0.22);
        headPivot.rotation.set(Math.sin(t * 6.5) * 0.12, Math.sin(t * 3.2) * 0.1, Math.sin(t * 6.5) * 0.08);
        bodyRoot.position.y = Math.abs(Math.sin(t * 6.5)) * 0.05;
      } else if (kind === 'cheer') {
        var hop = Math.abs(Math.sin(t * 7.5));
        bodyRoot.position.y = hop * 0.42;
        bodyRoot.rotation.y = Math.min(1, t / 0.85) * Math.PI * 2 + Math.sin(t * 7.5) * 0.12;
        arms[0].rotation.set(-0.18, 0, -2.65 + Math.sin(t * 14) * 0.24);
        arms[1].rotation.set(-0.18, 0, 2.65 - Math.sin(t * 14) * 0.24);
        legs[0].rotation.x = -hop * 0.34;
        legs[1].rotation.x = -hop * 0.34;
        headPivot.rotation.set(-0.12, 0, Math.sin(t * 7.5) * 0.1);
      } else if (kind === 'dance') {
        var b = t * 8.5;
        bodyRoot.position.y = Math.abs(Math.sin(b)) * 0.16;
        bodyRoot.position.x = Math.sin(b * 0.5) * 0.14;
        bodyRoot.rotation.z = Math.sin(b * 0.5) * 0.12;
        bodyRoot.rotation.y = Math.sin(b * 0.5) * 0.26;
        arms[0].rotation.set(-0.95 + Math.sin(b) * 0.55, 0, -0.55 - Math.sin(b * 0.5) * 0.32);
        arms[1].rotation.set(-0.95 - Math.sin(b) * 0.55, 0, 0.55 - Math.sin(b * 0.5) * 0.32);
        legs[0].rotation.x = Math.sin(b) * 0.28;
        legs[1].rotation.x = -Math.sin(b) * 0.28;
        headPivot.rotation.set(Math.sin(b * 2) * 0.08, 0, -Math.sin(b * 0.5) * 0.14);
      } else if (kind === 'spark') {
        sparkFlask.visible = true;
        var sb = Math.sin(t * 5.2);
        arms[0].rotation.set(-1.35 + sb * 0.12, 0.16, -0.18);
        arms[1].rotation.set(0.12, 0, 0.24);
        bodyRoot.position.y = Math.abs(Math.sin(t * 4.2)) * 0.04;
        headPivot.rotation.set(-0.06 + sb * 0.05, -0.14, 0.08);
        if (sparkBubble) {
          sparkBubble.position.y = 0.34 + Math.abs(Math.sin(t * 7)) * 0.08;
          sparkBubble.scale.setScalar(0.85 + Math.sin(t * 9) * 0.22);
        }
      }
    };
    return g;
  }

  /* ---------- renderer + loop ---------- */
  function setup(container, o) {
    o = o || {};
    var r = new T.WebGLRenderer({ antialias: true, alpha: !!o.alpha });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    if (o.clear != null) r.setClearColor(o.clear, o.alpha ? 0 : 1);
    container.appendChild(r.domElement);
    var scene = new T.Scene();
    var cam = o.ortho
      ? new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 600)
      : new T.PerspectiveCamera(o.fov || 40, 1, 0.1, 900);
    function resize() {
      var w = container.clientWidth || 1, h = container.clientHeight || 1;
      r.setSize(w, h, false); r.domElement.style.width = '100%'; r.domElement.style.height = '100%';
      if (o.ortho) { var v = o.view || 24, a = w / h; cam.left = -v * a / 2; cam.right = v * a / 2; cam.top = v / 2; cam.bottom = -v / 2; }
      else cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);
    var clock = new T.Clock(), fns = [], running = true, raf;
    function frame() {
      if (!running) return;
      var dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
      for (var i = 0; i < fns.length; i++) fns[i](dt, t);
      r.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      renderer: r, scene: scene, camera: cam, resize: resize,
      onFrame: function (fn) { fns.push(fn); },
      pause: function () { running = false; cancelAnimationFrame(raf); },
      play: function () { if (!running) { running = true; clock.getDelta(); raf = requestAnimationFrame(frame); } },
      pick: function (ev, objects) {
        var rect = r.domElement.getBoundingClientRect();
        var v = new T.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
        var rc = new T.Raycaster(); rc.setFromCamera(v, cam);
        return rc.intersectObjects(objects, true)[0] || null;
      },
      project: function (v3) {
        var p = v3.clone().project(cam);
        return { x: (p.x + 1) / 2 * container.clientWidth, y: (1 - p.y) / 2 * container.clientHeight, behind: p.z > 1 };
      }
    };
  }

  /* Smooth camera tween: call tween.to(pos, look, seconds); tween.update(dt) every frame. */
  function camTween(cam, look) {
    var from = { p: cam.position.clone(), l: look.clone() }, to = null, t = 0, dur = 1, cur = look.clone(), done = null;
    function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    return {
      look: cur,
      to: function (p, l, d, cb) { from = { p: cam.position.clone(), l: cur.clone() }; to = { p: p.clone(), l: l.clone() }; t = 0; dur = d || 1.2; done = cb || null; },
      update: function (dt) {
        if (to) {
          t = Math.min(1, t + dt / dur); var k = ease(t);
          cam.position.lerpVectors(from.p, to.p, k); cur.lerpVectors(from.l, to.l, k);
          if (t >= 1) { to = null; if (done) { var c = done; done = null; c(); } }
        }
        cam.lookAt(cur);
      },
      busy: function () { return !!to; }
    };
  }

  /* A standard little campus: 5 hub buildings around a loop road + props. Returns {group, hubs:{id:{obj,door,label}}, road}. */
  function campus(o) {
    o = o || {};
    var g = new T.Group();
    g.add(ground(400));
    var R = o.radius || 22;
    var loop = [];
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; var rr = R + Math.sin(a * 3) * 2.5; loop.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    var rd = road(loop, 5, { closed: true });
    g.add(rd);
    var plaza = cyl(7, 7, 0.15, C.curb, 40, { ink: 0.08 }); plaza.position.y = 0.06; g.add(plaza);
    var fountainB = cyl(2.6, 2.8, 0.7, C.stone, 28); fountainB.position.y = 0.4; g.add(fountainB);
    var water = cyl(2.3, 2.3, 0.1, C.water, 28, { ink: false }); water.position.y = 0.72; g.add(water);
    var spout = cyl(0.3, 0.45, 1.6, C.stone, 12); spout.position.y = 1.4; g.add(spout);
    var hubs = {};
    var defs = o.hubs || [
      { id: 'learn', type: 'classroom', a: -1.95 },
      { id: 'search', type: 'library', a: -0.7 },
      { id: 'lab', type: 'lab', a: 0.55 },
      { id: 'quiz', type: 'tower', a: 1.8 },
      { id: 'rooms', type: 'hall', a: 3.05 }
    ];
    defs.forEach(function (d) {
      var b = building(d.type);
      var dist = R + 9.5;
      b.position.set(Math.cos(d.a) * dist, 0, Math.sin(d.a) * dist);
      b.lookAt(0, 0, 0);
      g.add(b);
      var doorPos = new T.Vector3(Math.cos(d.a) * (R + 3.4), 0, Math.sin(d.a) * (R + 3.4));
      hubs[d.id] = { obj: b, door: doorPos, angle: d.a, type: d.type };
      var t1 = tree(1 + Math.random() * 0.3); t1.position.set(Math.cos(d.a + 0.32) * (dist + 1), 0, Math.sin(d.a + 0.32) * (dist + 1)); g.add(t1);
      var l = lamp(); l.position.set(Math.cos(d.a - 0.2) * (R + 3.3), 0, Math.sin(d.a - 0.2) * (R + 3.3)); l.lookAt(0, 0, 0); g.add(l);
    });
    for (var j = 0; j < 22; j++) {
      var aa = Math.random() * Math.PI * 2, dd = R + 18 + Math.random() * 28;
      var tt = tree(0.9 + Math.random() * 0.8); tt.position.set(Math.cos(aa) * dd, 0, Math.sin(aa) * dd); g.add(tt);
    }
    for (var k = 0; k < 8; k++) { var ab = k / 8 * Math.PI * 2 + 0.2; var bu = bush(0.9); bu.position.set(Math.cos(ab) * 8.5, 0, Math.sin(ab) * 8.5); g.add(bu); }
    var vm = vending(); vm.position.set(Math.cos(-0.1) * (R + 3.6), 0, Math.sin(-0.1) * (R + 3.6)); vm.lookAt(0, 0, 0); g.add(vm);
    [0.1, 0.18, 2.4].forEach(function (a) { var c = cone(); c.position.set(Math.cos(a) * (R - 1.5), 0, Math.sin(a) * (R - 1.5)); g.add(c); });
    var b1 = bench(); b1.position.set(0, 0, 7.8); b1.rotation.y = Math.PI; g.add(b1);
    var b2 = bench(); b2.position.set(0, 0, -7.8); g.add(b2);
    return { group: g, hubs: hubs, road: rd, radius: R };
  }

  return {
    THREE: T, C: C, mat: mat, mesh: mesh, box: box, cyl: cyl, sph: sph, at: at, outline: outline, creases: creases,
    sign: sign, signTex: signTex, sky: sky, cloud: cloud, clouds: clouds, lights: lights, ground: ground, road: road,
    tree: tree, bush: bush, lamp: lamp, bench: bench, vending: vending, cone: cone, signpost: signpost,
    building: building, pip: pip, courier: courier, setup: setup, camTween: camTween, campus: campus
  };
})();
