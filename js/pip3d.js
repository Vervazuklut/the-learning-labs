/* =========================================================================
   Pip3D — Goggled Lab-Owl 3D Pet Companion (Three.js r147)
   Round alabaster feathered body, Oxford Navy wingtips & ear tufts,
   Emerald Teal & brass laboratory goggles with crisp bright eyes,
   tiny amber beak, articulating wings, and smooth shoulder-hover flutter.
   Closed opaque cel-shaded solids for clean Depth + Normal Sobel ink lines.
   Classic <script> IIFE (file://-safe, zero ES imports/exports).
   ========================================================================= */
window.Pip3D = (function () {
  var PALETTE = {
    alabaster: 0xFCFBF7,
    creamDisc: 0xF3ECE0,
    navy: 0x1E2E4A,
    navyInk: 0x0E2148,
    teal: 0x0D9482,
    tealBright: 0x14C2A3,
    brass: 0xD98B1C,
    amber: 0xF2A93B
  };

  var SHOULDER_OFFSET = { x: -0.98, y: 1.48, z: -0.18 };
  var MIN_VERTICAL_CLEARANCE = 0.85;
  var MIN_HORIZ_CLEARANCE = 0.78;
  var HORIZ_CHECK_HEIGHT = 2.3;

  var activeCtrl = null;
  var currentTheme = 'light';

  function normalizeTheme(theme) {
    if (theme === 'dark' || theme === 'night' || theme === true) return 'dark';
    return 'light';
  }

  function makeFallbackGradient(THREE) {
    var data = new Uint8Array([
      135, 135, 135, 255,
      255, 255, 255, 255
    ]);
    var tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function makeBellyTexture(THREE) {
    if (typeof document !== 'undefined' && document.createElement) {
      var canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      var ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FCFBF7';
        ctx.fillRect(0, 0, 128, 128);

        // Front of SphereGeometry sits at u = 0.25 (x = 32)
        ctx.strokeStyle = '#1E2E4A';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        var chevrons = [
          [24, 58], [32, 58], [40, 58],
          [28, 69], [36, 69],
          [32, 80]
        ];
        for (var i = 0; i < chevrons.length; i++) {
          var cx = chevrons[i][0];
          var cy = chevrons[i][1];
          ctx.beginPath();
          ctx.moveTo(cx - 3.2, cy - 1.6);
          ctx.lineTo(cx, cy + 2.2);
          ctx.lineTo(cx + 3.2, cy - 1.6);
          ctx.stroke();
        }

        // Subtle back feather flecks around u = 0.75 (x = 96)
        ctx.strokeStyle = '#D8CFC0';
        ctx.lineWidth = 2;
        var backFlecks = [
          [90, 56], [102, 56],
          [96, 68]
        ];
        for (var j = 0; j < backFlecks.length; j++) {
          var bx = backFlecks[j][0];
          var by = backFlecks[j][1];
          ctx.beginPath();
          ctx.moveTo(bx - 3, by - 1.5);
          ctx.lineTo(bx, by + 2);
          ctx.lineTo(bx + 3, by - 1.5);
          ctx.stroke();
        }

        var tex = new THREE.CanvasTexture(canvas);
        if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        return tex;
      }
    }

    var fallback = new Uint8Array([
      252, 251, 247, 255, 252, 251, 247, 255,
      252, 251, 247, 255, 252, 251, 247, 255
    ]);
    var dt = new THREE.DataTexture(fallback, 2, 2, THREE.RGBAFormat);
    dt.needsUpdate = true;
    return dt;
  }

  function makeLensTexture(THREE) {
    if (typeof document !== 'undefined' && document.createElement) {
      var canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      var ctx = canvas.getContext('2d');
      if (ctx) {
        // Emerald-teal outer bezel inside the brass rim
        ctx.fillStyle = '#0D9482';
        ctx.fillRect(0, 0, 128, 128);

        // Crisp ice-teal glass lens
        ctx.fillStyle = '#D2F4EE';
        ctx.beginPath();
        ctx.arc(64, 64, 52, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright eye ring + dark Oxford Navy pupil
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(64, 64, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0E2148';
        ctx.beginPath();
        ctx.arc(64, 65, 23, 0, Math.PI * 2);
        ctx.fill();

        // Crisp Ligne Claire specular highlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(73, 54, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(54, 74, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(31, 44);
        ctx.lineTo(44, 31);
        ctx.stroke();

        var tex = new THREE.CanvasTexture(canvas);
        if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        return tex;
      }
    }

    var data = new Uint8Array(4 * 4 * 4);
    for (var y = 0; y < 4; y++) {
      for (var x = 0; x < 4; x++) {
        var idx = (y * 4 + x) * 4;
        var center = (x === 1 || x === 2) && (y === 1 || y === 2);
        data[idx] = center ? 14 : 210;
        data[idx + 1] = center ? 33 : 244;
        data[idx + 2] = center ? 72 : 238;
        data[idx + 3] = 255;
      }
    }
    var dt = new THREE.DataTexture(data, 4, 4, THREE.RGBAFormat);
    dt.minFilter = THREE.NearestFilter;
    dt.magFilter = THREE.NearestFilter;
    dt.needsUpdate = true;
    return dt;
  }

  function enableShadows(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function create(THREE, toonMatFn) {
    var T = THREE || (typeof window !== 'undefined' ? window.THREE : null);
    if (!T) return null;

    var fallbackGrad = typeof toonMatFn === 'function' ? null : makeFallbackGradient(T);

    function mat(colorHex, opts) {
      if (typeof toonMatFn === 'function') {
        var m = toonMatFn(colorHex, opts);
        if (m && opts && opts.map && !m.map) {
          m.map = opts.map;
          m.needsUpdate = true;
        }
        return m;
      }
      return new T.MeshToonMaterial(
        Object.assign({ color: colorHex, gradientMap: fallbackGrad }, opts || {})
      );
    }

    var bellyTex = makeBellyTexture(T);
    var alabasterMat = mat(PALETTE.alabaster, { map: bellyTex });
    var plainAlabasterMat = mat(PALETTE.alabaster);
    var faceMat = mat(PALETTE.creamDisc);
    var navyMat = mat(PALETTE.navy);
    var navyTipMat = mat(PALETTE.navyInk);
    var strapMat = mat(PALETTE.navyInk);
    var tealMat = mat(PALETTE.teal, {
      emissive: new T.Color(PALETTE.teal),
      emissiveIntensity: 0.04
    });
    var tealBrightMat = mat(PALETTE.tealBright, {
      emissive: new T.Color(PALETTE.tealBright),
      emissiveIntensity: 0.06
    });
    var brassMat = mat(PALETTE.brass);
    var amberMat = mat(PALETTE.amber);
    var lensTex = makeLensTexture(T);
    var lensMat = mat(0xFFFFFF, {
      map: lensTex,
      emissive: new T.Color(0xA6ECE3),
      emissiveIntensity: 0.24
    });

    var group = new T.Group();
    group.name = 'Pip3D';

    var bodyPivot = new T.Group();
    group.add(bodyPivot);

    // 1. Round alabaster feathered body (plump spherical owl silhouette)
    var torso = enableShadows(new T.Mesh(
      new T.SphereGeometry(0.225, 18, 14),
      alabasterMat
    ));
    torso.scale.set(1.04, 1.08, 0.96);
    torso.position.set(0, 0.24, 0);
    bodyPivot.add(torso);

    // Subtle chest fluff dome proud of torso for warm layered silhouette
    var chestFluff = enableShadows(new T.Mesh(
      new T.SphereGeometry(0.175, 16, 12),
      alabasterMat
    ));
    chestFluff.scale.set(0.88, 0.95, 0.72);
    chestFluff.position.set(0, 0.21, 0.095);
    bodyPivot.add(chestFluff);

    // 2. Emerald-teal scarf collar & trailing scarf tab
    var scarf = enableShadows(new T.Mesh(
      new T.TorusGeometry(0.17, 0.036, 10, 20),
      tealMat
    ));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.39, 0.01);
    bodyPivot.add(scarf);

    var scarfTab = enableShadows(new T.Mesh(
      new T.CapsuleGeometry(0.025, 0.09, 4, 8),
      tealBrightMat
    ));
    scarfTab.position.set(0.12, 0.33, -0.14);
    scarfTab.rotation.set(0.45, 0, -0.35);
    bodyPivot.add(scarfTab);

    // 3. Head assembly (round alabaster head + Oxford Navy ear tufts & brow cap)
    var headGroup = new T.Group();
    headGroup.position.set(0, 0.50, 0.02);
    bodyPivot.add(headGroup);

    var headDome = enableShadows(new T.Mesh(
      new T.SphereGeometry(0.205, 18, 14),
      plainAlabasterMat
    ));
    headDome.scale.set(1.06, 0.95, 0.96);
    headGroup.add(headDome);

    // Warm cream facial disc framing the goggles & beak
    var facialDisc = enableShadows(new T.Mesh(
      new T.SphereGeometry(0.16, 16, 12),
      faceMat
    ));
    facialDisc.scale.set(1.02, 0.78, 0.54);
    facialDisc.position.set(0, -0.02, 0.118);
    headGroup.add(facialDisc);

    // Oxford Navy crown brow cap across upper forehead
    var crownCap = enableShadows(new T.Mesh(
      new T.SphereGeometry(0.206, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.34),
      navyMat
    ));
    crownCap.scale.set(1.06, 0.95, 0.96);
    crownCap.rotation.x = -0.16;
    headGroup.add(crownCap);

    // Oxford Navy pointed ear tufts (x2)
    var tuftGeo = new T.ConeGeometry(0.058, 0.15, 8);
    var tuftL = enableShadows(new T.Mesh(tuftGeo, navyMat));
    tuftL.position.set(0.145, 0.15, -0.02);
    tuftL.rotation.set(-0.20, 0, -0.46);
    headGroup.add(tuftL);

    var tuftR = enableShadows(new T.Mesh(tuftGeo, navyMat));
    tuftR.position.set(-0.145, 0.15, -0.02);
    tuftR.rotation.set(-0.20, 0, 0.46);
    headGroup.add(tuftR);

    // Goggle strap (Oxford Navy ink band wrapping temples and back of head)
    var goggleStrap = enableShadows(new T.Mesh(
      new T.TorusGeometry(0.202, 0.016, 8, 24),
      strapMat
    ));
    goggleStrap.rotation.x = Math.PI / 2;
    goggleStrap.position.set(0, 0.005, -0.015);
    headGroup.add(goggleStrap);

    // Emerald Teal + Brass laboratory goggles with crisp bright eyes
    var cupGeo = new T.CylinderGeometry(0.076, 0.080, 0.044, 18);
    var rimGeo = new T.TorusGeometry(0.074, 0.017, 10, 20);
    var lensGeo = new T.CylinderGeometry(0.066, 0.066, 0.024, 18);

    var cupL = enableShadows(new T.Mesh(cupGeo, tealMat));
    cupL.rotation.x = Math.PI / 2;
    cupL.position.set(0.084, 0.005, 0.184);
    headGroup.add(cupL);

    var cupR = enableShadows(new T.Mesh(cupGeo, tealMat));
    cupR.rotation.x = Math.PI / 2;
    cupR.position.set(-0.084, 0.005, 0.184);
    headGroup.add(cupR);

    var rimL = enableShadows(new T.Mesh(rimGeo, brassMat));
    rimL.position.set(0.084, 0.005, 0.205);
    headGroup.add(rimL);

    var rimR = enableShadows(new T.Mesh(rimGeo, brassMat));
    rimR.position.set(-0.084, 0.005, 0.205);
    headGroup.add(rimR);

    var bridge = enableShadows(new T.Mesh(
      new T.CylinderGeometry(0.015, 0.015, 0.052, 8),
      brassMat
    ));
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.005, 0.210);
    headGroup.add(bridge);

    var lensL = enableShadows(new T.Mesh(lensGeo, lensMat));
    lensL.rotation.x = Math.PI / 2;
    lensL.position.set(0.084, 0.005, 0.202);
    headGroup.add(lensL);

    var lensR = enableShadows(new T.Mesh(lensGeo, lensMat));
    lensR.rotation.x = Math.PI / 2;
    lensR.position.set(-0.084, 0.005, 0.202);
    headGroup.add(lensR);

    // Tiny amber beak
    var beak = enableShadows(new T.Mesh(
      new T.ConeGeometry(0.036, 0.082, 6),
      amberMat
    ));
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, -0.058, 0.222);
    headGroup.add(beak);

    // 4. Articulating wings (Oxford Navy wingtips + Emerald Teal primary accents)
    var wingUpperGeo = new T.SphereGeometry(0.125, 12, 10);
    var wingTipGeo = new T.SphereGeometry(0.105, 10, 8);
    var wingTealGeo = new T.SphereGeometry(0.085, 10, 8);

    function buildWing(sideSign) {
      var pivot = new T.Group();
      pivot.position.set(sideSign * 0.21, 0.31, -0.01);
      bodyPivot.add(pivot);

      var upper = enableShadows(new T.Mesh(wingUpperGeo, navyMat));
      upper.scale.set(0.42, 1.15, 0.85);
      upper.position.set(sideSign * 0.03, -0.075, -0.015);
      pivot.add(upper);

      var tip = enableShadows(new T.Mesh(wingTipGeo, navyTipMat));
      tip.scale.set(0.38, 0.95, 0.72);
      tip.position.set(sideSign * 0.036, -0.155, -0.035);
      pivot.add(tip);

      var accent = enableShadows(new T.Mesh(wingTealGeo, tealMat));
      accent.scale.set(0.40, 0.75, 0.66);
      accent.position.set(sideSign * 0.042, -0.13, 0.012);
      pivot.add(accent);

      return pivot;
    }

    var leftWingPivot = buildWing(1);
    var rightWingPivot = buildWing(-1);

    // 5. Oxford Navy tail + Emerald Teal tip
    var tail = enableShadows(new T.Mesh(
      new T.ConeGeometry(0.082, 0.18, 6),
      navyMat
    ));
    tail.scale.set(1.1, 1.0, 0.45);
    tail.position.set(0, 0.10, -0.18);
    tail.rotation.x = 2.55;
    bodyPivot.add(tail);

    var tailTip = enableShadows(new T.Mesh(
      new T.SphereGeometry(0.042, 8, 6),
      tealMat
    ));
    tailTip.scale.set(1.2, 0.9, 0.5);
    tailTip.position.set(0, 0.04, -0.23);
    bodyPivot.add(tailTip);

    // 6. Tiny amber talons (x2)
    var talonGeo = new T.CapsuleGeometry(0.02, 0.045, 4, 8);
    var talonL = enableShadows(new T.Mesh(talonGeo, amberMat));
    talonL.rotation.x = Math.PI / 2;
    talonL.position.set(0.078, 0.025, 0.065);
    bodyPivot.add(talonL);

    var talonR = enableShadows(new T.Mesh(talonGeo, amberMat));
    talonR.rotation.x = Math.PI / 2;
    talonR.position.set(-0.078, 0.025, 0.065);
    bodyPivot.add(talonR);

    // Scratch math objects allocated once (zero per-frame GC)
    var _up = new T.Vector3(0, 1, 0);
    var _xAxis = new T.Vector3(1, 0, 0);
    var _normal = new T.Vector3(0, 1, 0);
    var _pos = new T.Vector3();
    var _offset = new T.Vector3();
    var _targetPos = new T.Vector3();
    var _delta = new T.Vector3();
    var _horiz = new T.Vector3();
    var _fallbackHoriz = new T.Vector3();
    var _qAlign = new T.Quaternion();
    var _qYaw = new T.Quaternion();
    var _qTarget = new T.Quaternion();

    var initialized = false;
    var flapPhase = 0;
    var moveMix = 0;
    var internalElapsed = 0;
    var themeMode = currentTheme;
    var moodMode = 'idle';

    function applyTheme(nextTheme) {
      themeMode = normalizeTheme(nextTheme);
      var isNight = themeMode === 'dark';
      lensMat.emissiveIntensity = isNight ? 0.56 : 0.24;
      tealMat.emissiveIntensity = isNight ? 0.20 : 0.04;
      tealBrightMat.emissiveIntensity = isNight ? 0.28 : 0.06;
    }
    applyTheme(currentTheme);

    function setMood(nextMood) {
      moodMode = typeof nextMood === 'string' && nextMood ? nextMood : 'idle';
    }

    function update(dt, elapsed, courierPos, courierYaw, surfaceNormal, isMoving) {
      var safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
      internalElapsed += safeDt;
      var t = Number.isFinite(elapsed) ? elapsed : internalElapsed;

      if (courierPos && Number.isFinite(courierPos.x) && Number.isFinite(courierPos.y) && Number.isFinite(courierPos.z)) {
        _pos.set(courierPos.x, courierPos.y, courierPos.z);
      } else {
        _pos.set(0, 0, 0);
      }

      if (surfaceNormal && Number.isFinite(surfaceNormal.x) && Number.isFinite(surfaceNormal.y) && Number.isFinite(surfaceNormal.z)) {
        _normal.set(surfaceNormal.x, surfaceNormal.y, surfaceNormal.z);
      } else {
        _normal.copy(_pos);
      }
      if (_normal.lengthSq() > 1e-8) {
        _normal.normalize();
      } else {
        _normal.set(0, 1, 0);
      }

      // South-pole guard to avoid 180-degree setFromUnitVectors singularity
      if (_normal.y < -0.9999) {
        _qAlign.setFromAxisAngle(_xAxis, Math.PI);
      } else {
        _qAlign.setFromUnitVectors(_up, _normal);
      }

      var yaw = Number.isFinite(courierYaw) ? courierYaw : 0;
      _qYaw.setFromAxisAngle(_up, yaw);
      _qTarget.copy(_qAlign).multiply(_qYaw);

      var targetMove = isMoving ? 1 : 0;
      if (!initialized) {
        moveMix = targetMove;
      } else {
        moveMix += (targetMove - moveMix) * (1 - Math.exp(-8 * safeDt));
      }

      var bobX = Math.sin(t * 1.65) * 0.045;
      var bobY = Math.sin(t * 2.8) * 0.075 + moveMix * Math.sin(t * 9.0) * 0.045;
      _offset.set(SHOULDER_OFFSET.x + bobX, SHOULDER_OFFSET.y + bobY, SHOULDER_OFFSET.z);
      _offset.applyQuaternion(_qTarget);
      _targetPos.copy(_pos).add(_offset);

      if (!initialized) {
        group.position.copy(_targetPos);
        group.quaternion.copy(_qTarget);
        initialized = true;
      } else {
        var posAlpha = 1 - Math.exp(-8.5 * safeDt);
        var rotAlpha = 1 - Math.exp(-10.0 * safeDt);
        group.position.lerp(_targetPos, posAlpha);
        group.quaternion.slerp(_qTarget, rotAlpha);
      }

      // Anti-clip clearances relative to courierPos & surfaceNormal
      _delta.subVectors(group.position, _pos);
      var vProj = _delta.dot(_normal);
      if (vProj < MIN_VERTICAL_CLEARANCE) {
        group.position.addScaledVector(_normal, MIN_VERTICAL_CLEARANCE - vProj);
        _delta.subVectors(group.position, _pos);
        vProj = MIN_VERTICAL_CLEARANCE;
      }

      _horiz.copy(_delta).addScaledVector(_normal, -vProj);
      var hDist = _horiz.length();
      if (vProj < HORIZ_CHECK_HEIGHT && hDist < MIN_HORIZ_CLEARANCE) {
        if (hDist > 1e-4) {
          _horiz.multiplyScalar(MIN_HORIZ_CLEARANCE / hDist);
        } else {
          _fallbackHoriz.set(-1, 0, 0).applyQuaternion(_qTarget);
          _horiz.copy(_fallbackHoriz).multiplyScalar(MIN_HORIZ_CLEARANCE);
        }
        group.position.copy(_pos).addScaledVector(_normal, vProj).add(_horiz);
      }

      // Wing flap, gentle hover tilt, scarf flutter, and idle head glance
      var cheerBoost = (moodMode === 'happy' || moodMode === 'cheer') ? 1.35 : 1.0;
      flapPhase += safeDt * (6.8 + moveMix * 11.5) * cheerBoost;
      var flapAngle = (0.36 + moveMix * 0.45) + Math.sin(flapPhase) * (0.30 + moveMix * 0.42);
      leftWingPivot.rotation.z = flapAngle;
      rightWingPivot.rotation.z = -flapAngle;

      scarfTab.rotation.x = 0.45 + Math.sin(t * 5.2) * (0.12 + moveMix * 0.16);
      bodyPivot.rotation.x = moveMix * 0.18 + Math.sin(t * 2.2) * 0.04;
      bodyPivot.rotation.z = Math.sin(t * 1.9) * 0.05;

      headGroup.rotation.y = (1 - moveMix) * Math.sin(t * 1.1) * 0.24;
      headGroup.rotation.x = Math.sin(t * 1.6) * 0.06 - moveMix * 0.08;
    }

    var ctrl = {
      group: group,
      update: update,
      setTheme: applyTheme,
      setMood: setMood,
      getTheme: function () { return themeMode; }
    };
    activeCtrl = ctrl;
    return ctrl;
  }

  function update(dt, elapsed, courierPos, courierYaw, surfaceNormal, isMoving) {
    if (activeCtrl && typeof activeCtrl.update === 'function') {
      activeCtrl.update(dt, elapsed, courierPos, courierYaw, surfaceNormal, isMoving);
    }
  }

  function setTheme(theme) {
    currentTheme = normalizeTheme(theme);
    if (activeCtrl && typeof activeCtrl.setTheme === 'function') {
      activeCtrl.setTheme(currentTheme);
    }
  }

  function setMood(mood) {
    if (activeCtrl && typeof activeCtrl.setMood === 'function') {
      activeCtrl.setMood(mood);
    }
  }

  return {
    create: create,
    update: update,
    setTheme: setTheme,
    setMood: setMood,
    getTheme: function () { return currentTheme; }
  };
})();
