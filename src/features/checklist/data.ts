import type { AircraftType } from '../fleet/aircraft';
import type { ChecklistGroup, ChecklistItem } from './model';

/**
 * Hazır uçuş öncesi kontrol listeleri (kart #8): her uçak tipinin kendi şablonu vardır.
 * Kullanıcı şablonu düzenleyebilir; buradakiler "Varsayılana döndür"ün hedefidir.
 *
 * VTOL listesi, v0.1.0'daki ortak listenin aynısıdır (22 madde, 15 zorunlu): tip bilgisi
 * olmadan kaydedilmiş eski işaretler VTOL listesine birebir oturur.
 */

/** Grup başlıkları her tipte aynıdır. */
const GRUP = {
  govde: 'Gövde ve yapı',
  guc: 'Güç sistemi',
  kumanda: 'Kumanda ve telemetri',
  ucusKontrolcusu: 'Uçuş kontrolcüsü',
  saha: 'Saha ve güvenlik',
} as const;

// ——— Her tipte ortak maddeler ———

const PERVANELER: ChecklistItem = {
  id: 'pervane',
  label: 'Pervaneler sağlam ve sıkı',
  hint: 'Çatlak, çentik veya eğilme yok; somunlar sıkılmış.',
  required: true,
};

const GUC: readonly ChecklistItem[] = [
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
];

const KUMANDA: readonly ChecklistItem[] = [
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
];

const GPS: ChecklistItem = {
  id: 'gps',
  label: 'GPS kilidi alındı',
  hint: 'En az 8 uydu ve HDOP değeri 1,5’in altında.',
  required: true,
};

const KALIBRASYON: ChecklistItem = {
  id: 'kalibrasyon',
  label: 'Kalibrasyon güncel, ön kontrol hatası yok',
  hint: 'Pusula ve ivmeölçer kalibre; yer istasyonunda arm öncesi uyarı yok.',
  required: true,
};

const RTL_IRTIFA: ChecklistItem = {
  id: 'rtl-irtifa',
  label: 'Eve dönüş irtifası sahaya uygun',
  hint: 'RTL irtifası sahadaki en yüksek engelin üzerinde.',
  required: false,
};

const LOG: ChecklistItem = {
  id: 'log',
  label: 'Uçuş kaydı (log) açık',
  hint: 'Hafıza kartı takılı ve yeterli boş alan var.',
  required: false,
};

const SAHA: readonly ChecklistItem[] = [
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
];

// ——— VTOL ———

export const VARSAYILAN_LISTE: readonly ChecklistGroup[] = [
  {
    id: 'govde',
    title: GRUP.govde,
    items: [
      PERVANELER,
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
  { id: 'guc', title: GRUP.guc, items: GUC },
  { id: 'kumanda', title: GRUP.kumanda, items: KUMANDA },
  {
    id: 'ucus-kontrolcusu',
    title: GRUP.ucusKontrolcusu,
    items: [
      GPS,
      KALIBRASYON,
      {
        id: 'ucus-modu',
        label: 'Uçuş modu anahtarları doğru',
        hint: 'Her anahtar konumu beklenen moda karşılık geliyor; geçiş (Q) modları dahil.',
        required: true,
      },
      RTL_IRTIFA,
      LOG,
    ],
  },
  { id: 'saha', title: GRUP.saha, items: SAHA },
];

// ——— Multikopter ———

const MULTIKOPTER: readonly ChecklistGroup[] = [
  {
    id: 'govde',
    title: GRUP.govde,
    items: [
      PERVANELER,
      {
        id: 'pervane-yon',
        label: 'Pervane yönleri motorlarla eşleşiyor',
        hint: 'Saat yönündeki (CW) ve tersi (CCW) pervaneler doğru motorlarda; ters pervane kalkışta devirir.',
        required: true,
      },
      {
        id: 'motor-kol',
        label: 'Motorlar ve kollar sabit',
        hint: 'Katlanır kollar kilitli; motor yataklarında boşluk yok, vidalar yerinde.',
        required: true,
      },
      {
        id: 'inis-takimi',
        label: 'İniş takımı ve gövde kapakları sağlam',
        hint: 'Ayaklarda çatlak yok; kapak vidaları ve klipsleri takılı.',
        required: false,
      },
    ],
  },
  { id: 'guc', title: GRUP.guc, items: GUC },
  { id: 'kumanda', title: GRUP.kumanda, items: KUMANDA },
  {
    id: 'ucus-kontrolcusu',
    title: GRUP.ucusKontrolcusu,
    items: [
      GPS,
      KALIBRASYON,
      {
        id: 'ucus-modu',
        label: 'Uçuş modu anahtarları doğru',
        hint: 'Her anahtar konumu beklenen moda karşılık geliyor; Loiter ve RTL denendi.',
        required: true,
      },
      RTL_IRTIFA,
      LOG,
    ],
  },
  { id: 'saha', title: GRUP.saha, items: SAHA },
];

// ——— Sabit kanat ———

const SABIT_KANAT: readonly ChecklistGroup[] = [
  {
    id: 'govde',
    title: GRUP.govde,
    items: [
      {
        id: 'pervane',
        label: 'Pervane sağlam ve sıkı',
        hint: 'Çatlak veya çentik yok; spinner ve pervane somunu sıkılmış.',
        required: true,
      },
      {
        id: 'kanat-kilit',
        label: 'Kanat ve kuyruk bağlantıları kilitli',
        hint: 'Kanat pimleri, kuyruk vidaları ve kapaklar takılı.',
        required: true,
      },
      {
        id: 'kontrol-yuzey',
        label: 'Kontrol yüzeyleri doğru yönde çalışıyor',
        hint: 'Aileron, elevatör ve rudder kumandaya doğru yönde, sıkışmadan tepki veriyor.',
        required: true,
      },
      {
        id: 'agirlik-merkezi',
        label: 'Ağırlık merkezi doğru',
        hint: 'Kanat altındaki işaretten tutulunca uçak dengede; burun hafifçe aşağıda.',
        required: true,
      },
      {
        id: 'mentese',
        label: 'Menteşeler ve servo kolları sağlam',
        hint: 'Menteşelerde boşluk yok; servo kol vidaları ve itme çubukları sıkı.',
        required: false,
      },
    ],
  },
  { id: 'guc', title: GRUP.guc, items: GUC },
  { id: 'kumanda', title: GRUP.kumanda, items: KUMANDA },
  {
    id: 'ucus-kontrolcusu',
    title: GRUP.ucusKontrolcusu,
    items: [
      GPS,
      KALIBRASYON,
      {
        id: 'hava-hizi',
        label: 'Hava hızı sensörü açık ve okuyor',
        hint: 'Pitot tüpünün kapağı çıkarıldı; üflendiğinde hava hızı yükseliyor.',
        required: true,
      },
      {
        id: 'ucus-modu',
        label: 'Uçuş modu anahtarları doğru',
        hint: 'Her anahtar konumu beklenen moda karşılık geliyor; Manual ve FBWA denendi.',
        required: true,
      },
      {
        id: 'rtl-irtifa',
        label: 'Eve dönüş irtifası ve tur yarıçapı uygun',
        hint: 'RTL irtifası en yüksek engelin üzerinde; dönüş çemberi sahaya sığıyor.',
        required: false,
      },
      LOG,
    ],
  },
  {
    id: 'saha',
    title: GRUP.saha,
    items: [
      {
        id: 'pist',
        label: 'Kalkış ve iniş yönü rüzgâra göre belirlendi',
        hint: 'Pist veya el atışı rüzgâra karşı; iniş yaklaşmasında engel yok.',
        required: true,
      },
      ...SAHA,
    ],
  },
];

/** Uçak tipine göre hazır listeler. */
export const VARSAYILAN_SABLONLAR: Readonly<Record<AircraftType, readonly ChecklistGroup[]>> = {
  multikopter: MULTIKOPTER,
  vtol: VARSAYILAN_LISTE,
  'sabit-kanat': SABIT_KANAT,
};
