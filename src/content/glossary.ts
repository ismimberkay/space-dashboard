/**
 * Arayüzde geçen teknik terimlerin kısa açıklamaları.
 * InfoTooltip bileşeni bu metinleri gösterir.
 */
export const glossary = {
  visibleWindow:
    "Görünürlük tahmini; en az 10° yükseklik, ISS'in Dünya gölgesinde olmaması ve Güneş'in ufkun en az 6° altında olmasıyla hesaplanır. Bulut örtüsü bu sınıflandırmaya dahil edilmez; ayrıca gösterilen tahmin yerel bulut boşluklarını, bina, arazi ve ışık kirliliğini hesaba katmaz. Geçiş zamanı CelesTrak yörünge verisi yaşlandıkça veya manevra sonrası sapabilir.",
  issPass:
    "ISS'in gözlem noktanızın ufkunun üzerinden geçtiği tahmini yol. Her geçiş görünür olmaz; görünürlük için ISS'in Güneş ışığı alması ve gökyüzünün yeterince karanlık olması gerekir. Tahmin, son CelesTrak yörünge elemanlarına dayanır; eski veri veya yörünge manevraları zaman ve konum sapmasını artırabilir.",
  planetVisibility:
    "Gezegen konumları 10 dakikalık örneklerle hesaplanır; karanlık için Güneş'in ufkun 6° altına inmesi aranır. 'Gözlem için uygun', yalnızca hesaplanan ufuk ve karanlık koşullarını belirtir; arazi, bina, hava, bulut ve ışık kirliliği hesaba katılmadığından gözlemi garanti etmez. Alçak ufuk eşiği Merkür ve Venüs için 5°, diğer cisimler için 10°'dir.",
  moonPhase:
    "Ay'ın Güneş tarafından aydınlatılan yüzdesi. Dolunaya yakın geceler gökyüzünü aydınlatır ve soluk cisimleri görmeyi zorlaştırır.",
  maxElevation:
    "Geçiş sırasında ISS'in ufuktan en yüksek açısı. 10 derecenin altı genelde binalar ve ağaçlar yüzünden görülemez; 60 derece üstü çok iyi bir geçiştir.",
  magnitude:
    "Gök cisminin parlaklık ölçüsü. Sayı küçüldükçe cisim parlaktır. Çıplak gözle sınır yaklaşık +6, şehir içinde +4 civarıdır.",
  orbitAge:
    "CelesTrak'ten alınan yörünge elemanlarının (OMM) yaşı. 3 günden eski verilerde geçiş zamanı ve konum sapması artabilir; 14 günden eski veriyle tahmin yapılmaz. ISS manevraları bu sürelerden bağımsız olarak yörüngeyi değiştirebilir.",
  netPrecision:
    "Bu, Launch Library kaynağının bildirdiği zaman çözünürlüğüdür; saniye veya dakika bilgisi gerçek fırlatma anını garanti etmez. Fırlatma saatleri ve durumları geri sayım sırasında değişebilir veya ertelenebilir.",
  cloudCover:
    "Open-Meteo'nun koordinatlarınıza yakın tahmin ızgarası için verdiği saatlik model bulut örtüsü yüzdesidir; yerel bir gözlem veya gökyüzünün doğrudan görüntüsü değildir. Yerel hava, arazi ve model belirsizliği sonucu değiştirebilir; yüzde 30/70 eşikleri yalnızca kaba rehberdir.",
  utcMode:
    "Tüm saatleri yerel saat diliminiz yerine UTC (eş güdümlü evrensel zaman) olarak gösterir. Uluslararası kaynaklarla karşılaştırma yaparken kullanışlıdır.",
  nightVision:
    "Karanlığa uyum sağlamış gözünüzü bozmamak için arayüzü kırmızı tonlara geçirir. Teleskop başındayken kullanılır.",
  issNotification:
    "Uygulama içi bildirimleri açıp görünür ISS geçişinden seçilen 5, 10, 15 veya 30 dakika önce bildirim gönderilmesini seçebilirsiniz. Tarayıcı izni gerekir; zamanlama bu sekme açıkken çalışır."
} as const;

export type GlossaryKey = keyof typeof glossary;
