# ModelAtlas 2.0 RC1 • Türkçe kullanım kılavuzu

Bu sürüm adayı önce güvenlik, ardından kaynak ve performans önerileri için geliştirildi. İngilizce açılır. Sağ üst menüden Türkçe seçin. Hesaplar yaklaşık değerlerdir. Uygulama model indirmez, model motoru veya arka plan hizmeti başlatmaz. Kullanıcı adına swap, sürücü ve sistem ayarı değiştirmez.

## Hangi dosyayı kullanmalıyım?

- **Tüm platformlar** — Model-Atlasi.html dosyasını güncel bir tarayıcıda yerel olarak açın. Donanım bilgilerini elle girin veya seçtiğiniz ölçüm JSON'unu içe aktarın. Tarayıcıya göre file:// depolaması ve Web Crypto desteği farklı olabilir.
- **Windows x64** — ModelAtlas-2.0-RC1.exe dosyasını WebView2 Runtime bulunan bilgisayarda çalıştırın. Yalnızca EXE yeterli. Yönetici yetkisi gerekmez. Proje imzası ayrı bir dosyadadır. Authenticode sertifikası yoktur. WebView2 çalışma dosyalarını %LOCALAPPDATA%\ModelAtlas altında oluşturabilir.
- **Ubuntu / Debian x86_64** — ModelAtlas-linux-amd64.deb sistem paket yöneticisiyle kurulur. Paket kurulumu yetki isteyebilir. Normal çalıştırmada yönetici yetkisi gerekmez. GTK 4.10+, Python 3.9+, PyGObject, GTK4 ve WebKit 6.0 bağlayıcıları gerekir.
- **Linux AppImage** — Taşınabilir x86_64 paketi aynı GTK4, Python ve WebKit bileşenlerini sistemden alır. Tüm bağımlılıkları içinde taşımaz. Özet ve imza denetiminden sonra dosya yöneticisinden çalıştırma izni verin. Çalıştırma ortamı yoksa HTML sürümünü kullanın.
- **Linux Flatpak** — x86_64 için org.gnome.Platform 50 gerektirir. Paket kullanıcı düzeyinde kurulabilir. Ağ ve ev dizini izni talep etmez. Dosya seçimi portal üzerinden yapılır. Bazı donanım bilgileri sınırlı olabilir. Gerçek GNOME oturumunda kabul testi bekleniyor.
- **macOS 14+** — ZIP içindeki Model-Atlasi.html dosyasını açın. Deneysel Intel ve Apple Silicon başlatıcısı da aynı yerel sayfayı tarayıcıda açar. Apple Developer ID ve noter onayı yoktur. macOS engellerse güvenlik korumalarını kapatmayın. Otomatik Metal ölçümü ayrı Swift kaynak sürümündedir. Bu kaynak Mac'te derlenip test edilmemiştir.

## İlk kullanım

1. Örnek sistemle başlayın veya donanım değerlerinizi girin. Windows ve Linux masaüstünde “Bilgisayarımı analiz et” ardından “Şimdi ölç” ile belleği okuyabilirsiniz. Otomatik kayıt yapılmaz. Donanımın seçili profil olarak saklanmasını ayrıca etkinleştirebilirsiniz.
2. “Çalıştırabilir miyim?” ekranında modeli, nicemlemeyi ve bağlamı seçin. “Ayarla” ile KV önbelleğini ve oturum sayısını belirleyin. Hedef bağlam hem istemi hem yanıtı kapsamalı.
3. Donanım danışmanında kalan payı kontrol edin. 512 MiB veya toplam kullanılabilir belleğin %5'inden büyük olan eşik dikkate alınır. Dar pay, gerçek yüklemede sorun olabileceğini gösterir. Ücretsiz ayarları deneyin. “Önceki ayar” son değişikliği geri alır.
4. Teklifler bölümünde aynı para birimiyle kart fiyatı, diğer donanım maliyeti ve bütçe girin. Gerekirse RAM fiyatını ekleyin. Modeldeki hız hedefinin değerlendirilmesi için koşulları eşleşen bir sonuç gerekir. Uygun fiyatlı kart seçimi tek başına hız garantisi vermez.
5. NVMe planlayıcısında fiziksel bellek dışında kalabilecek ağırlıkları inceleyin. Performans ekranında dosya okuma testi yaparsanız bu açık için tek geçiş süresi gösterilebilir. Bu süre ilk token veya tüm model yükleme süresi değildir.
6. “Tüm araçlar” ile güvenlik ve gizlilik, raporlar ve performans ekranlarına erişin. Raporları paylaşmadan önce önizlemeyi kontrol edin. Ayrıntılı rapor, ham profil JSON'u ve liste CSV'si cihaz veya maliyet bilgileri içerebilir.

## Ölçüm eşleştirmesi

Ham Ollama veya llama-bench JSON sonuçları referans olarak görüntülenir. “Ölçüm koşullarını göster” düğmesindeki kimlik nesnesi gerçek test koşullarıyla örtüşüyorsa sonuç satırındaki `atlas` alanına bu nesne eklenebilir. `engineVersion` ve ISO tarihli `timestamp` alanları gerekir. Gecikme için `ttft_ms` ve tekrarlar için `samples_ts` kullanılabilir.

Ölçümün gerçek ayarlarını kaydedin. Bilinmeyen alanları doldurmak için seçili profili kopyalamayın. Koşulların eşleşmesi, dış kaynağın doğruluğunu kriptografik olarak kanıtlamaz. Hız ölçümleri oturum içinde tutulur.

Ollama çalışan modeller yanıtını “Motorla karşılaştır” alanına yapıştırabilir veya LM Studio'nun GPU GiB tahminini girebilirsiniz. Uygulama servis aramaz. Fark tam GPU yerleşimine göre hesaplanır. Hibrit sonuçlar doğrudan kıyaslanmamalıdır.

## Güvenlik ve güncellemeler

“Güvenlik ve gizlilik” ekranında seçtiğiniz dosyayla aynı adlı .sig dosyasını seçin. Bu kontrolü önceden güvendiğiniz uygulama kopyasıyla yapın. Bağımsız kontrol için güvenilir açık anahtar ve OpenSSL kullanın.

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature SHA256.txt.sig SHA256.txt
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature ModelAtlas-2.0-RC1.exe.sig ModelAtlas-2.0-RC1.exe
```

Beklenen sonuç “Verified OK”. Linux'ta `sha256sum -c SHA256.txt` veya macOS'ta `shasum -a 256 -c SHA256.txt` komutları tam dizin için kullanılabilir. Windows'ta `Get-FileHash .\ModelAtlas-2.0-RC1.exe` ile değeri karşılaştırın. Açık anahtarın SPKI DER SHA-256 değeri `1a152142f180aacf3508d5d66fc8200155ac12ec2918b1fc329682531187f717`. Anahtarı güvenilir önceki dağıtımdan bağımsız olarak kontrol edin.

Ayarlardan imzalı katalog yüklenebilir. İmza ve şema denetlenir. Yeni kayıt, aynı sürümde farklı içerik veya eski sürüm olamaz. Sürüm bilgisi ve imzalı veri aynı uygulama profili içinde tutulur. Profil tercihlerinin silinmesi katalog kaydını silmez. Tarayıcı uygulama verilerini tümüyle silmek, gizli oturumu kapatmak veya farklı bir uygulama dizinine taşımak bu kaydı sıfırlayabilir. Kayıt doğrulanamazsa uyarıyla birlikte gömülü katalog gösterilir. Yeni anahtar yalnız bağımsız olarak doğrulanmış uygulama sürümüyle dağıtılmalıdır.

Bu uygulama bir ağ izolasyon mekanizması değildir. Uygulama içeriği testinde HTTP(S) isteği görülmedi. Bir Windows izleme turunda EXE ve WebView2 süreçleri birlikte incelenirken TCP bağlantıları görüldü. İki tekrar turunda aynı gözlem ortaya çıkmadı. Kesin ağ izolasyonu gereken yerlerde ayrı ağsız çalışma ortamı kullanın.

