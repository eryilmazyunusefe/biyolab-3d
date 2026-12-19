/* BiyoLab 3D — "Yunus Hoca" İnteraktif Yapay Zeka Asistanı */
window.BiyoAssistant = (function () {
  const TOUR_STEPS = [
    {
      title: '1/5 • Hoş Geldin & 4 Deney Sekmesi',
      text: 'Ben **Yunus Hoca**! Üst menüdeki 4 sekmeden istediğin biyoloji deneyine geçebilirsin: **Tohum Çimlenmesi**, **Su Taşınımı & Geotropizma**, **Besin & Enzim Testleri** ve **Mikroorganizma Gözlemi**. Mobilde sekmeleri sağa-sola kaydırabilirsin!'
    },
    {
      title: '2/5 • 3D Sahne & Blender + NanoBanana UV Skin',
      text: '3D modelleri fareyle (mobilde 1 parmakla) döndür, tekerlek veya 2 parmakla yakınlaş! Üstteki **🧊 Blender UV** butonu NanoBanana 2×2 UV skin haritalarını açıp kapatır; **🗺️ UV Skin Stüdyo** ile tüm UV haritalarını inceleyip ölçek/kaydırma/pürüzlülük/ton ayarlayabilir, hatta kendi UV PNG dosyanı yükleyebilirsin!'
    },
    {
      title: '3/5 • Değişkenler, Grafik & Gözlem Defteri',
      text: 'Sağ panelden (mobilde alt panel) tuzluluk, pH, ışık rengi, sıcaklık veya mikroskop odaklamasını değiştir. **+ Deftere Kaydet** ile sonuçları topla; **📋 Gözlem Defteri** içinden Excel uyumlu CSV olarak indir!'
    },
    {
      title: '4/5 • 3D Render Al & NanoBanana + Cycles Galerisi',
      text: 'Beğendiğin açıdan **📸 3D Render Al (PNG)** butonuna basarak anlık görüntü alabilirsin. Sahnedeki eğimli **🖼️ 3D Pano**ya veya **🎨 Render Galerisi**ne tıklayarak **5 stüdyo renderını** (4 NanoBanana + 1 Blender 5.3 Cycles) büyütebilir ve indirebilirsin.'
    },
    {
      title: '5/5 • Bilim Fuarı & Biyogüvenlik İpuçları',
      text: 'Ödev veya bilim fuarı sunumu için her deneyin altında sarı ipucu kutusu var. Özellikle **Agar Hijyen** deneyinde petri kaplarını asla açma ve 4 güvenlik onay kutusunu tamamla. Hazırsan bana istediğin soruyu sorabilirsin!'
    }
  ];

  const QUIZZES = {
    germination: [
      {
        q: 'Tuzluluk oranı arttıkça fasulye tohumlarının çimlenmesi ve kök uzunluğu neden azalır?',
        opts: [
          'Ozmotik stres yüzünden tohumun su alması zorlaşır',
          'Tuz tohumlara daha fazla klorofil kazandırır',
          'Tuz tüm ışığı kırmızı dalga boyuna çevirir'
        ],
        ans: 0,
        exp: 'Harika! Yüksek tuzluluk dış ortamda ozmotik basıncı artırarak tohumun su emmesini (imbibisyon) zorlaştırır ve çimlenmeyi yavaşlatır.'
      },
      {
        q: 'Karanlıkta (0 lux) çimlendirilen fidelerin sarımsı ve ince uzun büyümesine ne ad verilir?',
        opts: [
          'Etiyolasyon (ışık eksikliği tepkisi)',
          'Plazmoliz',
          'Transpirasyon (terleme)'
        ],
        ans: 0,
        exp: 'Doğru! Işık olmadığında klorofil sentezi baskılanır ve gövde ışığa ulaşmak için hızla uzayarak sarımsı-ince kalır.'
      },
      {
        q: 'Fasulye tohumu çimlenmesi için genellikle hangi pH aralığı en uygun (optimum) kabul edilir?',
        opts: [
          'Hafif asidik–nötr (pH ~6.0 – 7.0)',
          'Çok kuvvetli asidik (pH 2.0)',
          'Aşırı bazik (pH 11.5)'
        ],
        ans: 0,
        exp: 'Tebrikler! Çimlenme enzimleri nötre yakın hafif asidik (pH ~6.5) ortamda en verimli şekilde çalışır.'
      }
    ],
    xylemGeotropism: [
      {
        q: 'Yatay (90°) konumdaki bir fidede kökün aşağı, gövdenin yukarı bükülmesine ne ad verilir?',
        opts: [
          'Köklerde pozitif, gövdede negatif geotropizma',
          'Tüm bitkide fotosentetik solunum',
          'Sadece mavi ışıkta oluşan kapiler yükseliş'
        ],
        ans: 0,
        exp: 'Doğru! Yerçekimi etkisiyle oksin hormonu alt yüzeyde birikir; kökte büyümeyi baskılayıp aşağı, gövdede büyümeyi hızlandırıp yukarı kıvırır.'
      },
      {
        q: 'Renkli su deneyinde boyanın kereviz sapında yapraklara doğru taşınmasını sağlayan doku hangisidir?',
        opts: [
          'Odun boruları (su kanalları)',
          'Floem (soymuk boruları)',
          'Epidermis kutikulası'
        ],
        ans: 0,
        exp: 'Harika! Su ve çözünmüş mineraller (ve gıda boyası) kohezyon-gerilim etkisiyle odun borularında yukarı taşınır.'
      },
      {
        q: 'Rüzgâr ve ışık artırılıp terleme (transpirasyon) hızlandığında boyanın odun borularında tırmanışı nasıl değişir?',
        opts: [
          'Hızlanır ve renk daha çabuk yapraklara ulaşır',
          'Tamamen durur',
          'Kökten dışarı tersine akar'
        ],
        ans: 0,
        exp: 'Süper! Yapraklardan buharlaşan su (terleme çekimi) odun borularında daha güçlü bir negatif basınç oluşturarak su taşınımını hızlandırır.'
      }
    ],
    foodEnzyme: [
      {
        q: 'Katalaz enzimi deneyinde sıcaklık 37°C’nin çok üzerine (ör. 75°C+) çıkınca O₂ köpüğü neden durur?',
        opts: [
          'Enzim yapısı yüksek ısıda denatüre olur (bozulur)',
          'Su anında buz hâline geçer',
          'H₂O₂ nişastaya dönüşür'
        ],
        ans: 0,
        exp: 'Tebrikler! Enzimler protein yapılıdır; aşırı sıcaklık aktif merkezin şeklini bozar (denatürasyon) ve reaksiyon hızı sıfıra iner.'
      },
      {
        q: 'İyot (Lugol) damlatıldığında patates ve muz özütü neden koyu lacivert-mora döner?',
        opts: [
          'Nişasta varlığını gösterdiği için',
          'Yüksek C vitamini içerdiği için',
          'İçlerinde klorofil olduğu için'
        ],
        ans: 0,
        exp: 'Doğru! İyot molekülleri nişasta sarmalının içine girerek karakteristik koyu lacivert-mor kompleks oluşturur.'
      },
      {
        q: 'Koyu mavi DCPIP ayıracı hangi besin örneğiyle karıştırıldığında en hızlı şeffaflaşır?',
        opts: [
          'C vitamini en yüksek olan kırmızı biber ve limon',
          'Nişastası yüksek patates',
          'C vitamini düşük elma'
        ],
        ans: 0,
        exp: 'Harika! Askorbik asit (C vitamini) güçlü bir indirgeyicidir; kırmızı biber (128 mg/100g) sadece ~2 damlada DCPIP rengini açar.'
      }
    ],
    microorganism: [
      {
        q: 'Okulda agar petri kabıyla hijyen deneyi yaparken en önemli biyogüvenlik kuralı hangisidir?',
        opts: [
          'İnkübasyon sonrası petri kaplarını asla açmamak',
          'Kolonileri çıplak elle saymak',
          'Kapları evde yemek buzdolabında saklamak'
        ],
        ans: 0,
        exp: 'Süpersin! Üreyen mikroorganizmalar patojen olabilir; kaplar parafilm/bantla mühürlü kalmalı ve gözlemler cam dışından yapılmalıdır.'
      },
      {
        q: 'Soğan zarı preparatını mikroskopta incelerken metilen mavisi damlatmanın amacı nedir?',
        opts: [
          'Hücre çeperi ve çekirdeğin kontrastını artırıp net görmek',
          'Hücrelerin hızla bölünmesini sağlamak',
          'Cam lamın kırılmasını önlemek'
        ],
        ans: 0,
        exp: 'Doğru! Saydam bitki hücrelerinde çekirdek ve zarlar boyanmadan zor seçilir; metilen mavisi yapıları belirginleştirir.'
      },
      {
        q: 'Oküler (10×) ile 40× objektif birlikte kullanıldığında toplam büyütme kaç kat olur?',
        opts: [
          '400× (10 × 40)',
          '50× (10 + 40)',
          '40×'
        ],
        ans: 0,
        exp: 'Tebrikler! Bileşik mikroskopta toplam büyütme, oküler büyütmesi ile seçili objektif büyütmesinin çarpımına eşittir.'
      }
    ]
  };

  let quizCursor = {};

  let ctxFn = null;
  let callbacks = {};
  let drawerEl = null;
  let msgsEl = null;
  let tourEl = null;
  let inputEl = null;
  let avatarCanvas = null;
  let tourIdx = -1;

  function formatRich(txt) {
    return String(txt)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  function addMessage(sender, text, extraNode) {
    if (!msgsEl) return;
    const row = document.createElement('div');
    row.className = `yh-msg ${sender === 'user' ? 'is-user' : 'is-bot'}`;
    const bubble = document.createElement('div');
    bubble.className = 'yh-bubble';
    bubble.innerHTML = formatRich(text);
    if (extraNode) bubble.appendChild(extraNode);
    row.appendChild(bubble);
    msgsEl.appendChild(row);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function renderTourBar() {
    if (!tourEl) return;
    if (tourIdx < 0) {
      tourEl.style.display = 'none';
      tourEl.innerHTML = '';
      return;
    }
    const step = TOUR_STEPS[tourIdx];
    tourEl.style.display = 'flex';
    tourEl.innerHTML = `
      <div class="yh-tour-head"><strong>${step.title}</strong><span>${tourIdx + 1}/${TOUR_STEPS.length}</span></div>
      <div class="yh-tour-body">${formatRich(step.text)}</div>
      <div class="yh-tour-actions">
        <button type="button" class="yh-mini-btn" id="yh-tour-prev" ${tourIdx === 0 ? 'disabled' : ''}>← Önceki</button>
        <button type="button" class="yh-mini-btn accent" id="yh-tour-next">${tourIdx === TOUR_STEPS.length - 1 ? 'Turu Bitir ✓' : 'Sonraki →'}</button>
      </div>`;
    tourEl.querySelector('#yh-tour-prev').addEventListener('click', () => {
      tourIdx = Math.max(0, tourIdx - 1);
      renderTourBar();
    });
    tourEl.querySelector('#yh-tour-next').addEventListener('click', () => {
      if (tourIdx >= TOUR_STEPS.length - 1) {
        tourIdx = -1;
        renderTourBar();
        addMessage('bot', 'Turu tamamladın! Artık **BiyoLab 3D**’nin tüm araçlarını biliyorsun. İstersen **"Şu Anki Deneyi Yorumla"** veya **"Kısa Quiz Sor"** butonunu dene.');
      } else {
        tourIdx += 1;
        renderTourBar();
      }
    });
  }

  function askQuiz() {
    const info = ctxFn ? ctxFn() : { activeExp: 'germination' };
    const expKey = QUIZZES[info.activeExp] ? info.activeExp : 'germination';
    const pool = QUIZZES[expKey];
    const idxCursor = quizCursor[expKey] || 0;
    const q = pool[idxCursor % pool.length];
    quizCursor[expKey] = (idxCursor + 1) % pool.length;
    const box = document.createElement('div');
    box.className = 'yh-quiz-opts';
    let answered = false;

    q.opts.forEach((opt, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'yh-quiz-btn';
      b.textContent = opt;
      b.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        box.querySelectorAll('.yh-quiz-btn').forEach((btn, bi) => {
          btn.disabled = true;
          if (bi === q.ans) btn.classList.add('correct');
          else if (bi === idx) btn.classList.add('wrong');
        });
        const prefix = idx === q.ans ? '✅ Doğru cevap!' : '❌ Yaklaştın ama doğru cevap farklı:';
        addMessage('bot', `${prefix} ${q.exp}`);
      });
      box.appendChild(b);
    });
    addMessage('bot', `**Mini Quiz (${(idxCursor % pool.length) + 1}/${pool.length}):**\n${q.q}`, box);
  }

  function replyTo(rawText) {
    const q = rawText.toLowerCase().trim();
    const info = ctxFn ? ctxFn() : { activeExp: 'germination', liveSummary: '' };

    if (/(^|\s)(merhaba|selam|günaydın|iyi günler|iyi akşamlar|teşekkür|sağ ol|kimsin|adın ne|naber|nasılsın)(\s|[?!.,]|$)/.test(q)) {
      addMessage(
        'bot',
        'Merhaba! Ben **Yunus Hoca**, BiyoLab 3D’nin yapay zeka biyoloji rehberiyim. Rica ederim ve başarılar dilerim! İstersen **"🎯 Tur Başlat"** diyebilir, **ödev raporu** hazırlama adımlarını sorabilir ya da **4 deneyden** biri hakkında soru yöneltebilirsin.'
      );
      return;
    }
    if (q.includes('ödev') || q.includes('rapor') || q.includes('bilim fuarı') || q.includes('tübitak') || q.includes('csv') || q.includes('defter') || q.includes('sunum')) {
      addMessage(
        'bot',
        '**Ödev & Bilim Fuarı Raporu Nasıl Hazırlanır?**\n1. **Problem & Hipotez:** Seçtiğin deneyin bağımsız/bağımlı ve kontrollü değişkenlerini yaz.\n2. **Veri Toplama:** Her değişken ayarında **+ Deftere Kaydet** butonuna basarak ölçümlerini biriktir (veriler tarayıcıda otomatik saklanır!).\n3. **Excel & Grafik:** **📋 Gözlem Defteri → ⬇ CSV İndir** ile tabloyu indir; grafiklere ortalama ve karşılaştırma ekle.\n4. **Görsel Kanıt:** **📸 3D Render Al (PNG)** ile kendi deney açını ve **🎨 Render Galerisi**ndeki 5 stüdyo renderını raporuna ekle!'
      );
      return;
    }
    if (q.includes('tur') || q.includes('adım adım') || q.includes('öğret')) {
      tourIdx = 0;
      renderTourBar();
      addMessage('bot', 'Süper! Yukarıdaki **Adım Adım Tur** kartını açtım. **Sonraki →** diyerek tüm özellikleri sırayla öğrenebilirsin.');
      return;
    }
    if (q.includes('yorum') || q.includes('şu an') || q.includes('durum') || q.includes('sonuç') || q.includes('ölçüm')) {
      addMessage('bot', info.liveSummary || 'Şu anki deney verilerini analiz etmek için bir değişken değiştirip tekrar dene!');
      return;
    }
    if (q.includes('quiz') || q.includes('soru') || q.includes('test et')) {
      askQuiz();
      return;
    }
    if (q.includes('blender') || q.includes('glb') || q.includes('cycles') || q.includes('skin') || q.includes('uv') || q.includes('atlas')) {
      addMessage(
        'bot',
        'Bu uygulama **Minecraft’taki tek-sayfa UV skin mantığını** kopyalamadan **Blender 5.3 + NanoBanana** ile profesyonelce uygular!\n• **NanoBanana** 3 adet 2×2 yüksek çözünürlüklü UV skin atlası üretti (`Botanik`, `Ekipman`, `Yunus Hoca`).\n• **Blender 5.3**, 5 pürüzsüz 3D modeli (`biyolab_3d_master.blend`) bu UV haritalarıyla kaplayıp **`.glb`** olarak dışa aktardı ve gerçek **Cycles** renderı aldı.\n• **Three.js `GLTFLoader`** bunları canlı sahneye yükler. **🗺️ UV Skin Stüdyo** butonundan tüm modelleri indirebilir ve canlı UV ayarlarını deneyebilirsin!'
      );
      return;
    }
    if (q.includes('tohum') || q.includes('çimlen') || q.includes('tuz') || q.includes('ph') || q.includes('ışık')) {
      addMessage(
        'bot',
        '**1. Tohum Çimlenmesi İpucu:** **Tuzluluk** ozmotik stresi, **pH** (optimum ~6.5) enzim dengesini, **ışık rengi** ise klorofil ve boy uzamasını etkiler. Karanlıkta fideler sarımsı ve ince uzun büyür (**etiyolasyon**). Deney gününü **▶ Büyümeyi Oynat** ile izleyebilirsin!'
      );
      return;
    }
    if (q.includes('ksilem') || q.includes('odun boru') || /(^|\s)(su|suyu|suyun|suya|renkli su)(\s|[?!.,]|$)/.test(q) || q.includes('geotrop') || q.includes('oksin') || q.includes('karanfil')) {
      addMessage(
        'bot',
        '**2. Su Taşınımı & Geotropizma:** **Su Taşınımı** modunda kesit görünümünü açarak renkli suyun odun borularındaki tırmanışını gör. **Geotropizma** modunda kabı **90°** yatırıp **Oksin** parçacıklarını aç: yerçekimiyle alt yüzeyde biriken oksin kökü aşağı, gövdeyi yukarı yönlendirir.'
      );
      return;
    }
    if (q.includes('besin') || q.includes('enzim') || q.includes('katalaz') || q.includes('nişasta') || q.includes('vitamin') || q.includes('iyot') || q.includes('sıcaklık')) {
      addMessage(
        'bot',
        '**3. Besin & Enzim Testleri:** İyot/Lugol **nişasta** bulunan patates ve muzu koyu lacivert-mora boyar. DCPIP ayıracında **C vitamini** yüksek kırmızı biber ve limon rengi hızla açar. **Katalaz** enzimi **37°C**’de zirve yapar; **70°C+** sıcaklıklarda denatüre olup O₂ köpüğünü durdurur!'
      );
      return;
    }
    if (q.includes('mikrop') || q.includes('agar') || q.includes('mikroskop') || q.includes('güvenlik') || q.includes('steril') || q.includes('soğan')) {
      addMessage(
        'bot',
        '**4. Mikroorganizma Gözlemi:** **Agar & Hijyen** modunda el yıkamanın ve alkolün koloni sayısını (CFU) nasıl düşürdüğünü gör; 4 güvenlik onay kutusunu işaretle. **3D Mikroskop** modunda 40×/100×/400× objektif ve odak çubuğuyla sağ alttaki dairesel **Oküler Görünümü**nden hücreleri netleştir!'
      );
      return;
    }
    if (q.includes('mobil') || q.includes('telefon') || q.includes('tablet')) {
      addMessage(
        'bot',
        '**Mobil Kullanım:** 1 parmakla döndür, 2 parmakla yakınlaş/kaydır. **⤢ Genişlet** butonu 3D sahneyi büyütür. Üst deney sekmelerini ve kamera çubuğunu parmağınla sağa-sola kaydırabilirsin!'
      );
      return;
    }
    if (q.includes('render') || q.includes('nanobanana') || q.includes('galeri') || q.includes('png')) {
      addMessage(
        'bot',
        'Sahne arkasındaki **🖼️ 3D Pano**ya tıklayarak o deneyin fotogerçekçi NanoBanana renderını büyütebilirsin. **🎨 Render Galerisi**nde toplam **5 stüdyo renderı** (**4 NanoBanana + 1 Blender 5.3 Cycles**) var; kendi açından yeni PNG almak için **📸 3D Render Al (PNG)** butonuna bas!'
      );
      return;
    }
    if (q.includes('nasıl') || q.includes('kullan') || q.includes('yardım') || q.includes('rehber')) {
      addMessage(
        'bot',
        '**Hızlı Kullanım Rehberi:**\n• Üst sekmelerden 4 deney arasında geçiş yap.\n• 3D sahneyi döndürmek için sürükle, yakınlaşmak için tekerlek / 2 parmak kullan.\n• **🧊 Blender UV** ve **🗺️ UV Skin Stüdyo** ile NanoBanana UV haritalarını canlı düzenle.\n• Sağ panelden değişkenleri oynat, **+ Deftere Kaydet** ile tablo oluştur ve **📸 3D Render Al (PNG)** ile ekran görüntüsü al!'
      );
      return;
    }

    addMessage(
      'bot',
      `Anladım! Şunlardan birini deneyebilirsin:\n• **"Uygulamayı adım adım öğret"**\n• **"Şu anki deneyi yorumla"**\n• **"Blender ve UV skin nasıl çalışıyor?"**\n• **"Tohum / Su Taşınımı / Enzim / Mikroskop nasıl yapılır?"**\n• **"Kısa quiz sor"**`
    );
  }

  function handleSend(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    addMessage('user', clean);
    if (inputEl) inputEl.value = '';
    setTimeout(() => replyTo(clean), 180);
  }

  function open(greeting) {
    if (!drawerEl) return;
    drawerEl.classList.add('open');
    if (greeting) {
      addMessage('bot', greeting);
    }
  }

  function close() {
    if (drawerEl) drawerEl.classList.remove('open');
  }

  function toggle() {
    if (!drawerEl) return;
    drawerEl.classList.toggle('open');
  }

  function updateAvatar(overrideImg) {
    if (window.BiyoUVStudio) {
      if (avatarCanvas) window.BiyoUVStudio.drawYunusPortraitAvatar(avatarCanvas, overrideImg);
      const topAv = document.getElementById('top-yunus-avatar');
      if (topAv) window.BiyoUVStudio.drawYunusPortraitAvatar(topAv, overrideImg);
    }
  }

  function init(opts) {
    ctxFn = opts.getAppContext;
    callbacks = opts.callbacks || {};
    drawerEl = document.getElementById('assistant-drawer');
    msgsEl = document.getElementById('yh-messages');
    tourEl = document.getElementById('yh-tour-banner');
    inputEl = document.getElementById('yh-input');
    avatarCanvas = document.getElementById('yh-avatar');

    updateAvatar(opts.avatarImg);

    const closeBtn = document.getElementById('yh-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', close);

    const form = document.getElementById('yh-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSend(inputEl ? inputEl.value : '');
      });
    }

    document.querySelectorAll('[data-yh-quick]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.yhQuick;
        if (key === 'tour') handleSend('Uygulamayı adım adım öğret');
        else if (key === 'how') handleSend('Bu uygulama nasıl kullanılır?');
        else if (key === 'analyze') handleSend('Şu anki deneyi yorumla');
        else if (key === 'uv') handleSend('Blender ve UV skin haritalama nasıl çalışıyor?');
        else if (key === 'quiz') {
          addMessage('user', 'Kısa quiz sor');
          setTimeout(askQuiz, 160);
        }
      });
    });

    addMessage(
      'bot',
      'Merhaba! Ben **Yunus Hoca**, senin 3D biyoloji asistanın! Tüm modeller **Blender 5.3** ile heykellenip **NanoBanana 2×2 UV skin atlaslarıyla** kaplandı ve **Three.js GLTFLoader** ile sahneye yüklendi. Uygulamanın nasıl kullanıldığını öğrenmek için **"🎯 Tur Başlat"**a basabilir veya bana soru yazabilirsin.'
    );
  }

  return { init, open, close, toggle, updateAvatar, askUser: handleSend };
})();
