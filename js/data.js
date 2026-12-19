/* BiyoLab 3D — Eğitim İçerikleri, Biyolojik Simülasyon Modelleri ve Stüdyo Render Verileri */
window.BiyoData = (function () {
  const STUDIO_RENDERS = [
    {
      id: 'germination',
      experimentId: 'germination',
      title: 'Tohum Çimlenmesi ve Çevresel Faktörler',
      subtitle: 'Tuzluluk, pH ve LED Işık Spektrumu Deney Düzeneği',
      src: './renders/01_tohum_cimlenmesi.png',
      description: 'Üç cam petri kabında ıslak filtre kâğıdı üzerinde farklı tuzluluk, pH ve ışık koşullarında çimlenen fasulye tohumlarının kök uzunluğu ve filiz gelişim karşılaştırması.',
      tags: ['3D Stüdyo Render', 'Deneysel', 'Gözlemsel']
    },
    {
      id: 'xylemGeotropism',
      experimentId: 'xylemGeotropism',
      title: 'Bitkilerde Su Taşınımı ve Geotropizma',
      subtitle: 'Renkli Su İzleme & Yatay Fide Yönelimi',
      src: './renders/02_su_tasinimi_geotropizma.png',
      description: 'Sol bölümde mavi ve kırmızı boyalı sularda kereviz sapları ile beyaz karanfilin odun borularındaki su taşınımı; sağ bölümde yatay (90°) konumlandırılmış fide kökünün yerçekimine doğru pozitif, gövdesinin negatif geotropizma eğilimi.',
      tags: ['3D Stüdyo Render', 'Modelleme', 'Bitki Fizyolojisi']
    },
    {
      id: 'foodEnzyme',
      experimentId: 'foodEnzyme',
      title: 'Besin Testleri ve Enzim Aktivitesi',
      subtitle: 'İyot/DCPIP Ayıraç Deneyi & Katalaz Su Banyosu',
      src: './renders/03_besin_enzim_testi.png',
      description: 'Meyve/sebze özütlerinde nişasta ve C vitamini tayin tüpleri, damlalık ile ayıraç uygulaması ve farklı sıcaklıklardaki su banyosunda katalaz enziminin oksijen köpüğü oluşum hızı.',
      tags: ['3D Stüdyo Render', 'Biyokimya', 'Karşılaştırmalı']
    },
    {
      id: 'microorganism',
      experimentId: 'microorganism',
      title: 'Mikroorganizma Gözlemi ve Mikroskopi',
      subtitle: 'Agar Hijyen Karşılaştırması & Işık Mikroskobu',
      src: './renders/04_mikroorganizma_gozlemi.png',
      description: 'Arka aydınlatmalı koloni sayım tablası üzerinde el/yüzey hijyeni karşılaştırma agar plakları ve metilen mavisiyle boyanmış preparatı inceleyen bileşik ışık mikroskobu.',
      tags: ['3D Stüdyo Render', 'Mikrobiyoloji', 'Güvenli Deney']
    },
    {
      id: 'blenderCycles',
      experimentId: 'microorganism',
      title: 'Blender 5.3 Cycles — 3D UV Model Stüdyosu',
      subtitle: 'NanoBanana 2×2 UV Skin Haritaları ile Gerçek Cycles Render',
      src: './renders/05_blender_cycles_studio.png',
      description: 'Blender 5.3 ile modellenip NanoBanana 2×2 UV skin atlaslarıyla kaplanan 5 adet .glb model (Yunus Hoca, petri kabı, kereviz/beher, ceviz deney tüpü standı ve bileşik mikroskop) — gerçek Cycles + denoiser renderı.',
      tags: ['Blender 5.3 Cycles', 'NanoBanana UV Skin', '.blend / .glb']
    }
  ];

  const EXPERIMENTS = {
    germination: {
      id: 'germination',
      shortTitle: '1. Tohum Çimlenmesi',
      title: 'Tohum Çimlenmesi ve Çevresel Faktörler',
      category: 'Deneysel & Gözlemsel Proje',
      imageSourceNote: 'Farklı tuzluluk, pH veya ışık renklerinin çimlenme hızı ve kök uzunluğuna etkisini karşılaştır.',
      summary: 'Fasulye tohumlarını üç ayrı petri kabında aynı nem ve sıcaklıkta tutarak tuzluluk, pH veya ışık renginin çimlenme yüzdesi ve kök uzaması üzerindeki etkisini gerçek zamanlı gözlemle.',
      scienceFairTip: 'Bilim fuarı ipucu: Her kaba en az 5-10 özdeş tohum koy, günlük kök uzunluğunu mm cinsinden ölç ve ortalama ± standart sapma grafiği çiz.',
      defaultCamera: { pos: [0, 5.2, 8.8], target: [0, 0.7, 0] },
      presets: {
        overview: { label: 'Genel Bakış', pos: [0, 5.2, 8.8], target: [0, 0.7, 0] },
        closeup: { label: 'Yakın Çekim', pos: [2.8, 2.3, 4.1], target: [2.8, 0.25, 0] },
        top: { label: 'Üstten', pos: [0, 9.8, 0.4], target: [0, 0, 0] }
      },
      renderRef: STUDIO_RENDERS[0]
    },
    xylemGeotropism: {
      id: 'xylemGeotropism',
      shortTitle: '2. Su Taşınımı & Geotropizma',
      title: 'Bitkilerde Su Taşınımı ve Geotropizma',
      category: 'Gözlemsel & Modelleme Projesi',
      imageSourceNote: 'Renkli suyla odun borularındaki (su kanallarındaki) taşınımı gözlemle ya da yatay konumdaki fidelerin kök/gövde yönelimini kaydet.',
      summary: 'İki mod arasında geçiş yaparak bitkilerin odun borularında kohezyon-gerilim etkisiyle su taşımasını ve yatay fidelerde oksin hormonu kaynaklı yerçekimi yönelimini incele.',
      scienceFairTip: 'Bilim fuarı ipucu: Kereviz saplarını 2., 6., 12. ve 24. saatlerde enine keserek boyanın tırmanma hızını (cm/saat) tablo hâlinde kaydet.',
      defaultCamera: { pos: [0, 4.5, 9.2], target: [0, 1.5, 0] },
      presets: {
        overview: { label: 'Genel Bakış', pos: [0, 4.5, 9.2], target: [0, 1.5, 0] },
        closeup: { label: 'Yakın Çekim', pos: [0.4, 3.3, 3.8], target: [0, 2.3, 0] },
        top: { label: 'Üstten', pos: [0, 9.2, 0.8], target: [0, 1.2, 0] }
      },
      subPresets: {
        xylem: {
          overview: { label: 'Genel Bakış', pos: [0, 4.5, 10.6], target: [0, 1.7, 0] },
          closeup: { label: 'Kesit Yakın', pos: [0.35, 3.55, 3.65], target: [0.10, 2.45, 0.10] },
          top: { label: 'Üstten', pos: [0, 8.8, 1.2], target: [0, 1.6, 0] }
        },
        geotropism: {
          overview: { label: 'Genel Bakış', pos: [0.3, 3.9, 10.6], target: [0, 1.85, 0] },
          closeup: { label: 'Yatay Fide', pos: [2.3, 2.2, 4.5], target: [2.05, 1.75, 0] },
          top: { label: 'Üstten', pos: [0, 8.6, 0.8], target: [0, 1.6, 0] }
        }
      },
      renderRef: STUDIO_RENDERS[1]
    },
    foodEnzyme: {
      id: 'foodEnzyme',
      shortTitle: '3. Besin & Enzim Testleri',
      title: 'Besin ve Enzim Testleri',
      category: 'Deneysel & Biyokimyasal Proje',
      imageSourceNote: 'Farklı meyve/sebzelerde C vitamini veya nişasta varlığını test et; sıcaklık değişiminin enzim aktivitesine etkisini gözlemle.',
      summary: 'Örnek meyve ve sebzelerde nişasta (iyot/Lugol) ve C vitamini (DCPIP/iyot renk açılması) testlerini damlalıkla uygula; ardından sıcaklığın katalaz enzimi hızına etkisini su banyosunda gözlemle.',
      scienceFairTip: 'Bilim fuarı ipucu: C vitamini testi için sabit hacimli ayıraç kullanıp renk açılana kadar geçen damla sayısını grafikleştirebilirsin; enzim deneyinde 37°C civarı tepe noktayı göster.',
      defaultCamera: { pos: [0.2, 3.9, 8.8], target: [0, 1.1, 0] },
      presets: {
        overview: { label: 'Genel Bakış', pos: [0.2, 3.9, 8.8], target: [0, 1.1, 0] },
        closeup: { label: 'Tüp Yakın', pos: [0.3, 2.4, 4.8], target: [0, 1.2, 0] },
        top: { label: 'Üstten', pos: [0, 8.2, 1.2], target: [0, 0.6, 0] }
      },
      subPresets: {
        food: {
          overview: { label: 'Genel Bakış', pos: [0.2, 4.0, 9.8], target: [0, 1.1, 0] },
          closeup: { label: 'Örnekler', pos: [0, 2.5, 4.8], target: [0, 0.9, 0.4] },
          top: { label: 'Üstten', pos: [0, 8.4, 1.6], target: [0, 0.4, 0.2] }
        },
        enzyme: {
          overview: { label: 'Genel Bakış', pos: [0.1, 4.7, 12.2], target: [0, 1.45, 0] },
          closeup: { label: 'Aktif Köpük', pos: [0.8, 3.0, 5.2], target: [0, 1.8, 0] },
          top: { label: 'Üstten', pos: [0, 9.2, 1.2], target: [0, 1.0, 0] }
        }
      },
      renderRef: STUDIO_RENDERS[2]
    },
    microorganism: {
      id: 'microorganism',
      shortTitle: '4. Mikroorganizma Gözlemi',
      title: 'Mikroorganizma Gözlemi',
      category: 'Gözlemsel & Güvenlik Odaklı Proje',
      imageSourceNote: 'Agar ortamında yüzey/el hijyeni karşılaştırması yap veya basit mikroskop preparatları hazırla (güvenlik ve sterilizasyon kurallarına dikkat ederek).',
      summary: 'Güvenlik ve sterilizasyon kurallarını onaylayarak farklı el/yüzey hijyeni örneklerindeki bakteri koloni yoğunluğunu karşılaştır ve 3D ışık mikroskobuyla preparatları büyütüp odakla.',
      scienceFairTip: 'Bilim fuarı ipucu: İnkübasyon sonrası petri kaplarını ASLA açma! Bantla (parafilm) kapalı tut ve gözlemlerini cam dışından fotoğraf/çizimle kaydet.',
      defaultCamera: { pos: [0, 5.8, 7.6], target: [0, 0.2, 0] },
      presets: {
        overview: { label: 'Genel Bakış', pos: [0, 5.8, 7.6], target: [0, 0.2, 0] },
        closeup: { label: 'Koloni Yakın', pos: [-2.1, 2.7, 3.6], target: [-2.2, 0.2, -0.4] },
        top: { label: 'Üstten', pos: [0, 8.6, 0.2], target: [0, 0, 0] }
      },
      subPresets: {
        agar: {
          overview: { label: 'Genel Bakış', pos: [0, 5.8, 7.6], target: [0, 0.2, 0] },
          closeup: { label: 'Koloni Yakın', pos: [-2.1, 2.7, 3.6], target: [-2.2, 0.2, -0.4] },
          top: { label: 'Üstten', pos: [0, 8.6, 0.2], target: [0, 0, 0] }
        },
        microscope: {
          overview: { label: 'Genel Bakış', pos: [4.2, 4.1, 8.6], target: [0, 2.25, 0] },
          closeup: { label: 'Objektif', pos: [2.6, 2.8, 3.2], target: [0.1, 2.0, 0.1] },
          top: { label: 'Üstten', pos: [0.5, 8.0, 1.8], target: [0, 1.8, 0] }
        }
      },
      renderRef: STUDIO_RENDERS[3]
    }
  };

  /* ---------------- 1. Tohum Çimlenmesi Fizyoloji Modeli ---------------- */
  const LIGHT_PROFILES = {
    beyaz: {
      label: 'Beyaz (Gün Işığı)',
      hex: '#f8fbff',
      threeColor: 0xf4f8ff,
      stripColor: 0xe6f2ff,
      rateFactor: 1.0,
      rootFactor: 1.0,
      shootFactor: 1.0,
      chlorophyll: 1.0,
      desc: 'Tam spektrum doğal büyüme'
    },
    kirmizi: {
      label: 'Kırmızı (660 nm)',
      hex: '#ff5266',
      threeColor: 0xff485e,
      stripColor: 0xff3b52,
      rateFactor: 0.96,
      rootFactor: 0.92,
      shootFactor: 1.28,
      chlorophyll: 0.88,
      desc: 'Gövde uzaması ve fitokrom aktivasyonu yüksek'
    },
    mavi: {
      label: 'Mavi (450 nm)',
      hex: '#4ea3ff',
      threeColor: 0x3b96ff,
      stripColor: 0x2f8aff,
      rateFactor: 0.95,
      rootFactor: 1.18,
      shootFactor: 0.82,
      chlorophyll: 1.08,
      desc: 'Kök gelişimi güçlü, gövde daha kompakt'
    },
    yesil: {
      label: 'Yeşil (530 nm)',
      hex: '#46df8a',
      threeColor: 0x3cd882,
      stripColor: 0x2cd475,
      rateFactor: 0.72,
      rootFactor: 0.70,
      shootFactor: 0.90,
      chlorophyll: 0.56,
      desc: 'Klorofil tarafından büyük ölçüde yansıtılır'
    },
    karanlik: {
      label: 'Karanlık (0 lux)',
      hex: '#718096',
      threeColor: 0x273244,
      stripColor: 0x1a2230,
      rateFactor: 0.90,
      rootFactor: 0.86,
      shootFactor: 1.52,
      chlorophyll: 0.14,
      desc: 'Etiyolasyon: sarımsı ve ince uzun gövde'
    }
  };

  function computeGerminationMetrics(day, salinity, ph, lightKey) {
    const light = LIGHT_PROFILES[lightKey] || LIGHT_PROFILES.beyaz;
    // Ozmotik stres: tuzluluk arttıkça çimlenme ve kök uzaması baskılanır
    const salGerm = Math.max(0.05, Math.exp(-Math.pow(salinity / 1.85, 1.55)));
    const salRoot = Math.max(0.04, Math.exp(-Math.pow(salinity / 1.45, 1.45)));

    // pH optimum ~ 6.5 (Gaussian)
    const phDiff = ph - 6.5;
    const phFactor = Math.max(0.12, Math.exp(-(phDiff * phDiff) / 5.4));

    const combinedRate = Math.min(1, 0.97 * salGerm * phFactor * light.rateFactor);
    const tProgress = 1 / (1 + Math.exp(-(day - (1.8 + salinity * 0.55 + Math.abs(phDiff) * 0.25)) * 1.45));
    const germinationPct = Math.round(Math.max(0, Math.min(100, combinedRate * tProgress * 100)));

    const maxRootMm = 68 * salRoot * phFactor * light.rootFactor;
    const rootLengthMm = Number((maxRootMm * Math.pow(Math.max(0, day / 7), 1.15)).toFixed(1));

    const maxShootMm = 54 * salRoot * phFactor * light.shootFactor;
    const shootProgress = Math.max(0, (day - 1.3) / 5.7);
    const shootLengthMm = Number((maxShootMm * Math.pow(shootProgress, 1.2)).toFixed(1));

    // Tohum başına ayrı deterministik değer (5 tohum)
    const seedFactors = [1.0, 0.92, 1.07, 0.85, 0.78];
    const seeds = seedFactors.map((sf, idx) => {
      const thresh = ((idx + 0.5) / 5) * 95;
      const alive = germinationPct >= thresh || (day >= 1.5 && salinity < 2.2 && ph >= 4.5 && ph <= 8.5 && idx === 0);
      return {
        germinated: alive,
        rootScale: alive ? Math.max(0.06, (rootLengthMm / 68) * sf) : 0,
        shootScale: alive ? Math.max(0, (shootLengthMm / 54) * sf) : 0,
        chlorophyll: light.chlorophyll
      };
    });

    return {
      germinationPct,
      rootLengthMm,
      shootLengthMm,
      chlorophyll: light.chlorophyll,
      combinedRate,
      light,
      seeds
    };
  }

  function getGerminationDishConfigs(state) {
    const { factor, day, salinity, ph, light } = state;
    if (factor === 'salinity') {
      return [
        { id: 'dishA', label: 'Kap A: Kontrol', sub: '%0,0 Tuz (Saf Su)', salinity: 0.0, ph: 6.5, light: 'beyaz', accent: '#34d399' },
        { id: 'dishB', label: 'Kap B: Orta Stres', sub: '%1,5 Tuz Çözeltisi', salinity: 1.5, ph: 6.5, light: 'beyaz', accent: '#fbbf24' },
        { id: 'dishC', label: 'Kap C: Senin Ayarın', sub: `%${salinity.toFixed(1).replace('.', ',')} Tuz Çözeltisi`, salinity, ph: 6.5, light: 'beyaz', accent: '#38bdf8' }
      ];
    }
    if (factor === 'ph') {
      return [
        { id: 'dishA', label: 'Kap A: Kontrol', sub: 'pH 6,5 (Nötr-Optimum)', salinity: 0.0, ph: 6.5, light: 'beyaz', accent: '#34d399' },
        { id: 'dishB', label: 'Kap B: Asidik', sub: 'pH 4,0 (Limon/Sirke)', salinity: 0.0, ph: 4.0, light: 'beyaz', accent: '#f97316' },
        { id: 'dishC', label: 'Kap C: Senin Ayarın', sub: `pH ${ph.toFixed(1).replace('.', ',')}`, salinity: 0.0, ph, light: 'beyaz', accent: '#a78bfa' }
      ];
    }
    return [
      { id: 'dishA', label: 'Kap A: Kontrol', sub: 'Beyaz Işık', salinity: 0.0, ph: 6.5, light: 'beyaz', accent: '#e2e8f0' },
      { id: 'dishB', label: 'Kap B: Karşılaştırma', sub: light === 'karanlik' ? 'Kırmızı Işık' : 'Karanlık (Etiyolasyon)', salinity: 0.0, ph: 6.5, light: light === 'karanlik' ? 'kirmizi' : 'karanlik', accent: light === 'karanlik' ? '#fb7185' : '#94a3b8' },
      { id: 'dishC', label: 'Kap C: Senin Ayarın', sub: (LIGHT_PROFILES[light] || LIGHT_PROFILES.beyaz).label, salinity: 0.0, ph: 6.5, light, accent: (LIGHT_PROFILES[light] || LIGHT_PROFILES.beyaz).hex }
    ];
  }

  /* ---------------- 2. Ksilem & Geotropizma ---------------- */
  const DYE_PROFILES = {
    mavi: { label: 'Kobalt Mavi', hex: '#2596ff', color: 0x1d8cf8, petalTint: 0x38bdf8 },
    kirmizi: { label: 'Karmen Kırmızı', hex: '#f43f5e', color: 0xe11d48, petalTint: 0xfb7185 },
    mor: { label: 'Viyole Mor', hex: '#a855f7', color: 0x9333ea, petalTint: 0xc084fc },
    yesil: { label: 'Zümrüt Yeşil', hex: '#14b8a6', color: 0x00bfa5, petalTint: 0x2dd4bf }
  };

  function computeXylemMetrics(hours, transpiration) {
    const rate = 0.62 * (0.45 + transpiration * 0.65);
    const maxH = 19.5;
    const heightCm = Math.min(maxH, maxH * (1 - Math.exp(-(hours * rate) / 10.5)));
    const petalRatio = Math.max(0, Math.min(1, (heightCm - 5.0) / 13.5));
    const speedCmPerHr = Number(((heightCm / Math.max(0.5, hours)) || 0).toFixed(2));
    return {
      heightCm: Number(heightCm.toFixed(1)),
      pct: Math.round((heightCm / maxH) * 100),
      petalRatio,
      speedCmPerHr
    };
  }

  function computeGeotropismMetrics(hours, tiltDeg) {
    const tiltFactor = Math.sin((tiltDeg * Math.PI) / 180);
    const response = 1 - Math.exp(-hours / 22);
    const rootCurveDeg = Math.round(tiltDeg * 0.92 * response);
    const shootCurveDeg = Math.round(tiltDeg * 0.88 * response);
    const auxinLowerPct = Math.round(50 + 28 * tiltFactor * Math.min(1, hours / 16));
    const auxinUpperPct = 100 - auxinLowerPct;
    return { rootCurveDeg, shootCurveDeg, auxinLowerPct, auxinUpperPct, response };
  }

  /* ---------------- 3. Besin & Enzim Testleri ---------------- */
  const FOOD_SAMPLES = [
    {
      id: 'limon',
      name: 'Limon',
      vitC: 53,
      starch: 2,
      liquidBaseHex: 0xfff3a8,
      starchLevel: 'negative', // negatif -> amber kalır
      vitCLevel: 'very_high',
      dropsToClear: 4,
      note: 'Yüksek C vitamini nedeniyle ayıracın rengini hızla açar; nişasta yok denecek kadar azdır.',
      starchNote: 'Nişasta (İyot/Lugol): Nişasta oranı yok denecek kadar az (%2) olduğu için tüp iyodun doğal amber-sarı tonunda kalır (Negatif).',
      vitCNote: 'C Vitamini (DCPIP): Yüksek askorbik asit (53 mg/100g) nedeniyle koyu mavi DCPIP ayıracı hızla şeffafa yakın açık tona açılır (~4 damla).'
    },
    {
      id: 'biber',
      name: 'Kırmızı Biber',
      vitC: 128,
      starch: 4,
      liquidBaseHex: 0xffa69e,
      starchLevel: 'negative',
      vitCLevel: 'highest',
      dropsToClear: 2,
      note: 'En zengin C vitamini kaynaklarından biridir (portakaldan ~2 kat fazla!); nişasta oranı çok düşüktür.',
      starchNote: 'Nişasta (İyot/Lugol): Nişasta düzeyi çok düşüktür (%4); renk lacivert-mora dönmez, amber kalır (Negatif).',
      vitCNote: 'C Vitamini (DCPIP): Test edilen en zengin C vitamini kaynağı (128 mg/100g, portakaldan ~2× fazla!) — sadece ~2 damlada DCPIP rengini tamamen açar.'
    },
    {
      id: 'patates',
      name: 'Patates',
      vitC: 19,
      starch: 85,
      liquidBaseHex: 0xf4ecd8,
      starchLevel: 'very_high',
      vitCLevel: 'low',
      dropsToClear: 14,
      note: 'İyot (Lugol) damlatıldığında nişasta varlığı nedeniyle koyu lacivert-mor renge döner.',
      starchNote: 'Nişasta (İyot/Lugol): Çok yoğun nişasta (%85) içerdiği için Lugol ayıracıyla anında koyu lacivert-mor renk verir (Pozitif).',
      vitCNote: 'C Vitamini (DCPIP): Orta-düşük C vitamini içerir (19 mg/100g); DCPIP mavisini yalnızca kısmen açarak orta-açık mavi tonda bırakır (~14 damla).'
    },
    {
      id: 'muz',
      name: 'Muz',
      vitC: 9,
      starch: 58,
      liquidBaseHex: 0xfff4c2,
      starchLevel: 'high',
      vitCLevel: 'low',
      dropsToClear: 22,
      note: 'Özellikle olgunlaşmamış kısımlarında bol nişasta içerir; iyot testi belirgin koyu mor-lacivert verir.',
      starchNote: 'Nişasta (İyot/Lugol): Özellikle olgunlaşmamış kısımlarında yüksek nişasta (%58) vardır; iyot testi belirgin mor-lacivert verir (Pozitif).',
      vitCNote: 'C Vitamini (DCPIP): Düşük C vitamini düzeyi (9 mg/100g) nedeniyle koyu mavi DCPIP ayıracını açmak için çok daha fazla damla (~22 damla) gerekir.'
    },
    {
      id: 'elma',
      name: 'Elma',
      vitC: 5,
      starch: 16,
      liquidBaseHex: 0xfff8dc,
      starchLevel: 'low',
      vitCLevel: 'very_low',
      dropsToClear: 32,
      note: 'Düşük C vitamini ve hafif nişasta içerir; iyot ile açık kahve-mor geçiş tonu oluşturur.',
      starchNote: 'Nişasta (İyot/Lugol): Hafif miktarda nişasta (%16) içerir; iyot ile açık kahve-mor geçiş tonu oluşturur (Az Pozitif).',
      vitCNote: 'C Vitamini (DCPIP): Çok düşük C vitamini (5 mg/100g) içerdiği için DCPIP çözeltisi neredeyse koyu mavi rengini korur (~32 damla).'
    }
  ];

  // Katalaz enzimi aktivitesi (mL O2/dk ve bağıl hız 0..100%)
  function computeEnzymeActivity(tempC) {
    if (tempC >= 74) return 0;
    let raw = 0;
    if (tempC <= 37) {
      // Q10 artış eğrisi (0°C'de ~8%, 22°C'de ~48%, 37°C'de 100%)
      raw = 100 * Math.exp(-Math.pow((37 - tempC) / 24.5, 2));
      if (tempC < 10) raw = Math.max(4, raw);
    } else {
      // Termal denatürasyon: 37°C üstünde hızla düşer, 72°C'de 0'a iner
      raw = 100 * Math.exp(-Math.pow((tempC - 37) / 14.5, 2.15));
      if (tempC > 65) raw *= Math.max(0, (74 - tempC) / 9);
    }
    return Math.round(Math.max(0, Math.min(100, raw)));
  }

  function computeO2VolumeMl(tempC) {
    const activity = computeEnzymeActivity(tempC);
    return Number(((activity / 100) * 18.5).toFixed(1));
  }

  const ENZYME_FIXED_TEMPS = [
    { temp: 4, label: '4°C Buzlu' },
    { temp: 22, label: '22°C Oda' },
    { temp: 37, label: '37°C Optimum' },
    { temp: 58, label: '58°C Yüksek' },
    { temp: 85, label: '85°C Kaynar' }
  ];

  /* ---------------- 4. Mikroorganizma Gözlemi ---------------- */
  const SAFETY_CHECKLIST = [
    { id: 'gloves', label: 'Eldiven ve önlük/gözlük korumasını taktım' },
    { id: 'seal', label: 'Agar petri kaplarını parafilm/bant ile tamamen mühürledim' },
    { id: 'noOpen', label: 'İnkübasyon sonrası petri kaplarını ASLA açmayacağım' },
    { id: 'dispose', label: 'Deney sonunda kapları öğretmen kontrolünde güvenli imha edeceğim' }
  ];

  const AGAR_PLATES = [
    {
      id: 'unwashed',
      name: 'Yıkanmamış El',
      short: 'Yıkanmamış',
      baseMaxCfu: 145,
      colorPalette: [0xf7e7be, 0xf6c945, 0xeb9b78, 0xeef3e8],
      haloChance: 0.25,
      morphology: 'Yoğun krem, sarı ve açık mercan dairesel koloniler; yüksek bakteri çeşitliliği.'
    },
    {
      id: 'soap',
      name: 'Sabun + Su (20 sn)',
      short: 'Sabun + Su',
      baseMaxCfu: 26,
      colorPalette: [0xf8f0d8, 0xe8e5cf, 0xf2d272],
      haloChance: 0.08,
      morphology: 'Az sayıda izole küçük krem koloni; yüzey aktif sabun temizliği etkili.'
    },
    {
      id: 'sanitizer',
      name: 'Alkol Dezenfektan',
      short: 'Dezenfektan',
      baseMaxCfu: 10,
      colorPalette: [0xf8f4e6, 0xefe9d6],
      haloChance: 0.05,
      morphology: 'Çok seyrek minik koloniler (%70+ alkol protein denatürasyonu ile mikropları azaltır).'
    },
    {
      id: 'phone',
      name: 'Telefon / Kapı Kolu',
      short: 'Telefon Yüzeyi',
      baseMaxCfu: 192,
      colorPalette: [0xf2e4c2, 0xf7b93e, 0xe97e6e, 0xc9d7c5, 0xfefefe],
      haloChance: 0.35,
      morphology: 'En yoğun koloni alanı; farklı büyüklükte ve renkli çoklu yüzey florası.'
    }
  ];

  function computePlateCfu(plate, hours, tempC) {
    // 37°C bakteri için hızlı; 20°C daha yavaş
    const tempRate = tempC >= 34 ? 1.0 : 0.42;
    const growth = 1 / (1 + Math.exp(-(hours - (tempC >= 34 ? 26 : 42)) / 9.5));
    return Math.round(plate.baseMaxCfu * growth * (0.38 + 0.62 * tempRate));
  }

  const SPECIMENS = {
    onion: {
      id: 'onion',
      label: 'Soğan Zarı (Bitki)',
      short: 'Soğan Zarı',
      stainLabel: 'Metilen Mavisi / İyot',
      description: 'Dikdörtgen hücre çeperi, belirgin hücre çekirdeği ve büyük merkezi koful yapısı gözlenir.'
    },
    yogurt: {
      id: 'yogurt',
      label: 'Yoğurt Bakterisi (Lactobacillus)',
      short: 'Yoğurt Bakt.',
      stainLabel: 'Metilen Mavisi',
      description: 'Çubuk (basil) ve zincir şeklinde yararlı laktik asit bakterileri 400x büyütmede seçilir.'
    },
    yeast: {
      id: 'yeast',
      label: 'Ekmek Mayası (Saccharomyces)',
      short: 'Ekmek Mayası',
      stainLabel: 'Metilen Mavisi',
      description: 'Oval tek hücreli mantarlar ve hücre yüzeyinden tomurcuklanarak çoğalan yeni bireyler görülür.'
    }
  };

  return {
    STUDIO_RENDERS,
    EXPERIMENTS,
    LIGHT_PROFILES,
    computeGerminationMetrics,
    getGerminationDishConfigs,
    DYE_PROFILES,
    computeXylemMetrics,
    computeGeotropismMetrics,
    FOOD_SAMPLES,
    computeEnzymeActivity,
    computeO2VolumeMl,
    ENZYME_FIXED_TEMPS,
    SAFETY_CHECKLIST,
    AGAR_PLATES,
    computePlateCfu,
    SPECIMENS
  };
})();
