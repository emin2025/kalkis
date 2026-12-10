import type { ChecklistGroup } from './model';

/**
 * Varsayılan uçuş öncesi kontrol listesi (VTOL / multikopter / sabit kanat için ortak maddeler).
 * Uçak tipine göre şablonlar ve madde düzenleme: kart #8.
 */
export const VARSAYILAN_LISTE: readonly ChecklistGroup[] = [
  {
    id: 'govde',
    title: 'Gövde ve yapı',
    items: [
      {
        id: 'pervane',
        label: 'Pervaneler sağlam ve sıkı',
        hint: 'Çatlak, çentik veya eğilme yok; somunlar sıkılmış.',
        required: true,
      },
      {
        id: 'motor-kol',
        label: 'Motorlar ve kollar sabit',
        hint: 'Motor yataklarında ve kol bağlantılarında boşluk yok, vidalar yerinde.',
        required: true,
      },
      {
        id: 'govde-kilit',
        label: 'Gövde ve kanat bağlantıları kilitli',
        hint: 'Kanat pimleri, kapaklar ve hızlı bağlantılar takılı.',
        required: true,
      },
      {
        id: 'kontrol-yuzey',
        label: 'Kontrol yüzeyleri serbest hareket ediyor',
        hint: 'Aileron, elevatör ve rudder sıkışmadan, doğru yönde çalışıyor.',
        required: false,
      },
    ],
  },
  {
    id: 'guc',
    title: 'Güç sistemi',
    items: [
      {
        id: 'batarya-sarj',
        label: 'Uçuş bataryası tam dolu',
        hint: 'Hücre başına en az 4,15 V; hücreler arası fark 0,05 V’tan az.',
        required: true,
      },
      {
        id: 'batarya-sabit',
        label: 'Batarya sıkıca sabitlenmiş',
        hint: 'Cırt bant ve kayış gergin; kablolar pervanelerden uzakta.',
        required: true,
      },
      {
        id: 'konnektor',
        label: 'Konnektörler ve kablolar sağlam',
        hint: 'Erime, ısınma izi, ezik veya gevşek lehim yok.',
        required: true,
      },
      {
        id: 'yer-batarya',
        label: 'Kumanda ve yer istasyonu şarjlı',
        hint: 'Kumanda, telemetri ve video alıcısı en az %50 dolu.',
        required: false,
      },
    ],
  },
  {
    id: 'kumanda',
    title: 'Kumanda ve telemetri',
    items: [
      {
        id: 'kumanda-model',
        label: 'Kumandada doğru model seçili',
        hint: 'Uçağa ait model profili ve kanal eşleşmesi doğru.',
        required: true,
      },
      {
        id: 'failsafe',
        label: 'Failsafe davranışı doğrulandı',
        hint: 'Kumanda kapatıldığında uçak eve dönüşe (RTL) veya inişe geçiyor.',
        required: true,
      },
      {
        id: 'telemetri',
        label: 'Telemetri bağlantısı kuruldu',
        hint: 'Yer istasyonunda tutum, batarya ve GPS verisi akıyor.',
        required: true,
      },
      {
        id: 'video',
        label: 'Video bağlantısı net',
        hint: 'FPV görüntüsü karlanmadan, kesintisiz geliyor.',
        required: false,
      },
    ],
  },
  {
    id: 'ucus-kontrolcusu',
    title: 'Uçuş kontrolcüsü',
    items: [
      {
        id: 'gps',
        label: 'GPS kilidi alındı',
        hint: 'En az 8 uydu ve HDOP değeri 1,5’in altında.',
        required: true,
      },
      {
        id: 'kalibrasyon',
        label: 'Kalibrasyon güncel, ön kontrol hatası yok',
        hint: 'Pusula ve ivmeölçer kalibre; yer istasyonunda arm öncesi uyarı yok.',
        required: true,
      },
      {
        id: 'ucus-modu',
        label: 'Uçuş modu anahtarları doğru',
        hint: 'Her anahtar konumu beklenen moda karşılık geliyor.',
        required: true,
      },
      {
        id: 'rtl-irtifa',
        label: 'Eve dönüş irtifası sahaya uygun',
        hint: 'RTL irtifası sahadaki en yüksek engelin üzerinde.',
        required: false,
      },
      {
        id: 'log',
        label: 'Uçuş kaydı (log) açık',
        hint: 'Hafıza kartı takılı ve yeterli boş alan var.',
        required: false,
      },
    ],
  },
  {
    id: 'saha',
    title: 'Saha ve güvenlik',
    items: [
      {
        id: 'saha-bos',
        label: 'Kalkış alanı ve uçuş sahası boş',
        hint: 'Kalkış noktasının çevresinde insan, hayvan ve engel yok.',
        required: true,
      },
      {
        id: 'hava',
        label: 'Rüzgâr ve hava uçuşa uygun',
        hint: 'Rüzgâr uçağın sınırının altında; yağış ve sis yok.',
        required: true,
      },
      {
        id: 'gozcu',
        label: 'Gözcü hazır',
        hint: 'İkinci bir kişi uçağı uçuş boyunca gözle takip edecek.',
        required: true,
      },
      {
        id: 'ilk-yardim',
        label: 'Yangın söndürücü ve ilk yardım çantası yakında',
        hint: 'LiPo yangınına karşı söndürücü veya kum kovası erişilebilir.',
        required: false,
      },
      {
        id: 'izin',
        label: 'Uçuş izni ve hava sahası kontrol edildi',
        hint: 'İHA kaydı geçerli ve bölge uçuşa açık.',
        required: false,
      },
    ],
  },
];
