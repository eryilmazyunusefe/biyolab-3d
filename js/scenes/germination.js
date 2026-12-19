/* BiyoLab 3D — Deney 1: Tohum Çimlenmesi ve Çevresel Faktörler */
window.BiyoScenes = window.BiyoScenes || {};

window.BiyoScenes.createGerminationScene = function (engine) {
  const Data = window.BiyoData;
  const Eng = window.BiyoEngine;

  const root = new THREE.Group();
  const pickables = [];

  // Tepsi altlığı (y = 0 üzerinde)
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.10, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 })
  );
  tray.position.set(0, 0.05, 0);
  tray.receiveShadow = true;
  tray.castShadow = true;
  tray.userData.isTray = true;
  root.add(tray);

  const trayTop = 0.10;

  // Üst LED Büyüme Işığı Köprüsü
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a3648, roughness: 0.35, metalness: 0.72 });
  [-4.45, 4.45].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 3.6, 16), frameMat);
    post.position.set(x, trayTop + 1.8, -1.35);
    post.castShadow = true;
    root.add(post);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.7), frameMat);
    foot.position.set(x, trayTop + 0.06, -1.35);
    root.add(foot);
  });

  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 0.65), frameMat);
  crossbar.position.set(0, trayTop + 3.55, -0.4);
  crossbar.castShadow = true;
  root.add(crossbar);

  // Destek kolları (arka direk -> öne ışık barı)
  [-4.45, 4.45].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.15), frameMat);
    arm.position.set(x, trayTop + 3.55, -0.92);
    root.add(arm);
  });

  const paperTex = Eng.createPaperTexture();
  const glassMat = Eng.createGlassMaterial({ opacity: 0.22, doubleSide: true });
  const rimMat = Eng.createGlassRimMaterial(0xdbeafe);

  const dishX = [-2.85, 0, 2.85];
  const dishIds = ['dishA', 'dishB', 'dishC'];
  const seedOffsets = [
    [-0.55, -0.42, 0.35],
    [0.52, -0.38, -0.45],
    [0.02, 0.05, 0.1],
    [-0.52, 0.50, -0.6],
    [0.48, 0.46, 0.7]
  ];

  const dishes = [];

  for (let i = 0; i < 3; i++) {
    const group = new THREE.Group();
    group.position.set(dishX[i], trayTop, 0);
    group.userData = { pickId: dishIds[i], index: i };
    root.add(group);
    pickables.push(group);

    // Seçim vurgu halkası
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: i === 2 ? 0.55 : 0.12
    });
    const highlightRing = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.28, 48), ringMat);
    highlightRing.rotation.x = -Math.PI / 2;
    highlightRing.position.y = 0.008;
    highlightRing.userData.isGroundDecal = true;
    group.add(highlightRing);

    // Cam petri alt tabanı
    const bottomDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.04, 48), glassMat);
    bottomDisc.position.y = 0.02;
    bottomDisc.userData.isGroundDecal = true;
    group.add(bottomDisc);

    // Islak filtre kağıdı
    const paperMat = new THREE.MeshStandardMaterial({
      map: paperTex,
      color: 0xf1f5f9,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.22
    });
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.032, 40), paperMat);
    paper.position.y = 0.042;
    paper.receiveShadow = true;
    group.add(paper);

    // Cam petri yan duvarı (transmission yok!)
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.34, 48, 1, true), glassMat);
    wall.position.y = 0.17;
    group.add(wall);

    // Cam ağız kenarı (rim lip)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.022, 10, 48), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.34;
    group.add(rim);

    // Tuz kristalleri grubu (tuzlu suda görünür)
    const saltGroup = new THREE.Group();
    const saltMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 });
    for (let s = 0; s < 38; s++) {
      const ang = (s * 2.399) % (Math.PI * 2);
      const rad = 0.18 + ((s * 0.618) % 0.80);
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.024 + (s % 3) * 0.008, 0), saltMat);
      crys.position.set(Math.cos(ang) * rad, 0.072, Math.sin(ang) * rad);
      crys.rotation.set(s * 0.5, s * 0.9, 0);
      saltGroup.add(crys);
    }
    group.add(saltGroup);

    // Fasulye tohumları + kök/filiz tutucu
    const seedsHolder = [];
    const beanMat = new THREE.MeshStandardMaterial({
      color: 0xb84a32,
      roughness: 0.45,
      metalness: 0.02,
      emissive: 0x1e0905,
      emissiveIntensity: 0.18,
      envMapIntensity: 0.22
    });
    const hilumMat = new THREE.MeshStandardMaterial({ color: 0xf1dcc5, roughness: 0.7, envMapIntensity: 0.22 });

    for (let s = 0; s < 5; s++) {
      const [sx, sz, rotY] = seedOffsets[s];
      const seedGroup = new THREE.Group();
      seedGroup.position.set(sx, 0.105, sz);
      seedGroup.rotation.y = rotY;
      group.add(seedGroup);

      // Fasulye gövdesi (hafif yassı oval)
      const bean = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 14), beanMat);
      bean.scale.set(1.38, 0.68, 0.92);
      bean.castShadow = true;
      bean.receiveShadow = false;
      bean.userData.uvAtlas = 'botanical';
      bean.userData.uvQuad = [0, 0];
      bean.userData.uvBoost = 1.55;
      seedGroup.add(bean);

      // Tohum göbeği (hilum)
      const hilum = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), hilumMat);
      hilum.scale.set(1.4, 0.5, 0.7);
      hilum.position.set(0.02, 0.015, 0.092);
      seedGroup.add(hilum);

      // Dinamik kök & sürgün grubu
      const sproutGroup = new THREE.Group();
      seedGroup.add(sproutGroup);

      seedsHolder.push({ seedGroup, sproutGroup, bean });
    }

    // Üst LED ışık şeridi ve Spot/Point ışık
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.5,
      roughness: 0.2
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.28), stripMat);
    strip.position.set(dishX[i], trayTop + 3.44, -0.4);
    root.add(strip);

    const lampLight = new THREE.PointLight(0xffffff, 1.0, 6.2, 1.8);
    lampLight.position.set(dishX[i], trayTop + 2.95, 0.0);
    root.add(lampLight);

    // Ön isim plakası
    const plateMat = new THREE.MeshBasicMaterial({ map: null, toneMapped: false });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.54), plateMat);
    plate.rotation.x = -0.58;
    plate.position.set(0, 0.20, 1.52);
    group.add(plate);

    dishes.push({
      id: dishIds[i],
      group,
      ringMat,
      paperMat,
      saltGroup,
      seedsHolder,
      stripMat,
      lampLight,
      plateMat,
      x: dishX[i]
    });
  }

  let latestConfigs = [];
  let latestMetrics = [];

  function rebuildSprout(sproutGroup, seedState, idx) {
    // Eski kök/filiz geometrilerini temizle
    while (sproutGroup.children.length > 0) {
      const ch = sproutGroup.children[0];
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) {
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
        else ch.material.dispose();
      }
      sproutGroup.remove(ch);
    }

    if (!seedState.germinated || seedState.rootScale <= 0.02) return;

    const rLen = Math.min(0.88, 0.14 + seedState.rootScale * 0.72);
    const wave = (idx % 2 === 0 ? 1 : -1) * 0.14;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, -0.01, 0.07),
      new THREE.Vector3(0.12 + rLen * 0.35, -0.035, 0.12 + wave * 0.4),
      new THREE.Vector3(0.08 + rLen * 0.72, -0.038, 0.16 - wave * 0.6),
      new THREE.Vector3(0.06 + rLen * 1.0, -0.032, 0.20 + wave * 0.5)
    ]);
    const rootMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.65, envMapIntensity: 0.22 });
    const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 14, 0.022, 8, false), rootMat);
    rootMesh.castShadow = true;
    sproutGroup.add(rootMesh);

    // İnce yan kökçükler
    if (seedState.rootScale > 0.35) {
      for (let b = 0; b < 2; b++) {
        const t = 0.38 + b * 0.3;
        const p = rootCurve.getPoint(t);
        const dir = b === 0 ? 1 : -1;
        const sideCurve = new THREE.CatmullRomCurve3([
          p,
          new THREE.Vector3(p.x + 0.08, p.y, p.z + dir * 0.10 * seedState.rootScale)
        ]);
        const sideMesh = new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 6, 0.011, 6, false), rootMat);
        sproutGroup.add(sideMesh);
      }
    }

    // Sürgün / gövde ve yapraklar
    if (seedState.shootScale > 0.06) {
      const sH = 0.12 + seedState.shootScale * 1.15;
      const shootCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.02, -0.04),
        new THREE.Vector3(-0.14, 0.06 + sH * 0.45, -0.02),
        new THREE.Vector3(-0.08 + wave * 0.25, 0.08 + sH * 0.85, 0.03),
        new THREE.Vector3(-0.05 + wave * 0.35, 0.09 + sH, 0.05)
      ]);
      // Etiyolasyon: karanlıkta sarımsı-soluk gövde ve küçük yaprak
      const colStem = new THREE.Color(0x86efac).lerp(new THREE.Color(0x4ade80), seedState.chlorophyll);
      if (seedState.chlorophyll < 0.35) colStem.setHex(0xefe082);
      const stemMat = new THREE.MeshStandardMaterial({
        color: colStem,
        roughness: 0.55,
        emissive: 0x0c3018,
        emissiveIntensity: 0.18,
        envMapIntensity: 0.22
      });
      const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(shootCurve, 14, 0.025, 8, false), stemMat);
      stemMesh.castShadow = true;
      sproutGroup.add(stemMesh);

      if (seedState.shootScale > 0.25) {
        const tip = shootCurve.getPoint(1);
        const leafSize = Math.min(0.24, 0.08 + seedState.shootScale * 0.16) * (seedState.chlorophyll < 0.3 ? 0.65 : 1.0);
        const leafColor = seedState.chlorophyll < 0.3 ? 0xe6d46c : new THREE.Color(0x6ee787).lerp(new THREE.Color(0x22c55e), seedState.chlorophyll * 0.7);
        const leafMat = new THREE.MeshStandardMaterial({
          color: leafColor,
          roughness: 0.46,
          emissive: 0x0a2c15,
          emissiveIntensity: 0.18,
          envMapIntensity: 0.22,
          side: THREE.DoubleSide
        });

        [-1, 1].forEach((side) => {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(leafSize, 10, 8), leafMat);
          leaf.scale.set(1.25, 0.20, 0.62);
          leaf.position.set(tip.x + side * leafSize * 0.82, tip.y + 0.02, tip.z);
          leaf.rotation.z = side * -0.45;
          leaf.rotation.y = side * 0.35;
          leaf.castShadow = true;
          sproutGroup.add(leaf);
        });
      }
    }
  }

  function updateState(state) {
    const configs = Data.getGerminationDishConfigs(state);
    latestConfigs = configs;
    latestMetrics = configs.map((cfg) => Data.computeGerminationMetrics(state.day, cfg.salinity, cfg.ph, cfg.light));

    const labelItems = [];
    for (let i = 0; i < 3; i++) {
      const cfg = configs[i];
      const met = latestMetrics[i];
      const d = dishes[i];

      d.ringMat.opacity = state.selectedDish === cfg.id ? 0.72 : 0.15;
      d.ringMat.color.set(cfg.accent || '#38bdf8');

      // Işık şeridi ve ampul
      const lp = met.light;
      d.stripMat.color.setHex(lp.stripColor);
      d.stripMat.emissive.setHex(lp.threeColor);
      d.stripMat.emissiveIntensity = cfg.light === 'karanlik' ? 0.08 : 1.75;
      d.lampLight.color.setHex(lp.threeColor);
      d.lampLight.intensity = cfg.light === 'karanlik' ? 0.12 : 0.85;

      // Kağıt rengi (pH göstergesi hafif tonu)
      if (state.factor === 'ph') {
        const phCol = cfg.ph < 5.5 ? 0xfce7e3 : cfg.ph > 7.8 ? 0xe1f0fa : 0xf1f5f9;
        d.paperMat.color.setHex(phCol);
      } else {
        d.paperMat.color.setHex(0xf1f5f9);
      }

      // Tuz kristalleri görünürlüğü
      const crystalRatio = Math.min(1, cfg.salinity / 3.0);
      d.saltGroup.visible = cfg.salinity > 0.15;
      d.saltGroup.children.forEach((crys, ci) => {
        crys.visible = ci < Math.round(crystalRatio * d.saltGroup.children.length);
      });

      // Tohum kök & filiz güncelle
      d.seedsHolder.forEach((sh, sIdx) => {
        rebuildSprout(sh.sproutGroup, met.seeds[sIdx], sIdx);
      });

      // İsim plakası dokusu güncelle
      if (d.plateMat.map) d.plateMat.map.dispose();
      d.plateMat.map = Eng.createTextPlateTexture(cfg.label.replace('Kap ', ''), cfg.sub, cfg.accent);
      d.plateMat.needsUpdate = true;

      labelItems.push({
        id: cfg.id,
        pos: [d.x, 1.55, -0.1],
        title: `${cfg.label}: %${met.germinationPct}`,
        subtitle: `Kök ${met.rootLengthMm} mm • ${cfg.sub}`,
        accent: cfg.accent,
        active: state.selectedDish === cfg.id
      });
    }

    engine.setLabels(labelItems);
    return { configs, metrics: latestMetrics };
  }

  function update(dt, elapsed) {
    // Filizlere çok hafif canlılık salınımı
    dishes.forEach((d, di) => {
      d.seedsHolder.forEach((sh, si) => {
        sh.sproutGroup.rotation.z = Math.sin(elapsed * 1.4 + di + si * 0.9) * 0.018;
      });
    });
  }

  function dispose() {
    dishes.forEach((d) => {
      if (d.plateMat.map) d.plateMat.map.dispose();
    });
  }

  return { root, pickables, updateState, update, dispose };
};
