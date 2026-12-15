# ModelAtlas 2.0 RC1

İstediğiniz bağlam uzunluğunda model ekran kartınıza sığar mı? Modeli indirmeden örnek sistemi deneyin, bellek sınırını belirleyin ve donanım yükseltmelerini karşılaştırın.

[Uygulamayı aç](https://huntandharden.github.io/modelatlas/Model-Atlasi.html?lang=tr) · [İndirmeler](https://huntandharden.github.io/modelatlas/tr.html#downloads) · [Kılavuz](HOWTO.tr.md) · [English](README.md)

**Sürüm adayı.** Tarayıcı sürümüyle başlayabilirsiniz. Uygulama İngilizce açılır. Üst menüden Türkçe’yi seçin. Katalogda 61 model, 239 GGUF seçeneği ve 36 GPU profili var.

![Örnek sistemde Qwen3-14B](assets/overview-tr.png)

## Bir model deneyin

Qwen3-14B için Q4_K_M, 8.192 token, tek oturum ve FP16 KV önbellekle tahmini ihtiyaç **10,63 GiB**. Kullanılabilir GPU belleğini 10 GiB olarak ayarlayın, ardından danışmanın Q4 önbellek önerisini karşılaştırın. Ayarları uygulamadan önce motor desteğini kontrol edin. ModelAtlas bellek ihtiyacını tahmin eder, çıkarım çalıştırmaz.

## İndirmeler

[**Tüm paketler tek ZIP içinde**](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip) · [İmza](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip.sig) · [Doğrulama](HOWTO.tr.md#paketi-doğrula)

| Platform | Dosyalar | Başlamadan önce |
|---|---|---|
| Tarayıcı | [HTML](https://huntandharden.github.io/modelatlas/downloads/Model-Atlasi.html) | Bilgisayara kaydedip güncel bir tarayıcıda açın. Değerleri elle girin veya JSON yükleyin. |
| Windows x64 | [EXE](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-2.0-RC1.exe) | Taşınabilir. WebView2 gerektirir. Authenticode imzası yoktur. |
| macOS 14+ | [ZIP](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-macOS-Universal.zip) | HTML dosyasını kullanın. Deneysel başlatıcının Mac testleri, Developer ID imzası ve noter onayı bekliyor. |
| Linux x86_64 | [DEB](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-amd64.deb) · [AppImage](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.AppImage) · [Flatpak](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.flatpak) | GTK ve WebKit sistem bağımlılıkları veya Flatpak için GNOME 50 gerekir. WSL altında sınandı. |

Windows uygulaması Microsoft Defender SmartScreen içerir. WebView2, Microsoft’a bilgi gönderir. Ayrıntılar için [WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy) belgesine ve [Microsoft Gizlilik Bildirimi](https://privacy.microsoft.com/privacystatement)’ne bakın.

## Gizlilik ve kaynak kodu

Masaüstünde donanım ölçümünü kullanıcı başlatır. İçe aktarılan hızlar yalnızca koşulları eşleşen çalıştırmalara bağlanır. Paylaşmadan önce rapor önizlemesini inceleyin. Varsayılan rapor cihaz adlarını, maliyetleri ve özel ölçümleri dışarıda bırakır.

İmzalı dağıtım [downloads](downloads/) dizininde. İlk test notları korunuyor. Son kontroller ve sınırlamalar için [kılavuza](HOWTO.tr.md) bakın.

[Derleme adımları](src/BUILD.md) · [Kaynak kodu](src/) · [SBOM](downloads/SBOM.cdx.json)
