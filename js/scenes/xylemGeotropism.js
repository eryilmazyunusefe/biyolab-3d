/* BiyoLab 3D — Deney 2: Bitkilerde Su Taşınımı (Ksilem) ve Geotropizma */
window.BiyoScenes = window.BiyoScenes || {};

window.BiyoScenes.createXylemGeotropismScene = function (engine) {
  const Data = window.BiyoData;
  const Eng = window.BiyoEngine;

  const root = new THREE.Group();
  const pickables = [];

  // Alt mod konteynerleri
  const xylemGroup = new THREE.Group();
  const geoGroup = new THREE.Group();
  root.add(xylemGroup);
  root.add(geoGroup);

  const glassMat = Eng.createGlassMaterial({ opacity: 0.22, doubleSide: true });
  const rimMat = Eng.createGlassRimMaterial(0xe0f2fe);
  const gradTex = Eng.createGraduationTexture(200, 'ml', 8);

  /* ---------------- ALT MOD A: KSİLEMDE SU TAŞINIMI ---------------- */
  const beakers = [];
  const xylemParticles = [];
  const beakerX = [-3.0, 0, 3.0];
  let lastDyeKey = null;

  const frontAngles = [-0.82, -0.41, 0, 0.41, 0.82];

  function createStalkChannel(parent, theta, rSurf, scaleX, scaleZ, y0, height, radius, mat, hSegs) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10, hSegs || 6), mat);
    mesh.position.set(Math.sin(theta) * rSurf * scaleX, y0 + height / 2, Math.cos(theta) * rSurf * scaleZ);
    parent.add(mesh);
    return mesh;
  }

  for (let i = 0; i < 3; i++) {
    const bGroup = new THREE.Group();
    bGroup.position.set(beakerX[i], 0, 0);
    bGroup.userData = { pickId: `beaker_${i}` };
    xylemGroup.add(bGroup);
    pickables.push(bGroup);

    // Alt kaydırmaz ped
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.0, 0.06, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 })
    );
    pad.position.y = 0.03;
    bGroup.add(pad);

    // Renkli su silindiri (depthWrite: false — daldırılmış sap ve boyalı ksilem boruları su içinde net görünür)
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d8cf8,
      transparent: true,
      opacity: 0.58,
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 0.30,
      envMapIntensity: 0.35,
      depthWrite: false
    });
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.78, 1.32, 36), liquidMat);
    liquid.position.y = 0.74;
    liquid.renderOrder = 1;
    bGroup.add(liquid);

    // Cam beher duvarı (transmission yok)
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.84, 2.05, 36, 1, true), glassMat);
    wall.position.y = 1.09;
    wall.renderOrder = 2;
    bGroup.add(wall);

    // Derece çizgileri
    const scaleCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.865, 0.845, 1.8, 28, 1, true, -0.7, 1.4),
      new THREE.MeshBasicMaterial({ map: gradTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    scaleCyl.position.y = 1.02;
    scaleCyl.renderOrder = 3;
    bGroup.add(scaleCyl);

    // Beher ağız halkası
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.03, 10, 36), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 2.11;
    bGroup.add(rim);

    const item = {
      id: `beaker_${i}`,
      bGroup,
      liquidMat,
      x: beakerX[i],
      stalkGroup: null,
      cutStalkGroup: null,
      bundles: [],
      cutBundles: [],
      levelRing: null,
      leafMats: [],
      leafVeinMats: [],
      crossSectionDots: [],
      petals: [],
      petalTipMats: [],
      stemBundles: [],
      particles: [],
      plateMat: null
    };

    if (i === 0) {
      // KONTROL (Saf Su): doğal yeşil kereviz sapı, boyasız damar izleri ve SIFIR partikül
      const stalkGroup = new THREE.Group();
      bGroup.add(stalkGroup);
      item.stalkGroup = stalkGroup;

      const stalkH = 3.25;
      const sx = 1.18;
      const sz = 0.78;
      const stalkMat = new THREE.MeshStandardMaterial({
        color: 0x6ee060,
        roughness: 0.55,
        emissive: 0x0c2c12,
        emissiveIntensity: 0.14,
        envMapIntensity: 0.22
      });
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.170, 0.182, stalkH, 20, 10), stalkMat);
      stalk.scale.set(sx, 1, sz);
      stalk.position.set(0, 0.08 + stalkH / 2, 0);
      stalk.castShadow = true;
      stalk.userData.uvAtlas = 'botanical';
      stalk.userData.uvQuad = [1, 0];
      stalk.userData.uvBoost = 1.35;
      stalkGroup.add(stalk);

      // Boyasız taze yeşil yüzey damar şeritleri (kontrol referansı — sapın önünde net ayrık)
      const unstainedMat = new THREE.MeshStandardMaterial({
        color: 0x9be588,
        roughness: 0.62,
        envMapIntensity: 0.22
      });
      frontAngles.forEach((theta) => {
        createStalkChannel(stalkGroup, theta, 0.200, sx, sz, 0.14, stalkH - 0.16, 0.018, unstainedMat, 6);
      });

      // Doğal yeşil yapraklar
      const leafMat = new THREE.MeshStandardMaterial({
        color: 0x34d366,
        roughness: 0.5,
        emissive: 0x0a2c15,
        emissiveIntensity: 0.14,
        envMapIntensity: 0.22,
        side: THREE.DoubleSide
      });
      const leafGroup = new THREE.Group();
      leafGroup.position.set(0, 0.08 + stalkH, 0);
      for (let lf = 0; lf < 5; lf++) {
        const lAng = (lf / 5) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), leafMat);
        leaf.scale.set(1.25, 0.22, 0.72);
        leaf.position.set(Math.cos(lAng) * 0.28, 0.2 + (lf % 2) * 0.16, Math.sin(lAng) * 0.22);
        leaf.rotation.set(0.3, -lAng, 0.45);
        leaf.castShadow = true;
        leafGroup.add(leaf);
      }
      stalkGroup.add(leafGroup);
    } else if (i === 1) {
      // KSİLEM DENEYİ (Boyalı Su): Ana yapraklı sap + kameraya eğik enine kesit sapı
      const stalkGroup = new THREE.Group();
      stalkGroup.position.set(-0.22, 0, -0.06);
      bGroup.add(stalkGroup);
      item.stalkGroup = stalkGroup;

      const stalkH = 3.45;
      const maxH = stalkH - 0.18;
      const baseY = 0.14;
      const sx = 1.18;
      const sz = 0.78;
      const stalkMat = new THREE.MeshStandardMaterial({
        color: 0x5ed450,
        roughness: 0.55,
        emissive: 0x0c2c12,
        emissiveIntensity: 0.14,
        envMapIntensity: 0.22
      });
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.170, 0.184, stalkH, 20, 10), stalkMat);
      stalk.scale.set(sx, 1, sz);
      stalk.position.set(0, 0.08 + stalkH / 2, 0);
      stalk.castShadow = true;
      stalk.userData.uvAtlas = 'botanical';
      stalk.userData.uvQuad = [1, 0];
      stalk.userData.uvBoost = 1.35;
      stalkGroup.add(stalk);

      // 5 adet yüzeyden çıkıntılı, ÇAKIŞMAYAN ksilem damar kanalı (alt: boyalı sütun, üst: boyasız kılavuz)
      const guideMat = new THREE.MeshStandardMaterial({
        color: 0xcbeec0,
        roughness: 0.6,
        envMapIntensity: 0.22
      });
      frontAngles.forEach((theta) => {
        const bMat = new THREE.MeshStandardMaterial({
          color: 0x1d8cf8,
          emissive: 0x1d8cf8,
          emissiveIntensity: 0.72,
          roughness: 0.30,
          envMapIntensity: 0.25
        });
        const bundle = createStalkChannel(stalkGroup, theta, 0.204, sx, sz, baseY, 1.0, 0.025, bMat, 4);
        const guideMesh = createStalkChannel(stalkGroup, theta, 0.204, sx, sz, baseY, 1.0, 0.020, guideMat, 4);
        item.bundles.push({ mesh: bundle, guideMesh, mat: bMat, maxH, baseY });
      });

      // Yükselen boya sınırı halkası (menisküs / seviye göstergesi)
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x1d8cf8,
        emissive: 0x1d8cf8,
        emissiveIntensity: 0.85,
        roughness: 0.25
      });
      const levelRing = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.018, 8, 28), ringMat);
      levelRing.rotation.x = Math.PI / 2;
      levelRing.scale.set(1.18, 0.85, 1.0);
      levelRing.position.set(0, baseY + 1.5, 0);
      stalkGroup.add(levelRing);
      item.levelRing = { mesh: levelRing, mat: ringMat, maxH, baseY };

      // Kereviz yaprakları + dallanan orta/yan damar boyanma şeritleri
      const leafGroup = new THREE.Group();
      leafGroup.position.set(0, 0.08 + stalkH, 0);
      for (let lf = 0; lf < 5; lf++) {
        const lAng = (lf / 5) * Math.PI * 2;
        const leafPivot = new THREE.Group();
        leafPivot.position.set(Math.cos(lAng) * 0.28, 0.2 + (lf % 2) * 0.16, Math.sin(lAng) * 0.22);
        leafPivot.rotation.set(0.3, -lAng, 0.45);

        const lMat = new THREE.MeshStandardMaterial({
          color: 0x34d366,
          roughness: 0.48,
          emissive: 0x0a2c15,
          emissiveIntensity: 0.14,
          envMapIntensity: 0.22,
          side: THREE.DoubleSide
        });
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), lMat);
        leaf.scale.set(1.25, 0.22, 0.72);
        leaf.castShadow = true;
        leafPivot.add(leaf);
        item.leafMats.push(lMat);

        const veinMat = new THREE.MeshStandardMaterial({
          color: 0x93d977,
          roughness: 0.40,
          emissive: 0x1d8cf8,
          emissiveIntensity: 0.0,
          envMapIntensity: 0.22
        });
        const vein = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.055), veinMat);
        vein.position.set(-0.04, 0.068, 0);
        leafPivot.add(vein);
        [-1, 1].forEach((side) => {
          const branch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.040, 0.045), veinMat);
          branch.position.set(0.02, 0.068, side * 0.075);
          branch.rotation.y = side * 0.55;
          leafPivot.add(branch);
        });
        item.leafVeinMats.push(veinMat);

        leafGroup.add(leafPivot);
      }
      stalkGroup.add(leafGroup);

      // Kameraya eğik enine kesit sapı (Beaker 1 içinde sağ-ön)
      const cutStalkGroup = new THREE.Group();
      cutStalkGroup.position.set(0.28, 0, 0.14);
      cutStalkGroup.rotation.z = -0.09;
      bGroup.add(cutStalkGroup);
      item.cutStalkGroup = cutStalkGroup;

      const cutH = 2.38;
      const cutMaxH = cutH - 0.16;
      const cutSx = 1.16;
      const cutSz = 0.78;
      const cutStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.160, 0.172, cutH, 20, 10), stalkMat);
      cutStalk.scale.set(cutSx, 1, cutSz);
      cutStalk.position.set(0, 0.08 + cutH / 2, 0);
      cutStalk.castShadow = true;
      cutStalk.userData.uvAtlas = 'botanical';
      cutStalk.userData.uvQuad = [1, 0];
      cutStalk.userData.uvBoost = 1.35;
      cutStalkGroup.add(cutStalk);

      // Kesit sapı ön yüzündeki 5 çakışmayan çıkıntılı ksilem kanalı
      frontAngles.forEach((theta) => {
        const cbMat = new THREE.MeshStandardMaterial({
          color: 0x1d8cf8,
          emissive: 0x1d8cf8,
          emissiveIntensity: 0.72,
          roughness: 0.30,
          envMapIntensity: 0.25
        });
        const cb = createStalkChannel(cutStalkGroup, theta, 0.192, cutSx, cutSz, baseY, 1.0, 0.023, cbMat, 4);
        const cg = createStalkChannel(cutStalkGroup, theta, 0.192, cutSx, cutSz, baseY, 1.0, 0.018, guideMat, 4);
        item.cutBundles.push({ mesh: cb, guideMesh: cg, mat: cbMat, maxH: cutMaxH, baseY });
      });

      // Kameraya 40° eğik enine kesit yüzeyi (7 belirgin ayrı damar noktası!)
      const capGroup = new THREE.Group();
      capGroup.position.set(0, 2.44, 0.02);
      capGroup.rotation.x = 0.70;
      cutStalkGroup.add(capGroup);

      const rindDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.065, 24),
        new THREE.MeshStandardMaterial({ color: 0x4ec458, roughness: 0.5, envMapIntensity: 0.22 })
      );
      rindDisc.scale.set(1.30, 1, 0.92);
      capGroup.add(rindDisc);

      const pithDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.20, 0.075, 24),
        new THREE.MeshStandardMaterial({ color: 0xf3fce9, roughness: 0.55, envMapIntensity: 0.22 })
      );
      pithDisc.scale.set(1.28, 1, 0.90);
      pithDisc.position.y = 0.008;
      capGroup.add(pithDisc);

      // 7 belirgin ve ayrı ksilem damar demeti noktası (saf boya rengiyle — yeşille karıştırılmaz!)
      const dotAngles = [-1.20, -0.80, -0.40, 0, 0.40, 0.80, 1.20];
      dotAngles.forEach((a) => {
        const dotMat = new THREE.MeshStandardMaterial({
          color: 0xc6e6b8,
          emissive: 0x1d8cf8,
          emissiveIntensity: 0.0,
          roughness: 0.28,
          envMapIntensity: 0.22
        });
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.085, 14), dotMat);
        dot.position.set(Math.sin(a) * 0.185, 0.032, Math.cos(a) * 0.120 + 0.015);
        capGroup.add(dot);
        item.crossSectionDots.push(dotMat);
      });

      // Yukarı akan ksilem damlacıkları (Yalnızca Beaker 1 — boyalı boruların hemen dışında)
      const pMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let p = 0; p < 15; p++) {
        const theta = frontAngles[p % frontAngles.length];
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), pMat);
        const px = Math.sin(theta) * 0.236 * sx;
        const pz = Math.cos(theta) * 0.236 * sz;
        const py = 0.22 + (p / 15) * (maxH - 0.18);
        dot.position.set(px, py, pz);
        dot.userData = { speed: 0.48 + (p % 4) * 0.16, minY: 0.22, maxH };
        stalkGroup.add(dot);
        item.particles.push(dot);
        xylemParticles.push({ mesh: dot, mat: pMat, minY: 0.22, maxH, beakerIdx: i });
      }
    } else {
      // BEYAZ KARANFİL: görünür boyalı gövde damarları + kenardan belirgin boyanan taç yapraklar
      const stemPivot = new THREE.Group();
      stemPivot.position.set(0, 1.72, 0);
      stemPivot.rotation.z = -0.05;
      bGroup.add(stemPivot);

      const stemH = 3.25;
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x4ca65a, roughness: 0.55, envMapIntensity: 0.22 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, stemH, 14, 10), stemMat);
      stem.castShadow = true;
      stemPivot.add(stem);

      // Karanfil gövdesi üzerinde 3 belirgin, çakışmayan boyalı ksilem damarı
      const stemAngles = [-0.7, 0, 0.7];
      const stemMaxH = stemH - 0.18;
      const stemBaseY = -stemH / 2 + 0.08;
      stemAngles.forEach((theta) => {
        const sbMat = new THREE.MeshStandardMaterial({
          color: 0x1d8cf8,
          emissive: 0x1d8cf8,
          emissiveIntensity: 0.65,
          roughness: 0.30,
          envMapIntensity: 0.22
        });
        const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8, 4), sbMat);
        sb.position.set(Math.sin(theta) * 0.082, stemBaseY + 0.5, Math.cos(theta) * 0.082);
        stemPivot.add(sb);
        item.stemBundles.push({ mesh: sb, mat: sbMat, maxH: stemMaxH, baseY: stemBaseY });
      });

      // Karanfil gövdesinde yukarı akan 8 boyalı damlacık
      const cpMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let p = 0; p < 8; p++) {
        const theta = stemAngles[p % stemAngles.length];
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), cpMat);
        const py = stemBaseY + 0.08 + (p / 8) * (stemMaxH - 0.15);
        dot.position.set(Math.sin(theta) * 0.102, py, Math.cos(theta) * 0.102);
        dot.userData = { speed: 0.44 + (p % 3) * 0.16, minY: stemBaseY + 0.08, maxH: stemMaxH };
        stemPivot.add(dot);
        item.particles.push(dot);
        xylemParticles.push({ mesh: dot, mat: cpMat, minY: stemBaseY + 0.08, maxH: stemMaxH, beakerIdx: i });
      }

      const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 12), stemMat);
      calyx.position.set(0.08, 3.26, 0);
      calyx.rotation.x = Math.PI;
      bGroup.add(calyx);

      const flowerHead = new THREE.Group();
      flowerHead.position.set(0.08, 3.50, 0);
      bGroup.add(flowerHead);

      for (let ring = 0; ring < 3; ring++) {
        const count = ring === 0 ? 6 : ring === 1 ? 8 : 10;
        for (let p = 0; p < count; p++) {
          const ang = (p / count) * Math.PI * 2 + ring * 0.3;
          const petalSize = 0.24 - ring * 0.025;
          const rad = 0.16 + ring * 0.16;

          const pPivot = new THREE.Group();
          pPivot.position.set(Math.cos(ang) * rad, 0.16 - ring * 0.04, Math.sin(ang) * rad);
          pPivot.rotation.set(0.25 + ring * 0.22, -ang, 0.2);

          const pMat = new THREE.MeshStandardMaterial({
            color: 0xfdfeff,
            emissive: 0x1d8cf8,
            emissiveIntensity: 0.0,
            roughness: 0.42,
            envMapIntensity: 0.22,
            side: THREE.DoubleSide
          });
          const petal = new THREE.Mesh(new THREE.SphereGeometry(petalSize, 10, 8), pMat);
          petal.scale.set(1.2, 0.16, 0.78);
          petal.castShadow = true;
          pPivot.add(petal);
          item.petals.push({ mat: pMat, ring });

          // Taç yaprak dış uç şeridi (boya emiliminin ilk göründüğü canlı kenar)
          const tipMat = new THREE.MeshStandardMaterial({
            color: 0xfdfeff,
            emissive: 0x1d8cf8,
            emissiveIntensity: 0.0,
            roughness: 0.38,
            envMapIntensity: 0.22,
            side: THREE.DoubleSide
          });
          const tip = new THREE.Mesh(new THREE.SphereGeometry(petalSize * 0.62, 8, 6), tipMat);
          tip.scale.set(0.88, 0.22, 0.92);
          tip.position.set(petalSize * 0.80, 0.015, 0);
          pPivot.add(tip);
          item.petalTipMats.push(tipMat);

          flowerHead.add(pPivot);
        }
      }
    }

    const plateMat = new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: Eng.createTextPlateTexture(
        i === 0 ? 'Kontrol (Saf)' : i === 1 ? 'Odun Borusu Kesiti' : 'Beyaz Karanfil',
        i === 0 ? 'Referans sap' : i === 1 ? 'Damar demetleri' : 'Taç yaprak emilimi',
        i === 0 ? '#94a3b8' : '#38bdf8'
      )
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.50), plateMat);
    plate.rotation.x = -0.55;
    plate.position.set(0, 0.16, 1.38);
    bGroup.add(plate);
    item.plateMat = plateMat;

    beakers.push(item);
  }

  /* ---------------- ALT MOD B: GEOTROPİZMA ---------------- */
  const controlStand = new THREE.Group();
  controlStand.position.set(-2.45, 0, 0);
  controlStand.userData = { pickId: 'geo_ctrl' };
  geoGroup.add(controlStand);

  const expStand = new THREE.Group();
  expStand.position.set(2.05, 0, 0);
  expStand.userData = { pickId: 'geo_exp' };
  geoGroup.add(expStand);

  function buildRhizotronStand(parent, isTiltable) {
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.6), metal);
    base.position.y = 0.07;
    base.receiveShadow = true;
    parent.add(base);

    const pivotY = 1.95;
    [-0.95, 0.95].forEach((x) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, pivotY, 0.16), metal);
      post.position.set(x, pivotY / 2, -0.55);
      parent.add(post);
    });

    // Derece ölçer (iletki) yayı — deneysel stantta
    if (isTiltable) {
      const protArc = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.38, 36, 1, 0, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
      );
      protArc.position.set(0, pivotY, -0.56);
      parent.add(protArc);

      const gArrowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 });
      const gShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 10), gArrowMat);
      gShaft.position.set(1.68, 1.75, 0);
      parent.add(gShaft);
      const gCone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 12), gArrowMat);
      gCone.position.set(1.68, 1.05, 0);
      gCone.rotation.x = Math.PI;
      parent.add(gCone);
    }

    const pivot = new THREE.Group();
    pivot.position.set(0, pivotY, 0);
    parent.add(pivot);

    // Şeffaf rizotron kabı
    const boxFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.55, 0.65),
      Eng.createGlassMaterial({ opacity: 0.24, doubleSide: true })
    );
    pivot.add(boxFrame);

    // Alt yarısında nemli toprak kesiti
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 1.24, 0.54),
      new THREE.MeshStandardMaterial({ color: 0x7c583c, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.22 })
    );
    soil.position.set(0, -0.60, 0);
    soil.userData.uvAtlas = 'botanical';
    soil.userData.uvQuad = [0, 1];
    soil.userData.uvBoost = 2.0;
    pivot.add(soil);

    // Toprak sınırı çerçevesi
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });
    [[-0.88, 0], [0.88, 0]].forEach(([bx]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 0.7), borderMat);
      bar.position.set(bx, 0, 0);
      pivot.add(bar);
    });

    // Fide tohumu
    const seed = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x9b4d2b, roughness: 0.45, envMapIntensity: 0.22 })
    );
    seed.scale.set(1.2, 0.8, 0.9);
    pivot.add(seed);

    const plantDynamic = new THREE.Group();
    pivot.add(plantDynamic);

    const auxinGroup = new THREE.Group();
    pivot.add(auxinGroup);

    const plateMat = new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: Eng.createTextPlateTexture(
        isTiltable ? 'Deney Kabı (Eğimli)' : 'Kontrol Kabı (Dikey 0°)',
        isTiltable ? 'Kök (+) • Gövde (−)' : 'Doğal dik büyüme',
        isTiltable ? '#f59e0b' : '#34d399'
      )
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.52), plateMat);
    plate.rotation.x = -0.55;
    plate.position.set(0, 0.22, 1.15);
    parent.add(plate);

    return { pivot, plantDynamic, auxinGroup, plateMat };
  }

  const ctrlRhiz = buildRhizotronStand(controlStand, false);
  const expRhiz = buildRhizotronStand(expStand, true);

  function rebuildGeotropismPlant(target, tiltDeg, response, showAuxin) {
    while (target.plantDynamic.children.length > 0) {
      const ch = target.plantDynamic.children[0];
      ch.geometry && ch.geometry.dispose();
      ch.material && (Array.isArray(ch.material) ? ch.material.forEach((m) => m.dispose()) : ch.material.dispose());
      target.plantDynamic.remove(ch);
    }
    while (target.auxinGroup.children.length > 0) {
      const ch = target.auxinGroup.children[0];
      ch.geometry && ch.geometry.dispose();
      ch.material && ch.material.dispose();
      target.auxinGroup.remove(ch);
    }

    // Pivot container zaten tiltDeg kadar döndürülmüş; lokal eksende yerçekimi aşağı yön vektörü:
    const rad = (tiltDeg * Math.PI) / 180;
    const gravityLocal = new THREE.Vector3(-Math.sin(rad), -Math.cos(rad), 0).normalize();
    const upLocal = gravityLocal.clone().negate();

    // Kök eğrisi: başlangıçta yerel aşağı (0,-1,0), zamanla dünya aşağısına bükülür
    const rootPts = [];
    const rootStartDir = new THREE.Vector3(0, -1, 0);
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const blend = Math.min(1, t * 1.35) * response;
      const dir = rootStartDir.clone().lerp(gravityLocal, blend).normalize();
      if (k === 0) rootPts.push(new THREE.Vector3(0, -0.05, 0.29));
      else rootPts.push(rootPts[k - 1].clone().add(dir.multiplyScalar(0.22)));
    }
    const rootCurve = new THREE.CatmullRomCurve3(rootPts);
    const rootMesh = new THREE.Mesh(
      new THREE.TubeGeometry(rootCurve, 20, 0.04, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.62, envMapIntensity: 0.22 })
    );
    target.plantDynamic.add(rootMesh);

    // Kök uç şapkası (parlak krem)
    const tip = rootPts[rootPts.length - 1];
    const rTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.2 })
    );
    rTip.position.copy(tip);
    target.plantDynamic.add(rTip);

    // Gövde eğrisi: başlangıçta yerel yukarı (0,1,0), zamanla dünya yukarısına (negatif geotropizma) kıvrılır
    const shootPts = [];
    const shootStartDir = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const blend = Math.min(1, t * 1.35) * response;
      const dir = shootStartDir.clone().lerp(upLocal, blend).normalize();
      if (k === 0) shootPts.push(new THREE.Vector3(0, 0.05, 0.29));
      else shootPts.push(shootPts[k - 1].clone().add(dir.multiplyScalar(0.24)));
    }
    const shootCurve = new THREE.CatmullRomCurve3(shootPts);
    const shootMesh = new THREE.Mesh(
      new THREE.TubeGeometry(shootCurve, 20, 0.044, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        roughness: 0.45,
        emissive: 0x0c3018,
        emissiveIntensity: 0.16,
        envMapIntensity: 0.22
      })
    );
    target.plantDynamic.add(shootMesh);

    // Yaprak çifti
    const sTip = shootPts[shootPts.length - 1];
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.42,
      emissive: 0x0a2c15,
      emissiveIntensity: 0.16,
      envMapIntensity: 0.22,
      side: THREE.DoubleSide
    });
    [-1, 1].forEach((side) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), leafMat);
      leaf.scale.set(1.25, 0.16, 0.6);
      leaf.position.set(sTip.x + side * 0.18, sTip.y + 0.05, 0.31);
      leaf.rotation.z = side * -0.4;
      target.plantDynamic.add(leaf);
    });

    // Oksin hormonu partikülleri (alt yüzeyde birikim!)
    if (showAuxin && tiltDeg > 5) {
      const auxMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const lowerOffset = gravityLocal.clone().multiplyScalar(0.09);
      for (let a = 0; a < 18; a++) {
        const pt = a < 9
          ? rootCurve.getPoint(0.15 + (a / 9) * 0.78)
          : shootCurve.getPoint(0.15 + ((a - 9) / 9) * 0.78);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), auxMat);
        dot.position.copy(pt).add(lowerOffset);
        dot.position.z += 0.04;
        target.auxinGroup.add(dot);
      }
    }
  }

  let currentMode = 'xylem';
  let currentTranspiration = 1.0;
  let currentDyeFrac = 0.5;

  function updateState(state) {
    currentMode = state.subMode || 'xylem';
    xylemGroup.visible = currentMode === 'xylem';
    geoGroup.visible = currentMode === 'geotropism';

    if (currentMode === 'xylem') {
      engine.setPickables(beakers.map((b) => b.bGroup));
      const dyeKey = Data.DYE_PROFILES[state.dye] ? state.dye : 'mavi';
      const dye = Data.DYE_PROFILES[dyeKey];
      const met = Data.computeXylemMetrics(state.hours, state.transpiration);
      currentTranspiration = state.transpiration;
      const frac = Math.max(0, Math.min(1, met.pct / 100));
      currentDyeFrac = frac;
      const showCross = !!state.showCrossSection;

      beakers.forEach((b, idx) => {
        const isCtrl = idx === 0;
        b.liquidMat.color.setHex(isCtrl ? 0xdbeafe : dye.color);
        b.liquidMat.opacity = isCtrl ? 0.26 : 0.58;

        if (idx === 1) {
          if (b.stalkGroup) {
            b.stalkGroup.position.set(showCross ? -0.22 : 0, 0, showCross ? -0.06 : 0);
          }
          if (b.cutStalkGroup) {
            b.cutStalkGroup.visible = showCross;
          }

          const climbFrac = Math.max(0.03, frac);
          b.bundles.forEach((bn) => {
            const h = Math.max(0.06, bn.maxH * climbFrac);
            bn.mesh.scale.y = h;
            bn.mesh.position.y = bn.baseY + h / 2;
            bn.mat.color.setHex(dye.color);
            bn.mat.emissive.setHex(dye.color);
            bn.mat.emissiveIntensity = 0.72;
            if (bn.guideMesh) {
              const rem = Math.max(0, bn.maxH - h);
              bn.guideMesh.visible = rem > 0.04;
              bn.guideMesh.scale.y = Math.max(0.01, rem);
              bn.guideMesh.position.y = bn.baseY + h + rem / 2;
            }
          });

          if (b.levelRing) {
            const ringH = Math.max(0.06, b.levelRing.maxH * climbFrac);
            b.levelRing.mesh.position.y = b.levelRing.baseY + ringH;
            b.levelRing.mesh.visible = met.pct > 2;
            b.levelRing.mat.color.setHex(dye.petalTint);
            b.levelRing.mat.emissive.setHex(dye.color);
            b.levelRing.mat.emissiveIntensity = 0.85;
          }

          const cutFrac = Math.max(0.03, Math.min(1, met.pct / 68));
          b.cutBundles.forEach((cb) => {
            const h = Math.max(0.05, cb.maxH * cutFrac);
            cb.mesh.scale.y = h;
            cb.mesh.position.y = cb.baseY + h / 2;
            cb.mat.color.setHex(dye.color);
            cb.mat.emissive.setHex(dye.color);
            cb.mat.emissiveIntensity = 0.72;
            if (cb.guideMesh) {
              const rem = Math.max(0, cb.maxH - h);
              cb.guideMesh.visible = rem > 0.04;
              cb.guideMesh.scale.y = Math.max(0.01, rem);
              cb.guideMesh.position.y = cb.baseY + h + rem / 2;
            }
          });

          const cutFill = Math.max(0, Math.min(1, (met.pct - 25) / 45));
          const dotColor = new THREE.Color(0xc6e6b8).lerp(new THREE.Color(dye.color), cutFill);
          b.crossSectionDots.forEach((dotMat) => {
            dotMat.color.copy(dotColor);
            dotMat.emissive.setHex(dye.color);
            dotMat.emissiveIntensity = 0.85 * cutFill;
          });

          const leafTint = new THREE.Color(0x34d366).lerp(new THREE.Color(dye.petalTint), Math.min(0.22, met.petalRatio * 0.22));
          b.leafMats.forEach((lm) => {
            lm.color.copy(leafTint);
            lm.emissive.setHex(0x0a2c15);
            lm.emissiveIntensity = 0.14;
          });

          const veinMix = Math.min(1, met.petalRatio * 1.35);
          const veinColor = new THREE.Color(0x93d977).lerp(new THREE.Color(dye.color), veinMix);
          b.leafVeinMats.forEach((vm) => {
            vm.color.copy(veinColor);
            vm.emissive.setHex(dye.color);
            vm.emissiveIntensity = 0.55 * veinMix;
          });
        } else if (idx === 2) {
          const stemClimb = Math.max(0.03, frac);
          b.stemBundles.forEach((sb) => {
            const h = Math.max(0.06, sb.maxH * stemClimb);
            sb.mesh.scale.y = h;
            sb.mesh.position.y = sb.baseY + h / 2;
            sb.mat.color.setHex(dye.color);
            sb.mat.emissive.setHex(dye.color);
            sb.mat.emissiveIntensity = 0.68;
          });

          b.petals.forEach((pt) => {
            const maxBlend = pt.ring === 0 ? 0.38 : pt.ring === 1 ? 0.68 : 0.90;
            const strength = Math.max(0, Math.min(1, met.petalRatio * maxBlend));
            const targetCol = pt.ring === 2 ? dye.color : dye.petalTint;
            pt.mat.color.copy(new THREE.Color(0xfdfeff).lerp(new THREE.Color(targetCol), strength));
            pt.mat.emissive.setHex(dye.color);
            pt.mat.emissiveIntensity = 0.20 * strength;
          });

          const tipStrength = Math.max(0, Math.min(0.96, met.petalRatio * 1.15));
          const tipCol = new THREE.Color(0xfdfeff).lerp(new THREE.Color(dye.color), tipStrength);
          b.petalTipMats.forEach((tm) => {
            tm.color.copy(tipCol);
            tm.emissive.setHex(dye.color);
            tm.emissiveIntensity = 0.35 * met.petalRatio;
          });
        }
      });

      if (lastDyeKey !== dyeKey) {
        lastDyeKey = dyeKey;
        if (beakers[1] && beakers[1].plateMat) {
          if (beakers[1].plateMat.map) beakers[1].plateMat.map.dispose();
          beakers[1].plateMat.map = Eng.createTextPlateTexture('Odun Borusu Kesiti', `${dye.label} yükseliş`, dye.hex);
          beakers[1].plateMat.needsUpdate = true;
        }
        if (beakers[2] && beakers[2].plateMat) {
          if (beakers[2].plateMat.map) beakers[2].plateMat.map.dispose();
          beakers[2].plateMat.map = Eng.createTextPlateTexture('Beyaz Karanfil', `${dye.label} taç emilim`, dye.hex);
          beakers[2].plateMat.needsUpdate = true;
        }
      }

      xylemParticles.forEach((xp) => {
        xp.mat.color.setHex(dye.petalTint);
        xp.mesh.visible = currentDyeFrac >= 0.04;
      });

      engine.setLabels([
        { id: 'beaker_0', pos: [-3.0, 4.1, 0], title: 'Kontrol', subtitle: 'Saf su (boyasız)', accent: '#94a3b8' },
        { id: 'beaker_1', pos: [0, 4.35, 0], title: `Odun Borusu: ${met.heightCm} cm`, subtitle: `%${met.pct} • ${met.speedCmPerHr} cm/sa`, accent: dye.hex, active: showCross },
        { id: 'beaker_2', pos: [3.0, 4.25, 0], title: 'Karanfil Taç Yaprak', subtitle: `Boya emilimi %${Math.round(met.petalRatio * 100)}`, accent: dye.hex }
      ]);
      return met;
    } else {
      engine.setPickables([controlStand, expStand]);
      const met = Data.computeGeotropismMetrics(state.hours, state.tiltDeg);
      ctrlRhiz.pivot.rotation.z = 0;
      expRhiz.pivot.rotation.z = (state.tiltDeg * Math.PI) / 180;

      rebuildGeotropismPlant(ctrlRhiz, 0, Math.min(1, 0.35 + state.hours / 72), false);
      rebuildGeotropismPlant(expRhiz, state.tiltDeg, met.response, state.showAuxin);

      engine.setLabels([
        { id: 'geo_ctrl', pos: [-2.45, 3.65, 0], title: 'Kontrol (0° Dik)', subtitle: 'Düz kök & gövde', accent: '#34d399' },
        { id: 'geo_exp', pos: [2.05, 3.65, 0], title: `Deney (${state.tiltDeg}° Eğim)`, subtitle: `Kök ↓ ${met.rootCurveDeg}° • Gövde ↑ ${met.shootCurveDeg}°`, accent: '#f59e0b', active: true },
        { id: 'geo_grav', pos: [3.15, 1.45, 0], title: 'Yerçekimi (g)', subtitle: state.showAuxin ? `Alt oksin: %${met.auxinLowerPct}` : 'Pozitif/negatif yönelim', accent: '#fbbf24' }
      ]);
      return met;
    }
  }

  function update(dt) {
    if (currentMode === 'xylem') {
      const sp = 0.6 + currentTranspiration * 0.8;
      const active = currentDyeFrac >= 0.04;
      xylemParticles.forEach((xp) => {
        xp.mesh.visible = active;
        if (!active) return;
        const capY = xp.minY + Math.max(0.08, (xp.maxH - xp.minY) * currentDyeFrac);
        xp.mesh.position.y += dt * xp.mesh.userData.speed * sp;
        if (xp.mesh.position.y > capY || xp.mesh.position.y < xp.minY) {
          xp.mesh.position.y = xp.minY;
        }
      });
    }
  }

  function dispose() {
    beakers.forEach((b) => b.plateMat && b.plateMat.map && b.plateMat.map.dispose());
    ctrlRhiz.plateMat && ctrlRhiz.plateMat.map && ctrlRhiz.plateMat.map.dispose();
    expRhiz.plateMat && expRhiz.plateMat.map && expRhiz.plateMat.map.dispose();
  }

  return { root, pickables, updateState, update, dispose };
};
