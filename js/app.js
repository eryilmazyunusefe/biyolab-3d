/* BiyoLab 3D — Ana Kontrolcü ve Kullanıcı Arayüzü */
(function () {
  const Data = window.BiyoData;
  const Eng = window.BiyoEngine;
  const Charts = window.BiyoCharts;
  const Scenes = window.BiyoScenes;

  const state = {
    activeExp: 'germination',
    playing: false,
    showLabels: true,
    autoRotate: false,
    lightMood: 'studio', // studio | neon | daylight
    uvEnabled: true,
    uvParams: { scale: 1.0, offsetX: 0, offsetY: 0, roughnessMult: 1.0, tint: 'natural', enabled: true },
    showBoard: window.innerWidth > 680,
    vpExpanded: false,
    germ: {
      factor: 'salinity', // salinity | ph | light
      day: 4.5,
      salinity: 2.5,
      ph: 8.8,
      light: 'kirmizi',
      selectedDish: 'dishC'
    },
    xylemGeo: {
      subMode: 'xylem', // xylem | geotropism
      dye: 'mavi',
      hours: 14,
      transpiration: 1.0,
      showCrossSection: true,
      tiltDeg: 90,
      showAuxin: true
    },
    foodEnz: {
      subMode: 'food', // food | enzyme
      testType: 'starch', // starch | vitC
      testedFoodIds: new Set(['limon', 'biber', 'patates', 'muz', 'elma']),
      selectedFoodId: 'patates',
      customTemp: 37,
      reactionActive: true
    },
    micro: {
      subMode: 'agar', // agar | microscope
      hours: 48,
      incTemp: 37,
      selectedPlateId: 'unwashed',
      safety: { gloves: true, seal: true, noOpen: false, dispose: false },
      specimen: 'onion',
      magnification: 100,
      focus: 50,
      stained: true
    },
    capturedRenders: [],
    notebook: []
  };

  let engine = null;
  let activeSceneCtrl = null;
  let playTimer = null;
  let dropAllTimerId = null;

  const LS_KEYS = {
    notebook: 'biyolab3d_notebook_v1',
    safety: 'biyolab3d_safety_v1'
  };

  const STAGE_LAYOUTS = {
    germination: {
      yunus: { pos: [-4.95, 0, -2.85], rotY: 0.45, visible: true },
      board: { pos: [4.45, 0, -2.95], rotY: -0.36, visible: true }
    },
    xylemGeotropism_xylem: {
      yunus: { pos: [-5.55, 0, -2.75], rotY: 0.50, visible: true },
      board: { pos: [5.55, 0, -2.90], rotY: -0.45, visible: true }
    },
    xylemGeotropism_geotropism: {
      yunus: { pos: [-5.45, 0, -2.80], rotY: 0.50, visible: true },
      board: { pos: [5.55, 0, -2.95], rotY: -0.45, visible: true }
    },
    foodEnzyme_food: {
      yunus: { pos: [-5.15, 0, -2.85], rotY: 0.48, visible: true },
      board: { pos: [5.15, 0, -2.95], rotY: -0.42, visible: true }
    },
    foodEnzyme_enzyme: {
      yunus: { pos: [-6.45, 0, -2.85], rotY: 0.52, visible: true },
      board: { pos: [6.55, 0, -3.10], rotY: -0.52, visible: true }
    },
    microorganism_agar: {
      yunus: { pos: [-5.55, 0, -2.55], rotY: 0.48, visible: true },
      board: { pos: [5.85, 0, -2.85], rotY: -0.45, visible: true }
    },
    microorganism_microscope: {
      yunus: { pos: [-4.35, 0, -1.95], rotY: 0.58, visible: true },
      board: { pos: [3.45, 0, -2.85], rotY: -0.25, visible: true }
    }
  };

  function getActiveLayoutKey() {
    if (state.activeExp === 'xylemGeotropism') return `xylemGeotropism_${state.xylemGeo.subMode}`;
    if (state.activeExp === 'foodEnzyme') return `foodEnzyme_${state.foodEnz.subMode}`;
    if (state.activeExp === 'microorganism') return `microorganism_${state.micro.subMode}`;
    return state.activeExp;
  }

  function applyActiveStageLayout() {
    if (!engine || !engine.setStagePropsLayout) return;
    const layout = STAGE_LAYOUTS[getActiveLayoutKey()] || STAGE_LAYOUTS.germination;
    engine.setStagePropsLayout(layout);
  }

  function clearDropAllTimer() {
    if (dropAllTimerId !== null) {
      clearTimeout(dropAllTimerId);
      dropAllTimerId = null;
    }
  }

  function loadPersistedState() {
    try {
      const nbRaw = localStorage.getItem(LS_KEYS.notebook);
      if (nbRaw) {
        const parsed = JSON.parse(nbRaw);
        if (Array.isArray(parsed)) state.notebook = parsed;
      }
    } catch (_e) { /* depolama erişimi kısıtlıysa sessiz geç */ }
    try {
      const sfRaw = localStorage.getItem(LS_KEYS.safety);
      if (sfRaw) {
        const parsed = JSON.parse(sfRaw);
        if (parsed && typeof parsed === 'object') {
          state.micro.safety = Object.assign({}, state.micro.safety, parsed);
        }
      }
    } catch (_e) { /* sessiz geç */ }
  }

  function saveNotebook() {
    try {
      localStorage.setItem(LS_KEYS.notebook, JSON.stringify(state.notebook));
    } catch (_e) { /* sessiz geç */ }
  }

  function saveSafety() {
    try {
      localStorage.setItem(LS_KEYS.safety, JSON.stringify(state.micro.safety));
    } catch (_e) { /* sessiz geç */ }
  }

  const tabsEl = document.getElementById('exp-tabs');
  const sidebarEl = document.getElementById('sidebar');
  const eyepieceCard = document.getElementById('eyepiece-card');
  const eyepieceCanvas = document.getElementById('eyepiece-canvas');
  const eyepieceMeta = document.getElementById('eyepiece-meta');
  const toastEl = document.getElementById('toast');
  const galleryCountEl = document.getElementById('gallery-count');
  const notebookCountEl = document.getElementById('notebook-count');

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function updateBadges() {
    galleryCountEl.textContent = String(Data.STUDIO_RENDERS.length + state.capturedRenders.length);
    notebookCountEl.textContent = String(state.notebook.length);
  }

  function getActivePresets() {
    const exp = Data.EXPERIMENTS[state.activeExp];
    if (exp.subPresets) {
      if (state.activeExp === 'xylemGeotropism') return exp.subPresets[state.xylemGeo.subMode];
      if (state.activeExp === 'foodEnzyme') return exp.subPresets[state.foodEnz.subMode];
      if (state.activeExp === 'microorganism') return exp.subPresets[state.micro.subMode];
    }
    return exp.presets;
  }

  function buildTabs() {
    tabsEl.innerHTML = '';
    Object.values(Data.EXPERIMENTS).forEach((exp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn${state.activeExp === exp.id ? ' active' : ''}`;
      btn.textContent = exp.shortTitle;
      btn.addEventListener('click', () => switchExperiment(exp.id));
      tabsEl.appendChild(btn);
    });
  }

  function setCameraPresetByKey(key, instant) {
    const presets = getActivePresets();
    const p = presets[key] || presets.overview;
    if (!p) return;
    engine.setCameraPreset(p.pos, p.target, instant);
    document.querySelectorAll('#cam-toolbar [data-cam]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cam === key);
    });
    const closeBtn = document.querySelector('#cam-toolbar [data-cam="closeup"]');
    if (closeBtn && presets.closeup) closeBtn.textContent = presets.closeup.label;
  }

  function switchExperiment(expId) {
    stopPlay();
    clearDropAllTimer();
    state.activeExp = expId;
    buildTabs();

    if (expId === 'germination') {
      activeSceneCtrl = Scenes.createGerminationScene(engine);
    } else if (expId === 'xylemGeotropism') {
      activeSceneCtrl = Scenes.createXylemGeotropismScene(engine);
    } else if (expId === 'foodEnzyme') {
      activeSceneCtrl = Scenes.createFoodEnzymeScene(engine);
    } else if (expId === 'microorganism') {
      activeSceneCtrl = Scenes.createMicroorganismScene(engine);
    }

    engine.mountScene(activeSceneCtrl);
    applyActiveStageLayout();
    const expMeta = Data.EXPERIMENTS[expId];
    if (expMeta && expMeta.renderRef && engine.setReferenceRender) {
      engine.setReferenceRender(expMeta.renderRef.src, expMeta.renderRef.title, expId);
    }
    setCameraPresetByKey('overview', true);
    renderSidebar();
    syncSceneAndCharts();
  }

  function handleObjectClick(pickId) {
    if (pickId === 'yunus_hoca') {
      if (window.BiyoAssistant) {
        window.BiyoAssistant.open('Merhaba! Ben **Yunus Hoca**. Beni 3D sahnede seçtin! Uygulamanın nasıl kullanıldığını anlatmamı veya şu anki deneyi yorumlamamı ister misin?');
      }
      return;
    }
    if (pickId === 'studio_board') {
      const exp = Data.EXPERIMENTS[state.activeExp];
      if (exp && exp.renderRef) {
        openLightbox(exp.renderRef.src, exp.renderRef.title, exp.renderRef.description, exp.id);
      }
      return;
    }
    if (state.activeExp === 'germination' && ['dishA', 'dishB', 'dishC'].includes(pickId)) {
      state.germ.selectedDish = pickId;
      syncSceneAndCharts();
      showToast(`Seçildi: ${pickId.replace('dish', 'Kap ')}`);
    } else if (state.activeExp === 'xylemGeotropism' && pickId === 'beaker_1') {
      state.xylemGeo.showCrossSection = !state.xylemGeo.showCrossSection;
      renderSidebar();
      syncSceneAndCharts();
    } else if (state.activeExp === 'xylemGeotropism' && pickId === 'geo_ctrl') {
      engine.setCameraPreset([-2.2, 2.5, 4.8], [-2.45, 1.85, 0], false);
      showToast('Kontrol Kabı (0° Dik): Yerçekimine paralel doğal dik büyüme.');
    } else if (state.activeExp === 'xylemGeotropism' && pickId === 'geo_exp') {
      setCameraPresetByKey('closeup', false);
      showToast(`Deney Kabı (${state.xylemGeo.tiltDeg}°): Kök pozitif (+), gövde negatif (−) geotropizma.`);
    } else if (state.activeExp === 'foodEnzyme' && pickId.startsWith('food_')) {
      const sampleId = pickId.replace('food_', '');
      state.foodEnz.selectedFoodId = sampleId;
      state.foodEnz.testedFoodIds.add(sampleId);
      const idx = Data.FOOD_SAMPLES.findIndex((s) => s.id === sampleId);
      if (idx >= 0 && activeSceneCtrl.triggerDropperAnimation) {
        activeSceneCtrl.triggerDropperAnimation([idx], state.foodEnz.testType);
      }
      renderSidebar();
      setTimeout(() => syncSceneAndCharts(), 550);
    } else if (state.activeExp === 'microorganism' && pickId.startsWith('plate_')) {
      const plateId = pickId.replace('plate_', '');
      state.micro.selectedPlateId = plateId;
      renderSidebar();
      syncSceneAndCharts();
    }
  }

  function stopPlay() {
    state.playing = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
  }

  function togglePlay() {
    if (state.playing) {
      stopPlay();
      renderSidebar();
      return;
    }
    state.playing = true;
    playTimer = setInterval(() => {
      if (state.activeExp === 'germination') {
        state.germ.day = state.germ.day >= 7 ? 0.5 : Number((state.germ.day + 0.15).toFixed(2));
        const inp = document.getElementById('inp-germ-day');
        if (inp) inp.value = state.germ.day;
      } else if (state.activeExp === 'xylemGeotropism') {
        const maxH = state.xylemGeo.subMode === 'xylem' ? 24 : 72;
        const step = state.xylemGeo.subMode === 'xylem' ? 0.6 : 2.0;
        state.xylemGeo.hours = state.xylemGeo.hours >= maxH ? 1 : Number((state.xylemGeo.hours + step).toFixed(1));
        const inp = document.getElementById('inp-xg-hours');
        if (inp) inp.value = state.xylemGeo.hours;
      } else if (state.activeExp === 'microorganism' && state.micro.subMode === 'agar') {
        state.micro.hours = state.micro.hours >= 72 ? 4 : state.micro.hours + 2;
        const inp = document.getElementById('inp-micro-hours');
        if (inp) inp.value = state.micro.hours;
      } else {
        stopPlay();
      }
      syncSceneAndCharts();
    }, 180);
    renderSidebar();
  }

  function syncSceneAndCharts() {
    // Oküler sadece Mikroskop alt modunda görünür
    const showEye = state.activeExp === 'microorganism' && state.micro.subMode === 'microscope';
    eyepieceCard.classList.toggle('visible', showEye);

    if (state.activeExp === 'germination') {
      const { configs, metrics } = activeSceneCtrl.updateState(state.germ);
      const selIdx = Math.max(0, configs.findIndex((c) => c.id === state.germ.selectedDish));
      const selMet = metrics[selIdx];
      const dayEl = document.getElementById('val-germ-day');
      if (dayEl) dayEl.textContent = `${state.germ.day.toFixed(1)} gün`;
      const k1 = document.getElementById('kpi-g-pct');
      const k2 = document.getElementById('kpi-g-root');
      const k3 = document.getElementById('kpi-g-shoot');
      const k4 = document.getElementById('kpi-g-sel');
      if (k1) k1.textContent = `%${selMet.germinationPct}`;
      if (k2) k2.textContent = `${selMet.rootLengthMm} mm`;
      if (k3) k3.textContent = `${selMet.shootLengthMm} mm`;
      if (k4) k4.textContent = configs[selIdx].label.replace('Kap ', '');

      Charts.drawBarChart(document.getElementById('main-chart'), {
        title: 'Kök Uzunluğu Karşılaştırması (mm)',
        unit: ' mm',
        maxVal: 72,
        items: configs.map((c, i) => ({
          label: c.label.split(':')[0],
          value: metrics[i].rootLengthMm,
          display: `${metrics[i].rootLengthMm}`,
          color: c.accent,
          highlight: c.id === state.germ.selectedDish
        }))
      });
    } else if (state.activeExp === 'xylemGeotropism') {
      const met = activeSceneCtrl.updateState(state.xylemGeo);
      const hEl = document.getElementById('val-xg-hours');
      if (hEl) hEl.textContent = `${state.xylemGeo.hours} sa`;
      setTxt('val-xg-transp', `${state.xylemGeo.transpiration.toFixed(1)}×`);
      setTxt('val-xg-tilt', `${state.xylemGeo.tiltDeg}°`);

      if (state.xylemGeo.subMode === 'xylem') {
        setTxt('kpi-xg-1', `${met.heightCm} cm`);
        setTxt('kpi-xg-2', `%${met.pct}`);
        setTxt('kpi-xg-3', `${met.speedCmPerHr} cm/sa`);
        setTxt('kpi-xg-4', `%${Math.round(met.petalRatio * 100)}`);

        const pts = [];
        for (let h = 0; h <= 24; h += 2) {
          pts.push({ x: h, y: Data.computeXylemMetrics(h, state.xylemGeo.transpiration).heightCm });
        }
        const dye = Data.DYE_PROFILES[state.xylemGeo.dye] || Data.DYE_PROFILES.mavi;
        Charts.drawLineSeries(document.getElementById('main-chart'), {
          title: 'Odun Borularında Boya Yükselişi (cm)',
          maxX: 24,
          maxY: 22,
          unit: '',
          xUnit: 'sa',
          series: [{ color: dye.hex, points: pts, marker: { x: state.xylemGeo.hours, y: met.heightCm } }]
        });
      } else {
        setTxt('kpi-xg-1', `${met.rootCurveDeg}°`);
        setTxt('kpi-xg-2', `${met.shootCurveDeg}°`);
        setTxt('kpi-xg-3', `%${met.auxinLowerPct}`);
        setTxt('kpi-xg-4', `%${met.auxinUpperPct}`);

        const rPts = [];
        const sPts = [];
        for (let h = 0; h <= 72; h += 6) {
          const m = Data.computeGeotropismMetrics(h, state.xylemGeo.tiltDeg);
          rPts.push({ x: h, y: m.rootCurveDeg });
          sPts.push({ x: h, y: m.shootCurveDeg });
        }
        Charts.drawLineSeries(document.getElementById('main-chart'), {
          title: 'Zamanla Yönelim Açısı (°)',
          maxX: 72,
          maxY: 95,
          unit: '°',
          xUnit: 'sa',
          series: [
            { color: '#fbbf24', points: rPts, marker: { x: state.xylemGeo.hours, y: met.rootCurveDeg } },
            { color: '#34d399', points: sPts, marker: { x: state.xylemGeo.hours, y: met.shootCurveDeg } }
          ]
        });
      }
    } else if (state.activeExp === 'foodEnzyme') {
      activeSceneCtrl.updateState(state.foodEnz);
      if (state.foodEnz.subMode === 'food') {
        const isStarch = state.foodEnz.testType === 'starch';
        const sel = Data.FOOD_SAMPLES.find((s) => s.id === state.foodEnz.selectedFoodId) || Data.FOOD_SAMPLES[2];
        setTxt('kpi-fe-1', sel.name);
        setTxt('kpi-fe-2', isStarch ? `%${sel.starch}` : `${sel.vitC} mg`);
        setTxt('kpi-fe-3', isStarch ? (sel.starch >= 50 ? 'Pozitif (+)' : sel.starch > 10 ? 'Az (+)' : 'Negatif (−)') : (sel.vitC >= 50 ? 'Zengin (+)' : 'Düşük'));
        setTxt('kpi-fe-4', `${state.foodEnz.testedFoodIds.size}/5`);
        setTxt('food-sample-note', isStarch ? (sel.starchNote || sel.note) : (sel.vitCNote || sel.note));

        Charts.drawBarChart(document.getElementById('main-chart'), {
          title: isStarch ? 'Nişasta Yoğunluğu (Bağıl %)' : 'C Vitamini İçeriği (mg / 100g)',
          unit: '',
          maxVal: isStarch ? 100 : 145,
          items: Data.FOOD_SAMPLES.map((s) => ({
            label: s.name.split(' ')[0],
            value: isStarch ? s.starch : s.vitC,
            display: isStarch ? `%${s.starch}` : `${s.vitC}`,
            color: isStarch ? (s.starch >= 50 ? '#818cf8' : '#fbbf24') : (s.vitC >= 50 ? '#34d399' : '#60a5fa'),
            highlight: s.id === sel.id
          }))
        });
      } else {
        const t = state.foodEnz.customTemp;
        const act = Data.computeEnzymeActivity(t);
        const o2 = Data.computeO2VolumeMl(t);
        setTxt('val-fe-temp', `${t}°C`);
        setTxt('kpi-enz-1', `${t}°C`);
        setTxt('kpi-enz-2', `%${act}`);
        setTxt('kpi-enz-3', `${o2} mL`);
        setTxt('kpi-enz-4', t >= 68 ? 'Denatüre!' : t >= 30 && t <= 42 ? 'Optimum' : t < 15 ? 'Yavaş' : 'Orta');
        Charts.drawEnzymeCurve(document.getElementById('main-chart'), t, Data.computeEnzymeActivity);
      }
    } else if (state.activeExp === 'microorganism') {
      const allSafe = Object.values(state.micro.safety).every(Boolean);
      activeSceneCtrl.updateState({ ...state.micro, allSafe });

      if (state.micro.subMode === 'agar') {
        const hEl = document.getElementById('val-micro-hours');
        if (hEl) hEl.textContent = `${state.micro.hours} sa`;
        const pl = Data.AGAR_PLATES.find((p) => p.id === state.micro.selectedPlateId) || Data.AGAR_PLATES[0];
        const cfu = Data.computePlateCfu(pl, state.micro.hours, state.micro.incTemp);
        setTxt('kpi-m-1', pl.short);
        setTxt('kpi-m-2', `${cfu} CFU`);
        setTxt('kpi-m-3', `${state.micro.incTemp}°C`);
        setTxt('kpi-m-4', allSafe ? 'Güvenli ✓' : 'Eksik!');
        setTxt('plate-morph-note', pl.morphology);

        Charts.drawBarChart(document.getElementById('main-chart'), {
          title: 'Koloni Sayısı Karşılaştırması (CFU)',
          unit: '',
          maxVal: 210,
          items: Data.AGAR_PLATES.map((p) => {
            const val = Data.computePlateCfu(p, state.micro.hours, state.micro.incTemp);
            return {
              label: p.short.split(' ')[0],
              value: val,
              display: String(val),
              color: val > 100 ? '#f87171' : val > 25 ? '#fbbf24' : '#34d399',
              highlight: p.id === pl.id
            };
          })
        });
      } else {
        const sp = Data.SPECIMENS[state.micro.specimen] || Data.SPECIMENS.onion;
        const clarity = Math.max(0, 100 - Math.abs(state.micro.focus - 50) * 2);
        setTxt('val-micro-focus', `${state.micro.focus}%`);
        setTxt('kpi-sc-1', sp.short);
        setTxt('kpi-sc-2', `${state.micro.magnification}×`);
        setTxt('kpi-sc-3', `%${clarity}`);
        setTxt('kpi-sc-4', state.micro.stained ? 'Boyalı' : 'Boyasız');
        setTxt('specimen-note', sp.description);
        eyepieceMeta.textContent = `${sp.short} • ${state.micro.magnification}× • Netlik %${clarity}`;
        Scenes.renderEyepiece(eyepieceCanvas, state.micro);
      }
    }

    if (engine && engine.refreshMinecraftStyle) {
      engine.refreshMinecraftStyle();
    }
  }

  function setTxt(id, txt) {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  }

  function renderSidebar() {
    const exp = Data.EXPERIMENTS[state.activeExp];
    let controlsHtml = '';
    let metricsHtml = '';
    let chartHtml = '<canvas id="main-chart" class="chart-canvas"></canvas>';

    if (state.activeExp === 'germination') {
      const g = state.germ;
      let factorControl = '';
      if (g.factor === 'salinity') {
        factorControl = `
          <div class="control-row">
            <div class="control-head"><span>Kap C Tuzluluk Oranı</span><span id="val-germ-sal">%${g.salinity.toFixed(1)}</span></div>
            <input type="range" id="inp-germ-sal" min="0" max="3.5" step="0.1" value="${g.salinity}" />
          </div>`;
      } else if (g.factor === 'ph') {
        factorControl = `
          <div class="control-row">
            <div class="control-head"><span>Kap C Çözelti pH</span><span id="val-germ-ph">${g.ph.toFixed(1)}</span></div>
            <input type="range" id="inp-germ-ph" min="3.0" max="10.0" step="0.1" value="${g.ph}" />
          </div>`;
      } else {
        factorControl = `
          <div class="chip-grid">
            ${Object.entries(Data.LIGHT_PROFILES).map(([k, lp]) => `
              <button type="button" class="chip-btn${g.light === k ? ' active' : ''}" data-light="${k}">
                <span class="swatch" style="background:${lp.hex}"></span>${lp.label.split(' ')[0]}
              </button>`).join('')}
          </div>`;
      }

      controlsHtml = `
        <div class="section-title">Değişken Faktör Seçimi</div>
        <div class="segmented">
          <button type="button" class="seg-btn${g.factor === 'salinity' ? ' active' : ''}" data-gfactor="salinity">Tuzluluk</button>
          <button type="button" class="seg-btn${g.factor === 'ph' ? ' active' : ''}" data-gfactor="ph">pH Değeri</button>
          <button type="button" class="seg-btn${g.factor === 'light' ? ' active' : ''}" data-gfactor="light">Işık Rengi</button>
        </div>
        ${factorControl}
        <div class="control-row">
          <div class="control-head"><span>Deney Günü</span><span id="val-germ-day">${g.day.toFixed(1)} gün</span></div>
          <input type="range" id="inp-germ-day" min="0.5" max="7" step="0.1" value="${g.day}" />
        </div>
        <div class="btn-row">
          <button type="button" class="btn-sm accent" id="btn-play">${state.playing ? '⏸ Durdur' : '▶ Büyümeyi Oynat'}</button>
          <button type="button" class="btn-sm emerald" id="btn-record">+ Deftere Kaydet</button>
        </div>`;

      metricsHtml = `
        <div class="kpi-grid">
          <div class="kpi-box"><div class="kpi-label">Çimlenme</div><div class="kpi-val" id="kpi-g-pct">--</div></div>
          <div class="kpi-box"><div class="kpi-label">Kök Uzunluğu</div><div class="kpi-val" id="kpi-g-root">--</div></div>
          <div class="kpi-box"><div class="kpi-label">Sürgün Boyu</div><div class="kpi-val" id="kpi-g-shoot">--</div></div>
          <div class="kpi-box"><div class="kpi-label">Seçili Kap</div><div class="kpi-val" id="kpi-g-sel">--</div></div>
        </div>`;
    } else if (state.activeExp === 'xylemGeotropism') {
      const xg = state.xylemGeo;
      const subSwitch = `
        <div class="segmented">
          <button type="button" class="seg-btn${xg.subMode === 'xylem' ? ' active' : ''}" data-xgmode="xylem">Su Taşınımı</button>
          <button type="button" class="seg-btn${xg.subMode === 'geotropism' ? ' active' : ''}" data-xgmode="geotropism">Geotropizma</button>
        </div>`;

      if (xg.subMode === 'xylem') {
        controlsHtml = `${subSwitch}
          <div class="section-title">Boya Rengi</div>
          <div class="chip-grid">
            ${Object.entries(Data.DYE_PROFILES).map(([k, d]) => `
              <button type="button" class="chip-btn${xg.dye === k ? ' active' : ''}" data-dye="${k}">
                <span class="swatch" style="background:${d.hex}"></span>${d.label}
              </button>`).join('')}
          </div>
          <div class="control-row">
            <div class="control-head"><span>Geçen Süre</span><span id="val-xg-hours">${xg.hours} sa</span></div>
            <input type="range" id="inp-xg-hours" min="1" max="24" step="1" value="${xg.hours}" />
          </div>
          <div class="control-row">
            <div class="control-head"><span>Terleme (Rüzgâr/Işık)</span><span id="val-xg-transp">${xg.transpiration.toFixed(1)}×</span></div>
            <input type="range" id="inp-xg-transp" min="0.4" max="1.8" step="0.1" value="${xg.transpiration}" />
          </div>
          <div class="btn-row">
            <button type="button" class="btn-sm${xg.showCrossSection ? ' active' : ''}" id="btn-xylem-cut">${xg.showCrossSection ? '✂ Kesit: Açık' : '✂ Kesit: Kapalı'}</button>
            <button type="button" class="btn-sm accent" id="btn-play">${state.playing ? '⏸ Durdur' : '▶ Oynat'}</button>
            <button type="button" class="btn-sm emerald" id="btn-record">+ Kaydet</button>
          </div>`;

        metricsHtml = `
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Yükseklik</div><div class="kpi-val" id="kpi-xg-1">--</div></div>
            <div class="kpi-box"><div class="kpi-label">İlerleme</div><div class="kpi-val" id="kpi-xg-2">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Hız</div><div class="kpi-val" id="kpi-xg-3">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Karanfil Renk</div><div class="kpi-val" id="kpi-xg-4">--</div></div>
          </div>`;
      } else {
        controlsHtml = `${subSwitch}
          <div class="control-row">
            <div class="control-head"><span>Kap Eğim Açısı (0°=Dik, 90°=Yatay)</span><span id="val-xg-tilt">${xg.tiltDeg}°</span></div>
            <input type="range" id="inp-xg-tilt" min="0" max="90" step="5" value="${xg.tiltDeg}" />
          </div>
          <div class="control-row">
            <div class="control-head"><span>Gözlem Süresi</span><span id="val-xg-hours">${xg.hours} sa</span></div>
            <input type="range" id="inp-xg-hours" min="2" max="72" step="2" value="${xg.hours}" />
          </div>
          <div class="btn-row">
            <button type="button" class="btn-sm${xg.showAuxin ? ' active' : ''}" id="btn-auxin">${xg.showAuxin ? '● Oksin: Açık' : '○ Oksin: Kapalı'}</button>
            <button type="button" class="btn-sm accent" id="btn-play">${state.playing ? '⏸ Durdur' : '▶ Oynat'}</button>
            <button type="button" class="btn-sm emerald" id="btn-record">+ Kaydet</button>
          </div>`;

        metricsHtml = `
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Kök Yönelimi (↓)</div><div class="kpi-val" id="kpi-xg-1">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Gövde Yönelimi (↑)</div><div class="kpi-val" id="kpi-xg-2">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Alt Yüzey Oksin</div><div class="kpi-val" id="kpi-xg-3">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Üst Yüzey Oksin</div><div class="kpi-val" id="kpi-xg-4">--</div></div>
          </div>`;
      }
    } else if (state.activeExp === 'foodEnzyme') {
      const fe = state.foodEnz;
      const subSwitch = `
        <div class="segmented">
          <button type="button" class="seg-btn${fe.subMode === 'food' ? ' active' : ''}" data-femode="food">Besin Testleri</button>
          <button type="button" class="seg-btn${fe.subMode === 'enzyme' ? ' active' : ''}" data-femode="enzyme">Enzim (Katalaz)</button>
        </div>`;

      if (fe.subMode === 'food') {
        controlsHtml = `${subSwitch}
          <div class="section-title">Ayıraç Türü</div>
          <div class="segmented">
            <button type="button" class="seg-btn${fe.testType === 'starch' ? ' active' : ''}" data-test="starch">Nişasta (İyot)</button>
            <button type="button" class="seg-btn${fe.testType === 'vitC' ? ' active' : ''}" data-test="vitC">C Vitamini (DCPIP)</button>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-sm accent" id="btn-drop-all">💧 Tümüne Damlat</button>
            <button type="button" class="btn-sm" id="btn-reset-tubes">↺ Temizle</button>
            <button type="button" class="btn-sm emerald" id="btn-record">+ Kaydet</button>
          </div>
          <div class="exp-desc" id="food-sample-note" style="font-size:11.5px;color:#cbd5e1;"></div>`;

        metricsHtml = `
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Örnek</div><div class="kpi-val" id="kpi-fe-1" style="font-size:13px">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Miktar</div><div class="kpi-val" id="kpi-fe-2">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Sonuç</div><div class="kpi-val" id="kpi-fe-3" style="font-size:13px">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Test Edilen</div><div class="kpi-val" id="kpi-fe-4">--</div></div>
          </div>`;
      } else {
        controlsHtml = `${subSwitch}
          <div class="control-row">
            <div class="control-head"><span>Özel Tüp Sıcaklığı</span><span id="val-fe-temp">${fe.customTemp}°C</span></div>
            <input type="range" id="inp-fe-temp" min="0" max="95" step="1" value="${fe.customTemp}" />
          </div>
          <div class="btn-row">
            <button type="button" class="btn-sm accent" id="btn-start-enz">🫧 H₂O₂ Reaksiyonu</button>
            <button type="button" class="btn-sm emerald" id="btn-record">+ Kaydet</button>
          </div>`;

        metricsHtml = `
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Seçili Sıcaklık</div><div class="kpi-val" id="kpi-enz-1">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Bağıl Hız</div><div class="kpi-val" id="kpi-enz-2">--</div></div>
            <div class="kpi-box"><div class="kpi-label">O₂ Çıkışı</div><div class="kpi-val" id="kpi-enz-3">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Durum</div><div class="kpi-val" id="kpi-enz-4" style="font-size:13px">--</div></div>
          </div>`;
      }
    } else if (state.activeExp === 'microorganism') {
      const m = state.micro;
      const allSafe = Object.values(m.safety).every(Boolean);
      const subSwitch = `
        <div class="segmented">
          <button type="button" class="seg-btn${m.subMode === 'agar' ? ' active' : ''}" data-mmode="agar">Agar &amp; Hijyen</button>
          <button type="button" class="seg-btn${m.subMode === 'microscope' ? ' active' : ''}" data-mmode="microscope">3D Mikroskop</button>
        </div>`;

      const safetyBox = `
        <div class="card">
          <div class="section-title">Güvenlik &amp; Sterilizasyon Kuralları</div>
          <div class="safety-list">
            ${Data.SAFETY_CHECKLIST.map((item) => `
              <label class="safety-item">
                <input type="checkbox" data-safety="${item.id}" ${m.safety[item.id] ? 'checked' : ''} />
                <span>${item.label}</span>
              </label>`).join('')}
          </div>
          <div class="safety-status ${allSafe ? 'ok' : 'warn'}">
            ${allSafe ? '✓ Tüm biyogüvenlik kuralları onaylandı (mühürler yeşil).' : '⚠ Güvenlik maddelerini tamamla (mühürler sarı uyarıda).'}
          </div>
        </div>`;

      if (m.subMode === 'agar') {
        controlsHtml = `${subSwitch}
          <div class="control-row">
            <div class="control-head"><span>İnkübasyon Süresi</span><span id="val-micro-hours">${m.hours} sa</span></div>
            <input type="range" id="inp-micro-hours" min="4" max="72" step="2" value="${m.hours}" />
          </div>
          <div class="segmented">
            <button type="button" class="seg-btn${m.incTemp === 20 ? ' active' : ''}" data-itemp="20">20°C (Oda)</button>
            <button type="button" class="seg-btn${m.incTemp === 37 ? ' active' : ''}" data-itemp="37">37°C (İnkübatör)</button>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-sm accent" id="btn-play">${state.playing ? '⏸ Durdur' : '▶ Üremeyi Oynat'}</button>
            <button type="button" class="btn-sm emerald" id="btn-record">+ Kaydet</button>
          </div>
          <div class="exp-desc" id="plate-morph-note" style="font-size:11.5px;color:#cbd5e1;"></div>`;

        metricsHtml = `
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Seçili Plak</div><div class="kpi-val" id="kpi-m-1" style="font-size:13px">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Koloni</div><div class="kpi-val" id="kpi-m-2">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Sıcaklık</div><div class="kpi-val" id="kpi-m-3">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Güvenlik</div><div class="kpi-val" id="kpi-m-4" style="font-size:13px">--</div></div>
          </div>`;
        controlsHtml += safetyBox;
      } else {
        controlsHtml = `${subSwitch}
          <div class="section-title">Preparat Örneği</div>
          <div class="chip-grid">
            ${Object.values(Data.SPECIMENS).map((sp) => `
              <button type="button" class="chip-btn${m.specimen === sp.id ? ' active' : ''}" data-spec="${sp.id}">${sp.short}</button>`).join('')}
          </div>
          <div class="section-title">Büyütme (Objektif)</div>
          <div class="segmented">
            <button type="button" class="seg-btn${m.magnification === 40 ? ' active' : ''}" data-mag="40">40× (4×)</button>
            <button type="button" class="seg-btn${m.magnification === 100 ? ' active' : ''}" data-mag="100">100× (10×)</button>
            <button type="button" class="seg-btn${m.magnification === 400 ? ' active' : ''}" data-mag="400">400× (40×)</button>
          </div>
          <div class="control-row">
            <div class="control-head"><span>Odaklama (Makro / Mikro)</span><span id="val-micro-focus">${m.focus}%</span></div>
            <input type="range" id="inp-micro-focus" min="10" max="90" step="1" value="${m.focus}" />
          </div>
          <div class="btn-row">
            <button type="button" class="btn-sm${m.stained ? ' active' : ''}" id="btn-stain">${m.stained ? '🔵 Metilen Mavisi: Açık' : '⚪ Boyasız'}</button>
            <button type="button" class="btn-sm emerald" id="btn-record">+ Kaydet</button>
          </div>
          <div class="exp-desc" id="specimen-note" style="font-size:11.5px;color:#cbd5e1;"></div>`;

        metricsHtml = `
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Preparat</div><div class="kpi-val" id="kpi-sc-1" style="font-size:13px">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Büyütme</div><div class="kpi-val" id="kpi-sc-2">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Netlik</div><div class="kpi-val" id="kpi-sc-3">--</div></div>
            <div class="kpi-box"><div class="kpi-label">Boyama</div><div class="kpi-val" id="kpi-sc-4" style="font-size:13px">--</div></div>
          </div>`;
        chartHtml = '';
      }
    }

    const rRef = exp.renderRef;
    sidebarEl.innerHTML = `
      <div class="card">
        <span class="exp-badge">${exp.category}</span>
        <h1 class="exp-title">${exp.title}</h1>
        <div class="source-quote">${exp.imageSourceNote}</div>
        <p class="exp-desc">${exp.summary}</p>
      </div>

      <div class="card">
        <div class="section-title">İnteraktif Deney Kontrolleri</div>
        ${controlsHtml}
      </div>

      <div class="card">
        <div class="section-title">Canlı Ölçümler &amp; Veri Grafiği</div>
        ${metricsHtml}
        ${chartHtml}
      </div>

      <div class="card">
        <div class="section-title">Stüdyo 3D Render Önizleme <span style="color:#38bdf8">HD</span></div>
        <button type="button" class="render-thumb-btn" id="open-exp-render-btn">
          <img src="${rRef.src}" alt="${rRef.title}" />
          <div class="render-thumb-overlay">
            <span>${rRef.subtitle}</span>
            <span>Büyüt ↗</span>
          </div>
        </button>
      </div>

      <div class="tip-box">${exp.scienceFairTip}</div>

      <div class="card student-card">
        <div class="section-title">Öğrenci Bilgileri</div>
        <div class="student-grid">
          <div class="student-row"><span class="st-lbl">Okul</span><strong class="st-val">Gölhisar Fen Lisesi</strong></div>
          <div class="student-row"><span class="st-lbl">Ad Soyad</span><strong class="st-val">Yunus Efe Eryılmaz</strong></div>
          <div class="student-row"><span class="st-lbl">Sınıf</span><strong class="st-val">9/A</strong></div>
          <div class="student-row"><span class="st-lbl">Numara</span><strong class="st-val">821</strong></div>
        </div>
      </div>
    `;

    bindSidebarEvents(rRef);
  }

  function bindSidebarEvents(rRef) {
    const on = (sel, evt, fn) => {
      sidebarEl.querySelectorAll(sel).forEach((el) => el.addEventListener(evt, fn));
    };

    // Ortak butonlar
    const playBtn = document.getElementById('btn-play');
    if (playBtn) playBtn.addEventListener('click', togglePlay);

    const recBtn = document.getElementById('btn-record');
    if (recBtn) recBtn.addEventListener('click', recordObservation);

    const renderBtn = document.getElementById('open-exp-render-btn');
    if (renderBtn) {
      renderBtn.addEventListener('click', () => openLightbox(rRef.src, rRef.title, rRef.description, rRef.experimentId));
    }

    // Deney 1
    on('[data-gfactor]', 'click', (e) => {
      state.germ.factor = e.currentTarget.dataset.gfactor;
      renderSidebar();
      syncSceneAndCharts();
    });
    on('[data-light]', 'click', (e) => {
      state.germ.light = e.currentTarget.dataset.light;
      renderSidebar();
      syncSceneAndCharts();
    });
    const salInp = document.getElementById('inp-germ-sal');
    if (salInp) salInp.addEventListener('input', (e) => {
      state.germ.salinity = parseFloat(e.target.value);
      setTxt('val-germ-sal', `%${state.germ.salinity.toFixed(1)}`);
      syncSceneAndCharts();
    });
    const phInp = document.getElementById('inp-germ-ph');
    if (phInp) phInp.addEventListener('input', (e) => {
      state.germ.ph = parseFloat(e.target.value);
      setTxt('val-germ-ph', state.germ.ph.toFixed(1));
      syncSceneAndCharts();
    });
    const dayInp = document.getElementById('inp-germ-day');
    if (dayInp) dayInp.addEventListener('input', (e) => {
      state.germ.day = parseFloat(e.target.value);
      syncSceneAndCharts();
    });

    // Deney 2
    on('[data-xgmode]', 'click', (e) => {
      stopPlay();
      state.xylemGeo.subMode = e.currentTarget.dataset.xgmode;
      state.xylemGeo.hours = state.xylemGeo.subMode === 'xylem' ? 14 : 48;
      applyActiveStageLayout();
      setCameraPresetByKey('overview', false);
      renderSidebar();
      syncSceneAndCharts();
    });
    on('[data-dye]', 'click', (e) => {
      state.xylemGeo.dye = e.currentTarget.dataset.dye;
      renderSidebar();
      syncSceneAndCharts();
    });
    const xghInp = document.getElementById('inp-xg-hours');
    if (xghInp) xghInp.addEventListener('input', (e) => {
      state.xylemGeo.hours = parseFloat(e.target.value);
      syncSceneAndCharts();
    });
    const trInp = document.getElementById('inp-xg-transp');
    if (trInp) trInp.addEventListener('input', (e) => {
      state.xylemGeo.transpiration = parseFloat(e.target.value);
      setTxt('val-xg-transp', `${state.xylemGeo.transpiration.toFixed(1)}×`);
      syncSceneAndCharts();
    });
    const cutBtn = document.getElementById('btn-xylem-cut');
    if (cutBtn) cutBtn.addEventListener('click', () => {
      state.xylemGeo.showCrossSection = !state.xylemGeo.showCrossSection;
      renderSidebar();
      syncSceneAndCharts();
    });
    const tiltInp = document.getElementById('inp-xg-tilt');
    if (tiltInp) tiltInp.addEventListener('input', (e) => {
      state.xylemGeo.tiltDeg = parseInt(e.target.value, 10);
      setTxt('val-xg-tilt', `${state.xylemGeo.tiltDeg}°`);
      syncSceneAndCharts();
    });
    const auxBtn = document.getElementById('btn-auxin');
    if (auxBtn) auxBtn.addEventListener('click', () => {
      state.xylemGeo.showAuxin = !state.xylemGeo.showAuxin;
      renderSidebar();
      syncSceneAndCharts();
    });

    // Deney 3
    on('[data-femode]', 'click', (e) => {
      stopPlay();
      clearDropAllTimer();
      state.foodEnz.subMode = e.currentTarget.dataset.femode;
      applyActiveStageLayout();
      setCameraPresetByKey('overview', false);
      renderSidebar();
      syncSceneAndCharts();
    });
    on('[data-test]', 'click', (e) => {
      clearDropAllTimer();
      state.foodEnz.testType = e.currentTarget.dataset.test;
      state.foodEnz.testedFoodIds = new Set(Data.FOOD_SAMPLES.map((s) => s.id));
      renderSidebar();
      syncSceneAndCharts();
    });
    const dropAllBtn = document.getElementById('btn-drop-all');
    if (dropAllBtn) dropAllBtn.addEventListener('click', () => {
      clearDropAllTimer();
      state.foodEnz.testedFoodIds = new Set();
      syncSceneAndCharts();
      activeSceneCtrl.triggerDropperAnimation([0, 1, 2, 3, 4], state.foodEnz.testType);
      Data.FOOD_SAMPLES.forEach((s) => state.foodEnz.testedFoodIds.add(s.id));
      dropAllTimerId = setTimeout(() => {
        dropAllTimerId = null;
        if (state.activeExp === 'foodEnzyme' && state.foodEnz.subMode === 'food') {
          syncSceneAndCharts();
        }
      }, 3900);
      showToast('Damlalık tüm tüplere ayıraç damlatıyor...');
    });
    const rstTubesBtn = document.getElementById('btn-reset-tubes');
    if (rstTubesBtn) rstTubesBtn.addEventListener('click', () => {
      clearDropAllTimer();
      state.foodEnz.testedFoodIds = new Set();
      syncSceneAndCharts();
    });
    const tempInp = document.getElementById('inp-fe-temp');
    if (tempInp) tempInp.addEventListener('input', (e) => {
      state.foodEnz.customTemp = parseInt(e.target.value, 10);
      syncSceneAndCharts();
    });
    const startEnzBtn = document.getElementById('btn-start-enz');
    if (startEnzBtn) startEnzBtn.addEventListener('click', () => {
      state.foodEnz.reactionActive = true;
      activeSceneCtrl.startReaction();
      syncSceneAndCharts();
      showToast('H₂O₂ eklendi — O₂ köpük çıkışı başladı!');
    });

    // Deney 4
    on('[data-mmode]', 'click', (e) => {
      stopPlay();
      state.micro.subMode = e.currentTarget.dataset.mmode;
      applyActiveStageLayout();
      setCameraPresetByKey('overview', false);
      renderSidebar();
      syncSceneAndCharts();
    });
    on('[data-safety]', 'change', (e) => {
      state.micro.safety[e.target.dataset.safety] = e.target.checked;
      saveSafety();
      renderSidebar();
      syncSceneAndCharts();
    });
    const mhInp = document.getElementById('inp-micro-hours');
    if (mhInp) mhInp.addEventListener('input', (e) => {
      state.micro.hours = parseInt(e.target.value, 10);
      syncSceneAndCharts();
    });
    on('[data-itemp]', 'click', (e) => {
      state.micro.incTemp = parseInt(e.currentTarget.dataset.itemp, 10);
      renderSidebar();
      syncSceneAndCharts();
    });
    on('[data-spec]', 'click', (e) => {
      state.micro.specimen = e.currentTarget.dataset.spec;
      renderSidebar();
      syncSceneAndCharts();
    });
    on('[data-mag]', 'click', (e) => {
      state.micro.magnification = parseInt(e.currentTarget.dataset.mag, 10);
      renderSidebar();
      syncSceneAndCharts();
    });
    const focusInp = document.getElementById('inp-micro-focus');
    if (focusInp) focusInp.addEventListener('input', (e) => {
      state.micro.focus = parseInt(e.target.value, 10);
      syncSceneAndCharts();
    });
    const stainBtn = document.getElementById('btn-stain');
    if (stainBtn) stainBtn.addEventListener('click', () => {
      state.micro.stained = !state.micro.stained;
      renderSidebar();
      syncSceneAndCharts();
    });
  }

  function recordObservation() {
    const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    let row = null;
    if (state.activeExp === 'germination') {
      const cfgs = Data.getGerminationDishConfigs(state.germ);
      const c = cfgs.find((d) => d.id === state.germ.selectedDish) || cfgs[2];
      const m = Data.computeGerminationMetrics(state.germ.day, c.salinity, c.ph, c.light);
      row = { time: timeStr, exp: 'Tohum Çimlenmesi', param: `${c.label} (${c.sub}, ${state.germ.day} gün)`, result: `%${m.germinationPct} çimlenme, Kök ${m.rootLengthMm} mm` };
    } else if (state.activeExp === 'xylemGeotropism') {
      if (state.xylemGeo.subMode === 'xylem') {
        const m = Data.computeXylemMetrics(state.xylemGeo.hours, state.xylemGeo.transpiration);
        row = { time: timeStr, exp: 'Odun Borularında Su Taşınımı', param: `${state.xylemGeo.hours} sa, terleme ${state.xylemGeo.transpiration}×`, result: `${m.heightCm} cm (${m.speedCmPerHr} cm/sa)` };
      } else {
        const m = Data.computeGeotropismMetrics(state.xylemGeo.hours, state.xylemGeo.tiltDeg);
        row = { time: timeStr, exp: 'Geotropizma', param: `${state.xylemGeo.tiltDeg}° eğim, ${state.xylemGeo.hours} sa`, result: `Kök ↓${m.rootCurveDeg}°, Gövde ↑${m.shootCurveDeg}°` };
      }
    } else if (state.activeExp === 'foodEnzyme') {
      if (state.foodEnz.subMode === 'food') {
        const s = Data.FOOD_SAMPLES.find((x) => x.id === state.foodEnz.selectedFoodId) || Data.FOOD_SAMPLES[2];
        const t = state.foodEnz.testType === 'starch' ? 'Nişasta' : 'C Vitamini';
        row = { time: timeStr, exp: `Besin (${t})`, param: s.name, result: state.foodEnz.testType === 'starch' ? `%${s.starch}` : `${s.vitC} mg/100g` };
      } else {
        const act = Data.computeEnzymeActivity(state.foodEnz.customTemp);
        const o2 = Data.computeO2VolumeMl(state.foodEnz.customTemp);
        row = { time: timeStr, exp: 'Katalaz Enzimi', param: `${state.foodEnz.customTemp}°C`, result: `%${act} hız, ${o2} mL O₂` };
      }
    } else {
      if (state.micro.subMode === 'agar') {
        const p = Data.AGAR_PLATES.find((x) => x.id === state.micro.selectedPlateId) || Data.AGAR_PLATES[0];
        const cfu = Data.computePlateCfu(p, state.micro.hours, state.micro.incTemp);
        row = { time: timeStr, exp: 'Agar Hijyen', param: `${p.name} (${state.micro.hours} sa, ${state.micro.incTemp}°C)`, result: `${cfu} CFU` };
      } else {
        const sp = Data.SPECIMENS[state.micro.specimen];
        row = { time: timeStr, exp: 'Mikroskop', param: `${sp.short}, ${state.micro.magnification}×`, result: state.micro.stained ? 'Metilen mavisi boyalı' : 'Boyasız' };
      }
    }
    state.notebook.unshift(row);
    saveNotebook();
    updateBadges();
    showToast('Ölçüm Gözlem Defterine eklendi!');
  }

  function captureLiveRender() {
    const exp = Data.EXPERIMENTS[state.activeExp];
    const subTxt = `${exp.title} • ${new Date().toLocaleTimeString('tr-TR')}`;
    const dataUrl = engine.captureRenderPNG(exp.title, subTxt);
    const flash = document.getElementById('shutter-flash');
    flash.classList.add('flash');
    setTimeout(() => flash.classList.remove('flash'), 60);

    const item = {
      id: `snap_${Date.now()}`,
      experimentId: state.activeExp,
      title: `${exp.shortTitle} — Canlı 3D Çekim`,
      subtitle: subTxt,
      src: dataUrl,
      description: 'Three.js WebGL sahnesinden kullanıcının doğrudan oluşturduğu yüksek kaliteli anlık render.'
    };
    state.capturedRenders.unshift(item);
    updateBadges();
    showToast('📸 Canlı 3D Render alındı ve galeriye eklendi!');
    openLightbox(item.src, item.title, item.description, item.experimentId);
  }

  function openLightbox(src, title, desc, expId) {
    document.getElementById('lightbox-img').src = src;
    document.getElementById('lightbox-title').textContent = title;
    document.getElementById('lightbox-desc').textContent = desc;
    const dl = document.getElementById('lightbox-download');
    dl.href = src;
    dl.download = `${(expId || 'biyolab')}_render.png`;
    const openBtn = document.getElementById('lightbox-open-scene');
    openBtn.onclick = () => {
      closeModal('lightbox-modal');
      closeModal('gallery-modal');
      if (expId && Data.EXPERIMENTS[expId]) switchExperiment(expId);
    };
    document.getElementById('lightbox-modal').classList.add('open');
  }

  function openGallery() {
    const body = document.getElementById('gallery-body');
    const studioHtml = `
      <div>
        <div class="section-title" style="margin-bottom:10px">Fotogerçekçi Stüdyo 3D Renderlar (${Data.STUDIO_RENDERS.length})</div>
        <div class="gallery-grid">
          ${Data.STUDIO_RENDERS.map((r) => `
            <div class="gallery-card">
              <img src="${r.src}" alt="${r.title}" data-lb-studio="${r.id}" />
              <div class="gallery-card-body">
                <h3>${r.title}</h3>
                <p>${r.description}</p>
                <div class="btn-row">
                  <button type="button" class="btn-sm" data-lb-studio="${r.id}">Büyüt</button>
                  <a class="btn-sm" style="text-align:center;text-decoration:none;" href="${r.src}" download="${r.id}.png">PNG İndir</a>
                  <button type="button" class="btn-sm accent" data-goto-exp="${r.experimentId}">3D Sahneyi Aç</button>
                </div>
              </div>
            </div>`).join('')}
        </div>
      </div>`;

    const userHtml = state.capturedRenders.length
      ? `<div>
          <div class="section-title" style="margin-bottom:10px">Anlık Aldığım 3D WebGL Renderlar (${state.capturedRenders.length})</div>
          <div class="gallery-grid">
            ${state.capturedRenders.map((r) => `
              <div class="gallery-card">
                <img src="${r.src}" alt="${r.title}" data-lb-snap="${r.id}" />
                <div class="gallery-card-body">
                  <h3>${r.title}</h3>
                  <p>${r.subtitle}</p>
                  <div class="btn-row">
                    <button type="button" class="btn-sm" data-lb-snap="${r.id}">Büyüt</button>
                    <a class="btn-sm accent" style="text-align:center;text-decoration:none;" href="${r.src}" download="${r.id}.png">PNG İndir</a>
                  </div>
                </div>
              </div>`).join('')}
          </div>
        </div>`
      : `<div class="empty-state">Henüz canlı 3D WebGL çekimi almadın. Sağ üstteki <strong>"📸 3D Render Al (PNG)"</strong> butonuna tıklayarak herhangi bir açıdan anlık render oluşturabilirsin.</div>`;

    body.innerHTML = studioHtml + userHtml;

    body.querySelectorAll('[data-lb-studio]').forEach((el) => {
      el.addEventListener('click', () => {
        const r = Data.STUDIO_RENDERS.find((x) => x.id === el.dataset.lbStudio);
        if (r) openLightbox(r.src, r.title, r.description, r.experimentId);
      });
    });
    body.querySelectorAll('[data-lb-snap]').forEach((el) => {
      el.addEventListener('click', () => {
        const r = state.capturedRenders.find((x) => x.id === el.dataset.lbSnap);
        if (r) openLightbox(r.src, r.title, r.description, r.experimentId);
      });
    });
    body.querySelectorAll('[data-goto-exp]').forEach((el) => {
      el.addEventListener('click', () => {
        closeModal('gallery-modal');
        switchExperiment(el.dataset.gotoExp);
      });
    });

    document.getElementById('gallery-modal').classList.add('open');
  }

  function openNotebook() {
    const body = document.getElementById('notebook-body');
    if (!state.notebook.length) {
      body.innerHTML = '<div class="empty-state">Henüz kayıtlı gözlem yok. Deney panelindeki <strong>"+ Deftere Kaydet"</strong> butonuna tıklayarak ölçümlerini biriktirebilir ve CSV olarak dışa aktarabilirsin.</div>';
    } else {
      body.innerHTML = `
        <div class="btn-row" style="justify-content:flex-end">
          <button type="button" class="btn-sm accent" style="flex:0 0 auto" id="btn-export-csv">⬇ CSV İndir (Excel uyumlu)</button>
          <button type="button" class="btn-sm" style="flex:0 0 auto" id="btn-clear-nb">Listeyi Temizle</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Saat</th><th>Deney</th><th>Parametreler</th><th>Sonuç</th></tr></thead>
            <tbody>
              ${state.notebook.map((n) => `<tr><td>${n.time}</td><td><strong>${n.exp}</strong></td><td>${n.param}</td><td>${n.result}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>`;
      document.getElementById('btn-export-csv').addEventListener('click', exportCsv);
      document.getElementById('btn-clear-nb').addEventListener('click', () => {
        state.notebook = [];
        saveNotebook();
        updateBadges();
        openNotebook();
      });
    }
    document.getElementById('notebook-modal').classList.add('open');
  }

  function exportCsv() {
    const header = ['Saat', 'Deney', 'Parametreler', 'Sonuc'];
    const lines = [header.join(';')].concat(
      state.notebook.map((r) => [r.time, r.exp, r.param, r.result].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))
    );
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'biyolab_gozlem_defteri.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV indirildi!');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  function init() {
    const canvas = document.getElementById('lab-canvas');
    const labelLayer = document.getElementById('label-layer');
    engine = new Eng.LabEngine(canvas, labelLayer, {
      onObjectClick: handleObjectClick
    });

    // Kamera preset butonları
    document.querySelectorAll('#cam-toolbar [data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => setCameraPresetByKey(btn.dataset.cam, false));
    });
    document.getElementById('reset-cam-btn').addEventListener('click', () => setCameraPresetByKey('overview', false));
    document.getElementById('toggle-labels-btn').addEventListener('click', (e) => {
      state.showLabels = !state.showLabels;
      engine.setShowLabels(state.showLabels);
      e.currentTarget.classList.toggle('active', state.showLabels);
      e.currentTarget.textContent = state.showLabels ? 'Etiketler' : 'Etiket Kapalı';
    });

    const autoBtn = document.getElementById('toggle-autorotate-btn');
    if (autoBtn) {
      autoBtn.addEventListener('click', (e) => {
        state.autoRotate = !state.autoRotate;
        engine.setAutoRotate(state.autoRotate);
        e.currentTarget.classList.toggle('active', state.autoRotate);
        showToast(state.autoRotate ? '🔄 360° otomatik döndürme açıldı' : 'Otomatik döndürme kapatıldı');
      });
    }

    const lightOrder = ['studio', 'neon', 'daylight'];
    const lightLabels = { studio: '💡 Stüdyo', neon: '✨ Floresan', daylight: '☀️ Gün Işığı' };
    const lightBtn = document.getElementById('cycle-light-btn');
    if (lightBtn) {
      lightBtn.addEventListener('click', (e) => {
        const nextIdx = (lightOrder.indexOf(state.lightMood) + 1) % lightOrder.length;
        state.lightMood = lightOrder[nextIdx];
        engine.setLightingMood(state.lightMood);
        e.currentTarget.textContent = lightLabels[state.lightMood];
        e.currentTarget.classList.toggle('active', state.lightMood !== 'studio');
        showToast(`Işık modu: ${lightLabels[state.lightMood]}`);
      });
    }

    const boardBtn = document.getElementById('toggle-board-btn');
    if (boardBtn) {
      boardBtn.classList.toggle('active', state.showBoard);
      engine.setShowBoard(state.showBoard);
      boardBtn.addEventListener('click', (e) => {
        state.showBoard = !state.showBoard;
        engine.setShowBoard(state.showBoard);
        e.currentTarget.classList.toggle('active', state.showBoard);
        showToast(state.showBoard ? '3D NanoBanana render panosu açıldı' : '3D pano gizlendi');
      });
    }

    const expandBtn = document.getElementById('mobile-expand-btn');
    const workspaceEl = document.getElementById('workspace');
    if (expandBtn && workspaceEl) {
      expandBtn.addEventListener('click', (e) => {
        state.vpExpanded = !state.vpExpanded;
        workspaceEl.classList.toggle('vp-expanded', state.vpExpanded);
        e.currentTarget.classList.toggle('active', state.vpExpanded);
        e.currentTarget.textContent = state.vpExpanded ? '⤡ Daralt' : '⤢ Genişlet';
        setTimeout(() => engine.resize(), 80);
        setTimeout(() => engine.resize(), 280);
      });
    }

    // Blender 5.3 + NanoBanana UV Skin Stüdyosu Kontrolleri
    function refreshUVInspector() {
      if (!window.BiyoUVStudio) return;
      const showGrid = document.getElementById('chk-uv-grid') ? document.getElementById('chk-uv-grid').checked : true;
      window.BiyoUVStudio.drawUVAtlasInspector(document.getElementById('uv-canvas-yunus'), 'yunus', showGrid);
      window.BiyoUVStudio.drawUVAtlasInspector(document.getElementById('uv-canvas-botanical'), 'botanical', showGrid);
      window.BiyoUVStudio.drawUVAtlasInspector(document.getElementById('uv-canvas-equipment'), 'equipment', showGrid);
    }

    function openSkinModal() {
      refreshUVInspector();
      document.getElementById('skin-modal').classList.add('open');
    }

    if (window.BiyoUVStudio) {
      window.BiyoUVStudio.preloadAtlases(() => {
        if (window.BiyoAssistant) window.BiyoAssistant.updateAvatar();
        if (engine.refreshUVStyle) engine.refreshUVStyle();
        refreshUVInspector();
      });
    }

    const uvBtn = document.getElementById('toggle-uv-btn');
    if (uvBtn) {
      uvBtn.addEventListener('click', (e) => {
        state.uvEnabled = !state.uvEnabled;
        state.uvParams.enabled = state.uvEnabled;
        if (engine.setBlenderUVMode) engine.setBlenderUVMode(state.uvEnabled);
        e.currentTarget.classList.toggle('active', state.uvEnabled);
        showToast(state.uvEnabled ? '🧊 Blender + NanoBanana UV Skin aktif' : 'Standart düz gölgeleme görünümü');
      });
    }

    const skinModalBtn = document.getElementById('open-skin-modal-btn');
    if (skinModalBtn) skinModalBtn.addEventListener('click', openSkinModal);

    const gridChk = document.getElementById('chk-uv-grid');
    if (gridChk) gridChk.addEventListener('change', refreshUVInspector);

    document.querySelectorAll('[data-uvtint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.uvParams.tint = btn.dataset.uvtint;
        document.querySelectorAll('[data-uvtint]').forEach((b) => b.classList.toggle('active', b === btn));
        if (engine.setUVParams) engine.setUVParams({ tint: state.uvParams.tint });
        showToast(`UV Renk Tonu: ${btn.textContent}`);
      });
    });

    const bindUvSlider = (id, key, lblId, fmt) => {
      const inp = document.getElementById(id);
      if (!inp) return;
      inp.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.uvParams[key] = val;
        setTxt(lblId, fmt(val));
        if (engine.setUVParams) engine.setUVParams({ [key]: val });
      });
    };
    bindUvSlider('inp-uv-scale', 'scale', 'val-uv-scale', (v) => `${v.toFixed(1)}×`);
    bindUvSlider('inp-uv-ox', 'offsetX', 'val-uv-ox', (v) => v.toFixed(2));
    bindUvSlider('inp-uv-oy', 'offsetY', 'val-uv-oy', (v) => v.toFixed(2));
    bindUvSlider('inp-uv-rough', 'roughnessMult', 'val-uv-rough', (v) => `${v.toFixed(2)}×`);

    const rstUvBtn = document.getElementById('btn-uv-reset');
    if (rstUvBtn) {
      rstUvBtn.addEventListener('click', () => {
        state.uvParams = { scale: 1.0, offsetX: 0, offsetY: 0, roughnessMult: 1.0, tint: 'natural', enabled: true };
        document.getElementById('inp-uv-scale').value = 1.0;
        document.getElementById('inp-uv-ox').value = 0;
        document.getElementById('inp-uv-oy').value = 0;
        document.getElementById('inp-uv-rough').value = 1.0;
        setTxt('val-uv-scale', '1.0×');
        setTxt('val-uv-ox', '0.00');
        setTxt('val-uv-oy', '0.00');
        setTxt('val-uv-rough', '1.0×');
        document.querySelectorAll('[data-uvtint]').forEach((b) => b.classList.toggle('active', b.dataset.uvtint === 'natural'));
        if (engine.setUVParams) engine.setUVParams(state.uvParams);
        showToast('UV ayarları sıfırlandı');
      });
    }

    const uploadUv = document.getElementById('inp-uv-upload');
    if (uploadUv) {
      uploadUv.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !window.BiyoUVStudio) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            window.BiyoUVStudio.applyCustomUVImage('botanical', img);
            refreshUVInspector();
            if (engine.refreshUVStyle) engine.refreshUVStyle();
            showToast('Özel UV skin haritası 3D sahneye uygulandı!');
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    // Yunus Hoca AI Asistanı
    function getLiveSummary() {
      if (state.activeExp === 'germination') {
        const cfgs = Data.getGerminationDishConfigs(state.germ);
        const c = cfgs.find((d) => d.id === state.germ.selectedDish) || cfgs[2];
        const m = Data.computeGerminationMetrics(state.germ.day, c.salinity, c.ph, c.light);
        return `**Canlı Yorum — Tohum Çimlenmesi:**\nSeçili **${c.label}** (${c.sub}, ${state.germ.day.toFixed(1)}. gün) için çimlenme **%${m.germinationPct}**, ortalama kök uzunluğu **${m.rootLengthMm} mm**, sürgün boyu **${m.shootLengthMm} mm**. ${m.germinationPct < 40 ? 'Stres yüksek olduğu için ozmotik/pH baskısı büyümeyi yavaşlatıyor!' : 'Koşullar çimlenme için oldukça elverişli!'}`;
      }
      if (state.activeExp === 'xylemGeotropism') {
        if (state.xylemGeo.subMode === 'xylem') {
          const m = Data.computeXylemMetrics(state.xylemGeo.hours, state.xylemGeo.transpiration);
          return `**Canlı Yorum — Bitkilerde Su Taşınımı (Odun Boruları):**\n${state.xylemGeo.hours}. saatte boya **${m.heightCm} cm** (%${m.pct}) yükseldi; ortalama hız **${m.speedCmPerHr} cm/saat**. Terleme katsayısı **${state.xylemGeo.transpiration.toFixed(1)}×**.`;
        }
        const m = Data.computeGeotropismMetrics(state.xylemGeo.hours, state.xylemGeo.tiltDeg);
        return `**Canlı Yorum — Geotropizma:**\n**${state.xylemGeo.tiltDeg}°** eğimde (${state.xylemGeo.hours} saat): kök **↓ ${m.rootCurveDeg}°** aşağı, gövde **↑ ${m.shootCurveDeg}°** yukarı yöneldi. Alt yüzeyde oksin oranı **%${m.auxinLowerPct}**.`;
      }
      if (state.activeExp === 'foodEnzyme') {
        if (state.foodEnz.subMode === 'food') {
          const isStarch = state.foodEnz.testType === 'starch';
          const s = Data.FOOD_SAMPLES.find((x) => x.id === state.foodEnz.selectedFoodId) || Data.FOOD_SAMPLES[2];
          return `**Canlı Yorum — Besin Testi (${isStarch ? 'Nişasta' : 'C Vitamini'}):**\nSeçili **${s.name}**: nişasta **%${s.starch}**, C vitamini **${s.vitC} mg/100g**. ${isStarch ? (s.starchNote || s.note) : (s.vitCNote || s.note)}`;
        }
        const act = Data.computeEnzymeActivity(state.foodEnz.customTemp);
        const o2 = Data.computeO2VolumeMl(state.foodEnz.customTemp);
        return `**Canlı Yorum — Katalaz Enzimi:**\nÖzel tüp sıcaklığı **${state.foodEnz.customTemp}°C** → bağıl hız **%${act}**, O₂ çıkışı **${o2} mL**. ${state.foodEnz.customTemp >= 68 ? 'Yüksek ısı nedeniyle enzim **denatüre oldu**!' : '37°C optimuma yaklaştıkça köpük artar!'}`;
      }
      if (state.micro.subMode === 'agar') {
        const p = Data.AGAR_PLATES.find((x) => x.id === state.micro.selectedPlateId) || Data.AGAR_PLATES[0];
        const cfu = Data.computePlateCfu(p, state.micro.hours, state.micro.incTemp);
        return `**Canlı Yorum — Agar & Hijyen:**\n**${p.name}** (${state.micro.hours} sa, ${state.micro.incTemp}°C) → yaklaşık **${cfu} CFU** koloni. ${p.morphology}`;
      }
      const sp = Data.SPECIMENS[state.micro.specimen] || Data.SPECIMENS.onion;
      return `**Canlı Yorum — Mikroskop:**\n**${sp.label}** (${state.micro.magnification}×, odak %${state.micro.focus}, ${state.micro.stained ? 'metilen mavisi boyalı' : 'boyasız'}). ${sp.description}`;
    }

    if (window.BiyoAssistant) {
      window.BiyoAssistant.init({
        getAppContext: () => ({ activeExp: state.activeExp, state, liveSummary: getLiveSummary() }),
        callbacks: { openSkinModal, openGallery, switchExperiment }
      });
    }

    const openAsstBtn = document.getElementById('open-assistant-btn');
    if (openAsstBtn && window.BiyoAssistant) {
      openAsstBtn.addEventListener('click', () => window.BiyoAssistant.toggle());
    }

    document.getElementById('capture-render-btn').addEventListener('click', captureLiveRender);
    document.getElementById('open-gallery-btn').addEventListener('click', openGallery);
    document.getElementById('open-notebook-btn').addEventListener('click', openNotebook);

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg) bg.classList.remove('open');
      });
    });

    loadPersistedState();
    updateBadges();
    switchExperiment('germination');
  }

  window.addEventListener('DOMContentLoaded', init);
})();
