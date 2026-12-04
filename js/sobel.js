/* =========================================================================
   SobelPass — Two-Pass Depth + Normal Sobel Ink-Outline Post-Processor
   For Three.js r147 (non-MSAA RenderTargets for WebGL2 / ANGLE / SwiftShader).
   Classic <script> IIFE (file://-safe, zero ES imports/exports).
   ========================================================================= */
window.SobelPass = (function () {
  var VERT_SHADER = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position.xy, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SHADER = [
    '#include <packing>',
    'uniform sampler2D tColor;',
    'uniform sampler2D tDepth;',
    'uniform sampler2D tNormal;',
    'uniform vec2 uTexelSize;',
    'uniform float uNear;',
    'uniform float uFar;',
    'uniform vec3 uInkColor;',
    'uniform float uDepthThreshold;',
    'uniform float uNormalThreshold;',
    'uniform float uInkOpacity;',
    'uniform float uEdgeScale;',
    'varying vec2 vUv;',
    '',
    'float readEyeDist(vec2 uv) {',
    '  float z = texture2D(tDepth, uv).x;',
    '  return -perspectiveDepthToViewZ(z, uNear, uFar);',
    '}',
    '',
    'void main() {',
    '  vec2 stepUv = uTexelSize * uEdgeScale;',
    '  vec4 base = texture2D(tColor, vUv);',
    '',
    '  vec2 uv00 = vUv + vec2(-1.0, -1.0) * stepUv;',
    '  vec2 uv01 = vUv + vec2( 0.0, -1.0) * stepUv;',
    '  vec2 uv02 = vUv + vec2( 1.0, -1.0) * stepUv;',
    '  vec2 uv10 = vUv + vec2(-1.0,  0.0) * stepUv;',
    '  vec2 uv11 = vUv;',
    '  vec2 uv12 = vUv + vec2( 1.0,  0.0) * stepUv;',
    '  vec2 uv20 = vUv + vec2(-1.0,  1.0) * stepUv;',
    '  vec2 uv21 = vUv + vec2( 0.0,  1.0) * stepUv;',
    '  vec2 uv22 = vUv + vec2( 1.0,  1.0) * stepUv;',
    '',
    '  float d00 = readEyeDist(uv00);',
    '  float d01 = readEyeDist(uv01);',
    '  float d02 = readEyeDist(uv02);',
    '  float d10 = readEyeDist(uv10);',
    '  float d11 = readEyeDist(uv11);',
    '  float d12 = readEyeDist(uv12);',
    '  float d20 = readEyeDist(uv20);',
    '  float d21 = readEyeDist(uv21);',
    '  float d22 = readEyeDist(uv22);',
    '',
    '  float gxD = -d00 - 2.0 * d10 - d20 + d02 + 2.0 * d12 + d22;',
    '  float gyD = -d00 - 2.0 * d01 - d02 + d20 + 2.0 * d21 + d22;',
    '  float dEdge = length(vec2(gxD, gyD)) / max(d11, 1.0);',
    '',
    '  float dMin = min(min(min(d00, d01), min(d02, d10)), min(min(d11, d12), min(d20, min(d21, d22))));',
    '',
    '  vec3 n00 = texture2D(tNormal, uv00).rgb;',
    '  vec3 n01 = texture2D(tNormal, uv01).rgb;',
    '  vec3 n02 = texture2D(tNormal, uv02).rgb;',
    '  vec3 n10 = texture2D(tNormal, uv10).rgb;',
    '  vec3 n11 = texture2D(tNormal, uv11).rgb;',
    '  vec3 n12 = texture2D(tNormal, uv12).rgb;',
    '  vec3 n20 = texture2D(tNormal, uv20).rgb;',
    '  vec3 n21 = texture2D(tNormal, uv21).rgb;',
    '  vec3 n22 = texture2D(tNormal, uv22).rgb;',
    '',
    '  vec3 gxN = -n00 - 2.0 * n10 - n20 + n02 + 2.0 * n12 + n22;',
    '  vec3 gyN = -n00 - 2.0 * n01 - n02 + n20 + 2.0 * n21 + n22;',
    '  float nEdge = sqrt(dot(gxN, gxN) + dot(gyN, gyN));',
    '',
    '  // Compensate depth threshold at grazing angles so smooth curved surfaces stay crisp, never muddy',
    '  float viewNz = clamp(n11.b * 2.0 - 1.0, 0.0, 1.0);',
    '  float grazing = 1.0 - viewNz;',
    '  float effDepthThreshold = uDepthThreshold * (1.0 + 4.5 * grazing * grazing);',
    '',
    '  float eD = smoothstep(effDepthThreshold * 0.65, effDepthThreshold * 1.35, dEdge);',
    '  float eN = smoothstep(uNormalThreshold * 0.70, uNormalThreshold * 1.30, nEdge);',
    '  float edge = clamp(max(eD, eN), 0.0, 1.0);',
    '',
    '  if (dMin > uFar * 0.96) {',
    '    edge = 0.0;',
    '  }',
    '',
    '  vec3 col = mix(base.rgb, uInkColor, edge * uInkOpacity);',
    '  gl_FragColor = vec4(col, 1.0);',
    '  #include <encodings_fragment>',
    '}'
  ].join('\n');

  function create(renderer, scene, camera, width, height) {
    var dpr = (renderer && renderer.getPixelRatio) ? (renderer.getPixelRatio() || 1) : 1;
    var pw = Math.max(1, Math.floor((width || 1) * dpr));
    var ph = Math.max(1, Math.floor((height || 1) * dpr));

    var depthTexture = new THREE.DepthTexture(pw, ph);
    depthTexture.type = THREE.UnsignedIntType;
    depthTexture.format = THREE.DepthFormat;
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;
    depthTexture.generateMipmaps = false;

    var colorTarget = new THREE.WebGLRenderTarget(pw, ph, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture: depthTexture,
      samples: 0
    });

    var normalTarget = new THREE.WebGLRenderTarget(pw, ph, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 0
    });

    var normalMaterial = new THREE.MeshNormalMaterial();

    var quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var quadGeo = new THREE.PlaneGeometry(2, 2);
    var quadMat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: colorTarget.texture },
        tDepth: { value: depthTexture },
        tNormal: { value: normalTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / pw, 1 / ph) },
        uNear: { value: camera ? camera.near : 0.1 },
        uFar: { value: camera ? camera.far : 250 },
        uInkColor: { value: new THREE.Color(0x0E2148) },
        uDepthThreshold: { value: 0.08 },
        uNormalThreshold: { value: 0.34 },
        uInkOpacity: { value: 0.96 },
        uEdgeScale: { value: 1.25 }
      },
      vertexShader: VERT_SHADER,
      fragmentShader: FRAG_SHADER,
      toneMapped: false,
      depthTest: false,
      depthWrite: false
    });

    var quadMesh = new THREE.Mesh(quadGeo, quadMat);
    quadMesh.frustumCulled = false;
    var quadScene = new THREE.Scene();
    quadScene.add(quadMesh);

    var enabled = true;
    var prevClearColor = new THREE.Color();
    var hiddenObjs = [];

    function setSize(w, h) {
      var curDpr = (renderer && renderer.getPixelRatio) ? (renderer.getPixelRatio() || 1) : 1;
      var nw = Math.max(1, Math.floor((w || 1) * curDpr));
      var nh = Math.max(1, Math.floor((h || 1) * curDpr));
      colorTarget.setSize(nw, nh);
      normalTarget.setSize(nw, nh);
      if (depthTexture.image) {
        depthTexture.image.width = nw;
        depthTexture.image.height = nh;
      }
      depthTexture.needsUpdate = true;
      quadMat.uniforms.uTexelSize.value.set(1 / nw, 1 / nh);
    }

    function setInkColor(hex) {
      quadMat.uniforms.uInkColor.value.set(hex);
    }

    function setThreshold(d, n) {
      if (typeof d === 'number' && Number.isFinite(d)) {
        quadMat.uniforms.uDepthThreshold.value = d;
      }
      if (typeof n === 'number' && Number.isFinite(n)) {
        quadMat.uniforms.uNormalThreshold.value = n;
      }
    }

    function setEnabled(bool) {
      enabled = !!bool;
    }

    function setEdgeScale(scale) {
      if (typeof scale === 'number' && Number.isFinite(scale) && scale > 0) {
        quadMat.uniforms.uEdgeScale.value = scale;
      }
    }

    function setInkOpacity(opacity) {
      if (typeof opacity === 'number' && Number.isFinite(opacity)) {
        quadMat.uniforms.uInkOpacity.value = Math.max(0, Math.min(1, opacity));
      }
    }

    function render() {
      if (!enabled) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }

      quadMat.uniforms.uNear.value = camera.near;
      quadMat.uniforms.uFar.value = camera.far;

      // Pass 1: Color + Depth
      scene.overrideMaterial = null;
      renderer.setRenderTarget(colorTarget);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      // Pass 2: View-Space Normals
      var prevAutoShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;

      hiddenObjs.length = 0;
      scene.traverse(function (obj) {
        if (obj.userData && obj.userData.noOutline === true && obj.visible) {
          hiddenObjs.push(obj);
          obj.visible = false;
        }
      });

      renderer.getClearColor(prevClearColor);
      var prevClearAlpha = renderer.getClearAlpha();

      try {
        renderer.setClearColor(0x8080FF, 1.0);
        scene.overrideMaterial = normalMaterial;
        renderer.setRenderTarget(normalTarget);
        renderer.clear(true, true, false);
        renderer.render(scene, camera);
      } finally {
        scene.overrideMaterial = null;
        for (var i = 0; i < hiddenObjs.length; i++) {
          hiddenObjs[i].visible = true;
        }
        hiddenObjs.length = 0;
        renderer.setClearColor(prevClearColor, prevClearAlpha);
        renderer.shadowMap.autoUpdate = prevAutoShadow;
      }

      // Pass 3: Fullscreen Sobel Ink Composite
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCam);
    }

    function dispose() {
      colorTarget.dispose();
      depthTexture.dispose();
      normalTarget.dispose();
      normalMaterial.dispose();
      quadGeo.dispose();
      quadMat.dispose();
    }

    return {
      render: render,
      setSize: setSize,
      setInkColor: setInkColor,
      setThreshold: setThreshold,
      setEdgeScale: setEdgeScale,
      setInkOpacity: setInkOpacity,
      setEnabled: setEnabled,
      dispose: dispose
    };
  }

  return {
    create: create
  };
})();
