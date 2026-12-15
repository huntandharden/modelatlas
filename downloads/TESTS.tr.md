# ModelAtlas 2.0 RC1 • Güvenlik ve kabul kaydı

14 Aralık 2026

**Karar** — Yerel kullanım ve hedef cihaz kabul testleri için sürüm adayı. Altı bulguya karşı kontrol eklendi. Her işletim sisteminde eşit güvenlik ve uyumluluk henüz doğrulanmadı. Bu paket GitHub'a yayımlanmadı.

## Güvenlik düzeltmeleri

| Bulgu | Değişiklik | Doğrulama |
|---|---|---|
| G1 • Ölçüm izleri | Eski kabuk başlatıcıları dağıtım dışında. Donanım nesnesi bellek içinde aktarılıyor. Profil saklama ayrı izne tabi. | static + local · HTML temiz açılış ve boş depolama, Windows ve Linux ölçüm akışı. Eski donanım URL'si alıcısı yok. Tarayıcı ve işletim sistemi önbellekleri bu kontrolün dışında. |
| G2 • Yanlış model | Kimlik ve koşul eşleşmesi olmadan hızın seçili yapılandırmaya atanması kaldırıldı. | local + mock · Eksik kimlik, farklı model, yanlış KV ve farklı dosya özeti engellendi. Eşleşen sentetik ölçüm kabul edildi. Oturum sayısı değişince kullanılmadı. Gerçek motor doğrulaması yapılmadı. |
| G3 • Motor çalıştırma | Eski benchmark.py ve motoru çağıran yol dağıtılmıyor. Komutlar önizleme, içe aktarımlar veri olarak işleniyor. | static · Dağıtım ve ortak kaynak kontrolü. Windows GPU sürücü kitaplığı ve Mac tarayıcı açıcı ayrı, sınırlı işlevler. |
| G4 • CSV | Karar raporu ve liste aynı hücre kodlayıcısını kullanıyor. Formül başlangıcı, kontrol karakteri ve tırnaklar işleniyor. | local · JavaScript hücre testleri ve indirilen CSV içeriği. Excel ve LibreOffice ile açıp yeniden kaydetme henüz sınanmadı. |
| G5 • Katalog | ECDSA ve şema doğrulaması, sürüm ve içerik özeti kontrolü, depolanan paketin yeniden doğrulanması. | local + mock · Gerçek imzalı paket ve yeniden açılış geçti. Bozuk imza reddedildi. Eski sürüm ve aynı sürümde farklı içerik karar fonksiyonuyla sınandı. Yerel güven kaydı silinirse önceki sürüm bilgisi kaybolabilir. |
| G6 • Gizlilik | Varsayılan paylaşım alanları izin listesine bağlı. Tam rapor ayrı seçim, profil ve ham liste dışa aktarımı ayrı onay gerektiriyor. | local · Edge'de JSON ve CSV dosyaları ile yazdırma için ayrılan içerik incelendi. Windows kayıt penceresinden alınan örnek JSON'da CPU/GPU alanları yok. Son PDF ve tüm platformlardaki yazdırma sürücüleri ayrıca sınanmalı. |

## Ürün testleri

- **local + mock** — Edge ile 17 görünüm × 2 dil × 2 tema, toplam 68 gezinme kontrolü. 390 piksel genişlikte 17 görünümde sayfa taşması yok. Masaüstü danışman ve mobil rapor önizlemesi incelendi.
- **local + mock** — Qwen3-14B, 8.192 token, 10 GiB kullanılabilir GPU senaryosunda FP16 KV ile 10,634 GiB ve hibrit yerleşim hesaplandı. Q4 KV önerisi bağlamı koruyarak tam GPU tahmini verdi. Geri alma önceki ayarı getirdi. Gerçek çıkarım yapılmadı.
- **local + mock** — İki GPU katman dağılımı, sentetik Linux bellek baskısı, Ollama girişi ve LM Studio GPU GiB karşılaştırması geçti. Fiziksel çoklu GPU, AMD ve Intel ölçümü bağımsız donanımda sınanmadı.
- **local** — Uygulamanın imza denetleyicisi proje imzalı dosyayı kabul etti. Aynı imza farklı bir dosya için reddedildi. Tarayıcı otomasyonunda uygulamadan gelen HTTP(S) istek sayısı ve JavaScript hata sayısı sıfır.

## Platform kanıtları ve açık işler

**Windows 11 Pro x64.** MSVC /W4 /WX derlemesi ve /analyze uyarısız tamamlandı. WebView2 yerleşik testinde çıkış 0. Windows UI Automation ile temiz dizine kopyalanan EXE, örnek sistem, rapor, JSON kaydetme ve programdan çıkma başarılı. Windows Authenticode doğrulaması yoktur.

Bir Windows turunda 11 örnek sırasında ana süreç ve WebView2 alt süreçlerinin birleşik kümesinde Bound ve Established durumları görüldü. İlk tur tekil süreç ve karşı uç kaydetmedi. İzleyen iki turda 11'er örnekte TCP kaydı görülmedi. İçerik aktarımı veya cihaz verisi gönderildiği gösterilmedi. Kesin çevrimdışı ağ izolasyonu da gösterilmedi. Yüksek güvence hedefi için temiz bir kullanıcı profilinde süreç bazlı bağlantı ve UDP doğrulaması tekrarlanmalı. Microsoft, [WebView2 geliştirme bayraklarına](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/webview-features-flags) üretim garantisi olarak güvenilmemesini öneriyor.

**Ubuntu 26.04 x86_64 / WSL2.** GTK4 ve WebKitGTK 6.0 bağımlılıkları kullanıcı dizininde ayrıştırıldı. DEB içeriğindeki başlatıcı, AppImage'dan çıkarılan başlatıcı ve AppImage'ın geçici açma yöntemi WebKit testinde 0 döndürdü. Test donanım ölçümünü, ana sayfayı ve bölüm geçişlerini kapsıyor. DEB sistem düzeyinde kurulmadı. Flatpak dosyası yerel depoya aktarıldı. Gerçek Flatpak oturumu, FUSE bağlama, Fedora ve bağımsız Ubuntu masaüstü henüz doğrulanmadı. AppImage ince pakettir ve sistem bileşenlerine bağlıdır.

**macOS.** Universal başlatıcı Go ile çapraz derlendi. Mach-O arm64 ve x86_64 dilimleri, Info.plist, dosya izinleri ve gömülü HTML eşitliği statik olarak kontrol edildi. Apple donanımında açılış testi, Metal ölçümlü Swift sürümü derlemesi, App Sandbox izin testi, Apple Developer ID, noter onayı ve DMG doğrulaması bekliyor. Deneysel tarayıcı başlatıcısının davranışı Swift kaynağından farklıdır.

## Yayın öncesi

Sürümün geniş dağıtımından önce Mac ve gerçek Linux masaüstü testleri, platforma özgü imzalar, Windows ağ gözleminin ayrıştırılması, gerçek motor ve tekrarlı performans ölçümleri tamamlanmalı. Proje imzası dosya bütünlüğü ve proje anahtarıyla ilişkiyi doğrular. Kod güvenliğini tek başına kanıtlamaz.

