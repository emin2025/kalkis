# Kalkış

[![CI](https://github.com/emin2025/kalkis/actions/workflows/ci.yml/badge.svg)](https://github.com/emin2025/kalkis/actions/workflows/ci.yml)
[![Yayın](https://github.com/emin2025/kalkis/actions/workflows/yayin.yml/badge.svg)](https://github.com/emin2025/kalkis/actions/workflows/yayin.yml)

**İHA takımları için uçuş öncesi kontrol listesi, uçuş defteri, batarya ve bakım takibi.**

**▶ Canlı uygulama: https://emin2025.github.io/kalkis/** — kurulum gerekmez, telefondan veya bilgisayardan açılır.

<p align="center">
  <img src="docs/ekran/ana-masaustu.png" alt="Ana sayfa: gün batımında göl üzerinde uçan dronun kamera görüntüsü, köşe çizgileri, irtifa şeridi ve canlı saatle; 'Her kalkış eksiksiz bir kontrolle başlar.' başlığı ve takımın durum şeridi: 15/22, onay 09:30, 4 uçuş, 1 sa 29 dk" width="98%">
</p>
<p align="center">
  <img src="docs/ekran/kontrol-masaustu.png" alt="Uçuş öncesi kontrol ekranı: uçak tipi seçicide VTOL seçili, gruplu maddeler, 9/22 ilerleme ve 8 zorunlu madde kaldığı için kilitli Uçuşa hazır düğmesi" width="49%">
  <img src="docs/ekran/defter-masaustu.png" alt="Uçuş defteri ekranı: yeni uçuş formu, toplam 4 uçuş ve 1 sa 29 dk, en üstteki uçuşta Kontrol listesi tamam rozeti" width="49%">
</p>
<p align="center">
  <img src="docs/ekran/ana-mobil.png" alt="Ana sayfa telefonda: video arka plan, eşit genişlikte iki düğme, durum şeridi ve ekranın altında sekme çubuğu" width="24%">
  <img src="docs/ekran/kontrol-mobil.png" alt="Kontrol listesi telefonda, koyu tema: Multikopter, VTOL ve Sabit kanat tip seçicisi; ilerleme paneli sekme çubuğunun hemen üstünde sabit" width="24%">
  <img src="docs/ekran/defter-mobil.png" alt="Uçuş defteri listesi telefonda, koyu tema" width="24%">
  <img src="docs/ekran/filo-mobil.png" alt="Filo, Uçaklar bölümü telefonda, koyu tema: Albatros uygun, Quad-F4 kırmızı Bakım zamanı ve kırmızı Bakım yapıldı düğmesi, VTOL-1 sarı Bakım yaklaşıyor" width="24%">
</p>

## Hangi problemi çözüyor?

Öğrenci İHA takımları (ör. Teknofest takımları) uçuş öncesi kontrolleri çoğu zaman ezberden ya da kâğıttan yapıyor. Tek bir maddenin (pervane somunu, batarya voltajı, failsafe ayarı) atlanması uçağın düşmesine yol açabiliyor. Uçuşlar da düzenli kayıt altına alınmadığı için yarışma raporlarında istenen toplam uçuş süresi ve uçuş geçmişi sonradan çıkarılamıyor.

LiPo bataryalar da her şarj-deşarj döngüsünde yıpranır. Hangi bataryanın kaç döngü yaptığı tutulmazsa yorgun bir batarya, uçuşun ortasında voltajı çökerek uçağı düşürebilir. Motor, pervane ve rulmanlar da belirli bir uçuş saatinden sonra bakım ister; bu süre kâğıtta tutulduğunda bakım çoğu zaman unutulur.

Kalkış, sahada telefondan açılan bir web uygulaması olarak bu işleri tek yerde topluyor: zorunlu maddeler tamamlanmadan "uçuşa hazır" onayı vermeyen bir kontrol listesi, her uçuşun kaydedildiği bir uçuş defteri ve döngüsü, bakım sayacı defterden kendiliğinden hesaplanan bir filo takibi.

## Kimin için?

- **İHA pilotları ve takım kaptanları:** uçuştan önce hiçbir kritik maddenin atlanmadığından emin olmak isteyenler.
- **Takımın rapor sorumluları:** yarışma ve proje raporları için uçuş geçmişine, toplam uçuş süresine ihtiyaç duyanlar.
- **Teknik ve ekipman sorumluları:** bataryaların ne kadar yıprandığını, hangi uçağın bakımının geldiğini görüp zamanında müdahale etmek isteyenler.

## İş takip panosu

**Pano:** https://github.com/users/emin2025/projects/1

Sütunlar: **Yapılacak → Devam Ediyor → Tamamlandı**. Her kart bir GitHub issue'sudur; kullanıcı hikâyesi, kapsam, numaralı kabul kriterleri (`KK-x.y`) ve doğrulama yöntemini içerir. Kartlar sürüm kilometre taşlarına (`v0.1.0`, `v0.2.0`, `v0.3.0`) bağlıdır.

## Süreç ve kanıtlar

| Ödev gereksinimi                                                 | Nerede?                                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proje tanımı: problem ve hedef kitle                             | Bu README: [Hangi problemi çözüyor?](#hangi-problemi-çözüyor) ve [Kimin için?](#kimin-için)                                                                                                                                                                |
| Yapılacak / Devam Ediyor / Tamamlandı sütunlu pano, en az 5 kart | [Pano](https://github.com/users/emin2025/projects/1): 14 kart. Her kartta açıklama ve numaralı kabul kriterleri var.                                                                                                                                       |
| Test edilebilir işlev ekleyen 2 görev                            | Kart [#1](https://github.com/emin2025/kalkis/issues/1): kontrol listesi, PR [#16](https://github.com/emin2025/kalkis/pull/16). Kart [#2](https://github.com/emin2025/kalkis/issues/2): uçuş defteri, PR [#17](https://github.com/emin2025/kalkis/pull/17). |
| Kart durumlarının iş ilerledikçe güncellenmesi                   | Her kart işe başlarken **Devam Ediyor**'a alındı. Kartlardaki yorumlar dalı, PR'ı ve commit sırasını gösteriyor.                                                                                                                                           |
| Kartlara commit/PR bağlantısı                                    | Her kartın doğrulama yorumunda PR ve `main`'deki commit var: [#1](https://github.com/emin2025/kalkis/issues/1#issuecomment-7604256729), [#2](https://github.com/emin2025/kalkis/issues/2#issuecomment-7604589969).                                         |
| Kabul kriteri doğrulanınca **Tamamlandı**                        | Her kriterin kendi adını taşıyan otomatik bir testi var (`KK-1.3`, `KK-2.6`…). Kart, testler CI'da geçtikten ve canlı adreste elle denendikten sonra taşındı.                                                                                              |

Sayılan iki görevin dışında, süreci güçlendirmek için iki altyapı kartı daha tamamlandı:

- [#3](https://github.com/emin2025/kalkis/issues/3#issuecomment-7603834661) sürekli entegrasyon (CI). Her PR'da biçim, lint, tip, birim ve kabul testleri çalışır. `main` korumalıdır: kontroller yeşil olmadan birleştirme yapılamaz.
- [#4](https://github.com/emin2025/kalkis/issues/4#issuecomment-7603927453) otomatik yayın (CD). `main`'e giren her değişiklik birkaç dakika içinde canlıya çıkar. Yayından sonra canlı adreste doğru sürümün çalıştığı kendiliğinden doğrulanır.

Ödevin iki görevi bittikten sonra aynı süreçle (kart → dal → PR → CI → canlıda doğrulama) eklenen özellikler:

- [#20](https://github.com/emin2025/kalkis/issues/20) tanıtım ana sayfası ve telefonda alt sekme çubuğu: PR [#21](https://github.com/emin2025/kalkis/pull/21), test düzeltmesi PR [#22](https://github.com/emin2025/kalkis/pull/22).
- [#5](https://github.com/emin2025/kalkis/issues/5) batarya envanteri ve döngü sayacı: PR [#23](https://github.com/emin2025/kalkis/pull/23).
- [#12](https://github.com/emin2025/kalkis/issues/12) uçak kaydı ve bakım hatırlatıcısı: PR [#24](https://github.com/emin2025/kalkis/pull/24).
- [#8](https://github.com/emin2025/kalkis/issues/8) uçak tipine göre kontrol listesi şablonları: PR [#25](https://github.com/emin2025/kalkis/pull/25).

Sürüm notları: [CHANGELOG.md](CHANGELOG.md)

## Özellikleri deneme

Canlı adresi açın: https://emin2025.github.io/kalkis/ (veya yerelde `npm run dev`).

### 1. Uçuş öncesi kontrol listesi — kart [#1](https://github.com/emin2025/kalkis/issues/1)

1. **Kontrol** sekmesinde (uçak tipi **VTOL** seçiliyken) 5 grup ve 22 madde görünür; 15 tanesi **Zorunlu** etiketlidir.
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

### 3. Ana sayfa ve gezinme — kart [#20](https://github.com/emin2025/kalkis/issues/20)

1. Uygulamayı açın: dron kamerası görünümlü video arka planla **ana sayfa** gelir. Durum şeridi takımın gerçek verisini gösterir (kontrol ilerlemesi, onay saati, uçuş sayısı, toplam süre).
2. Kontrol listesinde birkaç madde işaretleyin ya da deftere bir uçuş ekleyin, sonra **Ana sayfa**'ya dönün: şerit yeni değerleri gösterir.
3. Sağ üstteki düğmeyle videoyu durdurup yeniden oynatın. İşletim sisteminde "hareketi azalt" açıksa video kendiliğinden oynamaz.
4. Aşağı kaydırın: kontrol listesi, uçak tipine göre listeler, defter, batarya ve bakım için kendi kendine oynayan canlı demolar, video bandı ve "nasıl geliştirildi" süreç şeridi görünür.
5. Telefonda sekmeler ekranın altındadır; kontrol paneli ve bildirimler çubuğun üstünde kalır.
6. Adres çubuğuna `#/olmayan-sayfa` yazın: ana sayfaya dönülür.

### 4. Filo: batarya envanteri — kart [#5](https://github.com/emin2025/kalkis/issues/5)

<p align="center">
  <img src="docs/ekran/bataryalar-masaustu.png" alt="Filo, Bataryalar bölümü: Yeni batarya formu; özet 4 batarya, 1 eşiğe yakın, 1 eşik aşıldı; B1 38/150 Sağlıklı, B2 126/150 Eşiğe yakın, B3 151/150 Eşik aşıldı ve Kullanımdan kaldırın uyarısı, Yedek-1 henüz uçmadı" width="80%">
</p>

1. **Filo** sekmesinde **Bataryalar** bölümüne geçin (doğrudan adres: `#/filo/bataryalar`). "Henüz batarya yok" yazar, özet sıfırdır.
2. Etiket `B1`, hücre `4S`, kapasite `5000` girip **Bataryayı ekle**'ye basın. Kart **4S · 5.000 mAh**, `0 / 150 döngü` ve **Sağlıklı** gösterir.
3. Aynı etiketi küçük harfle (`b1`) ve kapasiteye `50` yazarak tekrar ekleyin. İki alanın altında da hata çıkar, kayıt yapılmaz.
4. **Defter**'de Batarya alanına tıklayın: filodaki bataryalar önerilir. `B1` yazınca alanın altında "B1 · 4S · 5.000 mAh — bu uçuşla 1/150 döngü." görünür. Uçuşu kaydedin; Filo'da B1 artık `1 / 150 döngü` ve son uçuş tarihini gösterir.
5. Bu uçuşu defterden silin: B1 yeniden `0 / 150` olur. Döngü ayrıca saklanmaz, her seferinde defterden hesaplanır; bu yüzden yanlış kalamaz.
6. Önceki döngüsü `150` olan bir `B3` ekleyin: eşiğe ulaştığı için **Eşiğe yakın** (sarı) görünür. Defterde `B3` yazınca "Eşik aşıldı: … Bataryayı değiştirmeniz önerilir." uyarısı uçuştan önce çıkar. Uçuşu kaydedin: B3 `151 / 150`, **Eşik aşıldı** (kırmızı) ve **Kullanımdan kaldırın** olur.
7. Defterde filoda olmayan bir etiket yazın (`X9`): "filoda kayıtlı değil; döngüsü sayılmaz" notu ve **Filo'ya ekle** bağlantısı çıkar.
8. Bir bataryayı çöp kutusu simgesiyle silin, sonra **Geri al**'a basın: geri gelir.

### 5. Filo: uçaklar ve bakım hatırlatıcısı — kart [#12](https://github.com/emin2025/kalkis/issues/12)

<p align="center">
  <img src="docs/ekran/ucaklar-masaustu.png" alt="Filo, Uçaklar bölümü: Yeni uçak formu; özet 3 uçak, 1 bakım yaklaşıyor, 1 bakım zamanı; Albatros 1 sa 35 dk / 20 sa Uygun, Quad-F4 5 sa 35 dk / 5 sa Bakım zamanı ve kırmızı Bakım yapıldı düğmesi, VTOL-1 8 sa 25 dk / 10 sa Bakım yaklaşıyor" width="80%">
</p>

1. **Filo** sekmesi **Uçaklar** bölümüyle açılır (doğrudan adres: `#/filo/ucaklar`). "Henüz uçak yok" yazar.
2. Ad `VTOL-1`, tip `VTOL`, bakım aralığı `1` saat girip **Uçağı ekle**'ye basın. Kart `0 dk / 1 sa`, **Uygun** ve "Bakıma 1 sa kaldı" gösterir.
3. Aynı adı küçük harfle (`vtol-1`) ve aralığa `0` yazarak tekrar ekleyin. İki alanın altında da hata çıkar, kayıt yapılmaz.
4. **Defter**'de uçak `VTOL-1`, süre `50` olan bir uçuş kaydedin. Uçak alanına yazarken bakım sayacı not olarak görünür. Filo'da kart `50 dk / 1 sa` ve **Bakım yaklaşıyor** (sarı) olur.
5. `15` dakikalık bir uçuş daha kaydedin: kart `1 sa 5 dk / 1 sa`, **Bakım zamanı** (kırmızı) ve "Aralık 5 dk aşıldı" gösterir. Defterde `VTOL-1` yazınca "Uçuştan önce bakım yapın." uyarısı çıkar.
6. Karttaki **Bakım yapıldı**'ya basın: sayaç `0 dk`'ya iner, "Son bakım" bugünün tarihini gösterir. Bundan sonra kaydedilen uçuşlar sayılır, öncekiler sayılmaz.
7. Alttaki bildirimde **Geri al**'a basın: önceki sayaç ve uyarı geri gelir.
8. **Uçaklar** ile **Bataryalar** arasında geçin: adres çubuğu bölümü izler, ←/→ tuşları bölümler arasında gezdirir. Başka sekmeye gidip Filo'ya dönünce en son açılan bölüm gelir.

### 6. Uçak tipine göre kontrol listeleri — kart [#8](https://github.com/emin2025/kalkis/issues/8)

<p align="center">
  <img src="docs/ekran/sablon-masaustu.png" alt="Kontrol listesi düzenleme kipinde, Sabit kanat seçili: Gövde ve yapı grubunda her maddenin yanında Zorunlu anahtarı ve silme düğmesi, sonradan eklenip zorunlu yapılan Paraşüt pimi takılı maddesi, grubun altında Yeni madde ekle kutusu; sağdaki panelde Sabit kanat listesi, 26 madde, 19 zorunlu ve Bitti düğmesi" width="80%">
</p>

1. **Kontrol** sekmesinin üstünde **Uçak tipi** seçicisi vardır; ilk açılışta **VTOL** seçilidir (22 madde).
2. **Sabit kanat**'ı seçin: liste 25 maddeye çıkar ve "Ağırlık merkezi doğru", "Hava hızı sensörü açık ve okuyor" gibi tipe özel maddeler gelir. **Multikopter**'de "Pervane yönleri motorlarla eşleşiyor" görünür. Sayfayı yenileyin: seçili tip korunur.
3. Birkaç madde işaretleyip tipi değiştirin: işaretlerin silineceğini söyleyen onay penceresi çıkar. **Vazgeç** derseniz kontrol olduğu gibi kalır.
4. **Listeyi düzenle**'ye basın (doğrudan adres: `#/kontrol/duzenle`). "Gövde ve yapı" grubunun altındaki kutuya `Paraşüt pimi takılı` yazıp **Ekle**'ye basın: madde grubun sonuna önerilen olarak eklenir.
5. Maddenin **Zorunlu** anahtarını açın: sağdaki özette zorunlu sayısı bir artar. Bir maddeyi çöp kutusu simgesiyle silin; alttaki bildirimde **Geri al**'a basınca eski yerine döner.
6. Boş bir madde ya da listede zaten olan bir madde (`gözcü hazır`) eklemeyi deneyin: hata kutunun altında çıkar, yazdığınız silinmez.
7. **Bitti**'ye basıp sayfayı yenileyin: değişiklikler o tipin listesinde kalır. Diğer tiplerin listeleri etkilenmez.
8. **Güvenlik:** Onay verdikten sonra listeye zorunlu bir madde eklerseniz onay düşer. Madde işaretlense bile **Uçuşa hazır**'a yeniden basmak gerekir.
9. **Varsayılana döndür** önce onay ister, sonra o tipin hazır listesini geri getirir. Ana sayfadaki durum şeridi ve defterdeki onay rozeti her zaman seçili tipin listesine göre hesaplanır.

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
- **Türetilen veri saklanmaz.** Batarya döngüsü, bakım sayacı, toplam uçuş süresi gibi değerler her seferinde uçuş kayıtlarından hesaplanır; bir uçuş silinince ya da geri alınınca hepsi kendiliğinden doğru kalır. "Bakım yapıldı" yalnızca bakımın zamanını kaydeder. Kontrol listesi şablonlarından yalnızca kullanıcının değiştirdikleri saklanır; değiştirilmemiş tip hazır listeyi kullanır.
- **Veriler tarayıcıda kalır** (`localStorage`). Bozuk ya da elle değiştirilmiş veri güvenle ayıklanır; başka sekmedeki değişiklik anında yansır.
- **Erişilebilirlik:** klavyeyle tam kullanım, ekran okuyucu duyuruları, açık ve koyu tema, hareket azaltma tercihine uyum. Arka plan videoları sessizdir, bir düğmeyle durdurulabilir, ekran dışındayken durur; hareket azaltma veya veri tasarrufu açıksa kendiliğinden oynamaz.
- **Hafif video:** her video telefona 720p, bilgisayara 1080p olarak; H.264 (MP4) ve VP9 (WebM) biçiminde sunulur, tarayıcı uygun olanı seçer.

```
src/
  app/            uygulama kabuğu, sekmeler, kalıcı depolar
  core/           DOM, depo, yönlendirici ve kimlik yardımcıları
  features/
    checklist/    kart #1 ve #8: tipe göre hazır listeler, şablon ve onay kuralları (saf), ekran
    flightlog/    kart #2: kurallar (saf), ekran
    fleet/        kart #5 ve #12: batarya ve bakım kuralları (saf), Filo ekranı
    home/         kart #20: ana sayfa, durum şeridi (saf), canlı demolar
  styles/         tasarım değişkenleri, ortak bileşen ve form stilleri
  ui/             form alanı, onay penceresi, bildirim, duyuru, arka plan videosu
public/media/     arka plan videoları ve afiş kareleri
e2e/              kabul testleri (her test KK-x.y adını taşır)
```

### Medya

Arka plan videoları [Mixkit](https://mixkit.co/) kütüphanesinden, [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) ile kullanılmıştır: [gün batımında göl](https://mixkit.co/free-stock-video/landscape-of-a-large-lake-during-sunset-from-the-air-4998/) ve [uçan dron](https://mixkit.co/free-stock-video/close-up-view-of-a-drone-flying-outdoors-44644/). Videolar kesintisiz döngü için kırpılıp yeniden kodlandı.

## Durum

İlk sürümün (`v0.1.0`) iki özelliği — kontrol listesi (kart #1) ve uçuş defteri (kart #2) — tamamlandı ve canlıda ([sürüm notları](https://github.com/emin2025/kalkis/releases/tag/v0.1.0)). Ardından tanıtım ana sayfası (kart #20), batarya envanteri (kart #5), bakım hatırlatıcısı (kart #12) ve uçak tipine göre kontrol listeleri (kart #8) eklendi. Sıradaki kartlar (hava durumu, istatistik ve rapor) panoda **Yapılacak** sütununda.
