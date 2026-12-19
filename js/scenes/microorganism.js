/* BiyoLab 3D — Deney 4: Mikroorganizma Gözlemi (Agar Hijyen + 3D Işık Mikroskobu) */
window.BiyoScenes = window.BiyoScenes || {};

window.BiyoScenes.createMicroorganismScene = function (engine) {
  const Data = window.BiyoData;
  const Eng = window.BiyoEngine;

  const root = new THREE.Group();
  const agarGroup = new THREE.Group();
  const scopeGroup = new THREE.Group();
  root.add(agarGroup);
  root.add(scopeGroup);

  const glassMat = Eng.createGlassMaterial({ opacity: 0.22, doubleSide: true });
  const rimMat = Eng.createGlassRimMaterial(0xf1f5f9);

  /* ---------------- ALT MOD A: AGAR PETRİ KAPLARI (HİJYEN KARŞILAŞTIRMASI) ---------------- */
  const padFrame = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.22, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.5 })
  );
  padFrame.position.set(0, 0.11, 0);
  padFrame.receiveShadow = true;
  padFrame.userData.isBench = true;
  agarGroup.add(padFrame);

  // Arka aydınlatmalı koloni sayım tablası (cool white glow)
  const lightPad = new THREE.Mesh(
    new THREE.BoxGeometry(7.9, 0.04, 4.5),
    new THREE.MeshStandardMaterial({
      color: 0xe6f4ff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.45,
      roughness: 0.25
    })
  );
  lightPad.position.set(0, 0.23, 0);
  lightPad.userData.isTray = true;
  agarGroup.add(lightPad);

  // Steril alkol sprey şişesi (güvenlik/sterilizasyon detayı — sağ kenara alındı)
  const bottle = new THREE.Group();
  bottle.position.set(4.75, 0, -1.1);
  const bBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 1.35, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.68, roughness: 0.12 })
  );
  bBody.position.y = 0.68;
  const bCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 })
  );
  bCap.position.y = 1.48;
  const bNozzle = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.14, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  bNozzle.position.set(0.15, 1.66, 0);
  bottle.add(bBody, bCap, bNozzle);
  agarGroup.add(bottle);

  const plateCoords = [
    [-2.0, -1.05],
    [2.0, -1.05],
    [-2.0, 1.05],
    [2.0, 1.05]
  ];
  const plateObjects = [];

  Data.AGAR_PLATES.forEach((pl, idx) => {
    const [px, pz] = plateCoords[idx];
    const g = new THREE.Group();
    g.position.set(px, 0.25, pz);
    g.userData = { pickId: `plate_${pl.id}`, plateId: pl.id };
    agarGroup.add(g);

    // Kehribar besi yeri (agar)
    const agar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.12, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xe6bc6c,
        transparent: true,
        opacity: 0.82,
        roughness: 0.18,
        clearcoat: 0.30,
        envMapIntensity: 0.35
      })
    );
    agar.position.y = 0.06;
    agar.userData.uvAtlas = 'botanical';
    agar.userData.uvQuad = [1, 1];
    agar.userData.uvBoost = 1.15;
    g.add(agar);

    // Cam petri duvarı
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.26, 40, 1, true), glassMat);
    wall.position.y = 0.13;
    g.add(wall);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.02, 8, 40), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.26;
    g.add(rim);

    // Parafilm güvenlik mühür bandı (güvenlik kontrol listesi onaylanınca mavi-yeşil parlar)
    const sealMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.75
    });
    const sealBand = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.028, 8, 40), sealMat);
    sealBand.rotation.x = Math.PI / 2;
    sealBand.position.y = 0.18;
    g.add(sealBand);

    // Deterministik bakteri kolonileri havuzu
    const colGroup = new THREE.Group();
    g.add(colGroup);
    const maxMeshes = Math.min(180, pl.baseMaxCfu);
    const dots = [];
    for (let c = 0; c < maxMeshes; c++) {
      // Phyllotaxis + hafif rastgele dağılım
      const seed = (idx + 1) * 97 + c * 17.3;
      const r = Math.sqrt((c + 0.5) / maxMeshes) * 0.77 * (0.68 + 0.32 * Math.abs(Math.sin(seed * 1.9)));
      const a = c * 2.39996 + idx * 1.1;
      const size = 0.018 + Math.abs(Math.sin(seed * 0.7)) * 0.048;
      const color = pl.colorPalette[c % pl.colorPalette.length];

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(size, 10, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.05 })
      );
      dome.scale.set(1, 0.42, 1);
      dome.position.set(Math.cos(a) * r, 0.125, Math.sin(a) * r);
      colGroup.add(dome);
      dots.push({ mesh: dome, baseSize: size, thresh: c / maxMeshes });
    }

    const plateLabelMat = new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: Eng.createTextPlateTexture(pl.short, '0 CFU', '#38bdf8')
    });
    const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.40), plateLabelMat);
    labelPlane.rotation.x = -Math.PI / 2.6;
    labelPlane.position.set(0, 0.08, 1.05);
    g.add(labelPlane);

    plateObjects.push({ data: pl, group: g, dots, sealBand, sealMat, plateLabelMat, x: px, z: pz });
  });

  /* ---------------- ALT MOD B: 3D BİLEŞİK IŞIK MİKROSKOBU ---------------- */
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.36, metalness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.25, metalness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.20, metalness: 0.90 });

  // Ağır taban
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.30, 3.1), blackMat);
  sBase.position.set(0, 0.15, 0);
  sBase.castShadow = true;
  scopeGroup.add(sBase);

  // LED aydınlatıcı + ışık konisi
  const ledRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 24), brassMat);
  ledRing.position.set(0, 0.40, 0.35);
  scopeGroup.add(ledRing);

  const ledEmitter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  ledEmitter.position.set(0, 0.52, 0.35);
  scopeGroup.add(ledEmitter);

  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 1.25, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  beamCone.rotation.x = Math.PI;
  beamCone.position.set(0, 1.15, 0.35);
  scopeGroup.add(beamCone);

  // Kavisli gövde kolu
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.32, -1.05),
    new THREE.Vector3(0, 1.55, -1.35),
    new THREE.Vector3(0, 2.85, -0.95),
    new THREE.Vector3(0, 3.35, -0.05)
  ]);
  const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 24, 0.22, 12, false), blackMat);
  armMesh.castShadow = true;
  scopeGroup.add(armMesh);

  // Hareketli tabla (focus knob ile yukarı-aşağı hareket eder)
  const stageGroup = new THREE.Group();
  stageGroup.position.set(0, 1.65, 0.30);
  scopeGroup.add(stageGroup);

  const stage = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 1.65), blackMat);
  stage.castShadow = true;
  stageGroup.add(stage);

  // Cam lam ve lamel (boyanmış preparat)
  const slide = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.03, 0.48),
    Eng.createGlassMaterial({ opacity: 0.48, color: 0xe0f2fe })
  );
  slide.position.set(0, 0.075, 0.05);
  stageGroup.add(slide);

  const specimenSpotMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.78 });
  const specimenSpot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20), specimenSpotMat);
  specimenSpot.position.set(0, 0.09, 0.05);
  stageGroup.add(specimenSpot);

  // Kıskaçlar
  [-0.5, 0.5].forEach((cx) => {
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.58), chromeMat);
    clip.position.set(cx, 0.08, -0.15);
    stageGroup.add(clip);
  });

  // Döner revolver ve 3 renkli objektif (4x kırmızı, 10x sarı, 40x mavi)
  const nosepiece = new THREE.Group();
  nosepiece.position.set(0, 2.95, 0.35);
  scopeGroup.add(nosepiece);

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 24), brassMat);
  nosepiece.add(disc);

  const objColors = [0xef4444, 0xfacc15, 0x3b82f6];
  const objLengths = [0.46, 0.58, 0.72];
  for (let o = 0; o < 3; o++) {
    const a = (o / 3) * Math.PI * 2;
    const objPivot = new THREE.Group();
    objPivot.rotation.y = a;
    const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, objLengths[o], 16), chromeMat);
    obj.position.set(0, -objLengths[o] / 2 - 0.05, 0.24);
    obj.rotation.x = 0.18;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.089, 0.089, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: objColors[o], roughness: 0.3 })
    );
    band.position.set(0, -objLengths[o] * 0.72, 0.24 + Math.sin(0.18) * objLengths[o] * 0.25);
    band.rotation.x = 0.18;
    objPivot.add(obj, band);
    nosepiece.add(objPivot);
  }

  // Üst tüp ve eğik oküler
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.72, 20), blackMat);
  head.position.set(0, 3.42, 0.22);
  scopeGroup.add(head);

  const eyepieceTube = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.92, 20), blackMat);
  eyepieceTube.position.set(0, 3.92, 0.52);
  eyepieceTube.rotation.x = 0.65;
  scopeGroup.add(eyepieceTube);

  const eyepieceRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 10, 20), brassMat);
  eyepieceRim.position.set(0, 4.28, 0.80);
  eyepieceRim.rotation.x = Math.PI / 2 + 0.65;
  scopeGroup.add(eyepieceRim);

  // Kaba ve ince odaklama düğmeleri
  const knobL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 24), brassMat);
  knobL.rotation.z = Math.PI / 2;
  knobL.position.set(-0.42, 1.38, -1.18);
  const knobR = knobL.clone();
  knobR.position.x = 0.42;
  scopeGroup.add(knobL, knobR);

  let targetNoseRot = 0;
  let currentSubMode = 'agar';
  let blenderTurretPivot = null;
  let blenderStagePivot = null;
  let blenderKnobPivots = [];
  let blenderSpecMat = null;
  let lastScopeState = { magnification: 100, focus: 50, stained: true };

  function applyScopeStateToMeshes(st) {
    const magIdx = st.magnification === 400 ? 2 : st.magnification === 100 ? 1 : 0;
    targetNoseRot = -(magIdx * (Math.PI * 2)) / 3;
    const focusDelta = (st.focus - 50) * 0.008;
    const knobRotX = (st.focus - 50) * 0.065;
    const stainHex = st.stained ? 0x2563eb : 0xe2e8f0;
    const stainOp = st.stained ? 0.85 : 0.42;

    // Prosedürel yedek mikroskop
    stageGroup.position.y = 1.65 + focusDelta;
    specimenSpotMat.color.setHex(stainHex);
    specimenSpotMat.opacity = stainOp;
    knobL.rotation.x = knobRotX;
    knobR.rotation.x = knobRotX;

    // Blender 5.3 GLB mikroskop parçaları
    if (blenderStagePivot) {
      blenderStagePivot.position.y = 1.65 + focusDelta;
    }
    if (blenderKnobPivots.length) {
      blenderKnobPivots.forEach((kp) => { kp.rotation.x = knobRotX; });
    }
    if (blenderSpecMat) {
      blenderSpecMat.color.setHex(stainHex);
      blenderSpecMat.transparent = true;
      blenderSpecMat.opacity = stainOp;
      if (blenderSpecMat.userData && blenderSpecMat.userData._origUV) {
        blenderSpecMat.userData._origUV.colorHex = stainHex;
      }
      blenderSpecMat.needsUpdate = true;
    }
  }

  // Blender 5.3 ile heykellenip UV kaplanmış bileşik mikroskop (.glb) yükle ve hareketli eksenlere bağla
  if (window.BiyoUVStudio) {
    const procFallback = [...scopeGroup.children];
    const blenderHolder = new THREE.Group();
    scopeGroup.add(blenderHolder);
    window.BiyoUVStudio.loadBlenderGLB(
      './models/blender_microscope.glb?v=19',
      { fallbackAtlas: 'equipment', castShadow: true, receiveShadow: true },
      (glb) => {
        procFallback.forEach((c) => { c.visible = false; });
        blenderHolder.add(glb);
        blenderHolder.updateMatrixWorld(true);
        glb.updateMatrixWorld(true);

        const turretParts = [];
        const stageParts = [];
        const knobParts = [];
        glb.traverse((o) => {
          if (!o.isMesh || !o.name) return;
          if (
            o.name === 'Scope_Turret' ||
            o.name.startsWith('Scope_Objective_') ||
            o.name.startsWith('Scope_ObjBand_')
          ) {
            turretParts.push(o);
          } else if (
            o.name === 'Scope_Stage' ||
            o.name === 'Scope_Slide' ||
            o.name === 'Scope_Specimen_Spot'
          ) {
            stageParts.push(o);
            if (o.name === 'Scope_Specimen_Spot' && o.material) {
              // mat_blue Scope_ObjBand_2 ile paylaşıldığından klonla
              o.material = o.material.clone();
              blenderSpecMat = o.material;
            }
          } else if (o.name.startsWith('Scope_Focus_Knob_')) {
            knobParts.push(o);
          }
        });

        if (turretParts.length) {
          const tPivot = new THREE.Group();
          tPivot.position.set(0, 2.92, 0.32);
          blenderHolder.add(tPivot);
          blenderHolder.updateMatrixWorld(true);
          turretParts.forEach((part) => tPivot.attach(part));
          blenderTurretPivot = tPivot;
          blenderTurretPivot.rotation.y = targetNoseRot;
        }

        if (stageParts.length) {
          const sPivot = new THREE.Group();
          sPivot.position.set(0, 1.65, 0.30);
          blenderHolder.add(sPivot);
          blenderHolder.updateMatrixWorld(true);
          stageParts.forEach((part) => sPivot.attach(part));
          blenderStagePivot = sPivot;
        }

        if (knobParts.length) {
          blenderKnobPivots = [];
          knobParts.forEach((kn) => {
            const box = new THREE.Box3().setFromObject(kn);
            const center = new THREE.Vector3();
            box.getCenter(center);
            blenderHolder.worldToLocal(center);
            const kPivot = new THREE.Group();
            kPivot.position.copy(center);
            blenderHolder.add(kPivot);
            blenderHolder.updateMatrixWorld(true);
            kPivot.attach(kn);
            blenderKnobPivots.push(kPivot);
          });
        }

        if (engine.refreshUVStyle) engine.refreshUVStyle();
        applyScopeStateToMeshes(lastScopeState);
      }
    );
  }

  function updateState(state) {
    currentSubMode = state.subMode || 'agar';
    agarGroup.visible = currentSubMode === 'agar';
    scopeGroup.visible = currentSubMode === 'microscope';

    if (currentSubMode === 'agar') {
      engine.setPickables(plateObjects.map((p) => p.group));
      const labels = plateObjects.map((p) => {
        const cfu = Data.computePlateCfu(p.data, state.hours, state.incTemp);
        const ratio = Math.min(1, cfu / Math.max(1, p.data.baseMaxCfu));
        p.dots.forEach((d) => {
          const vis = d.thresh <= ratio && cfu > 0;
          d.mesh.visible = vis;
          if (vis) {
            const grow = 0.55 + Math.min(1, state.hours / 52) * 0.65;
            d.mesh.scale.set(grow, grow * 0.42, grow);
          }
        });

        // Güvenlik mührü görünümü
        p.sealBand.visible = true;
        p.sealMat.color.setHex(state.allSafe ? 0x10b981 : 0xf59e0b);
        p.sealMat.emissive.setHex(state.allSafe ? 0x059669 : 0xd97706);

        const accent = cfu > 100 ? '#f87171' : cfu > 25 ? '#fbbf24' : '#34d399';
        if (p.plateLabelMat.map) p.plateLabelMat.map.dispose();
        p.plateLabelMat.map = Eng.createTextPlateTexture(p.data.short, `${cfu} CFU`, accent);
        p.plateLabelMat.needsUpdate = true;

        return {
          id: `plate_${p.data.id}`,
          pos: [p.x, 0.72, p.z],
          title: `${p.data.name}: ${cfu} CFU`,
          subtitle: cfu > 100 ? 'Yüksek yoğunluk' : cfu > 25 ? 'Orta düzey' : 'Temiz / Düşük',
          accent,
          active: state.selectedPlateId === p.data.id
        };
      });
      engine.setLabels(labels);
    } else {
      engine.setPickables([]);
      lastScopeState = {
        magnification: state.magnification,
        focus: state.focus,
        stained: state.stained
      };
      applyScopeStateToMeshes(lastScopeState);

      const sp = Data.SPECIMENS[state.specimen] || Data.SPECIMENS.onion;
      engine.setLabels([
        { id: 'scope_spec', pos: [0, 1.85, 0.85], title: `${sp.short} (${state.magnification}×)`, subtitle: state.stained ? 'Metilen mavisi boyalı' : 'Boyasız preparat', accent: '#38bdf8', active: true },
        { id: 'scope_eye', pos: [0, 4.55, 0.85], title: 'Oküler (10×)', subtitle: `Netlik: ${Math.max(0, 100 - Math.abs(state.focus - 50) * 2)}%`, accent: '#fbbf24' }
      ]);
    }
  }

  function update(dt) {
    if (currentSubMode === 'microscope') {
      const k = Math.min(1, dt * 6);
      nosepiece.rotation.y += (targetNoseRot - nosepiece.rotation.y) * k;
      if (blenderTurretPivot) {
        blenderTurretPivot.rotation.y += (targetNoseRot - blenderTurretPivot.rotation.y) * k;
      }
    }
  }

  function dispose() {
    plateObjects.forEach((p) => p.plateLabelMat.map && p.plateLabelMat.map.dispose());
  }

  return { root, pickables: plateObjects.map((p) => p.group), updateState, update, dispose };
};

/* Oküler Görünümü (2D Canvas mikroskop çizimi) */
window.BiyoScenes.renderEyepiece = function (canvas, state) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const half = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half - 4, 0, Math.PI * 2);
  ctx.clip();

  // Arka plan aydınlatma
  const bg = ctx.createRadialGradient(half, half, 12, half, half, half);
  if (state.stained) {
    bg.addColorStop(0, '#eef7ff');
    bg.addColorStop(0.75, '#cde4fc');
    bg.addColorStop(1, '#7ea8d9');
  } else {
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(0.8, '#e2e8f0');
    bg.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Odak bulanıklığı (50 = tam net)
  const blurPx = Math.abs((state.focus || 50) - 50) * 0.28;
  ctx.filter = blurPx > 0.4 ? `blur(${blurPx.toFixed(1)}px)` : 'none';

  const zoom = state.magnification === 400 ? 2.3 : state.magnification === 100 ? 1.35 : 0.72;
  ctx.translate(half, half);
  ctx.scale(zoom, zoom);

  if (state.specimen === 'onion') {
    // Dikdörtgen bitki hücre duvarları + çekirdekler
    const cw = 64;
    const ch = 28;
    for (let row = -5; row <= 5; row++) {
      for (let col = -4; col <= 4; col++) {
        const x = col * cw + (row % 2 === 0 ? 0 : cw / 2) - cw / 2;
        const y = row * ch - ch / 2;
        ctx.strokeStyle = state.stained ? '#1e40af' : '#64748b';
        ctx.lineWidth = 2.0 / Math.sqrt(zoom);
        ctx.fillStyle = state.stained ? 'rgba(96, 165, 250, 0.14)' : 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, cw, ch, 4) : ctx.rect(x, y, cw, ch);
        ctx.fill();
        ctx.stroke();

        // Hücre çekirdeği
        const nx = x + cw * (0.28 + ((row * 3 + col * 5) % 4) * 0.12);
        const ny = y + ch * 0.52;
        ctx.beginPath();
        ctx.arc(nx, ny, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = state.stained ? '#1d4ed8' : 'rgba(100,116,139,0.45)';
        ctx.fill();
      }
    }
  } else if (state.specimen === 'yogurt') {
    // Çubuksu Lactobacillus bakterileri ve kok zincirleri
    ctx.strokeStyle = state.stained ? '#1e3a8a' : '#475569';
    ctx.lineCap = 'round';
    for (let i = 0; i < 42; i++) {
      const a = i * 2.399;
      const r = Math.sqrt(i / 42) * 145;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      const rot = (i * 1.17) % Math.PI;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Ekmek mayası: oval tomurcuklanan hücreler
    for (let i = 0; i < 28; i++) {
      const a = i * 2.399 + 0.5;
      const r = Math.sqrt(i / 28) * 138;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      const rx = 8.5 + (i % 3) * 1.8;
      const ry = 6.2 + (i % 2) * 1.5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(i * 0.8);
      ctx.fillStyle = state.stained ? 'rgba(37, 99, 235, 0.36)' : 'rgba(148, 163, 184, 0.28)';
      ctx.strokeStyle = state.stained ? '#1e40af' : '#475569';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tomurcuklanma
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.ellipse(rx + 2.5, -2, rx * 0.45, ry * 0.45, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();

  // İnce oküler artı kılı ve dış çerçeve
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(half - 16, half);
  ctx.lineTo(half + 16, half);
  ctx.moveTo(half, half - 16);
  ctx.lineTo(half, half + 16);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(half, half, half - 2, 0, Math.PI * 2);
  ctx.stroke();
};
