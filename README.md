# Risk Avcısı

Riski bul. Kapat. Kanıtla.

Okullar, kurumlar, KOBİ'ler ve evler için risk değerlendirme ve güvenlik platformu.
Bu sürüm (0.1) çekirdeği içerir: kontrol listesi, puanlama motoru, saha taraması ve okul paneli.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # puanlama testleri
npm run build      # yayın derlemesi
```

`.env.local` dosyası yoksa uygulama **demo modunda** açılır: Örnek Koleji ve üç kampüs hazır gelir,
veriler tarayıcıda tutulur. Saha ekranında verilen her cevap panelde anında görünür.

## Ekranlar

| Yol | Ne |
|---|---|
| `/` | Giriş |
| `/saha` | Saha taraması (telefon için, çevrimdışı çalışır) |
| `/panel` | Okul paneli: puan, kampüsler, alanlar, belge durumu, bulgular |

## Klasör yapısı

```
src/
  core/        İş kuralları. Altyapıdan bağımsız, test edilir.
    types.ts       Veri tipleri ve roller
    checklist.ts   10 alan, maddeler, dayanaklar
    scoring.ts     Puan, risk seviyesi, bulgu, belge kuralları
  data/        Veri erişimi
    repo.ts        Sözleşme (ekranlar yalnızca bunu bilir)
    demo-repo.ts   Tarayıcı içi demo
    firebase-repo.ts  Firestore (çevrimdışı önbellekli)
  app/         Ekranlar (Next.js)
firestore.rules  Çok kiracılı güvenlik kuralları
```

## Değişmez kurallar (scoring.ts)

- Uygun 2 · Kısmen 1 · Uygun değil 0 · Kapsam dışı puana girmez.
- Olasılık × Şiddet: 15–25 Kritik (7 gün), 10–14 Yüksek (30), 5–9 Orta (90), 1–4 Düşük.
- Belge: Temel 60+ · İleri 75+ ve son 12 ayda tatbikat · Örnek 90+, hiçbir alan 70 altı değil, Nabız test edilmiş.
- **Açık kritik bulgu varken hiçbir belge verilmez.**
- Tamamlanmış değerlendirme değiştirilemez (firestore.rules).

## Firebase'e geçiş

1. Firebase'de proje aç, Firestore ve Authentication'ı (e-posta + telefon) etkinleştir.
2. `.env.example` dosyasını `.env.local` olarak kopyala, değerleri doldur.
3. `firestore.rules` dosyasını Firebase konsoluna yükle.
4. Vercel'de aynı değişkenleri ortam değişkeni olarak gir.

## Sıradaki adımlar

- Giriş ve roller (Firebase Auth, kurum üyeliği)
- Fotoğraf yükleme (Storage) ve kanıtla bulgu kapatma
- Eylem takibi ekranı
- PDF rapor
- Nabız: deprem anı yoklaması, SMS yedeği
- Veli bildirimi
