/* BiyoLab 3D — Deney 3: Besin Testleri ve Katalaz Enzim Aktivitesi */
window.BiyoScenes = window.BiyoScenes || {};

window.BiyoScenes.createFoodEnzymeScene = function (engine) {
  const Data = window.BiyoData;
  const Eng = window.BiyoEngine;

  const root = new THREE.Group();
  const foodGroup = new THREE.Group();
  const enzymeGroup = new THREE.Group();
  root.add(foodGroup);
  root.add(enzymeGroup);

  const glassMat = Eng.createGlassMaterial({ opacity: 0.22, doubleSide: true });
  const rimMat = Eng.createGlassRimMaterial(0xe0f2fe);

  /* ---------------- ALT MOD A: BESİN TESTLERİ (Nişasta / C Vitamini) ---------------- */
  const rackMetal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.30, metalness: 0.80 });
  const rackWood = new THREE.MeshStandardMaterial({ color: 0x7a4f30, roughness: 0.65, metalness: 0.08, envMapIntensity: 0.22 });

  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 1.35), rackWood);
  rackBase.position.set(0, 0.09, -0.35);
  rackBase.receiveShadow = true;
  rackBase.castShadow = true;
  rackBase.userData.uvAtlas = 'equipment';
  rackBase.userData.uvQuad = [0, 0];
  rackBase.userData.uvBoost = 1.45;
  foodGroup.add(rackBase);

  [-3.45, 3.45].forEach((x) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 1.15), rackMetal);
    side.position.set(x, 1.06, -0.35);
    side.castShadow = true;
    foodGroup.add(side);
  });

  const midBar = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.08, 0.85), rackMetal);
  midBar.position.set(0, 1.15, -0.35);
  foodGroup.add(midBar);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.08, 0.85), rackMetal);
  topBar.position.set(0, 1.95, -0.35);
  foodGroup.add(topBar);

  const tubeX = [-2.6, -1.3, 0, 1.3, 2.6];
  const tubes = [];

  function buildFoodIcon(id) {
    const g = new THREE.Group();
    if (id === 'limon') {
      const rind = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.10, 20),
        new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.55 })
      );
      const flesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.27, 0.11, 20),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.35 })
      );
      g.add(rind, flesh);
    } else if (id === 'biber') {
      const pepper = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.075, 10, 20),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 })
      );
      pepper.rotation.x = Math.PI / 2;
      g.add(pepper);
    } else if (id === 'patates') {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.30, 0.33, 0.14, 18),
        new THREE.MeshStandardMaterial({ color: 0xf3e5ab, roughness: 0.82 })
      );
      pot.scale.set(1.18, 1, 0.88);
      const skin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.34, 0.12, 18),
        new THREE.MeshStandardMaterial({ color: 0xb08b57, roughness: 0.9 })
      );
      skin.scale.set(1.18, 1, 0.88);
      skin.position.y = -0.02;
      g.add(skin, pot);
    } else if (id === 'muz') {
      const ban = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: 0xfff3b0, roughness: 0.65 })
      );
      const peel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.10, 16),
        new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 })
      );
      peel.position.y = -0.02;
      g.add(peel, ban);
    } else {
      // Elma dilimi
      const apple = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 14, 12, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.55, side: THREE.DoubleSide })
      );
      apple.rotation.x = Math.PI / 2;
      const skin = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 14, 12, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 })
      );
      skin.rotation.x = Math.PI / 2;
      skin.position.y = -0.015;
      g.add(skin, apple);
    }
    return g;
  }

  Data.FOOD_SAMPLES.forEach((sample, i) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tubeX[i], 0, -0.35);
    tGroup.userData = { pickId: `food_${sample.id}`, sampleId: sample.id };
    foodGroup.add(tGroup);

    // Cam deney tüpü
    const tubeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.35, 24, 1, true), glassMat);
    tubeBody.position.y = 1.48;
    tGroup.add(tubeBody);

    const tubeBottom = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glassMat);
    tubeBottom.position.y = 0.31;
    tGroup.add(tubeBottom);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 24), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 2.65;
    tGroup.add(rim);

    // Sıvı
    const liqMat = new THREE.MeshPhysicalMaterial({
      color: sample.liquidBaseHex,
      transparent: true,
      opacity: 0.86,
      roughness: 0.1,
      clearcoat: 0.30,
      envMapIntensity: 0.35
    });
    const liqCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1.38, 24), liqMat);
    liqCyl.position.y = 1.01;
    tGroup.add(liqCyl);

    const liqCap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), liqMat);
    liqCap.position.y = 0.32;
    tGroup.add(liqCap);

    // Önünde saat camı + 3D meyve/sebze parçası
    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.36, 0.08, 24),
      Eng.createGlassMaterial({ opacity: 0.32, doubleSide: true })
    );
    dish.position.set(0, 0.04, 1.32);
    tGroup.add(dish);

    const icon = buildFoodIcon(sample.id);
    icon.position.set(0, 0.13, 1.32);
    tGroup.add(icon);

    const plateMat = new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: Eng.createTextPlateTexture(sample.name, 'Test bekleniyor', '#94a3b8')
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.34), plateMat);
    plate.rotation.x = -0.62;
    plate.position.set(0, 0.13, 1.98);
    tGroup.add(plate);

    tubes.push({
      sample,
      group: tGroup,
      liqMat,
      plateMat,
      currentColor: new THREE.Color(sample.liquidBaseHex),
      targetColor: new THREE.Color(sample.liquidBaseHex),
      tested: false,
      x: tubeX[i]
    });
  });

  // Hareketli cam damlalık (pipet)
  const dropper = new THREE.Group();
  const pipGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.025, 0.95, 16), Eng.createGlassRimMaterial(0xf1f5f9));
  pipGlass.position.y = 0.45;
  const pipBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
  );
  pipBulb.scale.set(0.95, 1.35, 0.95);
  pipBulb.position.y = 0.98;
  dropper.add(pipGlass, pipBulb);
  dropper.position.set(-2.6, 3.35, -0.35);
  dropper.rotation.z = -0.22;
  foodGroup.add(dropper);

  // Düşen damla küresi
  const dropletMat = new THREE.MeshPhysicalMaterial({ color: 0x92400e, transparent: true, opacity: 0.92, roughness: 0.05 });
  const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), dropletMat);
  droplet.scale.set(0.85, 1.3, 0.85);
  droplet.visible = false;
  foodGroup.add(droplet);

  let dropAnim = null; // { queue: [idx], activeIdx, phase, targetX, testType }

  function targetHexForSample(sample, testType) {
    if (testType === 'starch') {
      if (sample.starchLevel === 'very_high') return 0x2e236c; // koyu lacivert-mor
      if (sample.starchLevel === 'high') return 0x4338ca;
      if (sample.starchLevel === 'low') return 0x7c5368;
      return 0xd97706; // negatif: iyot amber kalır
    } else {
      // C vitamini (DCPIP koyu mavi -> C vit varsa renksizleşir)
      if (sample.vitCLevel === 'highest') return 0xf8fafc;
      if (sample.vitCLevel === 'very_high') return 0xe0f2fe;
      if (sample.vitCLevel === 'low') return 0x60a5fa;
      return 0x1d4ed8; // koyu mavi kalır
    }
  }

  function statusSubForSample(sample, testType) {
    if (testType === 'starch') {
      if (sample.starchLevel === 'very_high') return 'Çok Yoğun (+)';
      if (sample.starchLevel === 'high') return 'Yoğun (+)';
      if (sample.starchLevel === 'low') return 'Az Miktar';
      return 'Negatif (−)';
    } else {
      if (sample.vitCLevel === 'highest') return `${sample.vitC} mg (Çok+)`;
      if (sample.vitCLevel === 'very_high') return `${sample.vitC} mg (+)`;
      if (sample.vitCLevel === 'low') return `${sample.vitC} mg (Az)`;
      return `${sample.vitC} mg (Düşük)`;
    }
  }

  function applyTestImmediate(testType, sampleId) {
    tubes.forEach((t) => {
      if (!sampleId || t.sample.id === sampleId) {
        t.tested = true;
        t.targetColor.setHex(targetHexForSample(t.sample, testType));
        const colAccent = testType === 'starch'
          ? (t.sample.starch >= 50 ? '#818cf8' : '#fbbf24')
          : (t.sample.vitC >= 50 ? '#34d399' : '#60a5fa');
        if (t.plateMat.map) t.plateMat.map.dispose();
        t.plateMat.map = Eng.createTextPlateTexture(t.sample.name, statusSubForSample(t.sample, testType), colAccent);
        t.plateMat.needsUpdate = true;
      }
    });
  }

  function triggerDropperAnimation(indices, testType) {
    if (!indices.length) return;
    dropletMat.color.setHex(testType === 'starch' ? 0xb45309 : 0x1d4ed8);
    dropAnim = {
      queue: [...indices],
      activeIdx: indices[0],
      timer: 0,
      testType,
      dropped: false
    };
  }

  function resetTubes() {
    dropAnim = null;
    droplet.visible = false;
    tubes.forEach((t) => {
      t.tested = false;
      t.targetColor.setHex(t.sample.liquidBaseHex);
      if (t.plateMat.map) t.plateMat.map.dispose();
      t.plateMat.map = Eng.createTextPlateTexture(t.sample.name, 'Test bekleniyor', '#94a3b8');
      t.plateMat.needsUpdate = true;
    });
  }

  /* ---------------- ALT MOD B: KATALAZ ENZİM AKTİVİTESİ ---------------- */
  const bathBase = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.22, 2.55),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 })
  );
  bathBase.position.set(0, 0.11, 0);
  bathBase.userData.isTray = true;
  enzymeGroup.add(bathBase);

  // Şeffaf su banyosu duvarı (çapraz çift-alfa kesişimini önlemek için tek yüzlü hafif cam)
  const bathGlassMat = Eng.createGlassMaterial({ opacity: 0.14, doubleSide: false });
  const bathWall = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1.55, 2.35), bathGlassMat);
  bathWall.position.set(0, 0.99, 0);
  enzymeGroup.add(bathWall);

  // Su banyosu suyu
  const bathWater = new THREE.Mesh(
    new THREE.BoxGeometry(9.26, 1.24, 2.2),
    new THREE.MeshPhysicalMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.15, roughness: 0.06, depthWrite: false, side: THREE.FrontSide })
  );
  bathWater.position.set(0, 0.84, 0);
  enzymeGroup.add(bathWater);

  // 5 sabit sıcaklık silindiri + 1 interaktif (6. sağda)
  const cylConfigs = [
    ...Data.ENZYME_FIXED_TEMPS,
    { temp: 37, label: 'Özel', isCustom: true }
  ];
  const cylX = [-3.8, -2.35, -0.9, 0.55, 2.0, 3.65];
  const cylinders = [];
  const enzGradTex = Eng.createGraduationTexture(20, 'mL', 8);

  cylConfigs.forEach((cfg, i) => {
    const g = new THREE.Group();
    g.position.set(cylX[i], 0.22, 0);
    enzymeGroup.add(g);

    // Özel silindir tabanında sıcaklık LED halkası
    const ringMat = new THREE.MeshStandardMaterial({
      color: cfg.isCustom ? 0xfbbf24 : (cfg.temp < 15 ? 0x38bdf8 : cfg.temp > 50 ? 0xf97316 : 0x34d399),
      emissive: cfg.isCustom ? 0xf59e0b : (cfg.temp < 15 ? 0x0284c7 : cfg.temp > 50 ? 0xea580c : 0x10b981),
      emissiveIntensity: cfg.isCustom ? 1.4 : 0.65
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);

    // Dereceli cam silindir
    const cylWall = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 3.35, 28, 1, true), glassMat);
    cylWall.position.y = 1.68;
    g.add(cylWall);

    const cylScale = new THREE.Mesh(
      new THREE.CylinderGeometry(0.385, 0.385, 2.8, 24, 1, true, -0.8, 1.6),
      new THREE.MeshBasicMaterial({ map: enzGradTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    cylScale.position.y = 1.68;
    g.add(cylScale);

    const cylRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.026, 8, 28), rimMat);
    cylRim.rotation.x = Math.PI / 2;
    cylRim.position.y = 3.35;
    g.add(cylRim);

    // H2O2 + patates/karaciğer özütü sıvısı
    const baseLiq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.92, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xe6e0c8, transparent: true, opacity: 0.74, roughness: 0.15, envMapIntensity: 0.35 })
    );
    baseLiq.position.y = 0.48;
    g.add(baseLiq);

    // Yükselen beyaz O2 köpük sütunu
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02 });
    const foamCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.335, 1.0, 22), foamMat);
    foamCyl.position.y = 0.94;
    foamCyl.scale.y = 0.02;
    g.add(foamCyl);

    // Yükselen O2 kabarcıkları
    const bubbles = [];
    const bubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.35, roughness: 0.1 });
    for (let b = 0; b < 14; b++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.032 + (b % 3) * 0.015, 8, 8), bubMat);
      const a = (b * 2.1) % (Math.PI * 2);
      sp.position.set(Math.cos(a) * 0.21, 0.5 + (b / 14) * 1.4, Math.sin(a) * 0.21);
      sp.userData = { speed: 0.4 + (b % 4) * 0.22 };
      g.add(sp);
      bubbles.push(sp);
    }

    const plateMat = new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: Eng.createTextPlateTexture(cfg.isCustom ? 'Özel: 37°C' : cfg.label, 'Katalaz', cfg.isCustom ? '#fbbf24' : '#38bdf8')
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.36), plateMat);
    plate.rotation.x = -0.5;
    plate.position.set(0, 0.18, 1.42);
    g.add(plate);

    cylinders.push({
      cfg,
      x: cylX[i],
      foamCyl,
      bubbles,
      ringMat,
      plateMat,
      targetFoamH: 0.1,
      currentFoamH: 0.05,
      activity: 0
    });
  });

  // Buz küpleri (soğuk sol tarafta dekoratif)
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.72, roughness: 0.08 });
  for (let ic = 0; ic < 5; ic++) {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.24), iceMat);
    cube.position.set(-4.35 + ic * 0.32, 1.38, (ic % 2 === 0 ? 0.65 : -0.68));
    cube.rotation.set(ic * 0.4, ic * 0.7, 0.2);
    enzymeGroup.add(cube);
  }

  let currentSubMode = 'food';
  let reactionElapsed = 1.0;
  let reactionRunning = true;

  function updateState(state) {
    currentSubMode = state.subMode || 'food';
    foodGroup.visible = currentSubMode === 'food';
    enzymeGroup.visible = currentSubMode === 'enzyme';

    if (currentSubMode === 'food') {
      engine.setPickables(tubes.map((t) => t.group));
      if (state.testedFoodIds && state.testedFoodIds.size > 0) {
        tubes.forEach((t) => {
          if (state.testedFoodIds.has(t.sample.id)) {
            t.tested = true;
            t.targetColor.setHex(targetHexForSample(t.sample, state.testType));
            const colAccent = state.testType === 'starch'
              ? (t.sample.starch >= 50 ? '#818cf8' : '#fbbf24')
              : (t.sample.vitC >= 50 ? '#34d399' : '#60a5fa');
            if (t.plateMat.map) t.plateMat.map.dispose();
            t.plateMat.map = Eng.createTextPlateTexture(t.sample.name, statusSubForSample(t.sample, state.testType), colAccent);
            t.plateMat.needsUpdate = true;
          } else {
            t.tested = false;
            t.targetColor.setHex(t.sample.liquidBaseHex);
            if (t.plateMat.map) t.plateMat.map.dispose();
            t.plateMat.map = Eng.createTextPlateTexture(t.sample.name, 'Test bekleniyor', '#94a3b8');
            t.plateMat.needsUpdate = true;
          }
        });
      } else {
        resetTubes();
      }

      const labels = tubes.map((t) => ({
        id: `food_${t.sample.id}`,
        pos: [t.x, 2.95, -0.35],
        title: t.sample.name,
        subtitle: t.tested ? statusSubForSample(t.sample, state.testType) : 'Tıkla ve damlat',
        accent: t.tested
          ? (state.testType === 'starch' ? (t.sample.starch >= 50 ? '#818cf8' : '#fbbf24') : (t.sample.vitC >= 50 ? '#34d399' : '#60a5fa'))
          : '#94a3b8',
        active: state.selectedFoodId === t.sample.id
      }));
      engine.setLabels(labels);
    } else {
      engine.setPickables([]);
      const customTemp = state.customTemp;
      reactionRunning = state.reactionActive !== false;

      const labels = cylinders.map((c) => {
        const temp = c.cfg.isCustom ? customTemp : c.cfg.temp;
        const act = Data.computeEnzymeActivity(temp);
        const o2 = Data.computeO2VolumeMl(temp);
        c.activity = act;
        c.targetFoamH = reactionRunning ? Math.max(0.03, (act / 100) * 2.15) : 0.03;

        if (c.cfg.isCustom) {
          const hex = temp < 15 ? 0x38bdf8 : temp > 52 ? 0xf97316 : 0xfbbf24;
          c.ringMat.color.setHex(hex);
          c.ringMat.emissive.setHex(hex);
          if (c.plateMat.map) c.plateMat.map.dispose();
          c.plateMat.map = Eng.createTextPlateTexture(`Özel: ${temp}°C`, `${o2} mL O₂ (%${act})`, temp > 65 ? '#f87171' : '#fbbf24');
          c.plateMat.needsUpdate = true;
        } else {
          if (c.plateMat.map) c.plateMat.map.dispose();
          c.plateMat.map = Eng.createTextPlateTexture(c.cfg.label, `${o2} mL O₂ (%${act})`, act > 75 ? '#34d399' : act < 15 ? '#f87171' : '#38bdf8');
          c.plateMat.needsUpdate = true;
        }

        return {
          id: c.cfg.isCustom ? 'cyl_custom' : `cyl_${temp}`,
          pos: [c.x, 3.85, 0],
          title: c.cfg.isCustom ? `Senin Ayarın: ${temp}°C` : c.cfg.label,
          subtitle: `%${act} hız • ${o2} mL O₂`,
          accent: c.cfg.isCustom ? '#fbbf24' : (act > 75 ? '#34d399' : '#38bdf8'),
          active: !!c.cfg.isCustom
        };
      });
      engine.setLabels(labels);
    }
  }

  function startReaction() {
    reactionElapsed = 0;
    reactionRunning = true;
    cylinders.forEach((c) => {
      c.currentFoamH = 0.04;
    });
  }

  function update(dt) {
    if (currentSubMode === 'food') {
      // Sıvı renk geçişleri
      tubes.forEach((t) => {
        t.currentColor.lerp(t.targetColor, Math.min(1, dt * 4.5));
        t.liqMat.color.copy(t.currentColor);
      });

      // Damlalık animasyonu
      if (dropAnim && dropAnim.queue.length > 0) {
        const idx = dropAnim.queue[0];
        const t = tubes[idx];
        const targetX = t.x;
        dropper.position.x += (targetX - dropper.position.x) * Math.min(1, dt * 8);
        dropAnim.timer += dt;

        if (dropAnim.timer > 0.25 && dropAnim.timer < 0.72) {
          droplet.visible = true;
          const p = (dropAnim.timer - 0.25) / 0.47;
          droplet.position.set(t.x, 2.85 - p * 1.45, -0.35);
          if (!dropAnim.dropped && p > 0.7) {
            dropAnim.dropped = true;
            applyTestImmediate(dropAnim.testType, t.sample.id);
          }
        } else if (dropAnim.timer >= 0.72) {
          droplet.visible = false;
          dropAnim.queue.shift();
          dropAnim.timer = 0;
          dropAnim.dropped = false;
          if (dropAnim.queue.length === 0) dropAnim = null;
        }
      }
    } else {
      reactionElapsed += dt;
      cylinders.forEach((c) => {
        c.currentFoamH += (c.targetFoamH - c.currentFoamH) * Math.min(1, dt * 2.2);
        c.foamCyl.scale.y = Math.max(0.02, c.currentFoamH);
        c.foamCyl.position.y = 0.94 + c.currentFoamH / 2;

        const showB = reactionRunning && c.activity > 6;
        c.bubbles.forEach((b, bi) => {
          b.visible = showB && bi < Math.ceil((c.activity / 100) * c.bubbles.length);
          if (b.visible) {
            b.position.y += dt * b.userData.speed * (0.4 + c.activity / 80);
            const maxY = 0.94 + c.currentFoamH;
            if (b.position.y > maxY) b.position.y = 0.45;
          }
        });
      });
    }
  }

  function dispose() {
    tubes.forEach((t) => t.plateMat.map && t.plateMat.map.dispose());
    cylinders.forEach((c) => c.plateMat.map && c.plateMat.map.dispose());
  }

  return { root, pickables: tubes.map((t) => t.group), updateState, triggerDropperAnimation, startReaction, update, dispose };
};
