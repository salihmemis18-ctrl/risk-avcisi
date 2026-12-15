// Yol gösterici: hiç bilmeyen biri için "şimdi ne yapmalıyım?" sorusunun cevabı.
// Adımlar kurumun gerçek durumundan hesaplanır; biri tamamlanınca sıradaki öne çıkar.

import type { Action } from "./permissions";
import type { Finding, SegmentId, SiteEvidence } from "./types";

export interface PathStep {
  id: string;
  title: string;
  /** Neden önemli: tek cümle, teknik terim yok. */
  why: string;
  /** Nasıl yapılır: somut ilk hareket. */
  how: string;
  href: string;
  cta: string;
  done: boolean;
  /** Bu adımı kim yapabilir? Yapamayan kişiye "kimden isteyeceği" yazılır. */
  need: Action;
  whoElse: string;
}

export interface PathInput {
  segment: SegmentId;
  answered: number;
  total: number;
  findings: Finding[];
  activeChains: number;
  evidence: SiteEvidence;
  now?: Date;
}

const YEAR = 365 * 86_400_000;

export function guidePath(x: PathInput): PathStep[] {
  const now = x.now ?? new Date();
  const ev = x.segment === "ev";
  const open = x.findings.filter((f) => f.state !== "kapandi");
  const urgent = open.filter((f) => f.level === "kritik" || f.level === "yuksek");
  const drillOk = !!x.evidence.lastDrillAt && now.getTime() - new Date(x.evidence.lastDrillAt).getTime() < YEAR;
  const place = ev ? "evinizi" : "binanızı";
  // Tarama bitmeden sonraki adımlar "tamam" sayılmaz: eksik tarama eksik bulgu demektir.
  const scanned = x.total > 0 && x.answered >= x.total;

  return [
    {
      id: "basla",
      title: "Taramaya başla",
      why: `Neyin eksik olduğunu bilmeden hiçbir şeyi düzeltemezsiniz. Tarama, ${place} soru soru gezdirir.`,
      how: "Telefonla yürüyün, her soruda gördüğünüzü seçin. Uzman olmanız gerekmez; her sorunun altında neye bakacağınız yazıyor.",
      href: "/saha",
      cta: "Taramaya başla",
      done: x.answered > 0,
      need: "saha.answer",
      whoElse: "Değerlendirici rolündeki kişiden taramayı başlatmasını isteyin.",
    },
    {
      id: "bitir",
      title: "Taramayı bitir",
      why: "Yarım tarama yarım resim verir. Puan ve hazırlık seviyesi ancak tüm sorular cevaplanınca kesinleşir.",
      how: `${x.total - x.answered} soru kaldı. Kaldığınız yerden devam edebilirsiniz; bakamadığınız yer varsa “Şu an kontrol edemedim” deyip nedenini yazın.`,
      href: "/saha",
      cta: "Kaldığın yerden devam et",
      done: x.total > 0 && x.answered >= x.total,
      need: "saha.answer",
      whoElse: "Değerlendiriciden taramayı tamamlamasını isteyin.",
    },
    {
      id: "ata",
      title: "Acil işlere sorumlu ata",
      why: "Sahibi olmayan iş yapılmaz. Kritik ve yüksek bulguların her birine bir isim ve tarih yazın.",
      how: urgent.length
        ? `${urgent.filter((f) => !f.owner).length} acil bulgunun sorumlusu yok. Eylemler'de bulgunun altındaki “Sorumlu ve maliyet” düğmesine basın.`
        : "Şu an acil bulgu yok.",
      href: "/eylemler",
      cta: "Eylemlere git",
      done: scanned && urgent.every((f) => !!f.owner),
      need: "finding.assign",
      whoElse: "Yöneticinizden sorumlu atamasını isteyin.",
    },
    {
      id: "zincir",
      title: "Risk zincirlerini kır",
      why: "Bazı eksikler bir araya gelince büyük tehlike olur (ör. kilitli çıkış + yanmayan acil ışık). Önce bunları bozun.",
      how: `${x.activeChains} zincir açık. Risk zincirleri sayfası en az işle hangi sırayla kırılacağını gösterir.`,
      href: "/siper#analiz",
      cta: "Kırma sırasını gör",
      done: scanned && x.activeChains === 0,
      need: "finding.view",
      whoElse: "",
    },
    {
      id: "kapat",
      title: "Kritik bulguları kanıtla kapat",
      why: "“Yaptık” demek yetmez; fotoğraf ya da kısa açıklama, düzeltmenin gerçekten yapıldığını gösterir.",
      how: "İş bitince Eylemler'de “Kanıtla kapat” deyin, ne yapıldığını yazın, fotoğraf ekleyin. Kritik işi başka biri onaylar.",
      href: "/eylemler",
      cta: "Kapatılacakları gör",
      done: scanned && !open.some((f) => f.level === "kritik"),
      need: "finding.close",
      whoElse: "Sorumlu kişi ya da yönetici kapatır.",
    },
    {
      id: "tatbikat",
      title: ev ? "Evde tatbikat yap" : "Tatbikat yap ve kaydet",
      why: "Plan kâğıtta kalırsa olay anında kimse hatırlamaz. Yılda en az bir kez prova etmek, ilk dakikadaki paniği azaltır.",
      how: ev
        ? "15 dakika yeter: herkes “çök-kapan-tutun” yapsın, sonra buluşma yerine gidin. Rehber'de adım adım anlatılıyor."
        : "Rehber'deki “İlk tatbikat” adımlarını izleyin, bitince Genel bakış'ta “Tatbikat kaydet” deyin.",
      href: "/rehber#tatbikat",
      cta: "Nasıl yapılır?",
      done: drillOk,
      need: "evidence.record",
      whoElse: "Yöneticiniz tatbikatı kaydeder.",
    },
    {
      id: "nabiz",
      title: "Nabız'ı bir kez dene",
      why: "Olay anında “kim güvende?” sorusunun cevabı Nabız'dan gelir. Gerçek günde ilk kez denemeyin.",
      how: "Nabız'da türü “Tatbikat” seçip “Tatbikatı başlat” deyin; herkes telefonundan “Güvendeyim” desin. 5 dakika sürer, deneme otomatik kaydedilir.",
      href: "/nabiz",
      cta: "Nabız'a git",
      done: !!x.evidence.nabizTestedAt,
      need: "nabiz.start",
      whoElse: "Yöneticiniz Nabız denemesini başlatır.",
    },
  ];
}
