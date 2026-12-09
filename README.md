# Tide Commons · Sediment Architecture / Quest 3 WebXR

GitHub Pages için statik VR deneyimi. Ana sahne, son Sediment Architecture atlasındaki South Street Seaport kesitini ve **açık referans tabanı, alçak sırt ve aralıklı sırtı** kullanır. Kıyı boyunca yürüyüp *Installed bed*, *Deposition* ve *Scour* durumlarını VR'a girmeden seçebilirsin. **Locomotion test** sahnesinde zemin, grid, duvarlar, kapı açıklığı, farklı yükseklikte kutular, 1.70 m ölçek işareti ve yön göstergeleri var. **Open architectural atlas** bağlantısı, tam araştırma HTML'sini açar. VR sahnesi kavramsal saha modeli. Model tabanı, hacimler ve su düzlemi yerinde ölçülmüş hidrodinamik veri olarak kullanılmamalı.

## GitHub Pages'e yayınlama

1. ZIP'i aç. `webxr-quest3/` klasörünün **içeriğini** GitHub deposunun kök dizinine yükle. `index.html`, `atlas.html`, `js/`, `css/` ve `assets/` aynı depoda olsun. Mümkünse gizli `.nojekyll` dosyasını da yükle. GitHub arayüzü gizli dosyayı atladıysa kökte bu adla boş dosya oluştur.
2. Depoda **Settings → Pages → Build and deployment → Deploy from a branch** seç. **main → / (root) → Save**.
3. Pages ekranı yayın adresini verdikten sonra HTTPS bağlantısını aç. Proje deposu örneği `https://KULLANICI_ADI.github.io/DEPO_ADI/`. VR için Quest Browser'da adresi doğrudan aç.
4. Sayfa çalışırken backend, Node ve build adımı gerekmez. Three.js 0.179.1, MediaPipe 0.10.21 ve model dosyasının sabit sürümü CDN üzerinden yüklenir. Webcam ve immersive WebXR güvenli bağlantı gerektirir. `file://` ile açılan HTML, ES modülleri ve VR için uygun bir çalıştırma biçimi değildir.

## Quest 3 kabul testi

1. Quest ayarlarında doğal el takibini etkinleştir. Quest Browser'da yayındaki URL'yi aç. İlk sayfa tıklaması gerekirse kontrolcüyle yapılabilir. Ardından kontrolcüleri bırak ve ellerin görünmesini sağla.
2. **Enter VR** ile oturuma gir. İstenen özellikler `hand-tracking` ve `local-floor`. Eller görünmüyorsa VR durum etiketi bunu bildirir. Kontrolcü oyun girişleri locomotion'a bağlı değildir.
3. Kafanı sola/sağa çevir ve hafifçe yaklaş/uzaklaş. Bakış ve fiziksel baş hareketi değişmeli. Farklı bir katmanda gezmek için önce **Locomotion test** sahnesiyle dene.
4. Başparmak + işaret parmağını tutarak ileri git. Yürüme yönü yatay baş yönüdür. Başparmak + serçe sağa, başparmak + yüzük sola döndürür. Bırakınca veya eller takipten çıkınca hareket durmalıdır.
5. İki ters dönüş pinchi aynı anda yapılırsa hareket durur. Durum etiketinden doğrula. Oculus/Meta menüsünden VR'ı kapat. Sayfa masaüstü moduna dönmeli. Yeniden VR'a girip çıkmayı dene.
6. VR durum etiketi görüşün alt-sağında görünür. Fiziksel dolaşma alanı için Quest sınır ayarları geçerlidir. Uygulamadaki sınır, yalnızca sanal ileri hareketin sahne kenarlarından taşmasını engeller.

## Masaüstü kabul testi

- **Start Camera** ile tarayıcının webcam iznini ver. Video görüntüsü ve el noktaları görünür. İki eli ve üç pinchi dene. Akış sayfada yerel işlenir. Webcam verisi sunucuya yüklenmez.
- **Stop Camera** ile video akışı ve el işleme kapanır. İzni reddetme akışını dene.
- Kamerasız test için W veya ↑ ile ileri, A veya ← ile sola, D veya → ile sağa dön. Görüşü fareyle sürükleyerek değiştir. **Reset Position** sahne başlangıcına döndürür.
- Bilgisayardan immersive VR desteklenmiyorsa **Enter VR** pasif kalır. Bu durumda masaüstü testleri yapılabilir.

## 1:70 ve WebXR dönüşümü

Fiziksel model koordinatında birim metredir. Tam boy sahne koordinatı `p` için model koordinatı `p_model = p / 70`. Örneğin 1.70 m insan modelde 0.02429 m, 1.60 m referans göz yüksekliği 0.02286 m olur.

Three.js sahnesi ve WebXR yer değiştirmeleri gerçek deneyim metresiyle çalışır. **Sadece** model grubunun üst dönüşümü `scale=70` kullanır. Böylece `p_render = 70 × p_model`. Bu dönüşüm, 1:70 maketi insan perspektifinde gezilen eşdeğer tam boy sahneye taşır. Kamera, XR referans alanı, rig, hız ve baş hareketleri bu model grubunun dışında kalır. Quest'in baş pozisyonu ve yönelimi 1:70 oranıyla çarpılmaz. Rig yalnızca sanal ileri hareketi ve dünya Y ekseni etrafında baş konumu merkezli sanal yaw dönüşünü uygular.

Masaüstü göz yüksekliği zeminden 1.60 m'dir. Quest'te `local-floor` gerçek cihaz takibini kullanır. `local-floor` bulunamazsa `local` referansına bir defalık 1.60 m zemin tahmini uygulanır. Kullanıcının yükseklik değişimleri, eğilmesi ve fiziksel baş hareketleri bu durumda da izlenir. Reset yalnızca X/Z başlangıcını ve sanal yaw'ı hizalar.

## Jest motoru ve modeller

- Her el için başparmak–işaret, başparmak–yüzük ve başparmak–serçe mesafesi hesaplanır. Mesafeler, bilek–orta parmak kökü ile avuç genişliğinin ortalamasına bölünür. Başlama eşiği 0.22, bırakma eşiği 0.32. İlk karede çok yakın sonuçlar iptal edilir. Bir pinchi bıraktıktan sonra yeni jest seçilebilir.
- İki elde dönüş yürümeye önceliklidir. Ters yönlü dönüşler iptal olur. Geçerli takip kaybolursa jest hemen temizlenir. Masaüstünde video kareleri durursa 140 ms zaman aşımı da hareketi sonlandırır.
- Yürüme en çok 1.10 m/s, dönüş 45°/s. Zaman tabanlı güncelleme, düşen karelerde tek seferlik büyük sıçramayı önlemek için adımı sınırlar. Eğilme veya yukarı bakma, yükselme hareketine dönüşmez.
- Eklenecek modeller için `assets/models/README.md` dosyasına bak. Kendi modelin yoksa yerleşik iki sahne otomatik açılır. GLTF model yükleyici geometriyi ekler; gezinme sınırları yerleşik sahnenin sınırlarını kullanır.

## Otomatik testler

Geliştirme sırasında isteğe bağlı olarak güncel Node ile `node --test tests/*.test.mjs` çalıştır. Yükleme veya yayınlama için Node gerekmez. Otomatik testler pinch eşikleri, iki elin önceliği, kayıp takip, XR eklem eşlemesi ve taklit XR oturumu / referans alanı kapanışını kapsar. Paket, Chromium’da bir alt dizinden açılarak iki sahnenin çizimi, klavyeyle yürüme/durma, MediaPipe’ın sanal kamera akışıyla başlatılıp kapatılması ve izin reddi kontrol edildi. Native Quest jestleri ve fiziksel başlık davranışı gerçek Quest 3 cihazında doğrulanmalı. GitHub Pages yayın adresi depo sahibinin hesabında doğrulanmalı.

## Kaynaklar

- [GitHub Pages yayınlama ayarları](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [WebXR XRFrame.getJointPose](https://developer.mozilla.org/en-US/docs/Web/API/XRFrame/getJointPose)
- [MediaPipe Hand Landmarker for Web](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js)
- [Three.js WebXRManager](https://threejs.org/docs/#WebXRManager)
