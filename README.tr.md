# ModelAtlas

**Bu bilgisayarda hangi yerel dil modelleri çalışır?** Modeli indirmeden önce bellek ihtiyacını öğrenebilir, farklı ekran kartlarını karşılaştırabilir ve bağlamı kısaltınca ne kadar bellek kazanacağınızı görebilirsiniz.

[**Türkçe ana sayfa**](https://huntandharden.github.io/modelatlas/tr.html) · [**Çevrimdışı ZIP**](https://github.com/huntandharden/modelatlas/raw/refs/heads/main/Model-Atlasi.zip) · [Kullanım kılavuzu](HOWTO.tr.md) · [English](README.md)

## Hızlı deneme

1. [Uygulamayı Türkçe açın](https://huntandharden.github.io/modelatlas/Model-Atlasi.html?lang=tr) ve **Örnek sistemi incele** seçeneğini kullanın. ZIP ile çalışıyorsanız arşivi çıkarıp `Model-Atlasi.html` dosyasını açın. Sağ üstten Türkçe seçebilirsiniz.
2. **Çalıştırabilir miyim?** bölümünde Qwen3-14B, Q4_K_M ve 8.192 token seçin. Tek oturum ve FP16 önbellekle tahmini 10,63 GiB yük, örnekteki 13,25 GiB boş VRAM'e sığar.
3. Qwen3-32B seçin. Karma yerleşimle daha büyük bir kart arasındaki farkı **Donanım danışmanı** üzerinden inceleyin.
4. **Donanımı düzenle** ile kendi boş RAM ve VRAM değerlerinizi girin.

## Kapsam

- 61 model, 239 GGUF seçeneği ve 36 GPU profili
- Farklı bağlamlar, önbellek türleri ve eşzamanlı oturumlar
- İki alternatif donanım senaryosu, NVMe planı ve maliyet hesabı
- Yerel model üst bilgisi inceleme ve dışarıdan hız ölçümü alma
- JSON, CSV ve yazdırma üzerinden PDF

**Tüm araçlar** menüsü bütün bölümleri açar. Varsayılan dil İngilizcedir. Kayıt izni verirseniz seçili dil profilinizle birlikte saklanır.

## Gizlilik ve sınırlar

Web sayfası GitHub Pages üzerinden yüklenir. Çevrimdışı kullanım için indirdiğiniz HTML dosyasını açın. Uygulama seçilen dosyaları yüklemez, model indirmez ve sistemin takas ayarlarını değiştirmez. İsteğe bağlı yardımcılar donanım bilgisi içeren yerel bir JSON oluşturur.

Belleğe sığma tahmini, gerçek hız veya sürücü uyumluluğu garantisi vermez. Diskten tekrar tekrar okuma çok yavaş olabilir. Model dosyaları pakete dahil değildir. Modelin lisansını kendi kaynağından kontrol edin.

Windows üzerinde Edge, Windows ölçüm yardımcısı ve Ubuntu/WSL sınandı. Apple Silicon örnek verilerle test edildi. Fiziksel Mac ve gerçek model performansı ayrıca doğrulanmalıdır.
