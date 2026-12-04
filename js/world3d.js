/* =========================================================================
   The Learning Labs — 3D Chemistry Planet (Three.js r147)
   Spherical R=24 miniature planet, 2-tone cel shading + Sobel ink outlines,
   looping equatorial boulevard + stepped median plaza, 5 iconic buildings,
   Day/Night sky, goggled chemist courier + Pip3D lab-owl integration.
   Classic <script> IIFE (file://-safe, zero ES imports/exports).
   ========================================================================= */
window.World3D = (function () {
  var R = 24;

  var ROOMS = [
    { id: 'classroom', name: 'The Classroom',  sub: '8 cached chemistry units', route: '#/classroom', lat:  0.27, lon: -0.32, doorLat:  0.135, doorLon: -0.32, radius: 3.4 },
    { id: 'lab',       name: 'Laboratorium',   sub: '9 PhET sims & demos',      route: '#/lab',       lat: -0.27, lon:  0.22, doorLat: -0.135, doorLon:  0.22, radius: 3.5 },
    { id: 'quiz',      name: 'Quiz Tower',     sub: 'Adaptive mastery drills',  route: '#/quiz',      lat:  0.28, lon:  1.35, doorLat:  0.135, doorLon:  1.35, radius: 2.9 },
    { id: 'groups',    name: 'The Auditorium', sub: 'Quiet reading halls',      route: '#/groups',    lat: -0.28, lon:  2.55, doorLat: -0.135, doorLon:  2.55, radius: 3.6 },
    { id: 'cafe',      name: 'Boardgame Café', sub: 'Element Match & tea',      route: '#/cafe',      lat:  0.27, lon: -1.65, doorLat:  0.135, doorLon: -1.65, radius: 3.0 }
  ];

  var MEDIANS = [
    { lonMin: -0.05, lonMax: 0.45 },
    { lonMin:  1.62, lonMax: 2.22 },
    { lonMin:  3.08, lonMax: 3.82 }
  ];

  var DAY = {
    zenith: 0x38CBB4, mid: 0x5CE1CC, horizon: 0xA8F0E3, clear: 0x5CE1CC,
    hemiSky: 0xB8F3E8, hemiGnd: 0x4A6B5D, hemiInt: 0.55,
    sunCol: 0xFFF3D8, sunInt: 1.15, ambInt: 0.16,
    turf: 0x6AB05C, hillA: 0x5B9E4E, hillB: 0x4D8B46,
    ink: 0x0E2148
  };
  var NIGHT = {
    zenith: 0x070D1D, mid: 0x0A1329, horizon: 0x0E1A36, clear: 0x080F20,
    hemiSky: 0x4E6FA8, hemiGnd: 0x162436, hemiInt: 0.52,
    sunCol: 0x8FB2FF, sunInt: 0.55, ambInt: 0.12,
    turf: 0x25464A, hillA: 0x1E3A3E, hillB: 0x172E33,
    ink: 0x060A14
  };

  // Lifecycle & core refs
  var container = null;
  var opts = {};
  var renderer = null;
  var scene = null;
  var camera = null;
  var sobel = null;
  var gradientMap = null;
  var rafId = null;
  var active = false;
  var destroyed = false;
  var lastT = 0;
  var elapsed = 0;

  // Mode & theme state
  var mode = 'title'; // 'title' | 'explore' | 'overview'
  var targetNight = 0;
  var nightMix = 0;
  var lastAppliedInkNight = -1;

  // Camera state
  var titleLon = -0.78;
  var titleLat = 0.24;
  var camYawOffset = 0;
  var camPitchOffset = 0.06;
  var overviewDir = new THREE.Vector3(0.45, 0.35, 0.82).normalize();
  var camLook = new THREE.Vector3(0, 0, 0);
  var swoop = null; // { t, dur, fromPos, fromLook, fromUp }

  // Courier spherical state
  var courierDir = new THREE.Vector3();
  var courierForward = new THREE.Vector3();
  var courierSpeed = 0;
  var courierStride = 0;
  var lastCourierYaw = 0;
  var hopHeight = 0;
  var hopVel = 0;
  var waypointDir = null;
  var pendingRoom = null;
  var nearRoomObj = null;

  var courierGroup = null;
  var courierBody = null;
  var leftLeg = null;
  var rightLeg = null;
  var leftArm = null;
  var rightArm = null;
  var pipCtrl = null;

  // Input & animated collections
  var keys = {};
  var cleanups = [];
  var clickableMeshes = [];
  var obstacles = []; // { dir: Vector3, radius: number }
  var windowMats = [];
  var lampGlowMats = [];
  var lampConeMats = [];
  var nightLights = [];
  var clouds = [];
  var cloudMats = [];
  var bubbles = [];
  var teaPuffs = [];
  var dust = [];
  var clockHourHand = null;
  var clockMinHand = null;
  var armillaryA = null;
  var armillaryB = null;
  var targetRing = null;
  var targetRingMat = null;
  var targetRingAge = 99;

  // Environment refs
  var skyMat = null;
  var starMat = null;
  var starPoints = null;
  var moonMesh = null;
  var moonMat = null;
  var hemiLight = null;
  var sunLight = null;
  var ambLight = null;
  var turfMat = null;
  var hillMatA = null;
  var hillMatB = null;

  // Scratch vectors / matrices (no per-frame allocation)
  var UP_Y = new THREE.Vector3(0, 1, 0);
  var X_AXIS = new THREE.Vector3(1, 0, 0);
  var _v1 = new THREE.Vector3();
  var _v2 = new THREE.Vector3();
  var _v3 = new THREE.Vector3();
  var _v4 = new THREE.Vector3();
  var _v5 = new THREE.Vector3();
  var _q1 = new THREE.Quaternion();
  var _q2 = new THREE.Quaternion();
  var _m4 = new THREE.Matrix4();
  var _colA = new THREE.Color();
  var _colB = new THREE.Color();
  var _raycaster = new THREE.Raycaster();
  var _ndc = new THREE.Vector2();

  /* ==================== SPHERICAL HELPERS ==================== */
  function dirFromLatLon(lat, lon, out) {
    var cl = Math.cos(lat);
    var v = out || new THREE.Vector3();
    v.set(cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)).normalize();
    return v;
  }

  function basisAtDir(up, eastOut, northOut) {
    var horizLen = Math.hypot(up.x, up.z);
    if (horizLen > 1e-4) {
      eastOut.set(up.z / horizLen, 0, -up.x / horizLen);
    } else {
      eastOut.set(1, 0, 0);
    }
    northOut.crossVectors(up, eastOut).normalize();
  }

  function placeOnSphere(obj, lat, lon, faceEquatorSign, sink) {
    var s = typeof sink === 'number' ? sink : 0.12;
    var up = dirFromLatLon(lat, lon, new THREE.Vector3());
    var east = new THREE.Vector3();
    var north = new THREE.Vector3();
    basisAtDir(up, east, north);
    var zAxis = (faceEquatorSign >= 0) ? north.clone() : north.clone().negate();
    var xAxis = new THREE.Vector3().crossVectors(up, zAxis).normalize();
    obj.position.copy(up).multiplyScalar(R - s);
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, up, zAxis));
    return obj;
  }

  function makeGradientMap() {
    var data = new Uint8Array([140, 140, 140, 255, 255, 255, 255, 255]);
    var tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function makeToonMat(color, extra) {
    return new THREE.MeshToonMaterial(Object.assign({ color: color, gradientMap: gradientMap }, extra || {}));
  }

  function addShadow(obj, cast, receive) {
    var cFlag = cast !== false;
    var rFlag = receive !== false;
    obj.traverse(function (c) {
      if (c.isMesh) {
        c.castShadow = cFlag;
        c.receiveShadow = rFlag;
      }
    });
    return obj;
  }

  function tagRoom(obj, roomId) {
    obj.traverse(function (c) {
      if (c.isMesh) {
        c.userData.kind = 'room';
        c.userData.roomId = roomId;
        clickableMeshes.push(c);
      }
    });
  }

  function markNoOutline(obj) {
    obj.traverse(function (c) {
      c.userData.noOutline = true;
    });
    return obj;
  }

  /* ==================== PROCEDURAL CANVASTEXTURES ==================== */
  function finishCanvasTex(canvas, repeatX, repeatY) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.needsUpdate = true;
    return tex;
  }

  function makePaverTex() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#D6D1C8';
    ctx.fillRect(0, 0, 256, 256);
    var rows = 8, cols = 4;
    var rh = 256 / rows, cw = 256 / cols;
    var shades = ['#CFC9BE', '#DBD6CC', '#D3CEC4', '#E1DCD2'];
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (cw * 0.5);
      for (var k = -1; k <= cols; k++) {
        ctx.fillStyle = shades[(r * 3 + k + 8) % shades.length];
        ctx.fillRect(k * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    ctx.strokeStyle = '#8D877D';
    ctx.lineWidth = 2;
    for (var r2 = 0; r2 <= rows; r2++) {
      ctx.beginPath(); ctx.moveTo(0, r2 * rh); ctx.lineTo(256, r2 * rh); ctx.stroke();
      if (r2 < rows) {
        var off2 = (r2 % 2) * (cw * 0.5);
        for (var k2 = 0; k2 <= cols; k2++) {
          var x = (k2 * cw + off2) % 256;
          ctx.beginPath(); ctx.moveTo(x, r2 * rh); ctx.lineTo(x, (r2 + 1) * rh); ctx.stroke();
        }
      }
    }
    return finishCanvasTex(c, 1, 1);
  }

  function makeAsphaltTex() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#5E646C';
    ctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 420; i++) {
      var x = (i * 73) % 256;
      var y = (i * 137) % 256;
      ctx.fillStyle = (i % 2 === 0) ? '#545A62' : '#6A717A';
      ctx.fillRect(x, y, 3, 2);
    }
    return finishCanvasTex(c, 1, 1);
  }

  function makeBrickTex() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#DFD3BE';
    ctx.fillRect(0, 0, 256, 256);
    var rows = 8, cols = 4;
    var rh = 256 / rows, cw = 256 / cols;
    var tones = ['#B96649', '#AE5E42', '#C27053', '#B46246'];
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (cw * 0.5);
      for (var k = -1; k <= cols; k++) {
        ctx.fillStyle = tones[(r * 5 + k + 8) % tones.length];
        ctx.fillRect(k * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    return finishCanvasTex(c, 2, 2);
  }

  function makeRoofSlateTex() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#36465C';
    ctx.fillRect(0, 0, 256, 256);
    var rows = 8, cols = 6;
    var rh = 256 / rows, cw = 256 / cols;
    for (var r = 0; r < rows; r++) {
      ctx.fillStyle = (r % 2 === 0) ? '#3A4B62' : '#314054';
      ctx.fillRect(0, r * rh, 256, rh);
      ctx.strokeStyle = '#243040';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(256, r * rh); ctx.stroke();
      var off = (r % 2) * (cw * 0.5);
      for (var k = 0; k <= cols; k++) {
        var x = (k * cw + off) % 256;
        ctx.beginPath(); ctx.moveTo(x, r * rh); ctx.lineTo(x, (r + 1) * rh); ctx.stroke();
      }
    }
    return finishCanvasTex(c, 2, 2);
  }

  function makeVendingFrontTex() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 384;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#142E38';
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#0E2148';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 248, 376);

    var bottleColors = ['#3BF0E4', '#7CE850', '#F5A623', '#E84CA8', '#9C6ADE', '#F5DE45'];
    for (var row = 0; row < 4; row++) {
      var sy = 76 + row * 82;
      ctx.fillStyle = '#8FA8B0';
      ctx.fillRect(14, sy, 228, 8);
      ctx.strokeStyle = '#0E2148';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, sy, 228, 8);

      for (var col = 0; col < 5; col++) {
        var bx = 26 + col * 42;
        var by = sy - 46;
        var bCol = bottleColors[(row * 5 + col) % bottleColors.length];
        // Bottle body
        ctx.fillStyle = '#D9F1F2';
        ctx.fillRect(bx, by + 10, 28, 34);
        // Liquid
        ctx.fillStyle = bCol;
        ctx.fillRect(bx + 2, by + 20, 24, 22);
        // Neck & cork
        ctx.fillStyle = '#D9F1F2';
        ctx.fillRect(bx + 8, by + 2, 12, 10);
        ctx.fillStyle = '#C48E58';
        ctx.fillRect(bx + 9, by - 3, 10, 6);
        // Ink outline
        ctx.strokeStyle = '#0E2148';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by + 10, 28, 34);
        ctx.strokeRect(bx + 8, by + 2, 12, 10);
        // Highlight
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx + 5, by + 15, 4, 18);
      }
    }
    return finishCanvasTex(c);
  }

  function makeClockFaceTex() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0E2148';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();

    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      var r0 = (i % 3 === 0) ? 82 : 90;
      ctx.lineWidth = (i % 3 === 0) ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      ctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
      ctx.stroke();
    }
    ctx.fillStyle = '#0E2148';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('XII', 128, 58);
    ctx.fillText('III', 196, 128);
    ctx.fillText('VI', 128, 198);
    ctx.fillText('IX', 60, 128);

    ctx.fillStyle = '#D98E22';
    ctx.beginPath(); ctx.arc(128, 128, 10, 0, Math.PI * 2); ctx.fill();
    return finishCanvasTex(c);
  }

  function makeSignboardTex(title, subtitle, accentHex) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = accentHex || '#0D9482';
    ctx.fillRect(10, 10, 492, 26);
    ctx.strokeStyle = '#0E2148';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 150);

    ctx.fillStyle = '#0E2148';
    ctx.font = 'bold 38px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 82);

    ctx.fillStyle = '#5F6878';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 256, 126);
    return finishCanvasTex(c);
  }

  function makeSignpostTex(label) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#B87A3D';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#9D652E';
    ctx.fillRect(0, 16, 256, 5);
    ctx.fillRect(0, 68, 256, 4);
    ctx.strokeStyle = '#0E2148';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 250, 90);
    ctx.fillStyle = '#0E2148';
    ctx.font = 'bold 28px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 48);
    return finishCanvasTex(c);
  }

  function makePosterTex(kind) {
    var c = document.createElement('canvas');
    c.width = 192; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, 192, 256);
    ctx.strokeStyle = '#0E2148';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 184, 248);

    ctx.fillStyle = '#0E2148';
    ctx.font = 'bold 17px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';

    if (kind === 'periodic') {
      ctx.fillText('PERIODIC TABLE', 96, 32);
      var cols = ['#149688', '#F2A93B', '#36465C', '#B96649', '#6AB05C'];
      for (var r = 0; r < 6; r++) {
        for (var k = 0; k < 6; k++) {
          if (r === 0 && k > 0 && k < 5) continue;
          ctx.fillStyle = cols[(r + k) % cols.length];
          ctx.fillRect(20 + k * 25, 52 + r * 26, 21, 21);
          ctx.strokeStyle = '#0E2148';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(20 + k * 25, 52 + r * 26, 21, 21);
        }
      }
      ctx.fillStyle = '#5F6878';
      ctx.font = '13px monospace';
      ctx.fillText('ELEMENTS 1 - 118', 96, 230);
    } else if (kind === 'titration') {
      ctx.fillText('ACID - BASE', 96, 32);
      ctx.strokeStyle = '#0E2148';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 56, 132, 130);
      ctx.strokeStyle = '#0D9482';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(38, 168);
      ctx.bezierCurveTo(88, 165, 92, 160, 96, 120);
      ctx.bezierCurveTo(100, 82, 110, 74, 152, 70);
      ctx.stroke();
      ctx.fillStyle = '#F2A93B';
      ctx.beginPath(); ctx.arc(96, 120, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5F6878';
      ctx.font = '13px monospace';
      ctx.fillText('EQUIVALENCE pH 7', 96, 218);
    } else {
      ctx.fillText('GOGGLES ON!', 96, 32);
      ctx.fillStyle = '#D98E22';
      ctx.beginPath(); ctx.arc(68, 112, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(124, 112, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7CE4D8';
      ctx.beginPath(); ctx.arc(68, 112, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(124, 112, 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0E2148';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(68, 112, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(124, 112, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#0D9482';
      ctx.fillRect(36, 166, 120, 32);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('LAB SAFETY', 96, 187);
    }
    return finishCanvasTex(c);
  }

  function makeCheckerboardTex() {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var ctx = c.getContext('2d');
    for (var r = 0; r < 6; r++) {
      for (var k = 0; k < 6; k++) {
        ctx.fillStyle = ((r + k) % 2 === 0) ? '#FCFBF7' : '#0E2148';
        ctx.fillRect(k * 21.3, r * 21.3, 21.4, 21.4);
      }
    }
    ctx.strokeStyle = '#0E2148';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);
    return finishCanvasTex(c);
  }

  /* ==================== SPHERICAL RIBBON GEOMETRY ==================== */
  function buildSphericalRibbon(latMin, latMax, lonMin, lonMax, altTop, altBot, lonSegs, latSegs, uScale, vScale) {
    var positions = [];
    var normals = [];
    var uvs = [];
    var indices = [];

    function pushQuad(p00, p10, p11, p01, n, uv00, uv10, uv11, uv01) {
      var base = positions.length / 3;
      positions.push(
        p00.x, p00.y, p00.z,
        p10.x, p10.y, p10.z,
        p11.x, p11.y, p11.z,
        p01.x, p01.y, p01.z
      );
      for (var i = 0; i < 4; i++) normals.push(n.x, n.y, n.z);
      uvs.push(uv00[0], uv00[1], uv10[0], uv10[1], uv11[0], uv11[1], uv01[0], uv01[1]);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    var rTop = R + altTop;
    var rBot = R + altBot;
    var us = uScale || 3.0;
    var vs = vScale || 3.0;

    // Top curved surface
    var topGrid = [];
    for (var j = 0; j <= latSegs; j++) {
      var row = [];
      var vFrac = j / latSegs;
      var lat = latMin + (latMax - latMin) * vFrac;
      for (var i = 0; i <= lonSegs; i++) {
        var uFrac = i / lonSegs;
        var lon = lonMin + (lonMax - lonMin) * uFrac;
        var d = dirFromLatLon(lat, lon, new THREE.Vector3());
        row.push({
          dir: d,
          top: d.clone().multiplyScalar(rTop),
          bot: d.clone().multiplyScalar(rBot),
          u: (lon - lonMin) * R / us,
          v: (lat - latMin) * R / vs
        });
      }
      topGrid.push(row);
    }

    for (var j2 = 0; j2 < latSegs; j2++) {
      for (var i2 = 0; i2 < lonSegs; i2++) {
        var a = topGrid[j2][i2];
        var b = topGrid[j2][i2 + 1];
        var c = topGrid[j2 + 1][i2 + 1];
        var d2 = topGrid[j2 + 1][i2];
        var base = positions.length / 3;
        positions.push(
          a.top.x, a.top.y, a.top.z,
          b.top.x, b.top.y, b.top.z,
          c.top.x, c.top.y, c.top.z,
          d2.top.x, d2.top.y, d2.top.z
        );
        normals.push(
          a.dir.x, a.dir.y, a.dir.z,
          b.dir.x, b.dir.y, b.dir.z,
          c.dir.x, c.dir.y, c.dir.z,
          d2.dir.x, d2.dir.y, d2.dir.z
        );
        uvs.push(a.u, a.v, b.u, b.v, c.u, c.v, d2.u, d2.v);
        // Verify winding: east = b-a (+lon), north = d2-a (+lat). east x north = -up! Wait:
        // At lat=0,lon=0: a=(0,0,r), b=(+dx,0,r), d2=(0,+dy,r).
        // (b-a) x (d2-a) = (+dx,0,0) x (0,+dy,0) = (0,0,+dx*dy) = +up!
        // So (a, b, c) and (a, c, d2) are CCW outward!
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }

    // Curb side skirts if raised
    if (altTop > altBot + 0.005) {
      var nTmp = new THREE.Vector3();
      // South edge (j = 0, normal points -north)
      for (var si = 0; si < lonSegs; si++) {
        var pA = topGrid[0][si];
        var pB = topGrid[0][si + 1];
        nTmp.subVectors(pB.top, pA.top).cross(pA.dir).normalize(); // east x up = -north
        pushQuad(pA.bot, pB.bot, pB.top, pA.top, nTmp, [pA.u, 0], [pB.u, 0], [pB.u, 0.25], [pA.u, 0.25]);
      }
      // North edge (j = latSegs, normal points +north)
      for (var ni = 0; ni < lonSegs; ni++) {
        var nA = topGrid[latSegs][ni];
        var nB = topGrid[latSegs][ni + 1];
        nTmp.crossVectors(nA.dir, new THREE.Vector3().subVectors(nB.top, nA.top)).normalize(); // up x east = +north
        pushQuad(nB.bot, nA.bot, nA.top, nB.top, nTmp, [nB.u, 0], [nA.u, 0], [nA.u, 0.25], [nB.u, 0.25]);
      }
      // West & East end-caps if not full ring
      if (Math.abs((lonMax - lonMin) - Math.PI * 2) > 0.01) {
        for (var wj = 0; wj < latSegs; wj++) {
          var wA = topGrid[wj][0];
          var wB = topGrid[wj + 1][0];
          nTmp.subVectors(wB.top, wA.top).cross(wA.dir).normalize(); // north x up = east, negate for west
          nTmp.negate();
          pushQuad(wB.bot, wA.bot, wA.top, wB.top, nTmp, [wB.v, 0], [wA.v, 0], [wA.v, 0.25], [wB.v, 0.25]);
        }
        for (var ej = 0; ej < latSegs; ej++) {
          var eA = topGrid[ej][lonSegs];
          var eB = topGrid[ej + 1][lonSegs];
          nTmp.subVectors(eB.top, eA.top).cross(eA.dir).normalize(); // north x up = +east
          pushQuad(eA.bot, eB.bot, eB.top, eA.top, nTmp, [eA.v, 0], [eB.v, 0], [eB.v, 0.25], [eA.v, 0.25]);
        }
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  /* ==================== SKY & LIGHTING ==================== */
  function buildSkyAndLights() {
    ambLight = new THREE.AmbientLight(0xFFFFFF, DAY.ambInt);
    scene.add(ambLight);

    hemiLight = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGnd, DAY.hemiInt);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(DAY.sunCol, DAY.sunInt);
    sunLight.position.set(28, 36, 22);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -32;
    sunLight.shadow.camera.right = 32;
    sunLight.shadow.camera.top = 32;
    sunLight.shadow.camera.bottom = -32;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    // Sky dome (excluded from Sobel outline pass)
    skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenith: { value: new THREE.Color(DAY.zenith) },
        uMid: { value: new THREE.Color(DAY.mid) },
        uHorizon: { value: new THREE.Color(DAY.horizon) }
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uZenith;',
        'uniform vec3 uMid;',
        'uniform vec3 uHorizon;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  float h = clamp(abs(normalize(vWorldPos).y), 0.0, 1.0);',
        '  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.35, h));',
        '  col = mix(col, uZenith, smoothstep(0.35, 0.92, h));',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n'),
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false
    });
    var skyMesh = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 24), skyMat);
    skyMesh.renderOrder = -10;
    skyMesh.frustumCulled = false;
    markNoOutline(skyMesh);
    scene.add(skyMesh);

    // Starfield (night)
    var starCount = 380;
    var starPos = new Float32Array(starCount * 3);
    for (var i = 0; i < starCount; i++) {
      var u = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      var v = (Math.sin(i * 78.233) * 43758.5453) % 1;
      var theta = Math.abs(u) * Math.PI * 2;
      var phi = Math.acos(2 * Math.abs(v) - 1);
      var rad = 118 + (i % 15);
      starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = rad * Math.cos(phi);
      starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starMat = new THREE.PointsMaterial({ color: 0xFFF5D8, size: 1.65, transparent: true, opacity: 0, depthWrite: false });
    starPoints = new THREE.Points(starGeo, starMat);
    starPoints.renderOrder = -9;
    starPoints.frustumCulled = false;
    markNoOutline(starPoints);
    scene.add(starPoints);

    // Crescent / warm moon
    moonMat = new THREE.MeshBasicMaterial({ color: 0xF7C96E, transparent: true, opacity: 0, depthWrite: false });
    moonMesh = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 16), moonMat);
    moonMesh.position.set(-48, 52, -72);
    markNoOutline(moonMesh);
    scene.add(moonMesh);

    // Crisp flat-bottomed cel-shaded clouds (opaque depthWrite: true, NO noOutline so Sobel draws ink outlines!)
    var cloudTopMat = makeToonMat(0xFFFFFF);
    var cloudBaseMat = makeToonMat(0xD4EFF3);
    cloudMats.push(cloudTopMat, cloudBaseMat);

    var puffGeo = new THREE.SphereGeometry(1, 14, 10);
    var baseGeo = new THREE.CylinderGeometry(2.1, 2.3, 0.42, 16);
    for (var ci = 0; ci < 12; ci++) {
      var cg = new THREE.Group();
      var base = new THREE.Mesh(baseGeo, cloudBaseMat);
      base.scale.set(1.55, 1.0, 0.85);
      base.position.y = -0.12;
      cg.add(base);

      var puffs = [
        [0, 0.50, 0, 1.50, 0.95, 1.0],
        [-1.45, 0.28, 0.08, 1.10, 0.78, 0.82],
        [1.48, 0.30, -0.05, 1.15, 0.82, 0.85],
        [-0.62, 0.62, 0.15, 1.05, 0.78, 0.82],
        [0.68, 0.54, -0.12, 1.0, 0.76, 0.80]
      ];
      for (var pi = 0; pi < puffs.length; pi++) {
        var pf = puffs[pi];
        var pm = new THREE.Mesh(puffGeo, cloudTopMat);
        pm.position.set(pf[0], pf[1], pf[2]);
        pm.scale.set(pf[3], pf[4], pf[5]);
        cg.add(pm);
      }

      var cLat = (ci % 2 === 0 ? 1 : -1) * (0.08 + (ci % 3) * 0.11);
      var cLon = (ci / 12) * Math.PI * 2;
      var cAlt = 14 + (ci % 3) * 3.5;
      var up = dirFromLatLon(cLat, cLon, new THREE.Vector3());
      var east = new THREE.Vector3();
      var north = new THREE.Vector3();
      basisAtDir(up, east, north);
      cg.position.copy(up).multiplyScalar(R + cAlt);
      cg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, up, north));
      var sc = 1.05 + (ci % 3) * 0.22;
      cg.scale.setScalar(sc);
      scene.add(cg);
      clouds.push({ group: cg, lat: cLat, lon: cLon, alt: cAlt, speed: 0.012 + (ci % 3) * 0.005 });
    }
  }

  /* ==================== PLANET BASE & BOULEVARD ==================== */
  function buildPlanetAndBoulevard() {
    turfMat = makeToonMat(DAY.turf);
    var planetGeo = new THREE.SphereGeometry(R, 84, 60);
    // Seamless rolling hills on high latitudes (|lat| > 0.38) with zero intersection seams
    var pAttr = planetGeo.attributes.position;
    for (var vi = 0; vi < pAttr.count; vi++) {
      var vx = pAttr.getX(vi), vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
      var rad = Math.hypot(vx, vy, vz) || R;
      var nx = vx / rad, ny = vy / rad, nz = vz / rad;
      var absLat = Math.asin(Math.min(1, Math.abs(ny)));
      if (absLat > 0.38) {
        var lon = Math.atan2(nx, nz);
        var blend = Math.min(1, (absLat - 0.38) / 0.22);
        blend = blend * blend * (3 - 2 * blend);
        var h = 0.55 * Math.sin(lon * 3.0 + ny * 4.0) * Math.cos(lon * 2.0) + 0.35 * Math.cos(lon * 5.0 - absLat * 6.0);
        var newR = R + blend * Math.max(0, h + 0.35);
        pAttr.setXYZ(vi, nx * newR, ny * newR, nz * newR);
      }
    }
    planetGeo.computeVertexNormals();
    var planet = new THREE.Mesh(planetGeo, turfMat);
    planet.receiveShadow = true;
    scene.add(planet);

    // Invisible smooth hit sphere for click-to-walk raycasting (excluded from Sobel normal pass)
    var hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(R + 0.06, 48, 32),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.userData.kind = 'ground';
    hitSphere.userData.noOutline = true;
    scene.add(hitSphere);
    clickableMeshes.push(hitSphere);

    hillMatA = makeToonMat(DAY.hillA);
    hillMatB = makeToonMat(DAY.hillB);

    // Textures
    var paverTex = makePaverTex();
    var asphaltTex = makeAsphaltTex();
    var roadMat = makeToonMat(0xFFFFFF, { map: asphaltTex });
    var paverMat = makeToonMat(0xFFFFFF, { map: paverTex });
    var stripeMat = makeToonMat(0xEFECE6);

    // Asphalt equatorial ring
    var asphaltGeo = buildSphericalRibbon(-0.135, 0.135, 0, Math.PI * 2, 0.04, 0.0, 128, 6, 3.2, 3.2);
    var asphaltMesh = new THREE.Mesh(asphaltGeo, roadMat);
    asphaltMesh.receiveShadow = true;
    scene.add(asphaltMesh);

    // Outer stepped paver sidewalks
    var northWalk = new THREE.Mesh(
      buildSphericalRibbon(0.135, 0.205, 0, Math.PI * 2, 0.17, 0.01, 128, 3, 2.2, 2.2),
      paverMat
    );
    northWalk.receiveShadow = true;
    northWalk.castShadow = true;
    scene.add(northWalk);

    var southWalk = new THREE.Mesh(
      buildSphericalRibbon(-0.205, -0.135, 0, Math.PI * 2, 0.17, 0.01, 128, 3, 2.2, 2.2),
      paverMat
    );
    southWalk.receiveShadow = true;
    southWalk.castShadow = true;
    scene.add(southWalk);

    // Stepped Median Islands (curb rim + raised grass bed)
    for (var mi = 0; mi < MEDIANS.length; mi++) {
      var md = MEDIANS[mi];
      var segs = Math.max(8, Math.round((md.lonMax - md.lonMin) * 28));
      var curbMesh = new THREE.Mesh(
        buildSphericalRibbon(-0.036, 0.036, md.lonMin, md.lonMax, 0.16, 0.02, segs, 2, 2.0, 2.0),
        paverMat
      );
      curbMesh.receiveShadow = true;
      curbMesh.castShadow = true;
      scene.add(curbMesh);

      var grassBed = new THREE.Mesh(
        buildSphericalRibbon(-0.025, 0.025, md.lonMin + 0.012, md.lonMax - 0.012, 0.20, 0.14, segs, 2, 2.0, 2.0),
        turfMat
      );
      grassBed.receiveShadow = true;
      scene.add(grassBed);
    }

    // Dashed road stripes
    function insideAnyMedian(lonNorm) {
      for (var k = 0; k < MEDIANS.length; k++) {
        var a = (MEDIANS[k].lonMin + Math.PI * 2) % (Math.PI * 2);
        var b = (MEDIANS[k].lonMax + Math.PI * 2) % (Math.PI * 2);
        if (a > b) {
          if (lonNorm >= a || lonNorm <= b) return true;
        } else if (lonNorm >= a - 0.04 && lonNorm <= b + 0.04) {
          return true;
        }
      }
      return false;
    }

    var stripeGeo = new THREE.BoxGeometry(0.95, 0.03, 0.16);
    var numStripes = 64;
    for (var si = 0; si < numStripes; si++) {
      var sLon = (si / numStripes) * Math.PI * 2;
      if (insideAnyMedian(sLon)) {
        // Two lane center stripes flanking median? No, single lane on each side, keep clean!
        continue;
      }
      var sm = new THREE.Mesh(stripeGeo, stripeMat);
      placeOnSphere(sm, 0, sLon, 1, -0.045);
      // Rotate stripe along East (+lon)
      sm.rotateY(Math.PI / 2);
      sm.receiveShadow = true;
      scene.add(sm);
    }

    // Crosswalks in front of each building
    var cwGeo = new THREE.BoxGeometry(0.28, 0.03, 1.45);
    for (var ri = 0; ri < ROOMS.length; ri++) {
      var rm = ROOMS[ri];
      var cwLat = rm.lat > 0 ? 0.088 : -0.088;
      var cwSign = rm.lat > 0 ? -1 : 1;
      for (var ci = -2; ci <= 2; ci++) {
        var cwm = new THREE.Mesh(cwGeo, stripeMat);
        placeOnSphere(cwm, cwLat, rm.lon + ci * 0.022, cwSign, -0.045);
        cwm.receiveShadow = true;
        scene.add(cwm);
      }
    }
  }

  /* ==================== BUILDINGS (5 ICONIC) ==================== */
  function makeWindowMat() {
    var m = makeToonMat(0x3B536E, { emissive: new THREE.Color(0xF2A93B), emissiveIntensity: 0.04 });
    windowMats.push(m);
    return m;
  }

  function addWindowFrame(parent, x, y, z, w, h, frameMat, glassMat, rotY) {
    var grp = new THREE.Group();
    grp.position.set(x, y, z);
    if (rotY) grp.rotation.y = rotY;
    var frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.14), frameMat);
    var glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), glassMat);
    var mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.18), frameMat);
    var mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.18), frameMat);
    var sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.12, 0.22), frameMat);
    sill.position.set(0, -h * 0.5 - 0.09, 0.04);
    grp.add(frame, glass, mullionV, mullionH, sill);
    parent.add(grp);
  }

  function makeGablePrism(width, height, depth, mat) {
    var shape = new THREE.Shape();
    shape.moveTo(-width * 0.5, 0);
    shape.lineTo(width * 0.5, 0);
    shape.lineTo(0, height);
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false });
    geo.translate(0, 0, -depth * 0.5);
    return new THREE.Mesh(geo, mat);
  }

  function buildSignboard(title, sub, accentHex, width) {
    var w = width || 2.8;
    var h = w * (160 / 512);
    var tex = makeSignboardTex(title, sub, accentHex);
    var grp = new THREE.Group();
    var backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.12), makeToonMat(0x0E2148));
    var face = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), makeToonMat(0xFFFFFF, { map: tex }));
    grp.add(backing, face);
    return grp;
  }

  function buildAllBuildings() {
    var brickTex = makeBrickTex();
    var roofTex = makeRoofSlateTex();
    var brickMat = makeToonMat(0xFFFFFF, { map: brickTex });
    var roofMat = makeToonMat(0xFFFFFF, { map: roofTex });
    var stoneMat = makeToonMat(0xEFE3C8);
    var paleStoneMat = makeToonMat(0xCFCBC2);
    var stuccoMat = makeToonMat(0xF6EFE0);
    var doorMat = makeToonMat(0x1E3148);
    var woodMat = makeToonMat(0x9C6334);
    var darkMetalMat = makeToonMat(0x2C3A47);
    var copperMat = makeToonMat(0xD48144);
    var brassMat = makeToonMat(0xD98E22);
    var tealMat = makeToonMat(0x149688);
    var verdigrisMat = makeToonMat(0x1F8A7C);
    var winMat = makeWindowMat();

    // 1. THE CLASSROOM
    (function () {
      var r = ROOMS[0];
      var g = new THREE.Group();
      // Plinth
      var plinth = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 4.1), stoneMat);
      plinth.position.y = 0.25;
      g.add(plinth);
      // Main brick hall
      var body = new THREE.Mesh(new THREE.BoxGeometry(5.9, 3.3, 3.6), brickMat);
      body.position.y = 2.15;
      g.add(body);
      // Alternating sandstone corner quoins (real 0.08 geometric relief)
      for (var qy = 0; qy < 6; qy++) {
        var qw = (qy % 2 === 0) ? 0.42 : 0.28;
        var qd = (qy % 2 === 0) ? 0.28 : 0.42;
        var yy = 0.78 + qy * 0.52;
        var corners = [[-2.95, -1.8], [2.95, -1.8], [-2.95, 1.8], [2.95, 1.8]];
        for (var ci = 0; ci < corners.length; ci++) {
          var qm = new THREE.Mesh(new THREE.BoxGeometry(qw, 0.36, qd), stoneMat);
          qm.position.set(corners[ci][0], yy, corners[ci][1]);
          g.add(qm);
        }
      }
      // Steep slate gable roof + eaves overhang
      var roof = makeGablePrism(4.35, 2.05, 6.45, roofMat);
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 3.78;
      g.add(roof);
      // Gable brick wall triangle fill
      var gableFill = makeGablePrism(3.6, 1.75, 5.92, brickMat);
      gableFill.rotation.y = Math.PI / 2;
      gableFill.position.y = 3.78;
      g.add(gableFill);

      // Front dormer
      var dormer = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.35), stoneMat);
      dormer.position.set(0, 4.45, 1.45);
      var dormerRoof = makeGablePrism(1.75, 0.72, 1.6, roofMat);
      dormerRoof.position.set(0, 5.02, 1.45);
      g.add(dormer, dormerRoof);
      addWindowFrame(g, 0, 4.48, 2.14, 0.65, 0.68, stoneMat, winMat);

      // Portico & steps
      var portico = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.4, 0.95), stoneMat);
      portico.position.set(0, 1.65, 2.05);
      var porticoCap = makeGablePrism(2.65, 0.85, 1.25, roofMat);
      porticoCap.position.set(0, 2.85, 2.08);
      var step1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 1.3), stoneMat);
      step1.position.set(0, 0.36, 2.35);
      var door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.16), doorMat);
      door.position.set(0, 1.38, 2.52);
      g.add(portico, porticoCap, step1, door);

      // Chimney
      var chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.68), brickMat);
      chimney.position.set(-2.1, 5.0, -0.6);
      var chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), stoneMat);
      chimCap.position.set(-2.1, 6.08, -0.6);
      g.add(chimney, chimCap);

      // Front & side windows
      addWindowFrame(g, -1.85, 2.2, 1.82, 0.95, 1.25, stoneMat, winMat);
      addWindowFrame(g,  1.85, 2.2, 1.82, 0.95, 1.25, stoneMat, winMat);
      addWindowFrame(g, -2.96, 2.2, 0, 0.95, 1.2, stoneMat, winMat, -Math.PI / 2);
      addWindowFrame(g,  2.96, 2.2, 0, 0.95, 1.2, stoneMat, winMat,  Math.PI / 2);

      var sign = buildSignboard('THE CLASSROOM', 'LESSONS & FORMULAS', '#0D9482', 2.4);
      sign.position.set(0, 3.22, 2.68);
      g.add(sign);

      // Front bench
      var benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.52), woodMat);
      benchSeat.position.set(-1.9, 0.62, 2.45);
      var legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.44), darkMetalMat);
      legL.position.set(-2.55, 0.32, 2.45);
      var legR = legL.clone(); legR.position.x = -1.25;
      g.add(benchSeat, legL, legR);

      placeOnSphere(g, r.lat, r.lon, 1, 0.16);
      addShadow(g, true, true);
      tagRoom(g, r.id);
      scene.add(g);
      obstacles.push({ dir: dirFromLatLon(r.lat, r.lon), radius: r.radius });
    })();

    // 2. LABORATORIUM (Octagonal stone base, ribbed glass dome, glowing emerald flask, copper pipes)
    (function () {
      var r = ROOMS[1];
      var g = new THREE.Group();

      var base = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.28, 2.65, 8), paleStoneMat);
      base.position.y = 1.32;
      g.add(base);

      var ringCornice = new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.12, 0.28, 8), stoneMat);
      ringCornice.position.y = 2.68;
      g.add(ringCornice);

      // 8 projecting stone pilasters
      for (var pi = 0; pi < 8; pi++) {
        var ang = (pi / 8) * Math.PI * 2 + Math.PI / 8;
        var pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.55, 0.32), stoneMat);
        pil.position.set(Math.sin(ang) * 3.0, 1.32, Math.cos(ang) * 3.0);
        pil.rotation.y = ang;
        g.add(pil);
      }

      // Arched front doorway
      var portal = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.25, 0.65), stoneMat);
      portal.position.set(0, 1.15, 2.95);
      var archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.65, 14), stoneMat);
      archTop.rotation.x = Math.PI / 2;
      archTop.position.set(0, 2.26, 2.95);
      var door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.15), doorMat);
      door.position.set(0, 1.0, 3.25);
      g.add(portal, archTop, door);

      // Side windows
      addWindowFrame(g, -2.55, 1.5, 1.45, 0.72, 0.95, stoneMat, winMat, -Math.PI / 3);
      addWindowFrame(g,  2.55, 1.5, 1.45, 0.72, 0.95, stoneMat, winMat,  Math.PI / 3);

      // Translucent glass geodesic dome
      var domeMat = new THREE.MeshStandardMaterial({
        color: 0x9EC2C0, roughness: 0.25, metalness: 0.05,
        transparent: true, opacity: 0.36, depthWrite: true
      });
      var dome = new THREE.Mesh(new THREE.SphereGeometry(2.72, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
      dome.position.y = 2.75;
      g.add(dome);

      // Dark structural ribs around dome
      for (var ri = 0; ri < 4; ri++) {
        var arch = new THREE.Mesh(new THREE.TorusGeometry(2.74, 0.065, 8, 28, Math.PI), darkMetalMat);
        arch.position.y = 2.75;
        arch.rotation.y = (ri / 4) * Math.PI;
        g.add(arch);
      }
      var eqRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.07, 8, 28), darkMetalMat);
      eqRing.rotation.x = Math.PI / 2;
      eqRing.position.y = 2.78;
      g.add(eqRing);
      var midRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.055, 8, 24), darkMetalMat);
      midRing.rotation.x = Math.PI / 2;
      midRing.position.y = 4.55;
      g.add(midRing);

      // Glowing Emerald Round-Bottom Flask inside dome
      var flaskMat = makeToonMat(0x2EE878, { emissive: new THREE.Color(0x1AE066), emissiveIntensity: 0.7 });
      var flaskBulb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), flaskMat);
      flaskBulb.position.y = 3.85;
      var flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.95, 14), flaskMat);
      flaskNeck.position.y = 4.92;
      var flaskRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), copperMat);
      flaskRim.rotation.x = Math.PI / 2;
      flaskRim.position.y = 5.38;
      g.add(flaskBulb, flaskNeck, flaskRim);

      // Rising emerald bubbles inside dome (noOutline)
      var bubGeo = new THREE.SphereGeometry(0.11, 8, 8);
      for (var bi = 0; bi < 6; bi++) {
        var bm = new THREE.Mesh(bubGeo, flaskMat);
        markNoOutline(bm);
        bm.position.set(Math.sin(bi * 1.4) * 0.35, 3.6 + bi * 0.28, Math.cos(bi * 1.4) * 0.35);
        g.add(bm);
        bubbles.push({ mesh: bm, phase: bi * 0.9, baseY: 3.4 });
      }

      // Copper distillation pipes & rear stacks
      var pipeV = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10), copperMat);
      pipeV.position.set(0, 6.05, 0);
      var pipeH = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 10), copperMat);
      pipeH.rotation.x = Math.PI / 2;
      pipeH.position.set(0, 6.72, -1.0);
      var pipeDrop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.4, 10), copperMat);
      pipeDrop.position.set(0, 5.1, -2.05);
      var stackB = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 10), copperMat);
      stackB.position.set(1.1, 4.1, -2.25);
      var stackCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.25, 10), brassMat);
      stackCap.position.set(1.1, 5.75, -2.25);
      g.add(pipeV, pipeH, pipeDrop, stackB, stackCap);

      var sign = buildSignboard('LABORATORIUM', 'SIMULATIONS & DEMOS', '#14C2A3', 2.4);
      sign.position.set(0, 2.82, 3.25);
      g.add(sign);

      // Lab local accent light
      var labLt = new THREE.PointLight(0x2EE878, 0.0, 14);
      labLt.position.set(0, 4.2, 0);
      g.add(labLt);
      nightLights.push({ light: labLt, maxInt: 1.5 });

      placeOnSphere(g, r.lat, r.lon, -1, 0.16);
      addShadow(g, true, true);
      tagRoom(g, r.id);
      scene.add(g);
      obstacles.push({ dir: dirFromLatLon(r.lat, r.lon), radius: r.radius });
    })();

    // 3. QUIZ TOWER (Clocktower with animated hands, spire, armillary)
    (function () {
      var r = ROOMS[2];
      var g = new THREE.Group();

      var base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 3.8), brickMat);
      base.position.y = 1.3;
      var baseTrim = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.28, 4.1), stoneMat);
      baseTrim.position.y = 2.65;
      var shaft = new THREE.Mesh(new THREE.BoxGeometry(2.55, 4.3, 2.55), stoneMat);
      shaft.position.y = 4.85;
      var cornice = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.34, 2.95), brickMat);
      cornice.position.y = 7.1;
      var spire = new THREE.Mesh(new THREE.ConeGeometry(2.05, 3.1, 4), roofMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.y = 8.8;
      g.add(base, baseTrim, shaft, cornice, spire);

      // Arched entrance
      var entry = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.1, 0.45), stoneMat);
      entry.position.set(0, 1.05, 1.95);
      var door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.75, 0.18), doorMat);
      door.position.set(0, 0.9, 2.15);
      g.add(entry, door);

      // Clock dials (front + sides)
      var clockTex = makeClockFaceTex();
      var clockMat = makeToonMat(0xFFFFFF, { map: clockTex });
      var dialGeo = new THREE.CylinderGeometry(0.92, 0.92, 0.14, 20);
      var rimGeo = new THREE.TorusGeometry(0.94, 0.08, 8, 24);

      var dialFront = new THREE.Mesh(dialGeo, clockMat);
      dialFront.rotation.x = Math.PI / 2;
      dialFront.position.set(0, 5.75, 1.3);
      var rimFront = new THREE.Mesh(rimGeo, brassMat);
      rimFront.position.set(0, 5.75, 1.34);
      g.add(dialFront, rimFront);

      var dialLeft = new THREE.Mesh(dialGeo, clockMat);
      dialLeft.rotation.z = Math.PI / 2;
      dialLeft.position.set(-1.3, 5.75, 0);
      var dialRight = dialLeft.clone(); dialRight.position.x = 1.3;
      g.add(dialLeft, dialRight);

      // Animated clock hands
      clockHourHand = new THREE.Group();
      clockHourHand.position.set(0, 5.75, 1.42);
      var hBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.06), darkMetalMat);
      hBar.position.y = 0.2;
      clockHourHand.add(hBar);
      g.add(clockHourHand);

      clockMinHand = new THREE.Group();
      clockMinHand.position.set(0, 5.75, 1.45);
      var mBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.06), darkMetalMat);
      mBar.position.y = 0.3;
      clockMinHand.add(mBar);
      g.add(clockMinHand);

      // Armillary rings at spire tip
      armillaryA = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 20), brassMat);
      armillaryA.position.y = 10.65;
      armillaryB = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), brassMat);
      armillaryB.position.y = 10.65;
      g.add(armillaryA, armillaryB);

      addWindowFrame(g, -1.2, 1.45, 1.92, 0.65, 0.9, stoneMat, winMat);
      addWindowFrame(g,  1.2, 1.45, 1.92, 0.65, 0.9, stoneMat, winMat);

      var sign = buildSignboard('QUIZ TOWER', 'ADAPTIVE PRACTICE', '#D98B1C', 2.3);
      sign.position.set(0, 2.7, 2.2);
      g.add(sign);

      var qLt = new THREE.PointLight(0xF2A93B, 0.0, 14);
      qLt.position.set(0, 3.2, 2.6);
      g.add(qLt);
      nightLights.push({ light: qLt, maxInt: 1.4 });

      placeOnSphere(g, r.lat, r.lon, 1, 0.16);
      addShadow(g, true, true);
      tagRoom(g, r.id);
      scene.add(g);
      obstacles.push({ dir: dirFromLatLon(r.lat, r.lon), radius: r.radius });
    })();

    // 4. THE AUDITORIUM (4 portico columns, pediment, arched windows, verdigris dome)
    (function () {
      var r = ROOMS[3];
      var g = new THREE.Group();

      var plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.6, 4.7), paleStoneMat);
      plinth.position.y = 0.3;
      var hall = new THREE.Mesh(new THREE.BoxGeometry(6.3, 3.2, 4.1), stuccoMat);
      hall.position.y = 2.15;
      var cornice = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.32, 4.4), brickMat);
      cornice.position.y = 3.85;
      g.add(plinth, hall, cornice);

      // Verdigris-teal dome on central drum
      var drum = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.95, 16), stoneMat);
      drum.position.y = 4.45;
      var dome = new THREE.Mesh(new THREE.SphereGeometry(1.72, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), verdigrisMat);
      dome.position.y = 4.9;
      var finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 8), copperMat);
      finial.position.y = 6.95;
      g.add(drum, dome, finial);

      // 4 portico columns + pediment
      for (var ci = 0; ci < 4; ci++) {
        var cx = -1.65 + ci * 1.1;
        var col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 2.95, 12), stoneMat);
        col.position.set(cx, 2.05, 2.55);
        g.add(col);
      }
      var pedBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 1.15), stoneMat);
      pedBase.position.set(0, 3.62, 2.38);
      var pediment = makeGablePrism(4.3, 1.05, 1.15, verdigrisMat);
      pediment.position.set(0, 3.74, 2.38);
      var door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.18), doorMat);
      door.position.set(0, 1.55, 2.08);
      g.add(pedBase, pediment, door);

      addWindowFrame(g, -2.35, 2.15, 2.07, 0.85, 1.45, stoneMat, winMat);
      addWindowFrame(g,  2.35, 2.15, 2.07, 0.85, 1.45, stoneMat, winMat);
      addWindowFrame(g, -3.17, 2.15, 0, 1.0, 1.45, stoneMat, winMat, -Math.PI / 2);
      addWindowFrame(g,  3.17, 2.15, 0, 1.0, 1.45, stoneMat, winMat,  Math.PI / 2);

      var sign = buildSignboard('THE AUDITORIUM', 'STUDY HALLS & Q&A', '#0E2148', 2.8);
      sign.position.set(0, 3.15, 2.95);
      g.add(sign);

      var gLt = new THREE.PointLight(0xF2A93B, 0.0, 14);
      gLt.position.set(0, 2.6, 3.0);
      g.add(gLt);
      nightLights.push({ light: gLt, maxInt: 1.4 });

      placeOnSphere(g, r.lat, r.lon, -1, 0.16);
      addShadow(g, true, true);
      tagRoom(g, r.id);
      scene.add(g);
      obstacles.push({ dir: dirFromLatLon(r.lat, r.lon), radius: r.radius });
    })();

    // 5. BOARDGAME CAFÉ (Cream stucco bistro, striped awning, terrace tables, checkerboard, steam)
    (function () {
      var r = ROOMS[4];
      var g = new THREE.Group();

      var terrace = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 5.4), paleStoneMat);
      terrace.position.set(0, 0.18, 0.45);
      var bistro = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.85, 3.5), stuccoMat);
      bistro.position.set(0, 1.75, -0.35);
      var roof = makeGablePrism(3.9, 1.5, 4.8, roofMat);
      roof.rotation.y = Math.PI / 2;
      roof.position.set(0, 3.18, -0.35);
      g.add(terrace, bistro, roof);

      // Striped teal & ivory awning (geometric ribs)
      for (var ai = 0; ai < 7; ai++) {
        var slat = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.12, 1.55),
          (ai % 2 === 0) ? tealMat : stuccoMat
        );
        slat.position.set(-1.74 + ai * 0.58, 2.28, 1.88);
        slat.rotation.x = 0.28;
        g.add(slat);
      }

      var door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.16), doorMat);
      door.position.set(-0.9, 1.25, 1.42);
      g.add(door);
      addWindowFrame(g, 1.0, 1.55, 1.42, 1.25, 1.15, woodMat, winMat);

      // Bistro terrace tables + chairs + mugs + checkerboard
      var boardTex = makeCheckerboardTex();
      var boardMat = makeToonMat(0xFFFFFF, { map: boardTex });
      for (var ti = 0; ti < 2; ti++) {
        var tx = -1.15 + ti * 2.3;
        var tz = 2.35;
        var top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 14), woodMat);
        top.position.set(tx, 0.92, tz);
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.6, 8), darkMetalMat);
        post.position.set(tx, 0.62, tz);
        var mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 10), tealMat);
        mug.position.set(tx + 0.22, 1.04, tz + 0.12);
        g.add(top, post, mug);

        if (ti === 1) {
          var board = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.48), boardMat);
          board.position.set(tx - 0.06, 0.98, tz - 0.04);
          g.add(board);
        }

        // Two chairs
        for (var ch = -1; ch <= 1; ch += 2) {
          var seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.38), woodMat);
          seat.position.set(tx + ch * 0.68, 0.64, tz);
          var back = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.38), woodMat);
          back.position.set(tx + ch * 0.84, 0.88, tz);
          g.add(seat, back);
        }
      }

      var sign = buildSignboard('BOARDGAME CAFÉ', 'ELEMENT MATCH & TEA', '#D98B1C', 2.45);
      sign.position.set(0, 3.05, 1.52);
      g.add(sign);

      // Rising tea steam puffs (noOutline)
      var puffGeo = new THREE.SphereGeometry(0.14, 8, 8);
      var puffMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.6, depthWrite: false });
      for (var sp = 0; sp < 4; sp++) {
        var sm = new THREE.Mesh(puffGeo, puffMat.clone());
        markNoOutline(sm);
        sm.position.set(-0.93, 1.2 + sp * 0.3, 2.47);
        g.add(sm);
        teaPuffs.push({ mesh: sm, phase: sp * 1.1, baseY: 1.15 });
      }

      var cLt = new THREE.PointLight(0xF2A93B, 0.0, 14);
      cLt.position.set(0, 2.2, 2.3);
      g.add(cLt);
      nightLights.push({ light: cLt, maxInt: 1.6 });

      placeOnSphere(g, r.lat, r.lon, 1, 0.16);
      addShadow(g, true, true);
      tagRoom(g, r.id);
      scene.add(g);
      obstacles.push({ dir: dirFromLatLon(r.lat, r.lon), radius: r.radius });
    })();
  }

  /* ==================== MEDIAN PROPS, TREES, LAMPS & NOTICEBOARDS ==================== */
  function buildPropsAndFoliage() {
    var trunkMat = makeToonMat(0x7A4E2D);
    var leafDark = makeToonMat(0x6FA856);
    var leafLight = makeToonMat(0x8EC26C);
    var woodMat = makeToonMat(0xB87A3D);
    var darkMetal = makeToonMat(0x1E293B);
    var tealMat = makeToonMat(0x149688);
    var binMat = makeToonMat(0x7C848E);

    function spawnTree(lat, lon, scale, addObstacle) {
      var tg = new THREE.Group();
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.85, 8), trunkMat);
      trunk.position.y = 0.92;
      tg.add(trunk);

      var lobes = [
        [0, 2.45, 0, 1.08, leafDark],
        [-0.65, 2.15, 0.32, 0.78, leafDark],
        [0.68, 2.22, -0.25, 0.82, leafLight],
        [0.12, 2.85, 0.25, 0.76, leafLight]
      ];
      for (var i = 0; i < lobes.length; i++) {
        var lb = lobes[i];
        var m = new THREE.Mesh(new THREE.DodecahedronGeometry(lb[3], 1), lb[4]);
        m.position.set(lb[0], lb[1], lb[2]);
        tg.add(m);
      }
      tg.scale.setScalar(scale || 1.0);
      placeOnSphere(tg, lat, lon, 1, 0.14);
      addShadow(tg, true, true);
      scene.add(tg);
      if (addObstacle) {
        obstacles.push({ dir: dirFromLatLon(lat, lon), radius: 0.75 * (scale || 1) });
      }
    }

    function spawnBush(lat, lon, scale) {
      var bg = new THREE.Group();
      var geo = new THREE.DodecahedronGeometry(0.45, 1);
      var b1 = new THREE.Mesh(geo, leafDark);
      b1.position.set(0, 0.34, 0);
      var b2 = new THREE.Mesh(geo, leafLight);
      b2.scale.setScalar(0.75);
      b2.position.set(0.32, 0.28, 0.16);
      var b3 = new THREE.Mesh(geo, leafDark);
      b3.scale.setScalar(0.7);
      b3.position.set(-0.28, 0.26, -0.14);
      bg.add(b1, b2, b3);
      bg.scale.setScalar(scale || 1.0);
      placeOnSphere(bg, lat, lon, 1, 0.1);
      addShadow(bg, true, true);
      scene.add(bg);
    }

    // 1. HERO MEDIAN PROPS (lon in [-0.05, +0.45]) — matches mockup right-hand plaza!
    // Wooden Signpost at western apex of hero median (lat: 0.008, lon: -0.01)
    (function () {
      var sg = new THREE.Group();
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 2.25, 8), trunkMat);
      post.position.y = 1.12;
      sg.add(post);

      var texA = makeSignpostTex('CLASSROOM');
      var texB = makeSignpostTex('LABORATORIUM');
      var plankA = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.34, 0.09), makeToonMat(0xFFFFFF, { map: texA }));
      plankA.position.set(0.22, 1.92, 0.06);
      plankA.rotation.y = -0.25;
      var plankB = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 0.09), makeToonMat(0xFFFFFF, { map: texB }));
      plankB.position.set(-0.2, 1.48, -0.04);
      plankB.rotation.y = 0.35;
      sg.add(plankA, plankB);

      placeOnSphere(sg, 0.01, -0.01, 1, -0.14);
      sg.rotateY(-Math.PI * 0.42);
      addShadow(sg, true, true);
      scene.add(sg);
      obstacles.push({ dir: dirFromLatLon(0.01, -0.01), radius: 0.55 });
    })();

    // Retro Teal Chemical Vending Machine + Grey Trash Bin (lat: 0.0, lon: +0.13)
    (function () {
      var vg = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.05, 0.88), tealMat);
      body.position.y = 1.08;
      var feetGeo = new THREE.BoxGeometry(0.16, 0.14, 0.16);
      for (var fx = -0.5; fx <= 0.5; fx += 1.0) {
        for (var fz = -0.3; fz <= 0.3; fz += 0.6) {
          var ft = new THREE.Mesh(feetGeo, darkMetal);
          ft.position.set(fx, 0.07, fz);
          vg.add(ft);
        }
      }
      var frontTex = makeVendingFrontTex();
      var display = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.38, 0.06), makeToonMat(0xFFFFFF, { map: frontTex }));
      display.position.set(-0.12, 1.24, 0.44);
      var bezel = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.46, 0.04), darkMetal);
      bezel.position.set(-0.12, 1.24, 0.42);
      var keypad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 0.08), darkMetal);
      keypad.position.set(0.48, 1.28, 0.44);
      var slot = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.08), darkMetal);
      slot.position.set(-0.12, 0.38, 0.44);
      vg.add(body, bezel, display, keypad, slot);

      // Grey hooded trash bin right beside vending machine
      var bin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.52), binMat);
      bin.position.set(-1.02, 0.45, 0.02);
      var binHood = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, 0.56), darkMetal);
      binHood.position.set(-1.02, 0.98, 0.02);
      vg.add(bin, binHood);

      placeOnSphere(vg, 0.0, 0.13, 1, -0.15);
      vg.rotateY(-Math.PI * 0.32); // Face West-Northwest toward spawn & north lane
      addShadow(vg, true, true);
      scene.add(vg);
      obstacles.push({ dir: dirFromLatLon(0.0, 0.13), radius: 0.95 });
    })();

    // Median bushes & trees (hero median + 2nd & 3rd medians)
    spawnBush( 0.01,  0.22, 0.95);
    spawnBush(-0.012, 0.30, 0.85);
    spawnTree( 0.005, 0.36, 1.15, true);
    spawnBush( 0.01,  0.41, 0.85);

    spawnTree( 0.0, 1.80, 1.05, true);
    spawnBush( 0.01, 1.95, 0.9);
    spawnTree( 0.0, 2.08, 0.9, true);

    spawnTree( 0.0, 3.30, 1.1, true);
    spawnBush(-0.01, 3.48, 0.9);
    spawnTree( 0.0, 3.65, 0.95, true);

    // Campus perimeter trees & bushes around buildings
    var treeSpots = [
      [ 0.25, -0.56, 1.15], [ 0.34, -0.06, 1.05], [ 0.42, -0.34, 1.2],
      [-0.25, -0.04, 1.0 ], [-0.32,  0.48, 1.15], [-0.40,  0.20, 1.1],
      [ 0.26,  1.12, 1.05], [ 0.32,  1.58, 1.15],
      [-0.25,  2.26, 1.1 ], [-0.34,  2.82, 1.2 ],
      [ 0.25, -1.92, 1.05], [ 0.32, -1.38, 1.1 ],
      [ 0.46,  0.65, 1.25], [-0.46,  1.12, 1.2 ], [ 0.48, -2.55, 1.15], [-0.48, -1.05, 1.2]
    ];
    for (var ti = 0; ti < treeSpots.length; ti++) {
      spawnTree(treeSpots[ti][0], treeSpots[ti][1], treeSpots[ti][2], true);
    }

    var bushSpots = [
      [ 0.22, -0.48, 0.9], [ 0.22, -0.15, 0.85],
      [-0.22,  0.06, 0.85], [-0.22,  0.38, 0.9],
      [ 0.22,  1.22, 0.85], [-0.22,  2.38, 0.9],
      [ 0.22, -1.80, 0.85]
    ];
    for (var bi = 0; bi < bushSpots.length; bi++) {
      spawnBush(bushSpots[bi][0], bushSpots[bi][1], bushSpots[bi][2]);
    }

    // 3 Noticeboards with chemistry posters
    var boardSpecs = [
      { lat: 0.175, lon: -0.14, sign: 1, kind: 'periodic' },
      { lat: 0.175, lon:  1.18, sign: 1, kind: 'titration' },
      { lat: -0.175, lon: 2.34, sign: -1, kind: 'safety' }
    ];
    for (var nbi = 0; nbi < boardSpecs.length; nbi++) {
      var nb = boardSpecs[nbi];
      var ng = new THREE.Group();
      var pL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.45, 0.1), trunkMat);
      pL.position.set(-0.52, 0.72, 0);
      var pR = pL.clone(); pR.position.x = 0.52;
      var frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.28, 0.12), woodMat);
      frame.position.set(0, 1.2, 0);
      var poster = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.12, 0.14), makeToonMat(0xFFFFFF, { map: makePosterTex(nb.kind) }));
      poster.position.set(0, 1.2, 0.01);
      ng.add(pL, pR, frame, poster);
      placeOnSphere(ng, nb.lat, nb.lon, nb.sign, -0.14);
      addShadow(ng, true, true);
      scene.add(ng);
    }

    // 6 Sidewalk benches
    var benchCoords = [
      [0.18, -0.75, 1], [0.18, 0.65, 1], [-0.18, -0.45, -1],
      [-0.18, 1.05, -1], [0.18, 2.75, 1], [-0.18, -2.05, -1]
    ];
    for (var bci = 0; bci < benchCoords.length; bci++) {
      var bc = benchCoords[bci];
      var bGrp = new THREE.Group();
      var seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.5), woodMat);
      seat.position.y = 0.48;
      var back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.1), woodMat);
      back.position.set(0, 0.75, -0.2);
      var l1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.44), darkMetal);
      l1.position.set(-0.62, 0.23, 0);
      var l2 = l1.clone(); l2.position.x = 0.62;
      bGrp.add(seat, back, l1, l2);
      placeOnSphere(bGrp, bc[0], bc[1], bc[2], -0.14);
      addShadow(bGrp, true, true);
      scene.add(bGrp);
    }

    // 10 Street lamps along sidewalks
    var coneGeo = new THREE.ConeGeometry(1.15, 2.4, 12, 1, true);
    for (var li = 0; li < 10; li++) {
      var lLon = (li / 10) * Math.PI * 2 + 0.18;
      var lSide = (li % 2 === 0) ? 1 : -1;
      var lLat = lSide * 0.155;
      var lg = new THREE.Group();
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.95, 8), darkMetal);
      pole.position.y = 1.48;
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.65), darkMetal);
      arm.position.set(0, 2.95, 0.26);
      var cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 10), darkMetal);
      cap.position.set(0, 2.86, 0.52);

      var gMat = makeToonMat(0xFFF4D2, { emissive: new THREE.Color(0xF2A93B), emissiveIntensity: 0.05 });
      lampGlowMats.push(gMat);
      var globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), gMat);
      globe.position.set(0, 2.66, 0.52);

      var cMat = new THREE.MeshBasicMaterial({
        color: 0xF2A93B, transparent: true, opacity: 0.0,
        side: THREE.DoubleSide, depthWrite: false
      });
      lampConeMats.push(cMat);
      var cone = new THREE.Mesh(coneGeo, cMat);
      cone.position.set(0, 1.45, 0.52);
      markNoOutline(cone);

      lg.add(pole, arm, cap, globe, cone);
      placeOnSphere(lg, lLat, lLon, lSide, -0.14);
      addShadow(lg, true, false);
      scene.add(lg);
    }
  }

  /* ==================== GOGGLED CHEMIST COURIER & PIP3D ==================== */
  function buildCourierAndPip() {
    var coatMat = makeToonMat(0xF6F2DE);
    var cuffMat = makeToonMat(0xEAE4CC);
    var collarMat = makeToonMat(0x149688);
    var trouserMat = makeToonMat(0x273240);
    var bootMat = makeToonMat(0x3D2B22);
    var skinMat = makeToonMat(0xECC1A1);
    var hairMat = makeToonMat(0x342E2C);
    var strapMat = makeToonMat(0x5C3B24);
    var satchelMat = makeToonMat(0x945C39);
    var brassMat = makeToonMat(0xD98E22);
    var lensMat = makeToonMat(0x7CE4D8);
    var vialMat = makeToonMat(0xF5A623, { emissive: new THREE.Color(0xF2A93B), emissiveIntensity: 0.55 });
    var corkMat = makeToonMat(0xC48E58);

    courierGroup = new THREE.Group();
    courierBody = new THREE.Group();
    courierGroup.add(courierBody);

    // Legs & Boots
    leftLeg = new THREE.Group();
    leftLeg.position.set(0.18, 0.62, 0);
    var legMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 10), trouserMat);
    legMeshL.position.y = -0.26;
    var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.34), bootMat);
    bootL.position.set(0, -0.53, 0.05);
    leftLeg.add(legMeshL, bootL);

    rightLeg = new THREE.Group();
    rightLeg.position.set(-0.18, 0.62, 0);
    var legMeshR = legMeshL.clone();
    var bootR = bootL.clone();
    rightLeg.add(legMeshR, bootR);
    courierBody.add(leftLeg, rightLeg);

    // Flared mid-thigh Cream Lab Coat + teal collar
    var coat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.02, 14), coatMat);
    coat.position.y = 1.02;
    courierBody.add(coat);

    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.085, 8, 16), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.50;
    courierBody.add(collar);

    // Arms with rolled cuffs
    leftArm = new THREE.Group();
    leftArm.position.set(0.39, 1.38, 0);
    var sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.48, 10), coatMat);
    sleeveL.position.y = -0.22;
    var cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.11, 10), cuffMat);
    cuffL.position.y = -0.45;
    var handL = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), skinMat);
    handL.position.y = -0.56;
    leftArm.add(sleeveL, cuffL, handL);

    rightArm = new THREE.Group();
    rightArm.position.set(-0.39, 1.38, 0);
    var sleeveR = sleeveL.clone();
    var cuffR = cuffL.clone();
    var handR = handL.clone();
    rightArm.add(sleeveR, cuffR, handR);
    courierBody.add(leftArm, rightArm);

    // Diagonal Messenger Satchel + Glowing Amber Corked Vial
    var strap = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.04, 6, 20), strapMat);
    strap.position.set(0, 1.10, 0);
    strap.rotation.set(0.12, 0.25, 0.72);
    courierBody.add(strap);

    var satchel = new THREE.Group();
    satchel.position.set(-0.24, 0.88, -0.34);
    satchel.rotation.set(0.12, -0.2, 0.14);
    var bag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.22), satchelMat);
    var flap = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.22, 0.25), strapMat);
    flap.position.set(0, 0.11, 0);
    var buckle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.06), brassMat);
    buckle.position.set(0, 0.02, -0.14);
    // Glowing amber corked vial protruding out of top
    var vialBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.26, 10), vialMat);
    vialBody.position.set(0.12, 0.28, -0.02);
    vialBody.rotation.z = -0.24;
    var vialNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 8), vialMat);
    vialNeck.position.set(0.16, 0.43, -0.02);
    vialNeck.rotation.z = -0.24;
    var vialCork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.07, 8), corkMat);
    vialCork.position.set(0.18, 0.50, -0.02);
    vialCork.rotation.z = -0.24;
    satchel.add(bag, flap, buckle, vialBody, vialNeck, vialCork);
    courierBody.add(satchel);

    // Head + Tousled Espresso Hair + Brass Forehead Goggles
    var headGrp = new THREE.Group();
    headGrp.position.y = 1.88;
    courierBody.add(headGrp);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), skinMat);
    headGrp.add(head);

    var hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.41, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
    hairCap.position.set(0, 0.06, -0.05);
    hairCap.scale.set(1.04, 0.96, 1.06);
    hairCap.rotation.x = -0.28;
    headGrp.add(hairCap);

    // Clean Ligne Claire nape & crown volume
    var hairPuffs = [
      [0,     0.32, -0.08, 0.30, 0.18, 0.28],
      [-0.18, 0.08, -0.26, 0.20, 0.18, 0.18],
      [ 0.18, 0.08, -0.26, 0.20, 0.18, 0.18]
    ];
    var puffGeo = new THREE.SphereGeometry(1, 10, 8);
    for (var hi = 0; hi < hairPuffs.length; hi++) {
      var hp = hairPuffs[hi];
      var puff = new THREE.Mesh(puffGeo, hairMat);
      puff.position.set(hp[0], hp[1], hp[2]);
      puff.scale.set(hp[3], hp[4], hp[5]);
      headGrp.add(puff);
    }

    // Leather strap & brass forehead goggles
    var gStrap = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.032, 8, 22), strapMat);
    gStrap.rotation.x = Math.PI / 2 - 0.16;
    gStrap.position.set(0, 0.16, -0.02);
    headGrp.add(gStrap);

    var gRimGeo = new THREE.TorusGeometry(0.11, 0.025, 8, 16);
    var gLensGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14);
    for (var side = -1; side <= 1; side += 2) {
      var rim = new THREE.Mesh(gRimGeo, brassMat);
      rim.position.set(side * 0.135, 0.20, 0.33);
      rim.rotation.x = -0.24;
      var lens = new THREE.Mesh(gLensGeo, lensMat);
      lens.rotation.x = Math.PI / 2 - 0.24;
      lens.position.set(side * 0.135, 0.20, 0.325);
      headGrp.add(rim, lens);
    }

    addShadow(courierGroup, true, true);
    scene.add(courierGroup);

    // Spawn courier on northern asphalt lane facing East (+lon) so opening frame matches mockup
    courierDir = dirFromLatLon(0.068, -0.62, new THREE.Vector3());
    var east = new THREE.Vector3();
    var north = new THREE.Vector3();
    basisAtDir(courierDir, east, north);
    courierForward.copy(east).normalize();

    // Pip3D integration (or minimal fallback owl)
    if (window.Pip3D && typeof window.Pip3D.create === 'function') {
      pipCtrl = window.Pip3D.create(THREE, makeToonMat);
    } else {
      pipCtrl = createFallbackOwl();
    }
    if (pipCtrl && pipCtrl.group) {
      scene.add(pipCtrl.group);
    }

    // Waypoint target ring (noOutline)
    targetRingMat = new THREE.MeshBasicMaterial({ color: 0x14C2A3, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    targetRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 24), targetRingMat);
    targetRing.rotation.x = -Math.PI / 2;
    markNoOutline(targetRing);
    scene.add(targetRing);
  }

  function createFallbackOwl() {
    var g = new THREE.Group();
    var navy = makeToonMat(0x1E2E4A);
    var cream = makeToonMat(0xFCFBF7);
    var brass = makeToonMat(0xD98B1C);
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), navy);
    body.position.y = 0.24;
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), cream);
    belly.position.set(0, 0.22, 0.1);
    var gogL = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), brass);
    gogL.position.set(0.07, 0.36, 0.18);
    var gogR = gogL.clone(); gogR.position.x = -0.07;
    g.add(body, belly, gogL, gogR);
    addShadow(g, true, true);
    var _up = new THREE.Vector3(0, 1, 0);
    var _qA = new THREE.Quaternion();
    var _qY = new THREE.Quaternion();
    var _off = new THREE.Vector3();
    return {
      group: g,
      update: function (dt, t, pos, yaw, normal) {
        if (normal.y < -0.9999) _qA.setFromAxisAngle(X_AXIS, Math.PI);
        else _qA.setFromUnitVectors(_up, normal);
        _qY.setFromAxisAngle(_up, yaw || 0);
        g.quaternion.copy(_qA).multiply(_qY);
        _off.set(-0.98, 1.48 + Math.sin(t * 3.0) * 0.07, -0.18).applyQuaternion(g.quaternion);
        g.position.copy(pos).add(_off);
      }
    };
  }

  /* ==================== PHYSICS, MOVEMENT & CAMERA ==================== */
  function computeDesiredExplorePose(posOut, lookOut, upOut) {
    upOut.copy(courierDir);
    // Screen-right in courier's frame: forward x up
    _v1.crossVectors(courierForward, courierDir).normalize();
    var cy = Math.cos(camYawOffset), sy = Math.sin(camYawOffset);
    // orbitFwd = courierForward * cy + screenRight * sy
    _v2.copy(courierForward).multiplyScalar(cy).addScaledVector(_v1, sy).normalize();
    // orbitRight = orbitFwd x up
    _v3.crossVectors(_v2, courierDir).normalize();

    var dist = 5.6;
    var cp = Math.cos(camPitchOffset), sp = Math.sin(camPitchOffset);
    var cPos = _v4.copy(courierDir).multiplyScalar(R + hopHeight);

    posOut.copy(cPos)
      .addScaledVector(courierDir, 1.85 + sp * dist)
      .addScaledVector(_v2, -cp * dist)
      .addScaledVector(_v3, 0.92 * cp);

    lookOut.copy(cPos)
      .addScaledVector(courierDir, 1.42)
      .addScaledVector(_v2, 4.6)
      .addScaledVector(_v3, 0.28);
  }

  function updateCourier(dt) {
    var inX = 0, inZ = 0;
    if (mode === 'explore') {
      if (keys.KeyW || keys.ArrowUp) inZ += 1;
      if (keys.KeyS || keys.ArrowDown) inZ -= 1;
      if (keys.KeyA || keys.ArrowLeft) inX -= 1;
      if (keys.KeyD || keys.ArrowRight) inX += 1;
    }

    var manual = (inX !== 0 || inZ !== 0);
    if (manual) {
      waypointDir = null;
      pendingRoom = null;
    }

    var moveVec = _v1.set(0, 0, 0);
    if (manual) {
      camera.getWorldDirection(_v2);
      // Project onto tangent plane perpendicular to courierDir
      _v2.addScaledVector(courierDir, -_v2.dot(courierDir));
      if (_v2.lengthSq() < 1e-4) {
        _v2.copy(courierForward);
      } else {
        _v2.normalize();
      }
      // tangentRight = tangentFwd x up
      _v3.crossVectors(_v2, courierDir).normalize();
      moveVec.addScaledVector(_v2, inZ).addScaledVector(_v3, inX);
      if (moveVec.lengthSq() > 1e-5) moveVec.normalize();
    } else if (waypointDir && mode === 'explore') {
      var distArc = R * courierDir.angleTo(waypointDir);
      var arriveDist = pendingRoom ? 0.65 : 0.45;
      if (distArc < arriveDist) {
        waypointDir = null;
        if (pendingRoom) {
          var pr = ROOMS.find(function (x) { return x.id === pendingRoom; });
          pendingRoom = null;
          if (pr) triggerEnter(pr);
        }
      } else {
        moveVec.copy(waypointDir).addScaledVector(courierDir, -waypointDir.dot(courierDir));
        if (moveVec.lengthSq() > 1e-5) moveVec.normalize();
      }
    }

    var moving = moveVec.lengthSq() > 0.01;
    var maxSpeed = 7.2;
    var targetSpd = moving ? maxSpeed : 0;
    courierSpeed += (targetSpd - courierSpeed) * (1 - Math.exp(-12 * dt));

    if (moving && courierSpeed > 0.05) {
      var dTheta = (courierSpeed * dt) / R;
      var rotAxis = _v4.crossVectors(courierDir, moveVec);
      if (rotAxis.lengthSq() > 1e-8) {
        rotAxis.normalize();
        _q1.setFromAxisAngle(rotAxis, dTheta);
        courierDir.applyQuaternion(_q1).normalize();
        courierForward.applyQuaternion(_q1);
      }
      // Smoothly steer courierForward toward moveVec in tangent plane
      _v5.copy(moveVec).addScaledVector(courierDir, -moveVec.dot(courierDir)).normalize();
      courierForward.lerp(_v5, 1 - Math.exp(-12 * dt));
    }

    // Ensure strict orthogonality courierForward . courierDir == 0
    courierForward.addScaledVector(courierDir, -courierForward.dot(courierDir));
    if (courierForward.lengthSq() < 1e-6) {
      basisAtDir(courierDir, _v2, _v3);
      courierForward.copy(_v2);
    } else {
      courierForward.normalize();
    }

    // Spherical obstacle push-out
    for (var oi = 0; oi < obstacles.length; oi++) {
      var ob = obstacles[oi];
      var arc = R * courierDir.angleTo(ob.dir);
      if (arc < ob.radius && arc > 1e-4) {
        _v2.copy(courierDir).addScaledVector(ob.dir, -courierDir.dot(ob.dir));
        if (_v2.lengthSq() > 1e-8) {
          _v2.normalize();
          var pushAngle = (ob.radius - arc) / R;
          _v3.crossVectors(ob.dir, _v2).normalize();
          _q1.setFromAxisAngle(_v3, pushAngle);
          courierDir.applyQuaternion(_q1).normalize();
          courierForward.addScaledVector(courierDir, -courierForward.dot(courierDir)).normalize();
        }
      }
    }

    // Hop physics
    if (hopHeight > 0 || hopVel > 0) {
      hopHeight += hopVel * dt;
      hopVel -= 22.0 * dt;
      if (hopHeight <= 0) {
        hopHeight = 0;
        hopVel = 0;
      }
    }

    // Apply courier mesh transform
    var cPos = _v2.copy(courierDir).multiplyScalar(R + hopHeight);
    courierGroup.position.copy(cPos);
    var xAxis = _v3.crossVectors(courierDir, courierForward).normalize();
    _m4.makeBasis(xAxis, courierDir, courierForward);
    courierGroup.quaternion.setFromRotationMatrix(_m4);

    // Walk / Hop animation
    var isMoving = courierSpeed > 0.4;
    if (isMoving && hopHeight <= 0.02) {
      courierStride += dt * courierSpeed * 1.45;
      var sw = Math.sin(courierStride) * 0.56;
      leftLeg.rotation.x = sw;
      rightLeg.rotation.x = -sw;
      leftArm.rotation.x = -sw * 0.72;
      rightArm.rotation.x = sw * 0.72;
      courierBody.position.y = Math.abs(Math.cos(courierStride)) * 0.08;
      courierBody.scale.set(1, 1, 1);
    } else if (hopHeight > 0.02) {
      leftLeg.rotation.x = 0.25;
      rightLeg.rotation.x = -0.25;
      leftArm.rotation.x = -0.45;
      rightArm.rotation.x = -0.45;
      var stretch = 1.0 + Math.min(0.14, Math.abs(hopVel) * 0.018);
      courierBody.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    } else {
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x *= 0.85;
      rightArm.rotation.x *= 0.85;
      courierBody.position.y = Math.sin(elapsed * 2.5) * 0.02;
      courierBody.scale.set(1, 1, 1);
    }

    // Compute exact qAlign-derived courierYaw & update Pip3D
    if (courierDir.y < -0.9999) {
      _q1.setFromAxisAngle(X_AXIS, Math.PI);
    } else {
      _q1.setFromUnitVectors(UP_Y, courierDir);
    }
    _v3.copy(courierForward).applyQuaternion(_q2.copy(_q1).invert());
    lastCourierYaw = Math.atan2(_v3.x, _v3.z);
    if (pipCtrl && typeof pipCtrl.update === 'function') {
      pipCtrl.update(dt, elapsed, cPos, lastCourierYaw, courierDir, isMoving);
    }

    // Proximity check
    var foundNear = null;
    var bestArc = 999;
    for (var ri = 0; ri < ROOMS.length; ri++) {
      var rm = ROOMS[ri];
      dirFromLatLon(rm.doorLat, rm.doorLon, _v3);
      var dArc = R * courierDir.angleTo(_v3);
      if (dArc < 3.0 && dArc < bestArc) {
        bestArc = dArc;
        foundNear = rm;
      }
    }
    var prevId = nearRoomObj ? nearRoomObj.id : null;
    var nextId = foundNear ? foundNear.id : null;
    if (prevId !== nextId) {
      nearRoomObj = foundNear;
      if (typeof opts.onNear === 'function') opts.onNear(foundNear);
      if (typeof opts.onNearRoom === 'function' && opts.onNearRoom !== opts.onNear) opts.onNearRoom(foundNear);
    }
  }

  function updateCamera(dt) {
    if (swoop) {
      swoop.t += dt / swoop.dur;
      var raw = Math.min(1, swoop.t);
      var e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;

      var tPos = new THREE.Vector3();
      var tLook = new THREE.Vector3();
      var tUp = new THREE.Vector3();
      computeDesiredExplorePose(tPos, tLook, tUp);

      camera.position.lerpVectors(swoop.fromPos, tPos, e);
      var arcLift = Math.sin(raw * Math.PI) * 3.5;
      _v1.copy(camera.position).normalize();
      camera.position.addScaledVector(_v1, arcLift);

      camLook.lerpVectors(swoop.fromLook, tLook, e);
      camera.up.lerpVectors(swoop.fromUp, tUp, e).normalize();
      camera.lookAt(camLook);

      if (raw >= 1) swoop = null;
      return;
    }

    if (mode === 'title') {
      titleLon += dt * 0.14;
      dirFromLatLon(titleLat, titleLon, _v1);
      camera.position.copy(_v1).multiplyScalar(R + 46);
      camLook.set(0, 0, 0);
      camera.up.set(0, 1, 0);
      camera.lookAt(camLook);
      return;
    }

    if (mode === 'overview') {
      var targetPos = _v1.copy(overviewDir).multiplyScalar(R + 46);
      camera.position.lerp(targetPos, 1 - Math.exp(-6.5 * dt));
      camLook.lerp(_v2.set(0, 0, 0), 1 - Math.exp(-8 * dt));
      camera.up.lerp(UP_Y, 1 - Math.exp(-6.5 * dt)).normalize();
      camera.lookAt(camLook);
      return;
    }

    // 'explore'
    var ePos = new THREE.Vector3();
    var eLook = new THREE.Vector3();
    var eUp = new THREE.Vector3();
    computeDesiredExplorePose(ePos, eLook, eUp);

    var alpha = 1 - Math.exp(-8.5 * dt);
    camera.position.lerp(ePos, alpha);
    camLook.lerp(eLook, alpha);
    camera.up.lerp(eUp, alpha).normalize();
    camera.lookAt(camLook);
  }

  function updateEnvironment(dt) {
    // Theme transition
    nightMix += (targetNight - nightMix) * Math.min(1, dt * 8.0);

    _colA.setHex(DAY.clear); _colB.setHex(NIGHT.clear);
    if (renderer) {
      renderer.setClearColor(_colA.lerp(_colB, nightMix), 1.0);
    }

    _colA.setHex(DAY.zenith); _colB.setHex(NIGHT.zenith);
    skyMat.uniforms.uZenith.value.copy(_colA).lerp(_colB, nightMix);
    _colA.setHex(DAY.mid); _colB.setHex(NIGHT.mid);
    skyMat.uniforms.uMid.value.copy(_colA).lerp(_colB, nightMix);
    _colA.setHex(DAY.horizon); _colB.setHex(NIGHT.horizon);
    skyMat.uniforms.uHorizon.value.copy(_colA).lerp(_colB, nightMix);

    _colA.setHex(DAY.hemiSky); _colB.setHex(NIGHT.hemiSky);
    hemiLight.color.copy(_colA).lerp(_colB, nightMix);
    _colA.setHex(DAY.hemiGnd); _colB.setHex(NIGHT.hemiGnd);
    hemiLight.groundColor.copy(_colA).lerp(_colB, nightMix);
    hemiLight.intensity = DAY.hemiInt + (NIGHT.hemiInt - DAY.hemiInt) * nightMix;

    _colA.setHex(DAY.sunCol); _colB.setHex(NIGHT.sunCol);
    sunLight.color.copy(_colA).lerp(_colB, nightMix);
    sunLight.intensity = DAY.sunInt + (NIGHT.sunInt - DAY.sunInt) * nightMix;
    ambLight.intensity = DAY.ambInt + (NIGHT.ambInt - DAY.ambInt) * nightMix;

    _colA.setHex(DAY.turf); _colB.setHex(NIGHT.turf);
    turfMat.color.copy(_colA).lerp(_colB, nightMix);
    _colA.setHex(DAY.hillA); _colB.setHex(NIGHT.hillA);
    hillMatA.color.copy(_colA).lerp(_colB, nightMix);
    _colA.setHex(DAY.hillB); _colB.setHex(NIGHT.hillB);
    hillMatB.color.copy(_colA).lerp(_colB, nightMix);

    // Stars & moon
    starMat.opacity = Math.max(0, (nightMix - 0.15) / 0.85) * (0.78 + Math.sin(elapsed * 2.4) * 0.16);
    starPoints.visible = nightMix > 0.05;
    moonMat.opacity = Math.max(0, (nightMix - 0.2) / 0.8);
    moonMesh.visible = nightMix > 0.05;

    // Cloud night visibility & tint
    for (var cmi = 0; cmi < cloudMats.length; cmi++) {
      var baseCol = cmi === 0 ? 0xFFFFFF : 0xD4EFF3;
      _colA.setHex(baseCol);
      _colB.setHex(0x1E2F50);
      cloudMats[cmi].color.copy(_colA).lerp(_colB, nightMix);
    }

    // Glowing windows, street lamps, point lights
    var winInt = 0.04 + nightMix * 1.21;
    for (var wi = 0; wi < windowMats.length; wi++) windowMats[wi].emissiveIntensity = winInt;
    for (var lgi = 0; lgi < lampGlowMats.length; lgi++) lampGlowMats[lgi].emissiveIntensity = 0.05 + nightMix * 1.35;
    for (var lci = 0; lci < lampConeMats.length; lci++) lampConeMats[lci].opacity = nightMix * 0.14;
    for (var nli = 0; nli < nightLights.length; nli++) nightLights[nli].light.intensity = nightMix * nightLights[nli].maxInt;

    // Sobel ink color (day navy -> night midnight ink)
    if (sobel && Math.abs(nightMix - lastAppliedInkNight) > 0.02) {
      lastAppliedInkNight = nightMix;
      _colA.setHex(DAY.ink); _colB.setHex(NIGHT.ink);
      _colA.lerp(_colB, nightMix);
      sobel.setInkColor(_colA);
    }

    // Orbit clouds (hide gracefully in deep night so stars shine cleanly)
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci];
      cl.group.visible = nightMix < 0.65;
      cl.lon += cl.speed * dt;
      var up = dirFromLatLon(cl.lat, cl.lon, _v1);
      basisAtDir(up, _v2, _v3);
      cl.group.position.copy(up).multiplyScalar(R + cl.alt);
      _m4.makeBasis(_v2, up, _v3);
      cl.group.quaternion.setFromRotationMatrix(_m4);
    }

    // Lab bubbles & cafe steam
    for (var bi = 0; bi < bubbles.length; bi++) {
      var b = bubbles[bi];
      var prog = ((elapsed * 0.6 + b.phase) % 2.4) / 2.4;
      b.mesh.position.y = b.baseY + prog * 1.5;
      b.mesh.scale.setScalar(0.7 + Math.sin(prog * Math.PI) * 0.5);
    }
    for (var ti = 0; ti < teaPuffs.length; ti++) {
      var tp = teaPuffs[ti];
      var tProg = ((elapsed * 0.75 + tp.phase) % 2.0) / 2.0;
      tp.mesh.position.y = tp.baseY + tProg * 1.25;
      tp.mesh.material.opacity = (1 - tProg) * 0.55;
    }

    // Clocktower hands & armillary
    if (clockHourHand) clockHourHand.rotation.z = -elapsed * 0.06;
    if (clockMinHand) clockMinHand.rotation.z = -elapsed * 0.72;
    if (armillaryA) { armillaryA.rotation.y = elapsed * 0.5; armillaryA.rotation.x = 0.4; }
    if (armillaryB) { armillaryB.rotation.x = elapsed * 0.7; armillaryB.rotation.z = 0.5; }

    // Target ring fade
    if (targetRing && targetRingMat) {
      targetRingAge += dt;
      if (targetRingAge < 1.2) {
        targetRingMat.opacity = (1 - targetRingAge / 1.2) * 0.85;
        targetRing.visible = true;
      } else {
        targetRing.visible = false;
      }
    }
  }

  /* ==================== MAIN LOOP & INPUTS ==================== */
  function tick(now) {
    if (!active || destroyed) {
      rafId = null;
      return;
    }

    var rawDt = lastT ? Math.min(0.25, Math.max(0.001, (now - lastT) / 1000)) : 0.016;
    var physDt = Math.min(0.08, rawDt);
    lastT = now;
    elapsed += physDt;

    updateCourier(physDt);
    updateCamera(rawDt);
    updateEnvironment(rawDt);

    if (sobel) {
      sobel.render();
    } else if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }

    if (active && !destroyed) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function triggerEnter(room) {
    if (!room) return;
    var handled = false;
    if (typeof opts.onEnter === 'function') {
      opts.onEnter(room);
      handled = true;
    }
    if (typeof opts.onEnterRoom === 'function' && opts.onEnterRoom !== opts.onEnter) {
      opts.onEnterRoom(room.id);
      handled = true;
    }
    if (!handled && room.route && typeof window !== 'undefined' && window.location) {
      window.location.hash = room.route;
    }
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    if (typeof opts.onModeChange === 'function') opts.onModeChange(mode);
  }

  function keyCodeForEvent(e) {
    if (e.code) return e.code;
    var k = (e.key || '').toLowerCase();
    if (k === 'w') return 'KeyW';
    if (k === 'a') return 'KeyA';
    if (k === 's') return 'KeyS';
    if (k === 'd') return 'KeyD';
    if (k === 'e') return 'KeyE';
    if (k === 'm') return 'KeyM';
    if (k === ' ') return 'Space';
    if (k === 'arrowup') return 'ArrowUp';
    if (k === 'arrowdown') return 'ArrowDown';
    if (k === 'arrowleft') return 'ArrowLeft';
    if (k === 'arrowright') return 'ArrowRight';
    return '';
  }

  function bindInputs() {
    var dom = renderer.domElement;
    dom.style.touchAction = 'none';
    if (container && container.style) container.style.touchAction = 'none';
    var dragTarget = container || dom;

    var dragging = false;
    var dragMoved = false;
    var downX = 0, downY = 0;
    var lastX = 0, lastY = 0;

    function addEvt(target, type, fn, opt) {
      target.addEventListener(type, fn, opt);
      cleanups.push(function () { target.removeEventListener(type, fn, opt); });
    }

    addEvt(dragTarget, 'pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0 && e.button !== -1) return;
      dragging = true;
      dragMoved = false;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    addEvt(window, 'pointermove', function (e) {
      if (!dragging || !active || destroyed) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) dragMoved = true;
      lastX = e.clientX;
      lastY = e.clientY;

      if (mode === 'explore') {
        if (dragMoved && swoop) swoop = null;
        camYawOffset -= dx * 0.0065;
        camPitchOffset = Math.max(-0.12, Math.min(0.55, camPitchOffset + dy * 0.004));
      } else if (mode === 'overview') {
        _q1.setFromAxisAngle(UP_Y, -dx * 0.005);
        overviewDir.applyQuaternion(_q1);
        _v1.crossVectors(UP_Y, overviewDir).normalize();
        _q2.setFromAxisAngle(_v1, dy * 0.004);
        var cand = overviewDir.clone().applyQuaternion(_q2).normalize();
        if (Math.abs(cand.y) < 0.92) overviewDir.copy(cand);
      }
    });

    addEvt(window, 'pointercancel', function () {
      dragging = false;
    });

    addEvt(window, 'pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      if (!dragMoved && active && mode === 'explore') {
        var rect = dom.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_ndc, camera);
        var hits = _raycaster.intersectObjects(clickableMeshes, false);
        if (hits && hits.length > 0) {
          var hit = hits[0];
          var ud = hit.object.userData || {};
          if (ud.kind === 'room' && ud.roomId) {
            var rm = ROOMS.find(function (x) { return x.id === ud.roomId; });
            if (rm) {
              waypointDir = dirFromLatLon(rm.doorLat, rm.doorLon, new THREE.Vector3());
              pendingRoom = rm.id;
            }
          } else if (ud.kind === 'ground') {
            waypointDir = hit.point.clone().normalize();
            pendingRoom = null;
          }
          if (waypointDir && targetRing) {
            targetRing.position.copy(waypointDir).multiplyScalar(R + 0.08);
            targetRing.quaternion.setFromUnitVectors(UP_Y, waypointDir);
            targetRingAge = 0;
          }
        }
      }
    });

    addEvt(window, 'keydown', function (e) {
      if (!active || destroyed) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;

      var code = keyCodeForEvent(e);
      if (code) keys[code] = true;
      var k = (e.key || '').toLowerCase();

      if ((code === 'Space' || k === ' ') && !e.defaultPrevented && mode === 'explore') {
        e.preventDefault();
        if (hopHeight <= 0.02) hopVel = 7.4;
      } else if ((k === 'e' || code === 'KeyE') && !e.defaultPrevented && mode === 'explore' && nearRoomObj) {
        e.preventDefault();
        triggerEnter(nearRoomObj);
      } else if ((k === 'm' || code === 'KeyM') && !e.defaultPrevented && mode !== 'title') {
        e.preventDefault();
        toggleOverview();
      }
    });

    addEvt(window, 'keyup', function (e) {
      var code = keyCodeForEvent(e);
      if (code) keys[code] = false;
    });

    addEvt(window, 'blur', function () {
      for (var k in keys) keys[k] = false;
    });

    addEvt(window, 'resize', onResize);
  }

  function onResize() {
    if (!container || !renderer || !camera || destroyed) return;
    var w = Math.max(1, container.clientWidth || window.innerWidth || 800);
    var h = Math.max(1, container.clientHeight || window.innerHeight || 600);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (sobel) sobel.setSize(w, h);
  }

  function renderFallback() {
    if (!container) return;
    container.innerHTML = '<div class="world-fallback"><h2>Chemistry Campus</h2><p>3D WebGL is unavailable. Choose a study room to continue.</p><div class="wf-grid">' +
      ROOMS.map(function (r) {
        return '<a class="wf-card" href="' + r.route + '"><strong>' + r.name + '</strong><span>' + r.sub + '</span></a>';
      }).join('') +
      '</div></div>';
  }

  /* ==================== PUBLIC API ==================== */
  function init(stageEl, initOpts) {
    if (destroyed) destroyed = false;
    container = stageEl;
    opts = initOpts || {};
    if (!container || typeof THREE === 'undefined') {
      renderFallback();
      return false;
    }

    var w = Math.max(1, container.clientWidth || window.innerWidth || 1280);
    var h = Math.max(1, container.clientHeight || window.innerHeight || 720);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
      renderFallback();
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, w / h, 0.25, 260);
    gradientMap = makeGradientMap();

    clickableMeshes = [];
    obstacles = [];
    windowMats = [];
    lampGlowMats = [];
    lampConeMats = [];
    nightLights = [];
    clouds = [];
    cloudMats = [];
    bubbles = [];
    teaPuffs = [];
    dust = [];

    buildSkyAndLights();
    buildPlanetAndBoulevard();
    buildAllBuildings();
    buildPropsAndFoliage();
    buildCourierAndPip();

    if (window.SobelPass && typeof window.SobelPass.create === 'function') {
      sobel = window.SobelPass.create(renderer, scene, camera, w, h);
    }

    targetNight = (opts.theme === 'dark') ? 1 : 0;
    nightMix = targetNight;
    lastAppliedInkNight = -1;
    updateEnvironment(0);

    mode = 'title';
    swoop = null;
    dirFromLatLon(titleLat, titleLon, _v1);
    camera.position.copy(_v1).multiplyScalar(R + 46);
    camLook.set(0, 0, 0);
    camera.up.set(0, 1, 0);
    camera.lookAt(camLook);

    updateCourier(0);
    bindInputs();

    if (typeof opts.onModeChange === 'function') opts.onModeChange('title');

    active = true;
    lastT = 0;
    rafId = requestAnimationFrame(tick);

    if (opts.autoBegin) begin();
    return true;
  }

  function begin() {
    if (destroyed || !camera) return;
    if (mode !== 'explore') {
      swoop = {
        t: 0,
        dur: 0.95,
        fromPos: camera.position.clone(),
        fromLook: camLook.clone(),
        fromUp: camera.up.clone().normalize()
      };
      camYawOffset = 0;
      camPitchOffset = 0.06;
      setMode('explore');
    }
  }

  function setOverview(flag) {
    if (destroyed) return;
    var next = !!flag;
    if (next && mode !== 'overview') {
      overviewDir.copy(courierDir).addScaledVector(UP_Y, 0.22).normalize();
      swoop = null;
      setMode('overview');
    } else if (!next && mode === 'overview') {
      swoop = {
        t: 0,
        dur: 0.75,
        fromPos: camera.position.clone(),
        fromLook: camLook.clone(),
        fromUp: camera.up.clone().normalize()
      };
      setMode('explore');
    }
  }

  function toggleOverview() {
    setOverview(mode !== 'overview');
    return mode === 'overview';
  }

  function isOverview() {
    return mode === 'overview';
  }

  function setTheme(theme) {
    targetNight = (theme === 'dark') ? 1 : 0;
  }

  function setActive(v) {
    var next = !!v;
    if (destroyed) return;
    if (!next) {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastT = 0;
      for (var k in keys) keys[k] = false;
    } else {
      if (active && rafId !== null) return;
      active = true;
      onResize();
      lastT = 0;
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  function focusRoom(roomId) {
    var rm = ROOMS.find(function (x) { return x.id === roomId; });
    if (!rm) return;
    var d = dirFromLatLon(rm.lat, rm.lon, new THREE.Vector3());
    if (mode === 'overview' || mode === 'title') {
      overviewDir.copy(d).addScaledVector(UP_Y, 0.18).normalize();
    } else {
      // Point camera yaw slightly toward room
      var proj = d.clone().addScaledVector(courierDir, -d.dot(courierDir));
      if (proj.lengthSq() > 1e-4) {
        proj.normalize();
        var right = new THREE.Vector3().crossVectors(courierForward, courierDir).normalize();
        camYawOffset = Math.atan2(proj.dot(right), proj.dot(courierForward));
      }
    }
  }

  function teleportTo(roomId) {
    var rm = ROOMS.find(function (x) { return x.id === roomId; });
    if (!rm || destroyed) return;
    waypointDir = null;
    pendingRoom = null;
    hopHeight = 0;
    hopVel = 0;
    courierSpeed = 0;

    dirFromLatLon(rm.doorLat, rm.doorLon, courierDir);
    var bldgDir = dirFromLatLon(rm.lat, rm.lon, new THREE.Vector3());
    var toBldg = bldgDir.addScaledVector(courierDir, -bldgDir.dot(courierDir));
    if (toBldg.lengthSq() > 1e-5) {
      courierForward.copy(toBldg).normalize();
    }

    if (mode !== 'explore') {
      swoop = null;
      setMode('explore');
    }
    camYawOffset = 0;
    camPitchOffset = 0.06;
    updateCourier(0.016);

    if (camera && mode === 'explore') {
      var p = new THREE.Vector3();
      var l = new THREE.Vector3();
      var u = new THREE.Vector3();
      computeDesiredExplorePose(p, l, u);
      camera.position.copy(p);
      camLook.copy(l);
      camera.up.copy(u);
      camera.lookAt(camLook);
    }
  }

  function getState() {
    var lat = Math.asin(Math.max(-1, Math.min(1, courierDir.y)));
    var lon = Math.atan2(courierDir.x, courierDir.z);
    var cx = courierGroup ? courierGroup.position.x : courierDir.x * (R + hopHeight);
    var cy = courierGroup ? courierGroup.position.y : courierDir.y * (R + hopHeight);
    var cz = courierGroup ? courierGroup.position.z : courierDir.z * (R + hopHeight);
    var camX = camera ? camera.position.x : 0;
    var camY = camera ? camera.position.y : 0;
    var camZ = camera ? camera.position.z : 0;
    var isRunning = !destroyed && !!renderer && active && rafId !== null;
    var isPipActive = !!(pipCtrl && pipCtrl.group && scene && pipCtrl.group.parent === scene);
    var nearBldg = nearRoomObj ? {
      id: nearRoomObj.id,
      name: nearRoomObj.name,
      sub: nearRoomObj.sub,
      route: nearRoomObj.route
    } : null;

    return {
      mode: mode,
      active: isRunning,
      webglActive: !destroyed && !!renderer && active,
      planetRadius: R,
      theme: targetNight > 0.5 ? 'dark' : 'light',
      nearBuilding: nearBldg,
      nearRoom: nearRoomObj ? nearRoomObj.id : null,
      nearRoomObj: nearRoomObj,
      pipActive: isPipActive,
      courier: {
        pos: [cx, cy, cz],
        yaw: lastCourierYaw,
        speed: courierSpeed,
        grounded: hopHeight <= 0.02
      },
      camera: {
        pos: [camX, camY, camZ],
        yawOffset: camYawOffset
      },
      courierLat: lat,
      courierLon: lon
    };
  }

  function destroy() {
    if (destroyed) return;
    setActive(false);
    destroyed = true;
    for (var i = 0; i < cleanups.length; i++) {
      try { cleanups[i](); } catch (e) {}
    }
    cleanups.length = 0;
    if (sobel) {
      try { sobel.dispose(); } catch (e) {}
      sobel = null;
    }
    if (renderer) {
      try {
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
        renderer.dispose();
      } catch (e) {}
      renderer = null;
    }
    scene = null;
    camera = null;
    container = null;
  }

  return {
    ROOMS: ROOMS,
    init: init,
    begin: begin,
    toggleOverview: toggleOverview,
    setOverview: setOverview,
    isOverview: isOverview,
    setTheme: setTheme,
    setActive: setActive,
    focusRoom: focusRoom,
    teleportTo: teleportTo,
    getState: getState,
    destroy: destroy
  };
})();
