export interface TutorialStep {
  id: string;
  shortTitle: string;
  title: string;
  purpose: string;
  actions: readonly string[];
  expected: string;
  tip?: string | undefined;
  warning?: string | undefined;
}

export const tutorialSummary =
  "Bu rehber doğru konumu seçmeyi, yaklaşan fırlatmaları takip etmeyi, ISS geçişlerini bulmayı ve bu gece görülebilecek gezegenleri planlamayı öğretir.";

export const tutorialSteps: readonly TutorialStep[] = [
  {
    id: "location",
    shortTitle: "Konum",
    title: "Gözlem konumunu seç",
    purpose:
      "ISS geçişleri, gezegen konumları, yerel saat ve bulut tahmini seçtiğin konuma göre hesaplanır.",
    actions: [
      "Gözlem noktası bölümünü bul.",
      "Şehir ara alanına bulunduğun şehrin adını yaz ve Ara düğmesine bas.",
      "Gösterilen sonuçlardan doğru şehir, bölge ve ülkeyi seç.",
      "İstersen Konumumu kullan düğmesine basarak tarayıcı konum izni verebilirsin.",
      "Kesin koordinatların varsa enlem ve boylamı yazıp Manuel uygula düğmesine bas.",
      "Ekrandaki şehir adını, koordinatları ve saat dilimini kontrol et."
    ],
    expected:
      "Üst çubukta doğru şehir görünür; ISS, gezegen ve hava durumu bilgileri yeni konuma göre yeniden hesaplanır.",
    warning:
      "Yanlış konum seçilirse ISS geçiş saatleri, yönler ve gezegen konumları da yanlış olabilir."
  },
  {
    id: "summary",
    shortTitle: "Genel bakış",
    title: "Bu gece özetini kontrol et",
    purpose:
      "Tek bakışta bölümü, ayrıntılı panellere geçmeden önce gecenin kısa durumunu gösterir.",
    actions: [
      "Bu gece veya Tek bakışta başlıklı bölümü bul.",
      "Sonraki fırlatma bilgisini kontrol et.",
      "ISS yörünge verisinin hazır olup olmadığına bak.",
      "Gözlemlenebilir gezegen sayısını incele.",
      "Beklenen bulut oranını kontrol et.",
      "İlgini çeken sonuç için aşağıdaki ayrıntılı panele geç."
    ],
    expected:
      "Yaklaşan fırlatma, ISS verisi, görünür gezegenler ve bulut durumu hakkında kısa bir genel bakış elde edersin.",
    tip:
      "Gözlem planlarken yalnızca cisim sayısına değil, bulut oranına ve gözlem saatine de bak."
  },
  {
    id: "launches",
    shortTitle: "Fırlatmalar",
    title: "Yaklaşan roket fırlatmalarını incele",
    purpose:
      "Fırlatmalar paneli görev zamanını, roketi, sağlayıcıyı, fırlatma alanını ve varsa canlı yayın bağlantısını gösterir.",
    actions: [
      "Yaklaşan görevler panelini aç.",
      "Sıradaki görev kartındaki görev adını ve geri sayımı kontrol et.",
      "Sağlayıcı, roket, fırlatma alanı, ülke, durum ve hedef yörünge bilgilerini oku.",
      "Belirli bir görevi bulmak için arama alanına görev, roket veya sağlayıcı adını yaz.",
      "Yalnızca belirli bir kuruluşu görmek için sağlayıcı filtresini kullan.",
      "Görev açıklaması bölümünü açarak görevin amacını incele.",
      "Webcast bağlantısı varsa canlı yayın sayfasını yeni sekmede aç."
    ],
    expected:
      "İlgilendiğin görevin ne zaman, hangi roketle ve nereden fırlatılacağını öğrenirsin.",
    warning:
      "Kesin T-0 yok mesajı görünüyorsa görevin saati henüz kesinleşmemiştir. Uygulama bu durumda saniyelik geri sayım göstermez."
  },
  {
    id: "iss",
    shortTitle: "ISS",
    title: "Görünür bir ISS geçişi bul",
    purpose:
      "ISS paneli Uluslararası Uzay İstasyonu’nun seçtiğin konumdan önümüzdeki 7 gün içinde ne zaman görülebileceğini hesaplar.",
    actions: [
      "ISS panelinde İlk 3 tahmini ISS geçişi tablosunu bul.",
      "Görünür sütununda Evet yazan bir geçiş seç.",
      "Görünür aralık sütunundaki başlangıç ve bitiş saatlerini not al.",
      "Geçişin başlangıç yönünü, bitiş yönünü ve maksimum yüksekliğini kontrol et.",
      "Tepe saatindeki bulut oranını incele.",
      "Geçiş kartına basarak kutupsal gökyüzü haritasını güncelle.",
      "Gözlem yerine görünür başlangıç saatinden 5 ila 10 dakika önce git."
    ],
    expected:
      "ISS’nin hangi saatte, hangi yönden geleceğini, gökyüzünde ne kadar yükseleceğini ve ne kadar süre görülebileceğini öğrenirsin.",
    tip:
      "Excellent geçişler 60 derece veya daha yükseğe çıkar. Good geçişler 30 ila 59 derece arasındadır.",
    warning:
      "ISS ufkun üzerinde olsa bile gündüzde veya Dünya’nın gölgesindeyse çıplak gözle görünmeyebilir. Gözlem için tam geçiş yerine Görünür aralık bilgisini kullan."
  },
  {
    id: "planets",
    shortTitle: "Gezegenler",
    title: "Bu gece görülebilecek gezegenleri seç",
    purpose:
      "Gezegenler paneli Merkür, Venüs, Mars, Jüpiter, Satürn, Uranüs, Neptün ve Ay için gözlem bilgisi verir.",
    actions: [
      "Bu gece ne görünür panelini bul.",
      "Gözlemlenebilir olarak işaretlenen bir gök cismi seç.",
      "Pencere satırındaki gözlem saatlerini kontrol et.",
      "En iyi satırındaki saati, yüksekliği ve yönü not al.",
      "Doğuş ve batış saatlerini incele.",
      "Ekipman satırından çıplak göz, dürbün veya teleskop gerekip gerekmediğini öğren.",
      "Ay kartında Ay evresini ve aydınlanma yüzdesini kontrol et."
    ],
    expected:
      "Seçtiğin gezegenin hangi saatte, hangi yönde ve hangi ekipmanla en iyi şekilde gözlemlenebileceğini öğrenirsin.",
    tip:
      "Uranüs için dürbün, Neptün için teleskop gerekir. Merkür ve Venüs ufka yakın olarak işaretlenebilir.",
    warning:
      "Güneş ufka yakınken dürbün veya teleskopla Merkür ve Venüs arama. Optik cihazla Güneş’e bakmak kalıcı göz hasarına neden olabilir."
  },
  {
    id: "sky-maps",
    shortTitle: "Haritalar",
    title: "Gökyüzü haritalarını doğru oku",
    purpose:
      "Kutupsal haritalar bir cismin gökyüzünde hangi yönde ve ne kadar yüksekte olduğunu gösterir.",
    actions: [
      "Haritanın dış çemberini ufuk olarak düşün.",
      "Haritanın merkezinin tam başucunu gösterdiğini unutma.",
      "Kuzey için N, doğu için E, güney için S ve batı için W harflerini kullan.",
      "ISS haritasında düz çizgiyi görünür bölüm, kesikli çizgiyi gölgeli veya görünmez bölüm olarak yorumla.",
      "Gezegen haritasında cismin adı yazan noktayı bul.",
      "Noktaya karşılık gelen yöne dön ve cismin merkezle dış çember arasındaki konumuna göre yüksekliğini tahmin et."
    ],
    expected:
      "Telefon pusulasıyla doğru yöne dönüp gök cisminin ufka mı yoksa başucuna mı yakın olduğunu anlayabilirsin.",
    tip:
      "Gökyüzü haritasında doğunun solda, batının sağda görünmesi normaldir. Harita gökyüzüne bakıyormuşsun gibi çizilir."
  },
  {
    id: "conditions",
    shortTitle: "Koşullar",
    title: "Saat, bulut ve gece görüşü ayarlarını kullan",
    purpose:
      "Doğru saat biçimi ve uygun hava koşulları, başarılı bir gözlem planı için gereklidir.",
    actions: [
      "Üst çubukta yerel saat ile UTC saatini karşılaştır.",
      "Bütün görev ve gözlem saatlerini UTC görmek istersen UTC göster seçeneğini aç.",
      "Gözlem aralığını saatlik bulut şeridiyle karşılaştır.",
      "Mümkünse cismin yüksekte ve bulut oranının düşük olduğu zamanı seç.",
      "Dışarıda gözlem yaparken Gece görüşü seçeneğini aç.",
      "Ekran parlaklığını gözünü rahatsız etmeyecek düzeye indir."
    ],
    expected:
      "Saatleri doğru zaman diliminde yorumlar ve daha uygun bir gözlem zamanı seçersin.",
    tip:
      "Düşük bulut oranı yardımcı olur ancak sis, nem, ışık kirliliği, binalar ve ağaçlar uygulama tarafından ölçülmez."
  },
  {
    id: "data-status",
    shortTitle: "Veriler",
    title: "Veri güncelliğini ve uyarıları kontrol et",
    purpose:
      "Uygulama verileri önbellekte saklar ve veri kaynağına ulaşılamadığında daha önce alınan gerçek verileri gösterebilir.",
    actions: [
      "Her panelde Son güncelleme veya veri yaşı bilgisini kontrol et.",
      "Bayat veri uyarısı varsa bilgilerin güncel olmayabileceğini unutma.",
      "Ağ bağlantısı yok uyarısı görünürse internet bağlantını kontrol et.",
      "Launch Library hız sınırı uyarısı varsa yeniden deneme süresinin bitmesini bekle.",
      "ISS yörünge verisi 3 günden eskiyse zamanlarda sapma olabileceğini dikkate al.",
      "ISS yörünge verisi 14 günden eskiyse yeni tahmin yapılmayacağını unutma.",
      "Bağlantı düzeldikten sonra ilgili panelin yenile düğmesini bir kez kullan."
    ],
    expected:
      "Gösterilen verinin güncel, önbellekten veya bayat olup olmadığını ayırt edebilirsin.",
    warning:
      "Sayfayı sürekli yenilemek veri kaynaklarının hız sınırına ulaşmasına neden olabilir."
  }
];
