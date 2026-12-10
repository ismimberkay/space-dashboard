# Space Dashboard

Vite, React, TypeScript, Tailwind CSS v4 ve Liquid Glass UI ile yazılmış tek sayfalık gözlem panosu. Seçilen konum için yaklaşan roket fırlatmalarını, ISS geçişlerini ve gece görünür olan gezegenleri gösterir. Sunucu, veritabanı, hesap ve API anahtarı gerektirmez.

## Gereksinimler

Node.js 22.12 veya üzeri.

## Kurulum ve çalıştırma

    npm install
    npm run dev

Tarayıcıda açılan adrese gidin. Varsayılan konum Adana, Türkiye.

## Kontroller

    npm run typecheck
    npm test
    npm run build

## Tasarım sistemi ve performans yaklaşımı

- Arayüz Tailwind CSS v4 (`@tailwindcss/vite`) ve shadcn registry üzerinden projeye yerel kaynak olarak kurulan Liquid Glass UI bileşenleriyle (`src/components/liquid-glass/`) oluşturulmuştur.
- Performans stratejisi: WebGL2 tabanlı ağır Liquid Glass yalnızca sınırlı sayıdaki temel eylem düğmelerinde (`GlassButton`) kullanılır; tekrarlanan veri panelleri, özet kutuları, kartlar, metin alanları, seçimler, anahtarlar ve rehber penceresi hafif CSS cam yüzeyleri (`InstrumentPanel`, `LiteSwitch`, `.glass-field`, `.glass-lite-dialog`) kullanır.
- Gece görüşü modu global CSS `filter` yerine tema değişkenleri üzerinden gerçek siyah arka plan ve koyu kırmızı yüzeylerle çalışır.
- Mobil görünümde (700 px altı) ve `prefers-reduced-motion` tercihinde cam bulanıklığı ve geçiş efektleri sadeleştirilir.
- Liquid Glass bileşenlerini yeniden kurmak gerekirse şu komutu kullanın:

    npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json

## Geliştirme sunucusu seçeneği

Launch Library 2 anonim istek sınırı saatte yaklaşık 15 istektir. Geliştirme sırasında daha gevşek sınırlı dev sunucusunu kullanmak için:

macOS ve Linux:

    VITE_USE_LL_DEV=true npm run dev

Windows PowerShell:

    $env:VITE_USE_LL_DEV="true"; npm run dev

Üretim derlemesi her zaman gerçek sunucuyu kullanır.

## Özellikler

- Yaklaşan fırlatmalar, canlı geri sayım, sağlayıcı ve metin filtresi, webcast bağlantısı
- Zaman hassasiyeti bilinmeyen fırlatmalarda geri sayım gösterilmez
- 7 günlük ISS geçiş tahmini, Web Worker içinde hesaplanır
- Görünürlük testi: yükseklik en az 10 derece, Güneş en fazla -6 derece, ISS Dünya gölgesi dışında
- Polar gökyüzü grafiği, görünür bölüm düz, gölgeli bölüm kesikli çizgi
- Canlı ISS enlem, boylam, irtifa ve hız değerleri
- Gece penceresi, gezegen ve Ay gözlem aralıkları, en iyi zaman, parlaklık, ekipman önerisi
- Saatlik bulut örtüsü şeridi
- Gece görüşü modu, UTC değiştirici, klavye erişimi, ekran okuyucu metinleri
- Üst çubuktan açılan, 8 adımlı ve mobil uyumlu site içi Türkçe kullanım rehberi

## Veri kaynakları

- Launch Library 2, yaklaşan fırlatmalar, 30 dakika önbellek
- CelesTrak OMM JSON, ISS yörünge elemanları, en az 2 saat önbellek
- Open-Meteo, şehir arama, saat dilimi, yükseklik ve bulut örtüsü, 1 saat önbellek
- Astronomy Engine, Güneş, Ay ve gezegen konumları
- satellite.js, SGP4 yayılımı

Hava durumu için ekranda "Weather data by Open-Meteo.com" bağlantısı gösterilir.

## Önbellek ve çevrimdışı davranış

- Her kaynak localStorage içinde saklanır ve önce önbellekten okunur
- Önbellek taze iken yenile butonu kapalıdır ve yeni istek gönderilmez
- HTTP 429 durumunda Retry-After değeri okunur, geri sayım gösterilir ve otomatik tekrar denenmez
- Ağ koptuğunda önbellekteki veri gösterilir ve üst bantta bayat olduğu yazılır
- Bozuk veya geçersiz yanıt iyi önbelleğin üzerine yazılmaz

## Yörünge doğruluğu

- Yörünge elemanları epoch tarihinden 3 günden fazla eskiyse ekranda doğruluk uyarısı çıkar
- 14 günden fazla eskiyse geçiş tahmini yapılmaz

## CelesTrak ve CORS

Uygulama CelesTrak adresini doğrudan tarayıcıdan ister. Tarayıcı bu isteği CORS nedeniyle engellerse geliştirme ortamında vite.config.ts içindeki /celestrak proxy yolu kullanılabilir.

Statik bir dağıtımda proxy çalışmaz. Bu durumda şunlardan biri gerekir:

- CORS başlığı ekleyen küçük bir sunucu veya edge function
- Aynı alan adı altında ters proxy kuralı
- Yörünge elemanlarını periyodik olarak kendi alan adınıza kopyalayan bir dosya

## Bilinen sınırlamalar

- Dünya gölgesi testi silindirik modeldir. Penumbra ve atmosferik kırılma modellenmez. Görünürlük filtresi için yeterlidir, hassas fotometri için değildir.
- Geçiş araması 30 saniye adımla tarar, sınırlar 1 saniyeye kadar daraltılır. Çok alçak geçişlerde saniye seviyesinde sapma olabilir.
- Gezegen örneklemesi 10 dakikalıktır, gözlem aralıkları bu çözünürlükle sınırlıdır.
- Testler ağ isteği yapmaz, kaydedilmiş OMM verisi kullanır.
- Tarayıcı konumu yalnızca güvenli bağlamda çalışır. localhost ve https adreslerinde sorun yoktur.

## Dizin yapısı

    src/api        veri çekme, doğrulama, önbellek
    src/astro      geçiş tahmini, gölge testi, gezegen görünürlüğü
    src/components arayüz, hafif cam bileşenler ve liquid-glass
    src/content    kullanım rehberi içeriği
    src/hooks      React yardımcıları
    src/utils      zaman, yön, tema ve biçim yardımcıları
    src/workers    geçiş hesaplama worker
    src/test       testler
