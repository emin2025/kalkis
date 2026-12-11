# Çalışma süreci

Bu projede her iş, panodaki bir kartla başlar ve kabul kriterleri doğrulanınca biter.

## Akış

1. **Kart:** İş, [panoda](https://github.com/users/emin2025/projects/1) bir issue olarak durur. Kartta kullanıcı hikâyesi, kapsam ve numaralı kabul kriterleri (`KK-<kart>.<sıra>`) bulunur.
2. **Başla:** Kart **Devam Ediyor** sütununa alınır ve karttan bir dal açılır:
   - özellik: `ozellik/<kart>-<kisa-ad>` (ör. `ozellik/1-kontrol-listesi`)
   - altyapı: `altyapi/<kart>-<kisa-ad>` (ör. `altyapi/3-ci`)
   - belge ve sürüm: `belge/<kart>-<kisa-ad>` (ör. `belge/18-surum-0.1.0`)
3. **Geliştir:** Küçük, anlamlı commit'ler. Her kabul kriteri için adında kriter kimliği geçen bir test yazılır (`test('KK-1.3 …')`).
4. **PR:** Açıklamada `Closes #<kart>` bulunur; şablondaki kabul kriterleri listesi doldurulur.
5. **CI:** _Kalite kontrolleri_ ve _Kabul testleri_ yeşil olmadan PR birleştirilemez (`main` korumalıdır).
6. **Birleştir:** PR, _squash_ ile `main`'e girer; dal silinir. `main`'deki CI yeşil olunca uygulama kendiliğinden yayına çıkar.
7. **Doğrula ve kapat:** Kabul kriterleri canlı adreste de kontrol edilir; karta PR/commit bağlantısı ve doğrulama notu eklenir; kart **Tamamlandı** sütununa taşınır.

## Bitti tanımı (Definition of Done)

- [ ] Kartın tüm kabul kriterleri otomatik testle doğrulanıyor
- [ ] Biçim, lint, tip kontrolü, birim ve kabul testleri CI'da yeşil
- [ ] Arayüz masaüstünde ve mobilde, açık ve koyu temada elle denendi
- [ ] Gerekiyorsa README güncellendi
- [ ] Karta PR bağlantısı ve doğrulama notu eklendi

## Sürüm yayınlama

1. `CHANGELOG.md`'de **Yayınlanmamış** başlığındakiler yeni sürüm başlığına taşınır; `npm version <sürüm> --no-git-tag-version` ile sürüm numarası yükseltilir.
2. PR birleşip yayın tamamlanınca `main`'deki commit `v<sürüm>` olarak etiketlenir ve GitHub sürümü (release) notlarla yayınlanır.

## Commit mesajları

[Conventional Commits](https://www.conventionalcommits.org/tr/) biçimi, Türkçe açıklama:

```
feat(kontrol): zorunlu maddeler tamamlanmadan onayı engelle
fix(defter): gelecek tarihli kaydı reddet
test(defter): KK-2.5 için yenileme sonrası kalıcılık testi
ci: kabul testlerini mobil görünümde de çalıştır
docs: README'ye deneme adımları
```

## Yerel komutlar

| Komut              | Ne yapar?                                                                         |
| ------------------ | --------------------------------------------------------------------------------- |
| `npm run dev`      | Geliştirme sunucusu (http://localhost:5173)                                       |
| `npm run dogrula`  | CI'daki kalite adımlarının hepsi: biçim, lint, tip, birim test ve kapsam, derleme |
| `npm test`         | Birim testleri (Vitest)                                                           |
| `npm run test:e2e` | Kabul testleri (Playwright, masaüstü + mobil)                                     |
| `npm run format`   | Kodu Prettier ile biçimlendirir                                                   |
