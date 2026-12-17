export function translateGeolocationError(code?: number, fallbackMessage?: string): string {
  switch (code) {
    case 1:
      return "Konum izni verilmedi. Tarayıcı ayarlarından konum erişimine izin verebilir veya şehir arayabilirsiniz.";
    case 2:
      return "Cihaz konumu belirlenemedi. Şehir aramayı veya manuel koordinat girmeyi deneyin.";
    case 3:
      return "Konum isteği zaman aşımına uğradı. Tekrar deneyin veya şehir arayın.";
    default:
      return fallbackMessage && fallbackMessage.trim().length > 0
        ? `Tarayıcı konumu alınamadı (${fallbackMessage}). Şehir arayarak konum seçebilirsiniz.`
        : "Tarayıcı konumu alınamadı. Şehir aramayı veya manuel koordinat girmeyi deneyin.";
  }
}

export function locationAppliedMessage(name: string): string {
  return `Konum ${name} olarak güncellendi. ISS geçişleri, gezegen görünürlüğü ve hava durumu yeniden hesaplanıyor.`;
}
