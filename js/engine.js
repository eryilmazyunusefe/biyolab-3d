/* BiyoLab 3D — Paylaşılan Three.js Stüdyo Motoru (WebGL + Yazılımsal 3D Yedek) */
(function () {
  if (THREE.ColorManagement) {
    THREE.ColorManagement.legacyMode = false;
  }

  const SRGB_TO_LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    SRGB_TO_LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function linearToSrgbByte(lin, applyFilmic) {
    let x = Math.max(0, lin);
    if (applyFilmic) {
      x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    }
    x = Math.min(1, Math.max(0, x));
    const s = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
    return Math.min(255, Math.max(0, Math.round(s * 255)));
  }

  function detectWebGL() {
    try {
      const probe = document.createElement('canvas');
      const gl =
        probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        probe.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
        probe.getContext('experimental-webgl');
      if (!gl) return false;
      const lose = gl.getExtension && gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch (_e) {
      return false;
    }
  }

  function setRendererEncoding(renderer) {
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
  }

  function createBenchTexture(onUpdate) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    function drawOverlay(slateImg) {
      if (slateImg) {
        ctx.drawImage(slateImg, 0, 0, c.width, c.height - 52);
        // Hafif koyu ton dengesi (3D objeler önde öne çıksın)
        ctx.fillStyle = 'rgba(10, 16, 28, 0.28)';
        ctx.fillRect(0, 0, c.width, c.height - 52);
      } else {
        // Koyu mat arduvaz (slate) laboratuvar tezgah yüzeyi (yedek)
        const grad = ctx.createLinearGradient(0, 0, 0, c.height);
        grad.addColorStop(0, '#18212e');
        grad.addColorStop(0.65, '#1e2838');
        grad.addColorStop(1, '#141c27');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);

        // İnce mineral doku benekleri
        for (let i = 0; i < 4200; i++) {
          const x = (i * 197.3) % c.width;
          const y = (i * 311.7) % c.height;
          const alpha = (i % 7) * 0.008;
          ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.8})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }

      // İnce deney koordinat ızgarası
      ctx.strokeStyle = 'rgba(110, 175, 255, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= c.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, c.height - 54);
        ctx.stroke();
      }
      for (let y = 0; y <= c.height - 54; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(c.width, y);
        ctx.stroke();
      }

      // Ön kenar metrik cetvel şeridi (cm ölçeği)
      const rulerY = c.height - 52;
      ctx.fillStyle = 'rgba(10, 15, 24, 0.88)';
      ctx.fillRect(0, rulerY, c.width, 52);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.fillRect(0, rulerY, c.width, 2);

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.84)';
      ctx.font = 'bold 14px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';

      const totalCm = 40;
      const stepPx = c.width / totalCm;
      for (let mm = 0; mm <= totalCm * 2; mm++) {
        const x = mm * (stepPx / 2);
        const isCm = mm % 2 === 0;
        const cmVal = mm / 2;
        const isMajor = isCm && cmVal % 5 === 0;
        const h = isMajor ? 22 : isCm ? 13 : 7;
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, rulerY + 2);
        ctx.lineTo(x, rulerY + 2 + h);
        ctx.stroke();
        if (isMajor && cmVal > 0 && cmVal < totalCm) {
          ctx.fillText(`${cmVal} cm`, x, rulerY + 42);
        }
      }
    }

    drawOverlay(null);

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 1;
    if ('encoding' in tex && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }

    // NanoBanana bazalt tezgah dokusunu arka planda yükleyip birleştir (file:// CORS güvenli)
    const benchUrl = './textures/lab_bench_slate.png?v=20';
    const srcPromise = (window.BiyoUVStudio && window.BiyoUVStudio.resolveTextureSrc)
      ? window.BiyoUVStudio.resolveTextureSrc('benchSlate', benchUrl)
      : Promise.resolve(benchUrl);
    srcPromise.then((resolvedSrc) => {
      const img = new Image();
      img.onload = () => {
        if (!window.BiyoUVStudio || window.BiyoUVStudio.isImageWebGLSafe(img)) {
          drawOverlay(img);
          tex.needsUpdate = true;
          if (onUpdate) onUpdate(img);
        }
      };
      img.src = resolvedSrc;
    });

    return tex;
  }

  function createGraduationTexture(maxLabel, unit, steps) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
    ctx.fillStyle = 'rgba(240, 249, 255, 0.9)';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.textAlign = 'left';

    for (let i = 1; i <= steps; i++) {
      const y = c.height - (i / (steps + 0.5)) * (c.height - 40) - 20;
      const isMajor = i % 2 === 0;
      ctx.lineWidth = isMajor ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(isMajor ? 86 : 62, y);
      ctx.stroke();
      if (isMajor) {
        const val = Math.round((i / steps) * maxLabel);
        ctx.fillText(`${val}${unit}`, 96, y + 7);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createTextPlateTexture(text, subText, accentHex) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 96;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(13, 20, 32, 0.92)';
    roundRect(ctx, 4, 4, c.width - 8, c.height - 8, 16);
    ctx.fill();

    ctx.strokeStyle = accentHex || '#38bdf8';
    ctx.lineWidth = 4;
    roundRect(ctx, 4, 4, c.width - 8, c.height - 8, 16);
    ctx.stroke();

    ctx.fillStyle = accentHex || '#38bdf8';
    ctx.fillRect(16, 20, 8, c.height - 40);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(text, 36, subText ? 44 : 58);

    if (subText) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(subText, 36, 74);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function createPaperTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#eceef0';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 89.7) % 512;
      const y = (i * 173.3) % 512;
      const a = 0.04 + ((i % 5) * 0.015);
      ctx.strokeStyle = i % 3 === 0 ? `rgba(180,192,205,${a})` : `rgba(255,255,255,${a * 1.4})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(i) * 14, y + Math.sin(i * 1.3) * 14);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // r147-uyumlu cam malzeme: transmission KULLANILMAZ (şeffaf sıvı ve kabarcıklar gizlenmesin)
  function createGlassMaterial(options) {
    const opts = options || {};
    return new THREE.MeshPhysicalMaterial({
      color: opts.color !== undefined ? opts.color : 0xdff2ff,
      transparent: true,
      opacity: opts.opacity !== undefined ? opts.opacity : 0.15,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.08,
      metalness: 0.05,
      clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 0.35,
      clearcoatRoughness: 0.12,
      reflectivity: 0.55,
      envMapIntensity: 0.55,
      depthWrite: false,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  function createGlassRimMaterial(color) {
    return new THREE.MeshPhysicalMaterial({
      color: color !== undefined ? color : 0xeaf6ff,
      transparent: true,
      opacity: 0.62,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0
    });
  }

  function disposeGroup(group) {
    if (!group) return;
    group.traverse((obj) => {
      // Önbellekli Blender .glb geometri ve materyallerini sahne geçişinde koru
      if (obj.userData && obj.userData.isBlenderGLB) return;
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          // Paylaşılan Minecraft skin/atlas dokularını sahne geçişinde silme
          if (m.map && typeof m.map.dispose === 'function' && !(m.map.userData && m.map.userData.shared)) {
            m.map.dispose();
          }
          if (m.bumpMap && typeof m.bumpMap.dispose === 'function') m.bumpMap.dispose();
          if (m.roughnessMap && typeof m.roughnessMap.dispose === 'function') m.roughnessMap.dispose();
          if (typeof m.dispose === 'function') m.dispose();
        });
      }
    });
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  class LabEngine {
    constructor(canvas, labelLayer, callbacks) {
      this.canvas = canvas;
      this.labelLayer = labelLayer;
      this.callbacks = callbacks || {};
      this.showLabels = true;
      this.labels = [];
      this.labelEls = new Map();
      this.pickables = [];
      this.activeScene = null;
      this.cameraAnim = null;
      this.disposed = false;
      this.clock = new THREE.Clock();
      this.hoveredId = null;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0b121e);
      this.scene.fog = new THREE.Fog(0x0b121e, 22, 48);

      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 600;
      this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      this.camera.position.set(0, 5.2, 8.8);

      this.webglAvailable = detectWebGL();
      this.renderer = null;
      this.ctx2d = null;
      this._swAccum = 0;
      this._swDirty = true;

      if (this.webglAvailable) {
        try {
          this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: false,
            preserveDrawingBuffer: true
          });
          this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          this.renderer.setSize(width, height, false);
          this.renderer.shadowMap.enabled = true;
          this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
          this.renderer.toneMappingExposure = 1.06;
          setRendererEncoding(this.renderer);

          // Güvenli RoomEnvironment PMREM (düşük envMapIntensity ile solgunluk ve siyah gölge olmadan)
          if (THREE.PMREMGenerator && THREE.RoomEnvironment) {
            try {
              const pmrem = new THREE.PMREMGenerator(this.renderer);
              const roomEnv = new THREE.RoomEnvironment();
              this.envRT = pmrem.fromScene(roomEnv, 0.04);
              this.scene.environment = this.envRT.texture;
              roomEnv.dispose();
              pmrem.dispose();
            } catch (_envErr) {
              this.envRT = null;
            }
          }
        } catch (_err) {
          this.webglAvailable = false;
          this.renderer = null;
          // Başarısız WebGL canvas yerine temiz bir Canvas 2D elemanı yerleştir
          if (this.canvas.parentNode) {
            const fresh = this.canvas.cloneNode(false);
            this.canvas.parentNode.replaceChild(fresh, this.canvas);
            this.canvas = fresh;
          }
        }
      }

      if (!this.webglAvailable) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(width * dpr);
        this.canvas.height = Math.round(height * dpr);
        this.ctx2d = this.canvas.getContext('2d');
      }

      // OrbitControls
      this.controls = new THREE.OrbitControls(this.camera, this.canvas);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.075;
      this.controls.minDistance = 2.0;
      this.controls.maxDistance = 24.0;
      this.controls.maxPolarAngle = Math.PI * 0.488;
      this.controls.rotateSpeed = 0.85;
      this.controls.zoomSpeed = 0.9;
      this.controls.autoRotate = false;
      this.controls.autoRotateSpeed = 1.4;
      if (THREE.TOUCH) {
        this.controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN
        };
      }
      this.controls.target.set(0, 0.7, 0);
      this.controls.update();
      this.controls.addEventListener('change', () => {
        this._swDirty = true;
      });

      this.lightMood = 'studio';
      this.backdropImg = null;
      this.boardImg = null;
      this.showBoard = true;
      this._boardTexLoader = new THREE.TextureLoader();

      // NanoBanana UV Skin Studio + Blender 5.3 .glb 3D Yunus Hoca
      this.uvEnabled = true;
      this.uvParams = { scale: 1.0, offsetX: 0, offsetY: 0, roughnessMult: 1.0, tint: 'natural', enabled: true };
      this.yunusPivot = null;
      this.yunusBaseRotY = 0.42;
      if (window.BiyoUVStudio) {
        window.BiyoUVStudio.setAssetLoadListener((_key) => {
          this.refreshUVStyle();
        });
      }

      this._setupLights();
      this._setupBench();
      this._setupBackdropAndParticles();
      this._setupStudioBoard();
      this._setupBlenderYunusHoca();
      this.resize();

      this.experimentRoot = new THREE.Group();
      this.scene.add(this.experimentRoot);

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.pointerDownPos = { x: 0, y: 0 };

      this._bindEvents();

      const badgeEl = document.getElementById('vp-engine-badge');
      if (badgeEl) {
        const mode = this.webglAvailable ? 'WebGL' : 'Yazılım 3D';
        const proto = (window.BiyoUVStudio && window.BiyoUVStudio.USE_FILE_BUNDLE) ? 'Yerel' : 'HTTP';
        badgeEl.textContent = `v20 • ${mode} • ${proto}`;
      }

      this._animate = this._animate.bind(this);
      this._rafId = requestAnimationFrame(this._animate);
    }

    _setupLights() {
      const hemi = new THREE.HemisphereLight(0xe2f0ff, 0x3b4c63, 0.80);
      this.scene.add(hemi);

      // Ana stüdyo anahtar ışığı (key light)
      const key = new THREE.DirectionalLight(0xfff8ee, 1.45);
      key.position.set(6.5, 11.5, 8.0);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 32;
      key.shadow.camera.left = -8.5;
      key.shadow.camera.right = 8.5;
      key.shadow.camera.top = 7.5;
      key.shadow.camera.bottom = -7.5;
      key.shadow.bias = -0.0002;
      key.shadow.normalBias = 0.03;
      this.scene.add(key);

      // Soğuk kontur ışığı (rim light)
      const rim = new THREE.DirectionalLight(0x7dd3fc, 0.55);
      rim.position.set(-7.5, 6.0, -7.0);
      this.scene.add(rim);

      // Hafif dolgu ışığı (fill)
      const fill = new THREE.PointLight(0xc7e0ff, 0.50, 26);
      fill.position.set(-5.0, 4.0, 6.0);
      this.scene.add(fill);

      this.lights = { hemi, key, rim, fill };
    }

    setLightingMood(mood) {
      this.lightMood = mood || 'studio';
      const L = this.lights;
      if (!L) return;
      if (mood === 'neon') {
        this.scene.background.setHex(0x050a14);
        this.scene.fog.color.setHex(0x050a14);
        L.hemi.color.setHex(0x38bdf8);
        L.hemi.groundColor.setHex(0x0f3d3e);
        L.hemi.intensity = 0.58;
        L.key.color.setHex(0x7dd3fc);
        L.key.intensity = 0.95;
        L.rim.color.setHex(0x10b981);
        L.rim.intensity = 1.25;
        L.fill.color.setHex(0x06b6d4);
        L.fill.intensity = 0.85;
        if (this.ambientParticles) this.ambientParticles.material.color.setHex(0x34d399);
      } else if (mood === 'daylight') {
        this.scene.background.setHex(0x18273c);
        this.scene.fog.color.setHex(0x18273c);
        L.hemi.color.setHex(0xf8fafc);
        L.hemi.groundColor.setHex(0x475569);
        L.hemi.intensity = 0.95;
        L.key.color.setHex(0xfffbeb);
        L.key.intensity = 1.75;
        L.rim.color.setHex(0xbae6fd);
        L.rim.intensity = 0.65;
        L.fill.color.setHex(0xe0f2fe);
        L.fill.intensity = 0.55;
        if (this.ambientParticles) this.ambientParticles.material.color.setHex(0xfde68a);
      } else {
        this.scene.background.setHex(0x0b121e);
        this.scene.fog.color.setHex(0x0b121e);
        L.hemi.color.setHex(0xe2f0ff);
        L.hemi.groundColor.setHex(0x3b4c63);
        L.hemi.intensity = 0.80;
        L.key.color.setHex(0xfff8ee);
        L.key.intensity = 1.45;
        L.rim.color.setHex(0x7dd3fc);
        L.rim.intensity = 0.55;
        L.fill.color.setHex(0xc7e0ff);
        L.fill.intensity = 0.50;
        if (this.ambientParticles) this.ambientParticles.material.color.setHex(0x7dd3fc);
      }
      this._swDirty = true;
    }

    setAutoRotate(enabled) {
      this.controls.autoRotate = !!enabled;
      this._swDirty = true;
    }

    _setupBackdropAndParticles() {
      // Kavisli NanoBanana stüdyo arka plan panoraması (WebGL + file:// CORS güvenli)
      const cylGeo = new THREE.CylinderGeometry(20, 20, 14, 36, 1, true, Math.PI * 0.55, Math.PI * 0.9);
      const cylMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.BackSide,
        fog: false,
        toneMapped: false,
        transparent: true,
        opacity: 0.62
      });
      const backdropMesh = new THREE.Mesh(cylGeo, cylMat);
      backdropMesh.position.set(0, 5.2, -1.5);
      backdropMesh.userData.skipSoftware = true;
      this.backdropMesh = backdropMesh;
      this.scene.add(backdropMesh);

      const bgUrl = './textures/lab_backdrop.png?v=20';
      const bgPromise = (window.BiyoUVStudio && window.BiyoUVStudio.resolveTextureSrc)
        ? window.BiyoUVStudio.resolveTextureSrc('backdrop', bgUrl)
        : Promise.resolve(bgUrl);
      bgPromise.then((resolvedSrc) => {
        const bgImg = new Image();
        bgImg.onload = () => {
          this.backdropImg = bgImg;
          this._swDirty = true;
          if (this.webglAvailable && (!window.BiyoUVStudio || window.BiyoUVStudio.isImageWebGLSafe(bgImg))) {
            const tex = new THREE.Texture(bgImg);
            tex.generateMipmaps = false;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.anisotropy = 1;
            if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
            tex.needsUpdate = true;
            cylMat.map = tex;
            cylMat.color.setHex(0xffffff);
            cylMat.needsUpdate = true;
          }
        };
        bgImg.src = resolvedSrc;
      });

      // Uçuşan Three.js biyo-stüdyo ışık partikülleri
      const pCount = 65;
      const positions = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        positions[i * 3] = (Math.sin(i * 19.3) * 0.5) * 14.0;
        positions[i * 3 + 1] = 0.6 + ((i * 0.618) % 1) * 5.2;
        positions[i * 3 + 2] = (Math.cos(i * 11.7) * 0.5) * 8.0;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = new THREE.PointsMaterial({
        color: 0x7dd3fc,
        size: 0.065,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      });
      this.ambientParticles = new THREE.Points(pGeo, pMat);
      this.ambientParticles.userData.skipSoftware = true;
      this.scene.add(this.ambientParticles);
    }

    _setupStudioBoard() {
      // Sahne içi etkileşimli 3D NanoBanana Referans Render Monitörü
      const group = new THREE.Group();
      group.position.set(3.65, 0, -2.75);
      group.rotation.y = -0.28;
      group.userData = { pickId: 'studio_board' };

      const metalMat = new THREE.MeshStandardMaterial({ color: 0x253347, roughness: 0.3, metalness: 0.78 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.0,
        roughness: 0.25
      });

      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.58), metalMat);
      foot.position.y = 0.04;
      foot.userData.isTray = true;
      group.add(foot);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.72, 12), metalMat);
      post.position.set(0, 0.90, -0.05);
      group.add(post);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.44, 0.09), metalMat);
      frame.position.set(0, 2.02, 0);
      group.add(frame);

      const trimBar = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.04, 0.11), glowMat);
      trimBar.position.set(0, 1.29, 0);
      group.add(trimBar);

      this.boardScreenMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, toneMapped: false });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.27), this.boardScreenMat);
      screen.position.set(0, 2.02, 0.052);
      screen.userData.isBoardScreen = true;
      group.add(screen);
      this.boardScreenMesh = screen;

      this.studioBoard = group;
      this.studioBoard.visible = this.showBoard;
      this.scene.add(this.studioBoard);
    }

    _setupBlenderYunusHoca() {
      const pivot = new THREE.Group();
      pivot.position.set(-4.35, 0, -2.55);
      pivot.rotation.y = 0.42;
      pivot.userData = { pickId: 'yunus_hoca' };
      this.scene.add(pivot);
      this.yunusPivot = pivot;

      if (window.BiyoUVStudio) {
        window.BiyoUVStudio.loadBlenderGLB(
          './models/blender_yunus_hoca.glb?v=20',
          { fallbackAtlas: 'yunus', castShadow: true, receiveShadow: true },
          (glb) => {
            glb.scale.setScalar(0.95);
            glb.traverse((o) => {
              if (o.isMesh) {
                o.userData.pickId = 'yunus_hoca';
              }
            });
            pivot.add(glb);
            window.BiyoUVStudio.applyUVParamsToObject(glb, this.uvParams);
            this._swDirty = true;
          }
        );
      }
    }

    setUVParams(nextParams) {
      this.uvParams = Object.assign({}, this.uvParams, nextParams || {});
      this.refreshUVStyle();
    }

    setBlenderUVMode(enabled) {
      this.uvEnabled = !!enabled;
      this.uvParams.enabled = this.uvEnabled;
      this.refreshUVStyle();
    }

    refreshUVStyle() {
      if (!window.BiyoUVStudio) return;
      window.BiyoUVStudio.applyUVParamsToObject(this.experimentRoot, this.uvParams);
      if (this.yunusPivot) {
        window.BiyoUVStudio.applyUVParamsToObject(this.yunusPivot, this.uvParams);
      }
      this._swDirty = true;
    }

    refreshMinecraftStyle() {
      // Geriye dönük çağrı uyumluluğu
      this.refreshUVStyle();
    }

    setShowBoard(visible) {
      this.showBoard = !!visible;
      if (this.studioBoard) {
        this.studioBoard.visible = this.showBoard;
      }
      this._swDirty = true;
    }

    setStagePropsLayout(layout) {
      if (!layout) return;
      if (this.yunusPivot && layout.yunus) {
        if (Array.isArray(layout.yunus.pos)) {
          this.yunusPivot.position.set(layout.yunus.pos[0], layout.yunus.pos[1], layout.yunus.pos[2]);
        }
        if (typeof layout.yunus.rotY === 'number') {
          this.yunusBaseRotY = layout.yunus.rotY;
          this.yunusPivot.rotation.y = layout.yunus.rotY;
        }
        if (typeof layout.yunus.visible === 'boolean') {
          this.yunusPivot.visible = layout.yunus.visible;
        }
      }
      if (this.studioBoard && layout.board) {
        if (Array.isArray(layout.board.pos)) {
          this.studioBoard.position.set(layout.board.pos[0], layout.board.pos[1], layout.board.pos[2]);
        }
        if (typeof layout.board.rotY === 'number') {
          this.studioBoard.rotation.y = layout.board.rotY;
        }
        this.studioBoard.visible = this.showBoard && (layout.board.visible !== false);
      }
      this._swDirty = true;
    }

    setReferenceRender(src, title, expId) {
      this.boardMeta = { src, title, expId };
      if (!src) return;
      const fname = (src || '').split('?')[0].split('/').pop();
      const srcPromise = (window.BiyoUVStudio && window.BiyoUVStudio.resolveTextureSrc)
        ? window.BiyoUVStudio.resolveTextureSrc(fname, src)
        : Promise.resolve(src);
      srcPromise.then((resolvedSrc) => {
        const img = new Image();
        img.onload = () => {
          this.boardImg = img;
          this._swDirty = true;
          if (
            this.boardScreenMat &&
            this.webglAvailable &&
            (!window.BiyoUVStudio || window.BiyoUVStudio.isImageWebGLSafe(img))
          ) {
            const tex = new THREE.Texture(img);
            tex.generateMipmaps = false;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.anisotropy = 1;
            if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
            tex.needsUpdate = true;
            if (this.boardScreenMat.map) this.boardScreenMat.map.dispose();
            this.boardScreenMat.map = tex;
            this.boardScreenMat.color.setHex(0xffffff);
            this.boardScreenMat.needsUpdate = true;
          }
        };
        img.src = resolvedSrc;
      });
    }

    _setupBench() {
      // Tezgah üst yüzeyi tam olarak y = 0 konumundadır
      const benchTex = createBenchTexture(() => {
        this._swDirty = true;
      });
      const topMat = new THREE.MeshStandardMaterial({
        map: benchTex,
        roughness: 0.52,
        metalness: 0.16,
        envMapIntensity: 0.22
      });
      const sideMat = new THREE.MeshStandardMaterial({
        color: 0x0f1723,
        roughness: 0.75,
        metalness: 0.25
      });

      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(15.2, 0.44, 7.6),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      bench.position.set(0, -0.22, 0);
      bench.receiveShadow = true;
      bench.userData.isBench = true;
      this.scene.add(bench);

      // İnce alüminyum ön şerit
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(15.24, 0.055, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.3, metalness: 0.8 })
      );
      trim.position.set(0, -0.03, 3.81);
      trim.userData.isBench = true;
      this.scene.add(trim);

      // Geniş koyu zemin düzlemi
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(60, 60),
        new THREE.MeshStandardMaterial({ color: 0x070c14, roughness: 0.9, metalness: 0.05 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.45;
      floor.userData.skipSoftware = true;
      this.scene.add(floor);

      // Hafif laboratuvar arka duvar paneli (curved NanoBanana backdrop arkasını kapatmasın)
      const backWall = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 16),
        new THREE.MeshStandardMaterial({ color: 0x0e1828, roughness: 0.92, metalness: 0.08 })
      );
      backWall.position.set(0, 7.2, -5.8);
      backWall.visible = false;
      backWall.userData.skipSoftware = true;
      this.scene.add(backWall);

      // Arka ışık vurgusu (yumuşak tezgah kontur ışığı)
      const glowBar = new THREE.Mesh(
        new THREE.BoxGeometry(14.5, 0.06, 0.05),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.45,
          roughness: 0.25
        })
      );
      glowBar.position.set(0, 0.04, -3.77);
      glowBar.userData.isBench = true;
      this.scene.add(glowBar);
    }

    _bindEvents() {
      this._onResize = () => this.resize();
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this._ro = new ResizeObserver(this._onResize);
        this._ro.observe(this.canvas.parentElement);
      } else {
        window.addEventListener('resize', this._onResize);
      }

      this._onPointerDown = (e) => {
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.cameraAnim = null;
      };
      this._onPointerMove = (e) => this._handleHover(e);
      this._onPointerUp = (e) => {
        const dx = e.clientX - this.pointerDownPos.x;
        const dy = e.clientY - this.pointerDownPos.y;
        if (Math.hypot(dx, dy) < 6) {
          this._handleClick(e);
        }
      };

      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      this.canvas.addEventListener('pointermove', this._onPointerMove);
      this.canvas.addEventListener('pointerup', this._onPointerUp);
    }

    _updatePointer(e) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    _getPickTargets() {
      const targets = this.pickables ? [...this.pickables] : [];
      if (this.studioBoard && this.studioBoard.visible) {
        targets.push(this.studioBoard);
      }
      if (this.yunusPivot && this.yunusPivot.visible) {
        targets.push(this.yunusPivot);
      }
      return targets;
    }

    _handleHover(e) {
      const targets = this._getPickTargets();
      if (!targets.length) return;
      this._updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(targets, true);
      let foundId = null;
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && !obj.userData.pickId) obj = obj.parent;
        if (obj) foundId = obj.userData.pickId;
      }
      if (foundId !== this.hoveredId) {
        this.hoveredId = foundId;
        this.canvas.style.cursor = foundId ? 'pointer' : 'grab';
      }
    }

    _handleClick(e) {
      const targets = this._getPickTargets();
      if (!targets.length) return;
      this._updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(targets, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && !obj.userData.pickId) obj = obj.parent;
        if (obj && obj.userData.pickId && this.callbacks.onObjectClick) {
          this.callbacks.onObjectClick(obj.userData.pickId, obj.userData);
        }
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const w = Math.max(100, parent.clientWidth);
      const h = Math.max(100, parent.clientHeight);
      const aspect = w / h;
      this.camera.aspect = aspect;
      // Mobil dikey ekranlarda tüm deney düzeneği sığsın diye uyarlanabilir FOV
      this.camera.fov = aspect < 1.15 ? Math.min(62, 40 / Math.max(0.64, aspect * 0.90)) : 40;
      this.camera.updateProjectionMatrix();
      if (this.webglAvailable && this.renderer) {
        this.renderer.setSize(w, h, false);
      } else {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this._swDirty = true;
      }
    }

    clearExperiment() {
      this.pickables = [];
      this.setLabels([]);
      if (this.activeScene && typeof this.activeScene.dispose === 'function') {
        this.activeScene.dispose();
      }
      this.activeScene = null;
      disposeGroup(this.experimentRoot);
    }

    mountScene(sceneController) {
      this.clearExperiment();
      this.activeScene = sceneController;
      if (sceneController && sceneController.root) {
        this.experimentRoot.add(sceneController.root);
      }
      if (sceneController && Array.isArray(sceneController.pickables)) {
        this.pickables = sceneController.pickables;
      }
      this.refreshMinecraftStyle();
      this._swDirty = true;
    }

    setPickables(list) {
      this.pickables = list || [];
    }

    setCameraPreset(pos, target, instant) {
      const targetPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
      const targetLook = new THREE.Vector3(target[0], target[1], target[2]);
      if (instant) {
        this.cameraAnim = null;
        this.camera.position.copy(targetPos);
        this.controls.target.copy(targetLook);
        this.controls.update();
        return;
      }
      this.cameraAnim = {
        startPos: this.camera.position.clone(),
        endPos: targetPos,
        startLook: this.controls.target.clone(),
        endLook: targetLook,
        elapsed: 0,
        duration: 0.65
      };
    }

    setShowLabels(show) {
      this.showLabels = !!show;
      if (this.labelLayer) {
        this.labelLayer.style.opacity = this.showLabels ? '1' : '0';
      }
    }

    setLabels(items) {
      this.labels = items || [];
      if (!this.labelLayer) return;
      const keepIds = new Set(this.labels.map((i) => i.id));
      for (const [id, el] of this.labelEls.entries()) {
        if (!keepIds.has(id)) {
          el.remove();
          this.labelEls.delete(id);
        }
      }
      for (const item of this.labels) {
        let el = this.labelEls.get(item.id);
        if (!el) {
          el = document.createElement('button');
          el.type = 'button';
          el.className = 'scene-label';
          el.addEventListener('click', () => {
            if (this.callbacks.onObjectClick) {
              this.callbacks.onObjectClick(item.id, item);
            }
          });
          this.labelLayer.appendChild(el);
          this.labelEls.set(item.id, el);
        }
        el.style.setProperty('--accent', item.accent || '#38bdf8');
        el.classList.toggle('is-active', !!item.active);
        const sub = item.subtitle ? `<span class="lbl-sub">${item.subtitle}</span>` : '';
        el.innerHTML = `<span class="lbl-dot"></span><span class="lbl-txt"><strong>${item.title}</strong>${sub}</span>`;
      }
      this._projectLabels();
    }

    _projectLabels() {
      if (!this.labelLayer || !this.showLabels) return;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (!w || !h) return;
      const v = new THREE.Vector3();
      const isMobile = w <= 680;
      const topSafe = isMobile ? 96 : 70;
      const bottomSafe = isMobile ? 42 : 40;
      for (const item of this.labels) {
        const el = this.labelEls.get(item.id);
        if (!el) continue;
        v.set(item.pos[0], item.pos[1], item.pos[2]);
        v.project(this.camera);
        if (v.z > 1 || v.z < -1) {
          el.style.display = 'none';
          continue;
        }
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        if (x < -120 || x > w + 120 || y < -80 || y > h + 80) {
          el.style.display = 'none';
          continue;
        }
        el.style.display = 'flex';
        const halfW = Math.min(w * 0.46, ((el.offsetWidth || 120) * 0.5) + 2);
        const elH = el.offsetHeight || 36;
        const cx = Math.max(8 + halfW, Math.min(w - 8 - halfW, x));
        const cy = Math.max(topSafe + elH, Math.min(h - bottomSafe, y));
        el.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px) translate(-50%, -100%)`;
      }
    }

    _renderSoftware3D() {
      const ctx = this.ctx2d;
      if (!ctx) return;
      const W = this.canvas.width;
      const H = this.canvas.height;
      if (!W || !H) return;

      // Koyu laboratuvar arka planı + NanoBanana panorama katmanı
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.36, W * 0.04, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      if (this.lightMood === 'neon') {
        bg.addColorStop(0, '#0a1f2c');
        bg.addColorStop(0.58, '#06111c');
        bg.addColorStop(1, '#04070d');
      } else if (this.lightMood === 'daylight') {
        bg.addColorStop(0, '#273c59');
        bg.addColorStop(0.58, '#17253a');
        bg.addColorStop(1, '#0d1522');
      } else {
        bg.addColorStop(0, '#132033');
        bg.addColorStop(0.58, '#0b1422');
        bg.addColorStop(1, '#070c14');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      if (this.backdropImg) {
        const img = this.backdropImg;
        const scale = Math.max(W / img.width, H / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.save();
        ctx.globalAlpha = this.lightMood === 'daylight' ? 0.42 : this.lightMood === 'neon' ? 0.28 : 0.36;
        ctx.drawImage(img, (W - dw) * 0.5, (H - dh) * 0.42, dw, dh);
        ctx.restore();
      }

      this.scene.updateMatrixWorld(true);
      this.camera.updateMatrixWorld(true);

      const viewProj = new THREE.Matrix4().multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse
      );

      const L1 = new THREE.Vector3(0.45, 0.80, 0.55).normalize();
      const L2 = new THREE.Vector3(-0.60, 0.45, -0.55).normalize();
      const moodLight = this.lightMood === 'neon'
        ? { amb: [0.12, 0.22, 0.30], kCol: [0.55, 0.96, 1.20], rCol: [0.22, 0.92, 0.62] }
        : this.lightMood === 'daylight'
          ? { amb: [0.38, 0.44, 0.52], kCol: [1.35, 1.32, 1.26], rCol: [0.32, 0.46, 0.58] }
          : { amb: [0.24, 0.28, 0.34], kCol: [1.12, 1.07, 1.00], rCol: [0.26, 0.42, 0.62] };
      const camPos = this.camera.position;

      const tris = [];
      const v0 = new THREE.Vector3();
      const v1 = new THREE.Vector3();
      const v2 = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const norm = new THREE.Vector3();
      const triCenter = new THREE.Vector3();
      const viewDir = new THREE.Vector3();
      const halfVec = new THREE.Vector3();
      const c0 = new THREE.Vector4();
      const c1 = new THREE.Vector4();
      const c2 = new THREE.Vector4();
      const baseCol = new THREE.Color();
      const emCol = new THREE.Color();

      const getMatForTri = (mesh, triIdx) => {
        if (!Array.isArray(mesh.material)) return mesh.material;
        const geom = mesh.geometry;
        const vIdx = triIdx * 3;
        if (geom && Array.isArray(geom.groups) && geom.groups.length > 0) {
          for (let g = 0; g < geom.groups.length; g++) {
            const grp = geom.groups[g];
            if (vIdx >= grp.start && vIdx < grp.start + grp.count) {
              return mesh.material[grp.materialIndex] || mesh.material[0];
            }
          }
        }
        return mesh.material[0];
      };

      const walk = (obj) => {
        if (!obj.visible) return;
        if (obj.isMesh && !obj.userData.skipSoftware && obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position) {
          const geom = obj.geometry;
          const posAttr = geom.attributes.position;
          const isPlane = geom.type === 'PlaneGeometry';
          const singleMat = Array.isArray(obj.material) ? null : obj.material;

          // Düz CanvasTexture isim plakalarını atla (HTML yüzen etiketler keskin çiziliyor)
          if (isPlane && singleMat && singleMat.map) {
            return;
          }

          const index = geom.index;
          const triCount = index ? Math.floor(index.count / 3) : Math.floor(posAttr.count / 3);
          if (triCount > 0) {
            const mvp = new THREE.Matrix4().multiplyMatrices(viewProj, obj.matrixWorld);
            const mw = obj.matrixWorld;

            for (let t = 0; t < triCount; t++) {
              const mat = singleMat || getMatForTri(obj, t);
              if (!mat || mat.visible === false) continue;
              // Haritalı dereceli çizgi silindirlerini atla (saydamlık çakışması olmasın)
              if (mat.map && mat.transparent && mat.depthWrite === false && geom.type === 'CylinderGeometry') continue;

              const i0 = index ? index.getX(t * 3) : t * 3;
              const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
              const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

              c0.set(posAttr.getX(i0), posAttr.getY(i0), posAttr.getZ(i0), 1).applyMatrix4(mvp);
              c1.set(posAttr.getX(i1), posAttr.getY(i1), posAttr.getZ(i1), 1).applyMatrix4(mvp);
              c2.set(posAttr.getX(i2), posAttr.getY(i2), posAttr.getZ(i2), 1).applyMatrix4(mvp);

              if (c0.w <= 0.08 || c1.w <= 0.08 || c2.w <= 0.08) continue;

              const sx0 = (c0.x / c0.w * 0.5 + 0.5) * W;
              const sy0 = (-c0.y / c0.w * 0.5 + 0.5) * H;
              const sx1 = (c1.x / c1.w * 0.5 + 0.5) * W;
              const sy1 = (-c1.y / c1.w * 0.5 + 0.5) * H;
              const sx2 = (c2.x / c2.w * 0.5 + 0.5) * W;
              const sy2 = (-c2.y / c2.w * 0.5 + 0.5) * H;

              // Canvas2D Y-aşağı koordinatta ön yüz testi
              const cross2d = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
              const isDouble = mat.side === THREE.DoubleSide;
              if (!isDouble && cross2d >= 0) continue;

              v0.set(posAttr.getX(i0), posAttr.getY(i0), posAttr.getZ(i0)).applyMatrix4(mw);
              v1.set(posAttr.getX(i1), posAttr.getY(i1), posAttr.getZ(i1)).applyMatrix4(mw);
              v2.set(posAttr.getX(i2), posAttr.getY(i2), posAttr.getZ(i2)).applyMatrix4(mw);

              e1.subVectors(v1, v0);
              e2.subVectors(v2, v0);
              norm.crossVectors(e1, e2);
              const nLen = norm.length();
              if (nLen < 1e-6) continue;
              norm.divideScalar(nLen);
              if (isDouble && cross2d >= 0) norm.negate();
              // Düz yatay silindir/disk üst yüzeylerinde üçgen dilim ton farkını engelle
              if (norm.y > 0.96) norm.set(0, 1, 0);

              // Temel renk + NanoBanana 2×2 UV Skin Piksel Örnekleme (repeat/offset/flipY uyumlu)
              if (mat.color) baseCol.copy(mat.color);
              else baseCol.setHex(0xffffff);
              const uvAttr = geom.attributes.uv;
              const pixInfo = mat.map && mat.map.userData && mat.map.userData.pixelData ? mat.map.userData : null;
              if (pixInfo && uvAttr) {
                const uAvg = (uvAttr.getX(i0) + uvAttr.getX(i1) + uvAttr.getX(i2)) / 3;
                const vAvg = (uvAttr.getY(i0) + uvAttr.getY(i1) + uvAttr.getY(i2)) / 3;
                const repX = mat.map.repeat ? mat.map.repeat.x : 1;
                const repY = mat.map.repeat ? mat.map.repeat.y : 1;
                const offX = mat.map.offset ? mat.map.offset.x : 0;
                const offY = mat.map.offset ? mat.map.offset.y : 0;
                const uSample = uAvg * repX + offX;
                const vSample = vAvg * repY + offY;
                const uw = ((uSample % 1) + 1) % 1;
                const vw = ((vSample % 1) + 1) % 1;
                const px = Math.min(pixInfo.pixW - 1, Math.max(0, Math.floor(uw * pixInfo.pixW)));
                const pyRaw = mat.map.flipY === false ? vw : (1 - vw);
                const py = Math.min(pixInfo.pixH - 1, Math.max(0, Math.floor(pyRaw * pixInfo.pixH)));
                const off = (py * pixInfo.pixW + px) * 4;
                const pa = pixInfo.pixelData[off + 3];
                if (pa > 18) {
                  baseCol.r *= SRGB_TO_LIN[pixInfo.pixelData[off]];
                  baseCol.g *= SRGB_TO_LIN[pixInfo.pixelData[off + 1]];
                  baseCol.b *= SRGB_TO_LIN[pixInfo.pixelData[off + 2]];
                }
              } else if (mat.map && Array.isArray(obj.material)) {
                baseCol.setHex(0x1b2636);
              } else if (mat.map && !mat.color) {
                baseCol.setHex(0xdbeafe);
              }

              const isBasic = mat.isMeshBasicMaterial;
              let r, g, b;
              if (isBasic) {
                r = baseCol.r;
                g = baseCol.g;
                b = baseCol.b;
              } else {
                const d1 = Math.max(0, norm.dot(L1));
                const d2 = Math.max(0, norm.dot(L2));
                triCenter.set((v0.x + v1.x + v2.x) / 3, (v0.y + v1.y + v2.y) / 3, (v0.z + v1.z + v2.z) / 3);
                viewDir.subVectors(camPos, triCenter).normalize();
                halfVec.addVectors(L1, viewDir).normalize();
                const roughnessVal = mat.roughness !== undefined ? mat.roughness : 0.5;
                const metalVal = mat.metalness || 0;
                const spec =
                  Math.pow(Math.max(0, norm.dot(halfVec)), 22) *
                  (0.14 + metalVal * 0.32) *
                  Math.max(0, 1.1 - roughnessVal);

                r = baseCol.r * (moodLight.amb[0] + moodLight.kCol[0] * d1 + moodLight.rCol[0] * d2) + spec * moodLight.kCol[0];
                g = baseCol.g * (moodLight.amb[1] + moodLight.kCol[1] * d1 + moodLight.rCol[1] * d2) + spec * moodLight.kCol[1];
                b = baseCol.b * (moodLight.amb[2] + moodLight.kCol[2] * d1 + moodLight.rCol[2] * d2) + spec * moodLight.kCol[2];
                if (mat.emissive && mat.emissiveIntensity) {
                  emCol.copy(mat.emissive);
                  const ei = Math.min(1.1, mat.emissiveIntensity * 0.55);
                  r += emCol.r * ei;
                  g += emCol.g * ei;
                  b += emCol.b * ei;
                }
              }

              const cr = linearToSrgbByte(r, !isBasic);
              const cg = linearToSrgbByte(g, !isBasic);
              const cb = linearToSrgbByte(b, !isBasic);
              const alpha = mat.transparent ? (mat.opacity !== undefined ? mat.opacity : 1) : 1;
              if (alpha <= 0.02) continue;

              const avgZ = (c0.z / c0.w + c1.z / c1.w + c2.z / c2.w) / 3;
              // Katmanlı derinlik sıralaması (yazılım 3D modunda tezgah/tepsi/halka üstteki nesneleri kesmez)
              const sortZ = obj.userData.isBench
                ? avgZ + 20.0
                : obj.userData.isTray
                  ? avgZ + 10.0
                  : obj.userData.isGroundDecal
                    ? avgZ + 5.0
                    : (mat.transparent ? avgZ - 0.0001 : avgZ);

              tris.push({
                sx0, sy0, sx1, sy1, sx2, sy2,
                sortZ,
                fill: alpha < 0.99 ? `rgba(${cr},${cg},${cb},${alpha.toFixed(2)})` : `rgb(${cr},${cg},${cb})`,
                opaque: alpha >= 0.99
              });
            }
          }
        }
        const ch = obj.children;
        for (let i = 0; i < ch.length; i++) {
          walk(ch[i]);
        }
      };

      walk(this.scene);

      // Painter's algorithm: uzak üçgenler önce, yakınlar sonra
      tris.sort((a, b) => b.sortZ - a.sortZ);

      ctx.lineJoin = 'round';
      ctx.lineWidth = 0.95;
      for (let i = 0; i < tris.length; i++) {
        const tr = tris[i];
        ctx.beginPath();
        ctx.moveTo(tr.sx0, tr.sy0);
        ctx.lineTo(tr.sx1, tr.sy1);
        ctx.lineTo(tr.sx2, tr.sy2);
        ctx.closePath();
        ctx.fillStyle = tr.fill;
        ctx.fill();
        // Opak üçgen dikiş çizgilerini aynı renkle kapat; şeffaf cam üçgenlerine ASLA tel kafes çizme
        if (tr.opaque) {
          ctx.strokeStyle = tr.fill;
          ctx.stroke();
        }
      }

      // 3D NanoBanana Referans Render Panosu ekranını yansıt (Yazılım 3D modu)
      if (this.studioBoard && this.studioBoard.visible && this.boardScreenMesh && this.boardImg) {
        const mvp = new THREE.Matrix4().multiplyMatrices(viewProj, this.boardScreenMesh.matrixWorld);
        const hw = 1.13;
        const hh = 0.635;
        const corners = [
          new THREE.Vector4(-hw, hh, 0, 1),
          new THREE.Vector4(hw, hh, 0, 1),
          new THREE.Vector4(hw, -hh, 0, 1),
          new THREE.Vector4(-hw, -hh, 0, 1)
        ].map((p) => {
          p.applyMatrix4(mvp);
          return p.w > 0.08 ? { x: (p.x / p.w * 0.5 + 0.5) * W, y: (-p.y / p.w * 0.5 + 0.5) * H } : null;
        });
        if (corners.every(Boolean)) {
          const cross =
            (corners[1].x - corners[0].x) * (corners[2].y - corners[0].y) -
            (corners[1].y - corners[0].y) * (corners[2].x - corners[0].x);
          if (cross > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(corners[0].x, corners[0].y);
            ctx.lineTo(corners[1].x, corners[1].y);
            ctx.lineTo(corners[2].x, corners[2].y);
            ctx.lineTo(corners[3].x, corners[3].y);
            ctx.closePath();
            ctx.clip();
            const minX = Math.min(...corners.map((c) => c.x));
            const maxX = Math.max(...corners.map((c) => c.x));
            const minY = Math.min(...corners.map((c) => c.y));
            const maxY = Math.max(...corners.map((c) => c.y));
            ctx.drawImage(this.boardImg, minX, minY, maxX - minX, maxY - minY);
            ctx.restore();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(corners[0].x, corners[0].y);
            ctx.lineTo(corners[1].x, corners[1].y);
            ctx.lineTo(corners[2].x, corners[2].y);
            ctx.lineTo(corners[3].x, corners[3].y);
            ctx.closePath();
            ctx.stroke();
          }
        }
      }

      // Yazılım modunda Blender UV örnekleme (NanoBanana yüksek çözünürlüklü atlaslar)
      if (this.yunusPivot) {
        // Yüz portresi Blender UV mesh üzerinde zaten örnekleniyor; baş eğimini animasyondan alır
      }

      // Sağ alt köşede kompakt yazılım modu rozeti
      const isNarrow = W < 520;
      const badgeTxt = isNarrow ? 'Yazılım 3D' : 'Yazılım 3D Önizleme Modu';
      const badgeW = isNarrow ? 94 : 204;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      roundRect(ctx, W - badgeW - 10, H - 28, badgeW, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(badgeTxt, W - 18, H - 14);
    }

    captureRenderPNG(title, subtitle) {
      // Güncel yüksek kaliteli kareyi çiz
      if (this.webglAvailable && this.renderer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this._renderSoftware3D();
      }
      const srcCanvas = this.canvas;
      const w = srcCanvas.width;
      const h = srcCanvas.height;

      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      ctx.drawImage(srcCanvas, 0, 0, w, h);

      // Alt bilimsel başlık şeridi
      const barH = Math.max(58, Math.round(h * 0.1));
      const grad = ctx.createLinearGradient(0, h - barH * 1.4, 0, h);
      grad.addColorStop(0, 'rgba(7, 12, 20, 0)');
      grad.addColorStop(0.45, 'rgba(7, 12, 20, 0.82)');
      grad.addColorStop(1, 'rgba(7, 12, 20, 0.96)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h - barH * 1.4, w, barH * 1.4);

      const pad = Math.round(w * 0.028);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(pad, h - barH + 14, 4, barH - 26);

      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.max(15, Math.round(h * 0.032))}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(title || 'BiyoLab 3D Render', pad + 14, h - barH + Math.round(barH * 0.44));

      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${Math.max(12, Math.round(h * 0.021))}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(subtitle || 'Three.js WebGL Anlık Stüdyo Görüntüsü', pad + 14, h - barH + Math.round(barH * 0.78));

      ctx.fillStyle = '#38bdf8';
      ctx.font = `700 ${Math.max(11, Math.round(h * 0.019))}px ui-monospace, monospace`;
      ctx.textAlign = 'right';
      ctx.fillText('BiyoLab 3D • WebGL Render', w - pad, h - barH + Math.round(barH * 0.6));

      return out.toDataURL('image/png');
    }

    _animate() {
      if (this.disposed) return;
      this._rafId = requestAnimationFrame(this._animate);
      const dt = Math.min(0.05, this.clock.getDelta());

      if (this.cameraAnim) {
        const a = this.cameraAnim;
        a.elapsed += dt;
        const t = Math.min(1, a.elapsed / a.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        this.camera.position.lerpVectors(a.startPos, a.endPos, ease);
        this.controls.target.lerpVectors(a.startLook, a.endLook, ease);
        if (t >= 1) this.cameraAnim = null;
      }

      if (this.activeScene && typeof this.activeScene.update === 'function') {
        this.activeScene.update(dt, this.clock.elapsedTime);
      }

      if (this.ambientParticles) {
        this.ambientParticles.rotation.y += dt * 0.035;
      }

      if (this.yunusPivot) {
        const baseRot = this.yunusBaseRotY !== undefined ? this.yunusBaseRotY : 0.42;
        this.yunusPivot.rotation.y = baseRot + Math.sin(this.clock.elapsedTime * 0.8) * 0.08;
      }

      this.controls.update();
      if (this.webglAvailable && this.renderer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this._swAccum += dt;
        if (this.controls.autoRotate || this._swDirty || this._swAccum >= 0.065) {
          this._swAccum = 0;
          this._swDirty = false;
          this._renderSoftware3D();
        }
      }
      this._projectLabels();
    }

    dispose() {
      this.disposed = true;
      cancelAnimationFrame(this._rafId);
      this.clearExperiment();
      if (this._ro) this._ro.disconnect();
      else window.removeEventListener('resize', this._onResize);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerup', this._onPointerUp);
      if (this.envRT) this.envRT.dispose();
      this.controls.dispose();
      if (this.renderer) this.renderer.dispose();
    }
  }

  window.BiyoEngine = {
    LabEngine,
    createGlassMaterial,
    createGlassRimMaterial,
    createGraduationTexture,
    createTextPlateTexture,
    createPaperTexture,
    disposeGroup
  };
})();
