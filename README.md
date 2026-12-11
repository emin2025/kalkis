# Kalkış

[![CI](https://github.com/emin2025/kalkis/actions/workflows/ci.yml/badge.svg)](https://github.com/emin2025/kalkis/actions/workflows/ci.yml)
[![Yayın](https://github.com/emin2025/kalkis/actions/workflows/yayin.yml/badge.svg)](https://github.com/emin2025/kalkis/actions/workflows/yayin.yml)

**İHA takımları için uçuş öncesi kontrol listesi ve uçuş defteri.**

**▶ Canlı uygulama: https://emin2025.github.io/kalkis/** — kurulum gerekmez, telefondan veya bilgisayardan açılır.

<p align="center">
  <img src="docs/ekran/kontrol-masaustu.png" alt="Uçuş öncesi kontrol ekranı: gruplu maddeler, 9/22 ilerleme ve 8 zorunlu madde kaldığı için kilitli Uçuşa hazır düğmesi" width="49%">
  <img src="docs/ekran/defter-masaustu.png" alt="Uçuş defteri ekranı: yeni uçuş formu, toplam 4 uçuş ve 1 sa 29 dk, en üstteki uçuşta Kontrol listesi tamam rozeti" width="49%">
</p>
<p align="center">
  <img src="docs/ekran/kontrol-mobil.png" alt="Kontrol listesi telefonda, koyu tema; ilerleme paneli altta sabit" width="24%">
  <img src="docs/ekran/defter-mobil.png" alt="Uçuş defteri listesi telefonda, koyu tema" width="24%">
</p>

## Hangi problemi çözüyor?

Öğrenci İHA takımları (ör. Teknofest takımları) uçuş öncesi kontrolleri çoğu zaman ezberden ya da kâğıttan yapıyor. Tek bir maddenin (pervane somunu, batarya voltajı, failsafe ayarı) atlanması uçağın düşmesine yol açabiliyor. Uçuşlar da düzenli kayıt altına alınmadığı için yarışma raporlarında istenen toplam uçuş süresi ve uçuş geçmişi sonradan çıkarılamıyor.

Kalkış, sahada telefondan açılan bir web uygulaması olarak bu iki işi tek yerde topluyor: zorunlu maddeler tamamlanmadan "uçuşa hazır" onayı vermeyen bir kontrol listesi ve her uçuşun kaydedildiği bir uçuş defteri.

## Kimin için?

- **İHA pilotları ve takım kaptanları:** uçuştan önce hiçbir kritik maddenin atlanmadığından emin olmak isteyenler.
- **Takımın rapor sorumluları:** yarışma ve proje raporları için uçuş geçmişine, toplam uçuş süresine ihtiyaç duyanlar.

## İş takip panosu

**Pano:** https://github.com/users/emin2025/projects/1

Sütunlar: **Yapılacak → Devam Ediyor → Tamamlandı**. Her kart bir GitHub issue'sudur; kullanıcı hikâyesi, kapsam, numaralı kabul kriterleri (`KK-x.y`) ve doğrulama yöntemini içerir. Kartlar sürüm kilometre taşlarına (`v0.1.0`, `v0.2.0`, `v0.3.0`) bağlıdır.

## Süreç ve kanıtlar

| Ödev gereksinimi                                                 | Nerede?                                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proje tanımı: problem ve hedef kitle                             | Bu README: [Hangi problemi çözüyor?](#hangi-problemi-çözüyor) ve [Kimin için?](#kimin-için)                                                                                                                                                                |
| Yapılacak / Devam Ediyor / Tamamlandı sütunlu pano, en az 5 kart | [Pano](https://github.com/users/emin2025/projects/1): 13 kart. Her kartta açıklama ve numaralı kabul kriterleri var.                                                                                                                                       |
| Test edilebilir işlev ekleyen 2 görev                            | Kart [#1](https://github.com/emin2025/kalkis/issues/1): kontrol listesi, PR [#16](https://github.com/emin2025/kalkis/pull/16). Kart [#2](https://github.com/emin2025/kalkis/issues/2): uçuş defteri, PR [#17](https://github.com/emin2025/kalkis/pull/17). |
| Kart durumlarının iş ilerledikçe güncellenmesi                   | Her kart işe başlarken **Devam Ediyor**'a alındı. Kartlardaki yorumlar dalı, PR'ı ve commit sırasını gösteriyor.                                                                                                                                           |
| Kartlara commit/PR bağlantısı                                    | Her kartın doğrulama yorumunda PR ve `main`'deki commit var: [#1](https://github.com/emin2025/kalkis/issues/1#issuecomment-7604256729), [#2](https://github.com/emin2025/kalkis/issues/2#issuecomment-7604589969).                                         |
| Kabul kriteri doğrulanınca **Tamamlandı**                        | Her kriterin kendi adını taşıyan otomatik bir testi var (`KK-1.3`, `KK-2.6`…). Kart, testler CI'da geçtikten ve canlı adreste elle denendikten sonra taşındı.                                                                                              |

Sayılan iki görevin dışında, süreci güçlendirmek için iki altyapı kartı daha tamamlandı:

- [#3](https://github.com/emin2025/kalkis/issues/3#issuecomment-7603834661) sürekli entegrasyon (CI). Her PR'da biçim, lint, tip, birim ve kabul testleri çalışır. `main` korumalıdır: kontroller yeşil olmadan birleştirme yapılamaz.
- [#4](https://github.com/emin2025/kalkis/issues/4#issuecomment-7603927453) otomatik yayın (CD). `main`'e giren her değişiklik birkaç dakika içinde canlıya çıkar. Yayından sonra canlı adreste doğru sürümün çalıştığı kendiliğinden doğrulanır.

Sürüm notları: [CHANGELOG.md](CHANGELOG.md)

## Özellikleri deneme

Canlı adresi açın: https://emin2025.github.io/kalkis/ (veya yerelde `npm run dev`).

### 1. Uçuş öncesi kontrol listesi — kart [#1](https://github.com/emin2025/kalkis/issues/1)

1. **Kontrol** sekmesinde 5 grup ve 22 madde görünür; 15 tanesi **Zorunlu** etiketlidir.
2. Birkaç maddeyi işaretleyin: ilerleme (`3 / 22`) ve grup sayaçları anında değişir.
3. Zorunlu maddeler eksikken **Uçuşa hazır**'a basın: düğme sallanır, eksik maddeler kırmızıyla vurgulanır, kaç madde eksik olduğu yazar ve ilk eksik maddeye gidilir.
4. Tüm **Zorunlu** maddeleri işaretleyin (önerilenler gerekmez) ve **Uçuşa hazır**'a basın: onay saati görünür.
5. Sayfayı yenileyin: işaretler ve onay korunur.
6. Zorunlu bir maddenin işaretini kaldırın: onay kendiliğinden geri alınır.
7. **Yeni kontrol** → onay penceresi → **Listeyi sıfırla**: liste temizlenir.

### 2. Uçuş defteri — kart [#2](https://github.com/emin2025/kalkis/issues/2)

1. **Defter** sekmesine geçin. Liste boştur, toplamlar `0` ve `0 dk` gösterir, tarih bugündür.
2. Pilot `Ayşe`, uçak `VTOL-1`, süre `25` girip **Uçuşu kaydet**'e basın. Uçuş listenin en üstünde görünür, form temizlenir.
3. İkinci bir uçuş ekleyin (süre `50`). Toplamlar **2 uçuş** ve **1 sa 15 dk** olur.
4. Formu boş gönderin ya da süreye `0`, `-5` veya `on beş` yazın. Hata ilgili alanın altında çıkar, kayıt yapılmaz ve yazdıklarınız silinmez.
5. Tarihe yarını yazın. "Gelecekteki bir tarih seçilemez." uyarısı çıkar.
6. Bir uçuşu çöp kutusu simgesiyle silin, sonra alttaki bildirimde **Geri al**'a basın. Kayıt eski yerine döner.
7. Sayfayı yenileyin. Kayıtlar ve toplamlar korunur.
8. **Kontrol listesiyle birlikte:** Kontrol sekmesinde zorunlu maddeleri tamamlayıp **Uçuşa hazır**'a basın, ardından **Uçuşu deftere kaydet**'e basın. Bu uçuş **Kontrol listesi tamam** rozetiyle kaydedilir. Aynı onayla eklenen ikinci uçuş rozet almaz, çünkü her uçuş için yeni kontrol gerekir.

## Yerelde çalıştırma

Gereksinim: [Node.js](https://nodejs.org/) 20 veya üstü (önerilen: 22).

```bash
git clone https://github.com/emin2025/kalkis.git
cd kalkis
npm ci
npm run dev
```

Uygulama http://localhost:5173 adresinde açılır.

### Testler

```bash
npm test                      # birim testleri (Vitest)
npx playwright install chromium   # yalnızca ilk sefer
npm run test:e2e              # kabul testleri (Playwright, masaüstü + mobil)
npm run dogrula               # CI'daki kalite adımlarının tamamı
```

Çalışma süreci, dal ve commit kuralları için: [CONTRIBUTING.md](CONTRIBUTING.md)

## Teknik yapı

- **Vite + TypeScript (strict), çerçevesiz.** Arayüz, `innerHTML` kullanmayan küçük bir DOM yardımcısıyla kurulur; kullanıcının yazdığı metin HTML olarak yorumlanmaz.
- **İş mantığı ekrandan ayrı.** Kurallar saf fonksiyonlardadır (`model.ts`) ve birim testleriyle %100 kapsanır.
- **Veriler tarayıcıda kalır** (`localStorage`). Bozuk ya da elle değiştirilmiş veri güvenle ayıklanır; başka sekmedeki değişiklik anında yansır.
- **Erişilebilirlik:** klavyeyle tam kullanım, ekran okuyucu duyuruları, açık ve koyu tema, hareket azaltma tercihine uyum.

```
src/
  app/            uygulama kabuğu, sekmeler, kalıcı depolar
  core/           DOM, depo, yönlendirici ve kimlik yardımcıları
  features/
    checklist/    kart #1: liste verisi, kurallar (saf), ekran
    flightlog/    kart #2: kurallar (saf), ekran
  ui/             onay penceresi, bildirim, ekran okuyucu duyurusu
e2e/              kabul testleri (her test KK-x.y adını taşır)
```

## Durum

İlk sürümün (`v0.1.0`) iki özelliği — kontrol listesi (kart #1) ve uçuş defteri (kart #2) — tamamlandı ve canlıda ([sürüm notları](https://github.com/emin2025/kalkis/releases/tag/v0.1.0)). Sonraki sürümlerin kartları panoda **Yapılacak** sütununda.
