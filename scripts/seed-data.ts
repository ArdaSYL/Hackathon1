/**
 * Demo seed content (docs/SPEC.md §15). Synthetic data only (H-05).
 * 30 placement questions (10 easy / 10 medium / 10 hard) + 10 post-test questions for
 * "Kuvvet ve Enerji", 7th grade. Validated by scripts/__tests__/seed-data.test.ts.
 */
import type { Difficulty } from "../src/lib/domain/types";

export const DEMO_PASSWORD = "Demo1234!";

export const DEMO_TEACHER = { email: "ogretmen@demo.birlikte", fullName: "Ayşe Yılmaz" };

/** 12 students; "Ahmet Kaya" / "Ahmet Kara" are deliberately similar (matcher test). */
export const DEMO_STUDENT_NAMES = [
  "Ahmet Kaya",
  "Zeynep Demir",
  "Elif Şahin",
  "Mehmet Çelik",
  "Ayşe Arslan",
  "Can Yıldız",
  "Defne Öztürk",
  "Emir Aydın",
  "Ece Koç",
  "Ahmet Kara",
  "Selin Özdemir",
  "Yusuf Doğan",
] as const;

export const DEMO_STUDENTS = DEMO_STUDENT_NAMES.map((fullName, i) => ({
  email: `ogrenci${i + 1}@demo.birlikte`,
  fullName,
}));

export const DEMO_CLASS = {
  name: "Fen Bilimleri",
  grade: 7,
  section: "A",
  term: "2026-2027 Güz",
  joinCode: "FEN7A2",
};

export const DEMO_TOPIC = {
  title: "Kuvvet ve Enerji",
  difficulty: "medium" as Difficulty,
  keyConcepts: [
    "kuvvet",
    "net kuvvet",
    "dengelenmiş ve dengelenmemiş kuvvetler",
    "sürtünme kuvveti",
    "kütle",
    "ağırlık",
    "eylemsizlik",
    "iş",
    "enerji",
    "kinetik enerji",
    "potansiyel enerji",
    "enerji dönüşümü",
  ],
  materialSummary:
    "Kütle bir cismin madde miktarıdır, eşit kollu terazi ile ölçülür ve her yerde aynıdır; ağırlık ise cisme etki eden yer çekimi kuvvetidir, dinamometre ile ölçülür ve birimi newtondur. " +
    "Fen bilimlerinde iş, bir cisme uygulanan kuvvetin cismi kuvvet doğrultusunda hareket ettirmesiyle yapılır ve birimi joule'dür. " +
    "Hareketli cisimler kinetik enerjiye, yüksekteki veya esnetilmiş cisimler potansiyel enerjiye sahiptir; enerji bir türden diğerine dönüşebilir ama yoktan var olmaz. " +
    "Sürtünme kuvveti harekete zıt yönde etki eder ve hareket enerjisinin bir kısmının ısı enerjisine dönüşmesine neden olur.",
  materialLinks: [
    {
      title: "PhET — Kuvvet ve Hareket: Temeller",
      url: "https://phet.colorado.edu/tr/simulations/forces-and-motion-basics",
    },
    {
      title: "PhET — Kaykay Parkında Enerji",
      url: "https://phet.colorado.edu/tr/simulations/energy-skate-park-basics",
    },
  ],
};

export interface SeedQuestion {
  text: string;
  options: [string, string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3 | 4;
  difficulty: Difficulty;
}

export const PLACEMENT_QUESTIONS: SeedQuestion[] = [
  // ---------------------------------------------------------------- easy (10)
  {
    difficulty: "easy",
    text: "Kütlenin birimi aşağıdakilerden hangisidir?",
    options: ["Newton", "Kilogram", "Joule", "Metre", "Saniye"],
    correctIndex: 1,
  },
  {
    difficulty: "easy",
    text: "Bir cismin ağırlığı hangi araçla ölçülür?",
    options: ["Eşit kollu terazi", "Termometre", "Dinamometre", "Cetvel", "Kronometre"],
    correctIndex: 2,
  },
  {
    difficulty: "easy",
    text: "Kuvvetin birimi aşağıdakilerden hangisidir?",
    options: ["Newton", "Kilogram", "Litre", "Metre", "Kelvin"],
    correctIndex: 0,
  },
  {
    difficulty: "easy",
    text: "Enerjinin birimi aşağıdakilerden hangisidir?",
    options: ["Newton", "Metre", "Kilogram", "Joule", "Litre"],
    correctIndex: 3,
  },
  {
    difficulty: "easy",
    text: "Hareket hâlindeki bir cismin, hareketinden dolayı sahip olduğu enerjiye ne ad verilir?",
    options: [
      "Çekim potansiyel enerjisi",
      "Esneklik potansiyel enerjisi",
      "Isı enerjisi",
      "Ses enerjisi",
      "Kinetik enerji",
    ],
    correctIndex: 4,
  },
  {
    difficulty: "easy",
    text: "Yerden belirli bir yükseklikteki rafta duran bir kitap hangi enerjiye sahiptir?",
    options: [
      "Kinetik enerji",
      "Çekim potansiyel enerjisi",
      "Elektrik enerjisi",
      "Ses enerjisi",
      "Işık enerjisi",
    ],
    correctIndex: 1,
  },
  {
    difficulty: "easy",
    text: "Gerilmiş bir lastikte depolanan enerji türü hangisidir?",
    options: [
      "Esneklik potansiyel enerjisi",
      "Kinetik enerji",
      "Çekim potansiyel enerjisi",
      "Işık enerjisi",
      "Ses enerjisi",
    ],
    correctIndex: 0,
  },
  {
    difficulty: "easy",
    text: "Sürtünme kuvveti ile ilgili aşağıdakilerden hangisi doğrudur?",
    options: [
      "Hareketi her zaman hızlandırır.",
      "Harekete zıt yönde etki eder.",
      "Yalnızca sıvılarda oluşur.",
      "Bir kuvvet türü değildir.",
      "Cismin kütlesini artırır.",
    ],
    correctIndex: 1,
  },
  {
    difficulty: "easy",
    text: "Ağırlık ile ilgili aşağıdakilerden hangisi doğrudur?",
    options: [
      "Cismin değişmeyen madde miktarıdır.",
      "Birimi kilogramdır.",
      "Eşit kollu terazi ile ölçülür.",
      "Cisme etki eden yer çekimi kuvvetidir.",
      "Evrenin her yerinde aynıdır.",
    ],
    correctIndex: 3,
  },
  {
    difficulty: "easy",
    text: "Fen bilimleri açısından bir cisim üzerinde iş yapılması için ne gerekir?",
    options: [
      "Kişinin yorulması yeterlidir.",
      "Cismin havada sabit tutulması gerekir.",
      "Cisme kuvvet uygulanması ve cismin kuvvet doğrultusunda yol alması gerekir.",
      "Uzun süre çalışılması gerekir.",
      "Cismin hareketsiz kalması gerekir.",
    ],
    correctIndex: 2,
  },
  // -------------------------------------------------------------- medium (10)
  {
    difficulty: "medium",
    text: "Kütlesi 5 kg olan bir cismin Dünya'daki ağırlığı yaklaşık kaç newtondur? (Dünya'da 1 kg'lık kütlenin ağırlığını 10 N kabul ediniz.)",
    options: ["5 N", "0,5 N", "50 N", "500 N", "15 N"],
    correctIndex: 2,
  },
  {
    difficulty: "medium",
    text: "Dünya'da kütlesi 60 kg olan bir astronot Ay'a gittiğinde ne olur?",
    options: [
      "Kütlesi de ağırlığı da azalır.",
      "Kütlesi değişmez, ağırlığı azalır.",
      "Kütlesi azalır, ağırlığı değişmez.",
      "Kütlesi de ağırlığı da artar.",
      "Kütlesi de ağırlığı da değişmez.",
    ],
    correctIndex: 1,
  },
  {
    difficulty: "medium",
    text: "Ali bir kutuyu 20 N'luk kuvvetle, kuvvet doğrultusunda 3 m itiyor. Ali'nin kutu üzerinde yaptığı iş kaç joule'dür?",
    options: ["23 J", "17 J", "6,7 J", "60 J", "600 J"],
    correctIndex: 3,
  },
  {
    difficulty: "medium",
    text: "Aşağıdaki durumların hangisinde fen bilimleri anlamında iş yapılmamıştır?",
    options: [
      "Yerdeki çantayı masanın üzerine kaldırmak",
      "Bir kutuyu itip yerde kaydırmak",
      "Bir duvarı tüm gücüyle itmek ama duvarın yerinden oynamaması",
      "Merdivenlerden yukarı çıkmak",
      "Yüklü el arabasını itip ilerletmek",
    ],
    correctIndex: 2,
  },
  {
    difficulty: "medium",
    text: "Tepeden serbest bırakılan bir bisiklet yokuş aşağı hızlanarak iniyor. Sürtünmeyi önemsemezsek bu sırada hangi enerji dönüşümü gerçekleşir?",
    options: [
      "Kinetik enerji çekim potansiyel enerjisine dönüşür.",
      "Kinetik enerji ses enerjisine dönüşür.",
      "Esneklik potansiyel enerjisi ışık enerjisine dönüşür.",
      "Enerji yoktan var olur.",
      "Çekim potansiyel enerjisi kinetik enerjiye dönüşür.",
    ],
    correctIndex: 4,
  },
  {
    difficulty: "medium",
    text: "Aynı süratle ilerleyen bir kamyon ile bir otomobilden hangisinin kinetik enerjisi daha fazladır?",
    options: [
      "Otomobilin",
      "İkisinin kinetik enerjisi eşittir.",
      "Kütlesi daha büyük olduğu için kamyonun",
      "Süratleri eşit olduğu için ikisinin de kinetik enerjisi yoktur.",
      "Bu bilgilerle karşılaştırma yapılamaz.",
    ],
    correctIndex: 2,
  },
  {
    difficulty: "medium",
    text: "Kütleleri eşit iki toptan biri 2 m, diğeri 5 m yükseklikteki raflarda duruyor. Hangisi doğrudur?",
    options: [
      "5 m yükseklikteki topun çekim potansiyel enerjisi daha fazladır.",
      "2 m yükseklikteki topun çekim potansiyel enerjisi daha fazladır.",
      "İki topun çekim potansiyel enerjisi eşittir.",
      "Duran cisimlerin enerjisi yoktur.",
      "Yüksekteki topun kinetik enerjisi daha fazladır.",
    ],
    correctIndex: 0,
  },
  {
    difficulty: "medium",
    text: "Bir kutuya aynı doğrultuda sağa doğru 30 N, sola doğru 10 N kuvvet uygulanıyor. Kutuya etki eden net kuvvet nedir?",
    options: [
      "40 N, sağa doğru",
      "20 N, sola doğru",
      "40 N, sola doğru",
      "20 N, sağa doğru",
      "0 N",
    ],
    correctIndex: 3,
  },
  {
    difficulty: "medium",
    text: "Masa üzerinde duran bir kitaba etki eden kuvvetler dengelenmiş kuvvetlerdir. Bu kitap için ne söylenebilir?",
    options: [
      "Kendiliğinden hızlanmaya başlar.",
      "Yön değiştirerek hareket eder.",
      "Yavaşlar.",
      "Kütlesi zamanla azalır.",
      "Durmaya devam eder.",
    ],
    correctIndex: 4,
  },
  {
    difficulty: "medium",
    text: "Yatay yolda kaykayla giden bir çocuk ayağıyla itmeyi bırakınca kaykay yavaşlayıp duruyor. Bunun temel nedeni nedir?",
    options: [
      "Kinetik enerji yok olur.",
      "Sürtünme nedeniyle kinetik enerjinin bir kısmı ısı enerjisine dönüşür.",
      "Kaykayın çekim potansiyel enerjisi artar.",
      "Çocuğun kütlesi azalır.",
      "Yer çekimi kuvveti ortadan kalkar.",
    ],
    correctIndex: 1,
  },
  // ---------------------------------------------------------------- hard (10)
  {
    difficulty: "hard",
    text: "Bir cisim Dünya'da dinamometreye asıldığında 30 N gösteriyor. Ay'daki çekim, Dünya'dakinin yaklaşık 1/6'sı olduğuna göre Ay'da dinamometre ne gösterir ve eşit kollu terazide ölçülen kütle ne olur? (Dünya'da 1 kg = 10 N alınız.)",
    options: ["30 N ve 3 kg", "5 N ve 3 kg", "5 N ve 0,5 kg", "180 N ve 3 kg", "30 N ve 0,5 kg"],
    correctIndex: 1,
  },
  {
    difficulty: "hard",
    text: 'Bir öğrenci "Hareket eden bir cisme kuvvet uygulanmazsa cisim mutlaka durur." diyor. Bu ifade için hangisi doğrudur?',
    options: [
      "Doğrudur; kuvvet bitince hareket de biter.",
      "Doğrudur; ama yalnızca hafif cisimler için geçerlidir.",
      "Yanlıştır; sürtünme gibi kuvvetler olmasaydı cisim sabit süratle hareketine devam ederdi.",
      "Yanlıştır; kuvvet bitince cisim hızlanır.",
      "Doğrudur; çünkü cismin kütlesi azalır.",
    ],
    correctIndex: 2,
  },
  {
    difficulty: "hard",
    text: "Sürtünmesiz bir ortamda belirli bir yükseklikten serbest bırakılan top yere çarpmadan hemen önce hangi durumdadır?",
    options: [
      "Başlangıçtaki çekim potansiyel enerjisinin tamamı kinetik enerjiye dönüşmüştür.",
      "Enerjisinin yarısı yok olmuştur.",
      "Kinetik enerjisi sıfırdır.",
      "Çekim potansiyel enerjisi en büyük değerindedir.",
      "Toplam enerjisi başlangıçtakinin iki katıdır.",
    ],
    correctIndex: 0,
  },
  {
    difficulty: "hard",
    text: "Bir kutu 50 N'luk yatay kuvvetle, kuvvet doğrultusunda 4 m itiliyor. Daha sonra aynı kutu elde tutularak yatay yolda sabit süratle 4 m taşınıyor. Kutuyu tutan kuvvetin yaptığı iş için hangisi doğrudur?",
    options: [
      "İtmede 200 J; taşımada da 200 J iş yapılır.",
      "İtmede 200 J iş yapılır; taşımada kutuyu tutan kuvvet hareket doğrultusuna dik olduğundan bu kuvvet iş yapmaz.",
      "İtmede 54 J; taşımada 0 J iş yapılır.",
      "İtmede 12,5 J; taşımada 200 J iş yapılır.",
      "İtmede 0 J; taşımada 200 J iş yapılır.",
    ],
    correctIndex: 1,
  },
  {
    difficulty: "hard",
    text: "Sıkıştırılmış bir yayın üzerine konan top, yay serbest bırakılınca yukarı fırlıyor ve en yüksek noktaya çıkıyor. Sürtünmeler önemsenmezse enerji dönüşümünün doğru sırası hangisidir?",
    options: [
      "Kinetik → esneklik potansiyel → çekim potansiyel",
      "Çekim potansiyel → esneklik potansiyel → kinetik",
      "Esneklik potansiyel → kinetik → çekim potansiyel",
      "Isı → kinetik → ses",
      "Kinetik → ısı → esneklik potansiyel",
    ],
    correctIndex: 2,
  },
  {
    difficulty: "hard",
    text: "Kütle ve süratleri verilen araçlardan hangisinin kinetik enerjisi en büyüktür? K: 1000 kg, 20 m/s · L: 1000 kg, 10 m/s · M: 1500 kg, 20 m/s · N: 1500 kg, 10 m/s · P: 500 kg, 20 m/s",
    options: ["K", "L", "N", "M", "P"],
    correctIndex: 3,
  },
  {
    difficulty: "hard",
    text: "Hareket hâlindeki bir otobüs aniden fren yaptığında ayakta duran yolcular öne doğru savrulur. Bunun nedeni nedir?",
    options: [
      "Fren, yolcuları öne doğru iter.",
      "Fren yapınca yer çekimi kuvveti artar.",
      "Yolcuların kütlesi artar.",
      "Otobüsün tabanındaki sürtünme ortadan kalkar.",
      "Yolcuların vücudu eylemsizlik nedeniyle hareket durumunu korumaya devam eder.",
    ],
    correctIndex: 4,
  },
  {
    difficulty: "hard",
    text: "Hareket hâlindeki bir cisme etki eden net kuvvet sıfır olursa cisim nasıl hareket eder?",
    options: [
      "Sabit süratle doğrusal hareketine devam eder.",
      "Hemen durur.",
      "Hızlanır.",
      "Yavaşlayarak durur.",
      "Geri döner.",
    ],
    correctIndex: 0,
  },
  {
    difficulty: "hard",
    text: "Hava ortamında salınan bir sarkaç bir süre sonra duruyor. Bu durumla ilgili hangisi doğrudur?",
    options: [
      "Sarkacın enerjisi yok olmuştur.",
      "Sarkacın çekim potansiyel enerjisi sürekli artmıştır.",
      "Sarkacın kütlesi azaldığı için durmuştur.",
      "Sürtünme nedeniyle enerjinin bir kısmı ısı enerjisine dönüşmüştür; toplam enerji korunur.",
      "Yer çekimi kuvveti ortadan kalkmıştır.",
    ],
    correctIndex: 3,
  },
  {
    difficulty: "hard",
    text: "2 kg kütleli bir kutu yerden 3 m yükseğe sabit süratle kaldırılıyor. Yapılan iş ve kutunun kazandığı enerji türü hangisidir? (1 kg = 10 N alınız.)",
    options: [
      "6 J; kinetik enerji",
      "20 J; esneklik potansiyel enerjisi",
      "60 J; kinetik enerji",
      "5 J; ısı enerjisi",
      "60 J; çekim potansiyel enerjisi",
    ],
    correctIndex: 4,
  },
];

export const POST_TEST_QUESTIONS: SeedQuestion[] = [
  {
    difficulty: "easy",
    text: "Kütlesi 1 kg olan bir cismin Dünya'daki ağırlığı yaklaşık ne kadardır?",
    options: ["1 N", "10 N", "100 N", "0,1 N", "1 kg"],
    correctIndex: 1,
  },
  {
    difficulty: "easy",
    text: "Eşit kollu terazi ile aşağıdakilerden hangisi ölçülür?",
    options: ["Ağırlık", "Kuvvet", "Kütle", "Enerji", "İş"],
    correctIndex: 2,
  },
  {
    difficulty: "medium",
    text: "Aşağıdakilerin hangisinde kinetik enerji çekim potansiyel enerjisine dönüşür?",
    options: [
      "Yukarı doğru atılan topun yükselmesi",
      "Ağaçtan düşen elma",
      "Kaydıraktan kayan çocuk",
      "Şelaleden dökülen su",
      "Yokuş aşağı yuvarlanan top",
    ],
    correctIndex: 0,
  },
  {
    difficulty: "medium",
    text: "Kütle ile ilgili aşağıdakilerden hangisi doğrudur?",
    options: [
      "Bulunduğu yere göre değişir.",
      "Birimi newtondur.",
      "Dinamometre ile ölçülür.",
      "Madde miktarıdır ve her yerde aynıdır.",
      "Bir kuvvet türüdür.",
    ],
    correctIndex: 3,
  },
  {
    difficulty: "medium",
    text: "Aşağıdaki durumların hangisinde sürtünme kuvveti işimize yarar?",
    options: [
      "Makine parçalarının aşınması",
      "Ayakkabı tabanlarının aşınması",
      "Çalışan motorun gereğinden fazla ısınması",
      "Kapı menteşesinin gıcırdaması",
      "Karlı yolda zincir takılı lastiklerin kaymayı önlemesi",
    ],
    correctIndex: 4,
  },
  {
    difficulty: "hard",
    text: "Sürtünmesiz bir rampadan aşağı kayan cismin toplam enerjisi için hangisi doğrudur?",
    options: ["Artar.", "Azalır.", "Sabit kalır.", "Önce artar sonra azalır.", "Sıfırdır."],
    correctIndex: 2,
  },
  {
    difficulty: "hard",
    text: "Sürtünmenin olmadığı uzay boşluğunda itilen bir kutu, itme kuvveti ortadan kalkınca ne yapar?",
    options: [
      "Hemen durur.",
      "Yavaşlayıp durur.",
      "Geri döner.",
      "Sabit süratle hareketine devam eder.",
      "Sürekli hızlanır.",
    ],
    correctIndex: 3,
  },
  {
    difficulty: "easy",
    text: "Fen bilimlerinde işin birimi aşağıdakilerden hangisidir?",
    options: ["Joule", "Newton", "Kilogram", "Metre", "Saniye"],
    correctIndex: 0,
  },
  {
    difficulty: "medium",
    text: "Ağırlığı 30 N olan bir kutu yerde duruyor. Yerin kutuya uyguladığı kuvvet ve kutuya etki eden net kuvvet hangisidir?",
    options: ["30 N ve 0 N", "0 N ve 30 N", "60 N ve 30 N", "30 N ve 30 N", "15 N ve 15 N"],
    correctIndex: 0,
  },
  {
    difficulty: "hard",
    text: "Yüksekten bırakılan bir topun her zıplayışta bir öncekinden daha az yükseldiği gözleniyor. Bunun nedeni nedir?",
    options: [
      "Enerji yok olmaktadır.",
      "Topun kütlesi azalmaktadır.",
      "Her çarpışmada enerjinin bir kısmı ısı ve ses enerjisine dönüşmektedir.",
      "Yer çekimi kuvveti artmaktadır.",
      "Topun çekim potansiyel enerjisi artmaktadır.",
    ],
    correctIndex: 2,
  },
];

export const PLACEMENT_TITLE = "Kuvvet ve Enerji — Sıralama Testi";
export const PLACEMENT_DURATION = 40;
