# BiyoLab 3D — İnteraktif Biyoloji Deney ve Modelleme Stüdyosu

Lise biyoloji ödevi, bilim fuarı ve yarışma projeleri için **Three.js r147**, **Blender 5.3** ve **NanoBanana 2×2 UV Skin** haritaları ile geliştirilmiş çevrimdışı çalışabilen interaktif 3D biyoloji laboratuvarı.

> **Canlı Demo (GitHub Pages):** [eryilmazyunusefe.github.io/biyolab-3d](https://eryilmazyunusefe.github.io/biyolab-3d/)
>
> **Öğrenci Bilgileri:** Gölhisar Fen Lisesi — Yunus Efe Eryılmaz — **Sınıf:** 9/A — **Numara:** 821

![BiyoLab 3D — Tohum Çimlenmesi Deney Düzeneği](./renders/01_tohum_cimlenmesi.png)

## 4 İnteraktif 3D Deney

1. **Tohum Çimlenmesi ve Çevresel Faktörler:** Tuzluluk, pH ve ışık spektrumunun (beyaz, kırmızı, mavi, yeşil, karanlık/etiyolasyon) çimlenme oranı ve kök/sürgün uzamasına etkisini 3 karşılaştırmalı petri kabında gözlemleyin.
2. **Bitkilerde Su Taşınımı ve Geotropizma:**
   - **Su Taşınımı:** Renkli sularda kereviz saplarının odun borularındaki yükselişini, kameraya eğik enine kesitteki damar demeti noktalarını ve beyaz karanfil taç yaprak boyanmasını inceleyin.
   - **Geotropizma:** Dikey kontrol kabı ile eğilebilir (0°–90°) deney kabını karşılaştırıp oksin hormonu dağılımını gözlemleyin.
3. **Besin ve Enzim Testleri:** Meyve/sebze örneklerinde nişasta (iyot/Lugol) ve C vitamini (DCPIP) testlerini hareketli damlalıkla uygulayın; su banyosunda sıcaklığın katalaz enzimi aktivitesine (O₂ köpüğü) etkisini ölçün.
4. **Mikroorganizma Gözlemi & 3D Mikroskop:** El/yüzey hijyeni agar plaklarını güvenlik onaylarıyla karşılaştırın ve Blender 5.3 ile modellenmiş **3D bileşik ışık mikroskobu** + canlı **Oküler Görünümü** üzerinden preparatları (40× / 100× / 400×) odaklayın.

## Öne Çıkan Özellikler

- **Three.js r147 Motoru:** Gerçek WebGL + `RoomEnvironment` PBR aydınlatma ve WebGL olmayan cihazlar için **Yazılım 3D** yedeği.
- **Blender 5.3 + NanoBanana 2×2 UV Skin Stüdyosu:** 5 adet `.glb` model (`blender_yunus_hoca.glb`, `blender_microscope.glb`, `blender_germination_dish.glb`, `blender_xylem_celery.glb`, `blender_food_rack.glb`), kaynak `biyolab_3d_master.blend` projesi ve canlı UV düzenleyici (ölçek, kaydırma, pürüzlülük, özel PNG yükleme).
- **5 Stüdyo Renderı:** 4 NanoBanana fotogerçekçi render + 1 Blender 5.3 Cycles stüdyo renderı + anlık **3D Render Al (PNG)** özelliği.
- **Yunus Hoca Yapay Zeka Asistanı:** Uygulama rehberi, canlı deney yorumlayıcı, adım adım tur ve etkileşimli kısa quizler.
- **Gözlem Defteri & CSV Dışa Aktarma:** `localStorage` kalıcılığı ile ölçümleri kaydetme ve CSV olarak indirme.
- **Mobil & `file://` Uyumluluk:** Dokunmatik 1/2 parmak kontrolleri ve gömülü CORS-güvenli varlık paketleriyle (`js/fileTextures.js`, `js/fileModels.js`) yerel dosya üzerinden de çalışabilme.

![BiyoLab 3D — Blender 5.3 Cycles Stüdyo Renderı](./renders/05_blender_cycles_studio.png)

## Yerel Çalıştırma

```bash
python3 -m http.server 8765
```

Ardından tarayıcınızda `http://127.0.0.1:8765/` adresini açın.

## Proje Yapısı

- `index.html`, `styles.css`, `manifest.json` — Uygulama arayüzü ve mobil ayarlar
- `js/` — Three.js motoru, 4 deney sahnesi, grafikler, Yunus Hoca asistanı, UV Skin stüdyosu ve `file://` paketleri
- `vendor/` — Çevrimdışı Three.js r147, OrbitControls, RoomEnvironment ve GLTFLoader
- `models/` — Blender 5.3'ten dışa aktarılmış 5 `.glb` 3D model
- `textures/` — NanoBanana 2×2 UV atlasları, laboratuvar arka planı ve tezgah dokuları
- `renders/` — 4 NanoBanana stüdyo renderı ve 1 Blender 5.3 Cycles renderı
- `blender/` — Kaynak `biyolab_3d_master.blend` dosyası ve üretim betiği `build_biyolab_models.py`
