# Değişiklik günlüğü

Bu projedeki önemli değişiklikler burada listelenir. Biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/)'a, sürüm numaraları [Anlamsal Sürümleme](https://semver.org/lang/tr/)'ye uyar.

## [Yayınlanmamış]

### Eklenenler

- **Ana sayfa** (kart [#20](https://github.com/emin2025/kalkis/issues/20), PR [#21](https://github.com/emin2025/kalkis/pull/21))
  - Dron kamerası görünümlü (köşe çizgileri, nişangâh, irtifa şeridi, canlı saat) video arka planlı karşılama bölümü.
  - Takımın gerçek verisini gösteren durum şeridi: kontrol ilerlemesi, onay saati, uçuş sayısı, toplam süre, son uçuş.
  - Kontrol listesi ve uçuş defteri için kendi kendine oynayan canlı demolar, video bandı ve "nasıl geliştirildi" süreç şeridi.
  - Video durdurulabilir; ekran dışındayken durur; hareket azaltma veya veri tasarrufu açıksa kendiliğinden oynamaz.
- **Filo: batarya envanteri** (kart [#5](https://github.com/emin2025/kalkis/issues/5), PR [#23](https://github.com/emin2025/kalkis/pull/23))
  - Yeni **Filo** sekmesi: etiket, hücre sayısı (1S–14S), kapasite, döngü eşiği ve önceki döngüyle batarya kaydı.
  - Döngü sayısı uçuş defterinden kendiliğinden hesaplanır: bataryayla kaydedilen her uçuş 1 döngü sayılır, uçuş silinince sayı geri iner.
  - Sağlık durumu: eşiğin %80'ine ulaşan batarya sarı (**Eşiğe yakın**), eşiği aşan kırmızı (**Eşik aşıldı**, "Kullanımdan kaldırın").
  - Uçuş defterinde Batarya alanı filodaki bataryaları önerir; seçilen bataryanın bu uçuşla kaçıncı döngüye gireceğini ve eşik uyarısını uçuştan önce gösterir.
  - Silinen batarya "Geri al" ile geri gelir.
  - Ana sayfaya, uçuş kaydedildikçe döngüsü artan bataryaları gösteren canlı Filo demosu eklendi.
- **Filo: uçaklar ve bakım hatırlatıcısı** (kart [#12](https://github.com/emin2025/kalkis/issues/12), PR [#24](https://github.com/emin2025/kalkis/pull/24))
  - Uçak kaydı: ad, tip (multikopter, VTOL, sabit kanat) ve saat olarak bakım aralığı.
  - Bakım sayacı uçuş defterinden hesaplanır: son bakımdan sonra o uçakla kaydedilen uçuşların toplam süresi.
  - Aralığın %80'ine ulaşan uçak sarı (**Bakım yaklaşıyor**), aralığı dolan kırmızı (**Bakım zamanı**).
  - **Bakım yapıldı** sayacı sıfırlar; yanlışlıkla basılırsa **Geri al** ile önceki duruma dönülür.
  - Uçuş defterinde Uçak alanı filodaki uçakları önerir ve uçuştan önce bakım durumunu gösterir.
  - Ana sayfaya, uçuşlarla dolan ve "Bakım yapıldı" ile sönen kadranlı canlı Bakım demosu eklendi.
- **Uçak tipine göre kontrol listeleri** (kart [#8](https://github.com/emin2025/kalkis/issues/8), PR [#25](https://github.com/emin2025/kalkis/pull/25))
  - Kontrol ekranında uçak tipi seçici: multikopter (22 madde), VTOL (22) ve sabit kanat (25) için hazır listeler. Seçili tip kalıcıdır.
  - İşaretler varken tip değiştirmek onay ister; vazgeçilirse kontrol korunur.
  - **Listeyi düzenle** (`#/kontrol/duzenle`): madde ekleme, silme (**Geri al** ile), zorunlu/önerilen anahtarı ve **Varsayılana döndür**. Değişiklik yalnızca o tipin listesine kaydedilir.
  - Onaydan sonra listeye zorunlu madde eklenirse onay kalıcı olarak düşer; eksik madde işaretlense bile onay yeniden verilmelidir.
  - Ana sayfadaki durum şeridi ve defterdeki onay rozeti seçili tipin listesiyle hesaplanır.
  - Ana sayfaya, tip seçicisi kayan ve listeye yazılarak madde eklenen canlı Şablon demosu eklendi.

### Değişenler

- Uygulama artık ana sayfayla açılır; bilinmeyen adresler ana sayfaya yönlendirilir.
- Telefonda sekmeler ekranın altındaki sekme çubuğuna taşındı. Kontrol paneli ve bildirimler çubuğun üstünde kalır.
- Öneri listeli alanlar (Pilot, Uçak, Batarya) açılır listelerle aynı ok simgesini kullanır.
- Filo ekranı **Uçaklar** ve **Bataryalar** bölümlerine ayrıldı. Bölümler `#/filo/ucaklar` ve `#/filo/bataryalar` adresleriyle doğrudan açılır; sekmelerde kayıt sayısı ve uyarı noktası görünür.
- v0.1.0'daki ortak kontrol listesi artık VTOL listesidir; önceden kaydedilmiş işaretler ve onay olduğu gibi korunur.

### Düzeltilenler

- Onay pencereleri ekranın sol üst köşesi yerine ortasında açılır.
- **İki sekmeden aynı anda kayıt** (kart [#27](https://github.com/emin2025/kalkis/issues/27)): aynı tarayıcıda açık iki sekme aynı anda uçuş kaydedince biri sessizce kayboluyordu (gerçek tarayıcıda 20 denemenin 20'sinde). Depo güncellemeleri artık sekmeler arası kilit (Web Locks) altında, depodaki son hâlin üstüne yazılıyor; değişiklik kaydeden sekmede yine anında görünür.

## [0.1.0] — 2026-12-11

İlk sürüm: sahada telefondan kullanılabilen uçuş öncesi kontrol listesi ve uçuş defteri.

### Eklenenler

- **Uçuş öncesi kontrol listesi** (kart [#1](https://github.com/emin2025/kalkis/issues/1), PR [#16](https://github.com/emin2025/kalkis/pull/16))
  - 5 grup, 22 madde; 15'i zorunlu.
  - Zorunlu maddeler tamamlanmadan "Uçuşa hazır" onayı verilmez; eksikler vurgulanır.
  - Onaydan sonra zorunlu bir maddenin işareti kaldırılırsa onay kendiliğinden geri alınır.
  - İşaretler ve onay, sayfa yenilense de korunur.
- **Uçuş defteri** (kart [#2](https://github.com/emin2025/kalkis/issues/2), PR [#17](https://github.com/emin2025/kalkis/pull/17))
  - Tarih, pilot, uçak, süre, görev türü, batarya ve not ile uçuş kaydı.
  - Alan doğrulama: gelecek tarih seçilemez, süre 1–600 dk; girilen bilgiler hatada silinmez.
  - Toplam uçuş sayısı ve süresi; tarih sıralı liste.
  - Silinen kayıt "Geri al" ile geri gelir.
  - Onaylı kontrol listesiyle eklenen uçuş "Kontrol listesi tamam" rozeti taşır. Bir onay yalnız bir uçuşa verilir.
- **Sürekli entegrasyon** (kart [#3](https://github.com/emin2025/kalkis/issues/3), PR [#13](https://github.com/emin2025/kalkis/pull/13))
  - Biçim, lint, tip denetimi, birim testleri (%100 kapsama) ve masaüstü + mobil kabul testleri her PR'da çalışır.
  - `main` korumalıdır.
- **Otomatik yayın** (kart [#4](https://github.com/emin2025/kalkis/issues/4), PR [#14](https://github.com/emin2025/kalkis/pull/14))
  - `main`'de CI yeşil olunca GitHub Pages'e yayınlanır.
  - Canlıdaki sürüm commit kimliğiyle doğrulanır.

### Düzeltilenler

- ARIA durum öznitelikleri (ör. `aria-disabled`) boş değerle yazılıyordu; ekran okuyucular bunu "false" olarak okur. KK-1.3 kabul testi yakaladı ([#16](https://github.com/emin2025/kalkis/pull/16)).
- Üst çubuğun bulanıklık efekti Chrome'da uygulanmıyordu: CSS küçültücüsü standart `backdrop-filter` özelliğini atıyordu ([#17](https://github.com/emin2025/kalkis/pull/17)).

[Yayınlanmamış]: https://github.com/emin2025/kalkis/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/emin2025/kalkis/releases/tag/v0.1.0
