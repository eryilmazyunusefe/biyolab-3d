/* BiyoLab 3D — NanoBanana 2D UV Skin Studio & Blender GLB Loader (Three.js r147) */
window.BiyoUVStudio = (function () {
  const ATLAS_META = {
    botanical: {
      key: 'botanical',
      title: 'Botanik & Organik UV Skin Atlası',
      src: './textures/uv_atlas_botanical.png?v=20',
      desc: 'Blender 5.3 ile fasulye tohumları, kereviz sapı/yaprak, toprak ve agar yüzeylerine sarılan NanoBanana UV haritası.',
      quads: [
        { col: 0, row: 0, label: 'Fasulye Tohumu', color: '#f97316' },
        { col: 1, row: 0, label: 'Kereviz / Yaprak', color: '#34d399' },
        { col: 0, row: 1, label: 'Nemli Toprak', color: '#a16207' },
        { col: 1, row: 1, label: 'Agar / Jel', color: '#fbbf24' }
      ]
    },
    equipment: {
      key: 'equipment',
      title: 'Laboratuvar Ekipmanı UV Skin Atlası',
      src: './textures/uv_atlas_lab_equipment.png?v=20',
      desc: 'Blender 5.3 mikroskop, deney tüpü standı, pirinç parçalar ve narenciye örneklerinin NanoBanana PBR UV haritası.',
      quads: [
        { col: 0, row: 0, label: 'Ceviz Ahşap', color: '#d97706' },
        { col: 1, row: 0, label: 'Koyu Alüminyum', color: '#94a3b8' },
        { col: 0, row: 1, label: 'Optik Pirinç', color: '#facc15' },
        { col: 1, row: 1, label: 'Turunçgil Kabuğu', color: '#fb923c' }
      ]
    },
    yunus: {
      key: 'yunus',
      title: 'Yunus Hoca Karakter UV Skin Haritası',
      src: './textures/uv_skin_yunus_hoca.png?v=20',
      desc: 'Blender 5.3 ile heykellenmiş 3D Yunus Hoca karakterinin yüz portresi, beyaz laboratuvar önlüğü, pantolon ve saç UV haritası.',
      quads: [
        { col: 0, row: 0, label: 'Yüz Portre (UV)', color: '#38bdf8' },
        { col: 1, row: 0, label: 'Beyaz Lab Önlüğü', color: '#e2e8f0' },
        { col: 0, row: 1, label: 'Pantolon Kumaşı', color: '#818cf8' },
        { col: 1, row: 1, label: 'Saç Dokusu', color: '#a87148' }
      ]
    }
  };

  const USE_FILE_BUNDLE =
    (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') ||
    (typeof URLSearchParams !== 'undefined' && new URLSearchParams(window.location.search).get('fileMode') === '1');

  const scriptPromises = new Map();

  function loadScriptOnce(src) {
    if (scriptPromises.has(src)) return scriptPromises.get(src);
    const p = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
    scriptPromises.set(src, p);
    return p;
  }

  function ensureFileTextures() {
    if (!USE_FILE_BUNDLE) return Promise.resolve(null);
    if (window.BiyoFileTextures) return Promise.resolve(window.BiyoFileTextures);
    return loadScriptOnce('./js/fileTextures.js?v=20').then(() => window.BiyoFileTextures || null);
  }

  function ensureFileModels() {
    if (!USE_FILE_BUNDLE) return Promise.resolve(null);
    if (window.BiyoFileModels) return Promise.resolve(window.BiyoFileModels);
    return loadScriptOnce('./js/fileModels.js?v=20').then(() => window.BiyoFileModels || null);
  }

  function resolveTextureSrc(bundleKey, httpUrl) {
    if (!USE_FILE_BUNDLE) return Promise.resolve(httpUrl);
    return ensureFileTextures().then((bundle) => (bundle && bundle[bundleKey]) ? bundle[bundleKey] : httpUrl);
  }

  function isImageWebGLSafe(img) {
    if (!img) return false;
    try {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return false;
      const c = document.createElement('canvas');
      c.width = 2;
      c.height = 2;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 2, 2);
      ctx.getImageData(0, 0, 1, 1);
      return true;
    } catch (_e) {
      return false;
    }
  }

  function base64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  }

  const TINTS = {
    natural: { label: 'Doğal Lab', hex: 0xffffff },
    warm: { label: 'Sıcak Stüdyo', hex: 0xffe4c4 },
    cool: { label: 'Soğuk Bilim', hex: 0xc8e8ff }
  };

  const atlasStore = {
    botanical: { img: null, tex: null, pixelData: null, pixW: 0, pixH: 0 },
    equipment: { img: null, tex: null, pixelData: null, pixW: 0, pixH: 0 },
    yunus: { img: null, tex: null, pixelData: null, pixW: 0, pixH: 0 }
  };

  const glbCache = new Map();
  let gltfLoader = null;
  let onAnyAssetLoaded = null;

  function setAssetLoadListener(fn) {
    onAnyAssetLoaded = fn;
  }

  function extractPixelBuffer(img) {
    try {
      const size = 256;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      return { pixelData: data, pixW: size, pixH: size };
    } catch (_e) {
      return { pixelData: null, pixW: 0, pixH: 0 };
    }
  }

  function buildTextureFromImage(img, atlasKey) {
    if (!img || !(img.naturalWidth || img.width) || !isImageWebGLSafe(img)) {
      return { tex: null, pix: { pixelData: null, pixW: 0, pixH: 0 } };
    }
    const tex = new THREE.Texture(img);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.flipY = false; // GLTF/Blender UV standardı
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 1;
    if ('encoding' in tex && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    const pix = extractPixelBuffer(img);
    tex.userData = Object.assign({ shared: true, isUVAtlas: true, atlasKey }, pix);
    tex.needsUpdate = true;
    return { tex, pix };
  }

  function preloadAtlases(onComplete) {
    const keys = Object.keys(ATLAS_META);
    let done = 0;
    ensureFileTextures().then((bundle) => {
      keys.forEach((key) => {
        const img = new Image();
        img.onload = () => {
          const { tex, pix } = buildTextureFromImage(img, key);
          atlasStore[key] = { img, tex, pixelData: pix.pixelData, pixW: pix.pixW, pixH: pix.pixH };
          if (onAnyAssetLoaded) onAnyAssetLoaded(key, atlasStore[key]);
          done += 1;
          if (done === keys.length && onComplete) onComplete(atlasStore);
        };
        img.onerror = () => {
          done += 1;
          if (done === keys.length && onComplete) onComplete(atlasStore);
        };
        img.src = (bundle && bundle[key]) ? bundle[key] : ATLAS_META[key].src;
      });
    });
  }

  function applyCustomUVImage(atlasKey, img) {
    if (!atlasStore[atlasKey] || !img) return;
    const { tex, pix } = buildTextureFromImage(img, atlasKey);
    atlasStore[atlasKey] = { img, tex, pixelData: pix.pixelData, pixW: pix.pixW, pixH: pix.pixH };
    if (onAnyAssetLoaded) onAnyAssetLoaded(atlasKey, atlasStore[atlasKey]);
    return atlasStore[atlasKey];
  }

  function attachSoftwarePixelsFromMaterialMap(mat, fallbackAtlasKey) {
    if (!mat) return;
    if (mat.map && mat.map.image && (!mat.map.userData || !mat.map.userData.pixelData)) {
      try {
        const pix = extractPixelBuffer(mat.map.image);
        mat.map.userData = Object.assign({}, mat.map.userData || {}, pix, { isUVAtlas: true, shared: true });
      } catch (_e) {
        if (fallbackAtlasKey && atlasStore[fallbackAtlasKey] && atlasStore[fallbackAtlasKey].pixelData) {
          mat.map.userData = Object.assign({}, mat.map.userData || {}, {
            pixelData: atlasStore[fallbackAtlasKey].pixelData,
            pixW: atlasStore[fallbackAtlasKey].pixW,
            pixH: atlasStore[fallbackAtlasKey].pixH,
            shared: true
          });
        }
      }
    }
  }

  function loadBlenderGLB(url, options, onLoaded) {
    const opts = options || {};
    const done = (protoScene) => {
      const clone = protoScene.clone(true);
      clone.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = opts.castShadow !== false;
        obj.receiveShadow = opts.receiveShadow !== false;
        obj.userData.isBlenderGLB = true;
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) {
              if (m.map.image && !isImageWebGLSafe(m.map.image)) {
                m.map = (opts.fallbackAtlas && atlasStore[opts.fallbackAtlas] && atlasStore[opts.fallbackAtlas].tex) || null;
                m.needsUpdate = true;
              } else {
                m.map.generateMipmaps = false;
                m.map.minFilter = THREE.LinearFilter;
                m.map.magFilter = THREE.LinearFilter;
                m.map.anisotropy = 1;
              }
            }
            attachSoftwarePixelsFromMaterialMap(m, opts.fallbackAtlas);
            // Cam malzemelerde transmission/depth çakışmasını güvenli tut
            if (m.name && m.name.toLowerCase().includes('glass')) {
              m.transparent = true;
              m.opacity = 0.20;
              m.depthWrite = false;
              m.roughness = 0.08;
              m.side = THREE.DoubleSide;
            }
          });
        }
      });
      if (onLoaded) onLoaded(clone);
    };

    if (glbCache.has(url)) {
      done(glbCache.get(url));
      return;
    }

    if (!THREE.GLTFLoader) {
      return;
    }
    if (!gltfLoader) {
      gltfLoader = new THREE.GLTFLoader();
    }

    if (USE_FILE_BUNDLE) {
      const fname = (url || '').split('?')[0].split('/').pop();
      ensureFileModels().then((bundle) => {
        const b64 = bundle && bundle[fname];
        if (!b64) return;
        try {
          const buf = base64ToArrayBuffer(b64);
          gltfLoader.parse(
            buf,
            '',
            (gltf) => {
              if (!gltf || !gltf.scene) return;
              glbCache.set(url, gltf.scene);
              done(gltf.scene);
            },
            () => {}
          );
        } catch (_e) {}
      });
      return;
    }

    gltfLoader.load(
      url,
      (gltf) => {
        if (!gltf || !gltf.scene) return;
        glbCache.set(url, gltf.scene);
        done(gltf.scene);
      },
      undefined,
      () => {
        // Sessizce yedek geometri kullanılabilir
      }
    );
  }

  function remapGeometryToQuadrant(geometry, col, row, margin) {
    if (!geometry || !geometry.attributes || !geometry.attributes.uv) return;
    const m = margin !== undefined ? margin : 0.03;
    const key = `${col},${row},${m}`;
    if (geometry.userData._uvQuadKey === key) return;
    const uv = geometry.attributes.uv;
    if (!geometry.userData._origUv) {
      geometry.userData._origUv = new Float32Array(uv.array);
    }
    const orig = geometry.userData._origUv;
    const u0 = col * 0.5 + m;
    const v0 = row * 0.5 + m;
    const span = 0.5 - m * 2;
    for (let i = 0; i < uv.count; i++) {
      const ou = orig[i * 2];
      const ov = orig[i * 2 + 1];
      uv.setXY(i, u0 + ou * span, v0 + ov * span);
    }
    uv.needsUpdate = true;
    geometry.userData._uvQuadKey = key;
  }

  function applyUVParamsToObject(rootObj, uvParams) {
    if (!rootObj) return;
    const params = uvParams || { scale: 1.0, offsetX: 0, offsetY: 0, roughnessMult: 1.0, tint: 'natural', enabled: true };
    const enabled = params.enabled !== false;
    const tintHex = (TINTS[params.tint] || TINTS.natural).hex;

    rootObj.traverse((obj) => {
      if (!obj.isMesh || !obj.material || obj.userData.isBoardScreen || obj.userData.skipSoftware) return;
      if (Array.isArray(obj.material)) return;
      const mat = obj.material;
      // Düz CanvasTexture isim plakaları ve cetvel çizgilerine dokunma
      if (obj.geometry && obj.geometry.type === 'PlaneGeometry' && mat.map && !(mat.map.userData && mat.map.userData.isUVAtlas)) return;
      if (mat.map && mat.transparent && mat.depthWrite === false && obj.geometry && obj.geometry.type === 'CylinderGeometry') return;

      if (mat.userData._origUV === undefined) {
        mat.userData._origUV = {
          colorHex: mat.color ? mat.color.getHex() : 0xffffff,
          roughness: mat.roughness !== undefined ? mat.roughness : 0.45,
          map: mat.map || null
        };
      }

      if (mat.roughness !== undefined) {
        mat.roughness = Math.max(0.05, Math.min(1.0, mat.userData._origUV.roughness * (params.roughnessMult || 1.0)));
      }
      if ('envMapIntensity' in mat) {
        if (mat.transparent && mat.clearcoat) {
          mat.envMapIntensity = 0.42;
        } else if (mat.metalness !== undefined && mat.metalness >= 0.45) {
          mat.envMapIntensity = 0.68;
        } else {
          mat.envMapIntensity = 0.22;
        }
      }

      const prevMap = mat.map;
      const isBlender = !!obj.userData.isBlenderGLB;
      const hasAtlasKey = !!(obj.userData.uvAtlas && atlasStore[obj.userData.uvAtlas] && atlasStore[obj.userData.uvAtlas].tex);

      // 2×2 UV atlas çeyreğini prosedürel geometriye idempotent olarak haritala (flipY=false standardı)
      if (hasAtlasKey && Array.isArray(obj.userData.uvQuad) && obj.geometry) {
        remapGeometryToQuadrant(obj.geometry, obj.userData.uvQuad[0], obj.userData.uvQuad[1], 0.03);
      }

      if (isBlender || hasAtlasKey) {
        if (!enabled) {
          // Blender UV kapatıldığında hem .glb hem de prosedürel atlas dokularını düz gölgelemeye geçir
          if (mat.map !== null) mat.map = null;
        } else {
          if (hasAtlasKey) {
            mat.map = atlasStore[obj.userData.uvAtlas].tex;
          } else if (mat.userData._origUV.map) {
            mat.map = mat.userData._origUV.map;
          }
          if (mat.map) {
            if (mat.map.wrapS !== THREE.RepeatWrapping) mat.map.wrapS = THREE.RepeatWrapping;
            if (mat.map.wrapT !== THREE.RepeatWrapping) mat.map.wrapT = THREE.RepeatWrapping;
            mat.map.repeat.set(params.scale || 1.0, params.scale || 1.0);
            mat.map.offset.set(params.offsetX || 0, params.offsetY || 0);
          }
        }
      }

      if (mat.color && (isBlender || obj.userData.uvAtlas)) {
        // Prosedürel mesh'te renkli UV atlası aktifken çift renk çarpımını önlemek için taban 0xffffff kullanılır
        const baseHex = (enabled && hasAtlasKey) ? 0xffffff : mat.userData._origUV.colorHex;
        const base = new THREE.Color(baseHex);
        base.multiply(new THREE.Color(tintHex));
        if (enabled && hasAtlasKey && obj.userData.uvBoost) {
          base.multiplyScalar(obj.userData.uvBoost);
        }
        mat.color.copy(base);
      }
      if (prevMap !== mat.map) {
        mat.needsUpdate = true;
      }
    });
  }

  function drawYunusPortraitAvatar(canvas, overrideImg) {
    if (!canvas) return;
    const img = overrideImg || atlasStore.yunus.img;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!img) {
      // Yüklenene kadar şık baş harf portresi
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0ea5e9');
      g.addColorStop(1, '#10b981');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#04121f';
      ctx.font = `800 ${Math.round(w * 0.44)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('YH', w / 2, h / 2 + 1);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // NanoBanana karakter UV sheet'in sol-üst çeyreğinde yüz portresine temiz yakın kadraj
    const sx = img.width * 0.055;
    const sy = img.height * 0.025;
    const sw = img.width * 0.39;
    const sh = img.height * 0.39;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();
  }

  function drawUVAtlasInspector(canvas, atlasKey, showIslands) {
    if (!canvas) return;
    const meta = ATLAS_META[atlasKey];
    const store = atlasStore[atlasKey];
    if (!meta || !store) return;
    const ctx = canvas.getContext('2d');
    const S = canvas.width;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#0b121e';
    ctx.fillRect(0, 0, S, S);

    if (store.img) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(store.img, 0, 0, S, S);
    }

    if (!showIslands) return;
    const half = S / 2;
    ctx.lineWidth = 2;
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';

    meta.quads.forEach((q) => {
      const x = q.col * half;
      const y = q.row * half;
      ctx.strokeStyle = q.color;
      ctx.strokeRect(x + 2, y + 2, half - 4, half - 4);
      const tw = ctx.measureText(q.label).width + 12;
      ctx.fillStyle = 'rgba(7, 12, 20, 0.82)';
      ctx.fillRect(x + 6, y + 6, tw, 18);
      ctx.fillStyle = q.color;
      ctx.fillText(q.label, x + 12, y + 19);
    });
  }

  return {
    ATLAS_META,
    TINTS,
    atlasStore,
    USE_FILE_BUNDLE,
    isImageWebGLSafe,
    resolveTextureSrc,
    ensureFileTextures,
    setAssetLoadListener,
    preloadAtlases,
    applyCustomUVImage,
    loadBlenderGLB,
    applyUVParamsToObject,
    drawYunusPortraitAvatar,
    drawUVAtlasInspector
  };
})();
