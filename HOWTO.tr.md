# ModelAtlas kullanım kılavuzu

[Web sitesi](https://huntandharden.github.io/modelatlas/tr.html) · [Türkçe uygulama](https://huntandharden.github.io/modelatlas/Model-Atlasi.html?lang=tr) · [English](HOWTO.md)

## İlk açılış

[Çevrimdışı ZIP paketini](https://github.com/huntandharden/modelatlas/raw/refs/heads/main/Model-Atlasi.zip) yazma izniniz olan bir klasöre çıkarın. Yalnızca `Model-Atlasi.html` dosyasını açarak da kullanabilirsiniz. İlk açılışta sağ üstten Türkçe seçin.

- **Örnek sistemi incele** ile bilgisayar bilgilerinizi girmeden deneyin.
- **Bellek değerlerini gir** ile toplam ve boş RAM ve ayrılmış VRAM değerlerini GiB olarak yazın. Yalnız CPU için iki VRAM alanına da 0 girin.
- **Kayıtlı profilimi aç** ile daha önce dışa aktardığınız JSON’u yükleyin.
- **Bilgisayarımı analiz et** ile isteğe bağlı yardımcıların nasıl çalıştığına bakın.

Windows’ta `Baslat.cmd` dosyasına çift tıklayın. macOS ve Linux’ta klasörün içinden `sh Baslat.sh` çalıştırın. Yalnız ölçüm için `Donanim.cmd` veya `sh Donanim.sh` kullanın. Betikleri çalıştırmadan önce inceleyin. Kısıtlı sistemlerde elle giriş yapabilirsiniz.

Yardımcı aynı klasöre `Donanim-….json` yazar. Bellek ve cihaz bilgilerini, bulduğu araç isimlerini içerebilir. Başlatıcı veriyi adresin # işaretinden sonra uygulamaya iletir. Uygulama adresi temizlese de tarayıcı geçmişinde iz kalabilir.

Windows ve Linux’ta varsa ilk NVIDIA kartı okunur. AMD, Intel ve tanınmayan kartları elle kontrol edin. WSL kendi sanal ortamını ölçer. Apple Silicon’da birleşik belleği bir kez sayın. Metal için %75 sınırı değiştirilebilir bir varsayımdır.

## Sonucu okuyun

**Çalıştırabilir miyim?** bölümünde model, nicemleme ve bağlam seçin. Bağlam giriş ve yanıt toplamıdır. **Düzenle** ile eşzamanlı oturumu ve KV önbelleğini değiştirin.

| Sonuç | Ne anlama gelir? |
| --- | --- |
| Tam GPU | Tahmini yük boş GPU belleğine sığıyor. |
| Karma | Yükün bir bölümü RAM kullanıyor. Motorun katman paylaşımını desteklemesi gerekir. |
| CPU | Yük sistem belleğine sığıyor. Yanıt üretimi yavaş olabilir. |
| Uygun değil | Bağlam sınırını, boş belleği ve ilgili dosya kaydını kontrol edin. |

Hesaba GGUF boyutu, oturum başına KV önbelleği ve cihaz başına 1 GiB çalışma payı katılır. Sisteme 2 GiB bırakılır. Karma hesap katmanları yaklaşık eşit büyüklükte kabul eder. **Hesap ve kaynaklar** model yapılandırmasını gösterir.

## Donanım ve kurulum

1. Önce daha kısa bağlam, daha az oturum veya küçük bir dosya deneyin.
2. **Donanım danışmanı** bölümünde bütçe, diğer parçalar, kart fiyatları ve boş bırakacağınız VRAM miktarını girin. Kasa, güç kaynağı ve sürücü uyumluluğunu ayrıca kontrol edin.
3. **Senaryo karşılaştır** ile iki alternatifi karşılaştırın. Birleşik belleği artırmak, aynı Metal oranıyla başka bir cihazı simüle eder.
4. **NVMe planı** bölümündeki örnek 256 GiB değerini değiştirin. GGUF dosyasının tamamı diske sığmalıdır. Diskten sürekli okuma çok yavaş olabilir. Uygulama disk ayırmaz.
5. **Kurulum rehberi** tek oturum, yeterli bellek ve disk alanıyla komut önizlemesi verir. Çalıştırmadan önce dosya adını, katman sayısını ve önbellek desteğini kontrol edin.
6. **Raporlar** bölümünden JSON, CSV veya tarayıcı üzerinden PDF alın.

## Dosya inceleme ve hız testi

**Kendi modelim** tek parça GGUF v2/v3 başlığını ilk 128 MiB içinde inceler. Safetensors için önce dosyayı ardından doğru `config.json` dosyasını seçin. Özel mimarilerde elle giriş gerekebilir. Bu sonuç katalog raporundan ayrıdır.

**Performans testi** bölümünde en çok 2 MiB boyutunda Ollama generate son JSON nesnesi veya llama-bench üretim dizisini seçin. Cihaz ve model ayarlarını doğruladıktan sonra ölçümü bağlayın. Dosya okuma testi model hızını ölçmez.

Python 3.9+ ile `python dogrula.py "model.gguf"` dosyayı doğrular. `python benchmark.py --help` isteğe bağlı ölçüm seçeneklerini gösterir. Ölçüm için güvenilir yerel llama-bench ve doğru GGUF parçaları gerekir. Yardımcı yalnızca `RUN` yazdıktan sonra motoru çalıştırır.

## Doğrulama ve gizlilik

Paket içindeki [OKU.txt](OKU.txt) ve [doğrulama komutları](HOWTO.md#verify-the-package) ile imzayı ve dosya özetlerini kontrol edin. Projenin yayıncı anahtarını ayrı bir güvenilir kopyayla karşılaştırın. Bağımsız yayıncı sertifikası bulunmuyor.

Kalıcı kayıt başlangıçta kapalıdır. Ayarlar üzerinden izin verirseniz 20 profile kadar kayıt tutabilirsiniz. Tarayıcıyı veya dosyanın konumunu değiştirmeden önce profilleri dışa aktarın. Tarayıcı verisini temizlemek indirilen dosyaları silmez. Herkese açık bir hata bildirimi göndermeden önce donanım ve profil bilgilerini kaldırın.
