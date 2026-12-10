/**
 * Arayüzde geçen teknik terimlerin kısa açıklamaları.
 * InfoTooltip bileşeni bu metinleri gösterir.
 */
export const glossary = {
  visibleWindow:
    "ISS'in hem ufkun yeterince üstünde olduğu hem Güneş ışığı aldığı hem de gökyüzünün yeterince karanlık olduğu zaman aralığı. Bu aralık dışında ISS teknik olarak geçse de çıplak gözle görülmez.",
  issPass:
    "ISS'in gözlem noktanızın ufkunun üzerinden geçtiği olay. Her geçiş görünür olmaz; görünürlük için Güneş'in ISS'i aydınlatması ve yerin karanlık olması gerekir.",
  moonPhase:
    "Ay'ın Güneş tarafından aydınlatılan yüzdesi. Dolunaya yakın geceler gökyüzünü aydınlatır ve soluk cisimleri görmeyi zorlaştırır.",
  maxElevation:
    "Geçiş sırasında ISS'in ufuktan en yüksek açısı. 10 derecenin altı genelde binalar ve ağaçlar yüzünden görülemez; 60 derece üstü çok iyi bir geçiştir.",
  magnitude:
    "Gök cisminin parlaklık ölçüsü. Sayı küçüldükçe cisim parlaktır. Çıplak gözle sınır yaklaşık +6, şehir içinde +4 civarıdır.",
  orbitAge:
    "CelesTrak'ten alınan yörünge elemanlarının (OMM) yaşı. 3 günden eski veriler geçiş saatlerinde sapma yaratır, 14 günden eski veriyle tahmin yapılmaz.",
  netPrecision:
    "Fırlatma zamanının ne kadar kesin olduğunu gösterir. Saniye veya dakika hassasiyeti kesin T-0 demektir; ay veya çeyrek hassasiyeti yalnızca tahmini bir dönemdir.",
  cloudCover:
    "Gökyüzünün bulutla kaplı yüzdesi. Yüzde 30 altı gözlem için iyi, yüzde 70 üstü genelde gözlemi engeller.",
  utcMode:
    "Tüm saatleri yerel saat diliminiz yerine UTC (eş güdümlü evrensel zaman) olarak gösterir. Uluslararası kaynaklarla karşılaştırma yaparken kullanışlıdır.",
  nightVision:
    "Karanlığa uyum sağlamış gözünüzü bozmamak için arayüzü kırmızı tonlara geçirir. Teleskop başındayken kullanılır.",
  issNotification:
    "İzin verirseniz, bir sonraki görünür ISS geçişinden 10 dakika önce tarayıcı bildirimi gönderilir. Bildirim yalnızca bu sekme açıkken çalışır."
} as const;

export type GlossaryKey = keyof typeof glossary;
