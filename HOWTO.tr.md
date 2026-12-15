# ModelAtlas 2.0 RC1 · Kullanım kılavuzu

[Uygulamayı aç](https://huntandharden.github.io/modelatlas/Model-Atlasi.html?lang=tr) · [İndirmeler](https://huntandharden.github.io/modelatlas/tr.html#downloads) · [Kılavuz](HOWTO.tr.md) · [English](README.md)

## Örnek sistemle başlayın

1. Örnek profili seçin. Yerel kullanım için ZIP’i çıkarıp `Model-Atlasi.html` dosyasını açın. İnternet sürümü sayfayı yüklemek için GitHub Pages’e bağlanır.
2. **Çalıştırabilir miyim?** bölümünden modeli ve GGUF seçeneğini belirleyin. Hem soru hem yanıt için bağlam ayırın. Kartları karşılaştırmadan önce KV önbelleği ve eşzamanlı oturum sayısını seçin.
3. **Donanım danışmanı** bölümünde kullanılabilir VRAM ile model, önbellek ve çalışma payını karşılaştırın. Daha küçük bir önbellek deneyin. Geri almak için önceki ayara dönün. Alışveriş planında aynı para birimindeki güncel teklifleri girin ve bellek payı bırakın.
4. Boş disk alanını ayrıca kontrol edin. Motor destekliyorsa bellek eşlemeli dosya erişimiyle ağırlıkların bir bölümü NVMe üzerinden okunabilir. Fiziksel bellek kapasitesi değişmez. Sık disk erişimi üretimi yavaşlatabilir. Uygulama takas ayarlarını değiştirmez.

## Ölçümler ve paylaşım

Windows veya Linux’ta bellek ölçümünü kendiniz başlatın ya da değerleri elle girin. Önceki sürümdeki profilleri geçişten önce dışa aktarın. Eski başlatıcılar kaldırıldı. JSON’u profil seçicisinden içe aktarın. Cihaz kayıtlarını paylaşmayın.

Performans testinde kendi çalıştırmanızın sonuçlarını içe aktarabilirsiniz. **Ölçüm koşullarını göster** ile beklenen `atlas` alanlarını inceleyin. Gerçek motor sürümü ve zaman bilgisini ekleyin. Eşleşmeyen kayıtlar referans olarak kalır. Model, dosya, işletim sistemi, önbellek veya oturum değiştiğinde karşılaştırma koşulları değişir. Eşleşme ölçümün kaynağını doğrulamaz.

JSON, CSV ve baskı önizlemesini kontrol edin. Ayrıntılı raporu yalnızca güvendiğiniz alıcılarla paylaşın. Profiller ve ham listeler cihaz bilgisi içerebilir. Profil temizliği imzalı katalog ve indirilmiş dosyaları silmez. Model lisanslarını ve sabitlenmiş kaynakları kontrol edin.

## İndirmeler

[**Tüm paketler tek ZIP içinde**](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip) · [İmza](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip.sig) · [Doğrulama](HOWTO.tr.md#paketi-doğrula)

| Platform | Dosyalar | Başlamadan önce |
|---|---|---|
| Tarayıcı | [HTML](https://huntandharden.github.io/modelatlas/downloads/Model-Atlasi.html) | Bilgisayara kaydedip güncel bir tarayıcıda açın. Değerleri elle girin veya JSON yükleyin. |
| Windows x64 | [EXE](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-2.0-RC1.exe) | Taşınabilir. WebView2 gerektirir. Authenticode imzası yoktur. |
| macOS 14+ | [ZIP](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-macOS-Universal.zip) | HTML dosyasını kullanın. Deneysel başlatıcının Mac testleri, Developer ID imzası ve noter onayı bekliyor. |
| Linux x86_64 | [DEB](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-amd64.deb) · [AppImage](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.AppImage) · [Flatpak](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-linux-x86_64.flatpak) | GTK ve WebKit sistem bağımlılıkları veya Flatpak için GNOME 50 gerekir. WSL altında sınandı. |

Windows uygulaması Microsoft Defender SmartScreen içerir. WebView2, Microsoft’a bilgi gönderir. Ayrıntılar için [WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy) belgesine ve [Microsoft Gizlilik Bildirimi](https://privacy.microsoft.com/privacystatement)’ne bakın.

## Platform kontrolleri · 2026-12-15

- **Windows** Windows 11’de iç test ve örnek JSON kaydı geçti. Tanılama sürümü ve boş bir WebView2 sayfası SmartScreen’e bağlandı. Ağ izolasyonu garantisi yoktur.
- **Linux** DEB ve AppImage için Python 3.9+, PyGObject, GTK 4.10+ ve WebKitGTK 6.0 bağlayıcıları gerekir. WSL’de DEB içeriği, bağlanan AppImage ve GNOME 50 Flatpak WebKit testini geçti. WebKit yardımcısı sistemde bulunmadığında AppImage doğrudan açılamadı. Fedora 44 kullanıcı alanı da WSL’de geçti. Bağımsız masaüstü testleri bekliyor.
- **Mac** Intel ve Apple Silicon başlatıcısı çapraz derlendi ve incelendi. Gerçek Mac testi bekliyor. Swift ve Metal sürümü yalnızca kaynak kodu olarak sunuluyor. Sistem korumalarını açık tutun.
- **Tarayıcı** Edge’de örnek verilerle iki dil ve iki temada 204 görünüm denetimi geçti. Hız ve fiziksel GPU uyumluluğu ayrıca sınanmalıdır.

## Paketi doğrula

ZIP, imzası ve güvendiğiniz proje anahtarını aynı dizine koyun. SPKI DER SHA-256 parmak izi `1a152142f180aacf3508d5d66fc8200155ac12ec2918b1fc329682531187f717`.

[Model-Atlasi.zip](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip) · [Model-Atlasi.zip.sig](https://huntandharden.github.io/modelatlas/Model-Atlasi.zip.sig) · [ModelAtlas-public.pem](https://huntandharden.github.io/modelatlas/downloads/ModelAtlas-public.pem)

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature Model-Atlasi.zip.sig Model-Atlasi.zip
```

“Verified OK” sonucunu bekleyin. Arşivi çıkardıktan sonra SHA256.txt dosyasının bulunduğu klasörde çalıştırın.

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature SHA256.txt.sig SHA256.txt
```

Linux · `sha256sum -c SHA256.txt`

macOS · `shasum -a 256 -c SHA256.txt`

PowerShell

```powershell
Get-Content -LiteralPath .\SHA256.txt | ForEach-Object {
    $expected, $file = $_ -split '  ', 2
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $expected) {
        throw "Mismatch in $file"
    }
}
```

Anahtarı bağımsız bir kaynaktan doğrulayın. Proje imzaları dosyaların bu anahtara göre bütünlüğünü gösterir. Platform sertifikası yerine geçmez.
