# Kalkış

[![CI](https://github.com/emin2025/kalkis/actions/workflows/ci.yml/badge.svg)](https://github.com/emin2025/kalkis/actions/workflows/ci.yml)
[![Yayın](https://github.com/emin2025/kalkis/actions/workflows/yayin.yml/badge.svg)](https://github.com/emin2025/kalkis/actions/workflows/yayin.yml)

**İHA takımları için uçuş öncesi kontrol listesi ve uçuş defteri.**

**▶ Canlı uygulama: https://emin2025.github.io/kalkis/** — kurulum gerekmez, telefondan veya bilgisayardan açılır.

## Hangi problemi çözüyor?

Öğrenci İHA takımları (ör. Teknofest takımları) uçuş öncesi kontrolleri çoğu zaman ezberden ya da kâğıttan yapıyor. Tek bir maddenin (pervane somunu, batarya voltajı, failsafe ayarı) atlanması uçağın düşmesine yol açabiliyor. Uçuşlar da düzenli kayıt altına alınmadığı için yarışma raporlarında istenen toplam uçuş süresi ve uçuş geçmişi sonradan çıkarılamıyor.

Kalkış, sahada telefondan açılan bir web uygulaması olarak bu iki işi tek yerde topluyor: zorunlu maddeler tamamlanmadan "uçuşa hazır" onayı vermeyen bir kontrol listesi ve her uçuşun kaydedildiği bir uçuş defteri.

## Kimin için?

- **İHA pilotları ve takım kaptanları:** uçuştan önce hiçbir kritik maddenin atlanmadığından emin olmak isteyenler.
- **Takımın rapor sorumluları:** yarışma ve proje raporları için uçuş geçmişine, toplam uçuş süresine ihtiyaç duyanlar.

## İş takip panosu

**Pano:** https://github.com/users/emin2025/projects/1

Sütunlar: **Yapılacak → Devam Ediyor → Tamamlandı**. Her kart bir GitHub issue'sudur; kullanıcı hikâyesi, kapsam, numaralı kabul kriterleri (`KK-x.y`) ve doğrulama yöntemini içerir. Kartlar sürüm kilometre taşlarına (`v0.1.0`, `v0.2.0`, `v0.3.0`) bağlıdır.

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

## Durum

İlk sürümün (`v0.1.0`) iki özelliği — kontrol listesi (kart #1) ve uçuş defteri (kart #2) — tamamlandı ve canlıda. Sonraki sürümlerin kartları panoda **Yapılacak** sütununda.
