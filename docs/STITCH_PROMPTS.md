# Stitch prompt'ları — ekran bazlı (v2, 2026-11-29)

Uygulama yerel Supabase ile çalıştırılıp 30 ekranın görüntüsü alındı (`docs/screenshots/`).
Aşağıdaki prompt'lar **gerçek ekran içeriğine** ve gözlenen sorunlara göre yazıldı.

**Kullanım:** Stitch'te yeni proje aç → önce **P0** (tasarım sistemi + iskelet) → sonra her ekranı
aynı projede sırayla üret ("Using the same design system…" ile başlarlar, böylece tutarlı kalır).
Beğendiğin ekranın HTML/Tailwind kodunu `docs/stitch/<dosya>.html` olarak kaydet ve Claude Code'a
"docs/stitch/X.html tasarımını uygula, props ve davranışı değiştirme" de (bkz. `docs/STITCH.md`).
Her prompt'un altında hangi bileşenlere uygulanacağı yazıyor.

---

## P0 — Tasarım sistemi ve uygulama iskeleti (ilk prompt)
```
Design the design system and app shell for "Birlikte", a peer-learning web app for Turkish middle and high schools (grades 5–12). ALL UI text in Turkish. Desktop 1440px plus a 390px mobile version of every layout.

Feel: calm, trustworthy, modern — Linear/Notion clarity with a warm education touch. No mascots, no clutter.
Colors: primary #2B4C9B (deep blue), accent #F2A33A (amber, sparingly for highlights), success #2E9E6B, warning #E8A317, danger #D64545. Background #F6F7FB, surface #FFFFFF, border #E4E7EE, text #1B2233, muted text #667085. Every color needs a soft tint version (10–15% opacity) for pill badges and selected states.
Type: Inter. Page title 28/semibold, section 18/semibold, body 14–15. Tabular numbers for scores, timers and counts.
Shape: cards 12px radius, buttons/inputs 8px, 1px borders + very soft shadows, 8px grid. Lucide-style outline icons.

Show a component sheet: buttons (primary, secondary, ghost, danger; sizes sm/md/lg; loading state), text input, textarea, select, checkbox, radio, range slider with value label, tabs (underline style), segmented control, pill badges (neutral, primary, success, warning, danger, accent), progress bar, stepper (numbered pills with "done" check), table with hover rows, empty state card (icon + one line + action button), error card with "Tekrar dene", skeleton loaders, toast (success/error), modal dialog, avatar with initials (colored by name).

Teacher shell (desktop): fixed 240px left sidebar — logo "Birlikte", nav with icons: Ana Sayfa, Sınıflarım, Değerlendirmeler (count badge "1"), Puan Tablosu; bottom: user card "Ayşe Yılmaz · Fen Bilimleri Öğretmeni" with "Çıkış". Top bar: breadcrumb (e.g. "Sınıflarım / 7-A Fen Bilimleri / Kuvvet ve Enerji"). Teacher shell (mobile): top bar with logo + hamburger opening the same nav as a drawer.
Student shell: simple top bar — logo, "Sınıflarım", "Sınıfa Katıl", avatar menu with name "Zeynep Demir" and "Çıkış". On mobile it must stay ONE row (logo left, avatar menu right, links inside the menu) — the current version wraps into three lines.
```
→ `src/components/ui/*`, `src/components/features/layout/AppShell.tsx`, `src/app/globals.css` token'ları

## P1 — Giriş / Kayıt
```
Using the same design system, create the "Giriş Yap" and "Kayıt Ol" screens (desktop + mobile). Split layout on desktop: left 55% a calm illustration-free brand panel in primary blue with the tagline "Birlikte öğren, birlikte geliş" and three short value bullets (Dengeli gruplar · Kavram yanılgılarını yakala · Öğretmen onaylı puanlar); right a centered form card. Login: E-posta, Şifre (show/hide eye icon), primary "Giriş Yap", link "Hesabın yok mu? Kayıt Ol", and a subtle demo hint chip "Demo: ogretmen@demo.birlikte / Demo1234!". Sign up: Ad Soyad, E-posta, Şifre (with "en az 8 karakter" helper), role chooser as two large selectable cards "Öğretmenim" / "Öğrenciyim" with icons instead of a dropdown, primary "Kayıt Ol". Show inline error state "E-posta veya şifre hatalı." On mobile the brand panel becomes a short header.
```
→ `features/auth/AuthCard.tsx`, `src/app/(auth)/AuthForms.tsx`

## P2 — Öğretmen ana sayfa
```
Using the same design system and teacher shell, create the teacher home "Ana Sayfa". Greeting "Merhaba, Ayşe Hanım" with a one-line status: "1 değerlendirme onay bekliyor · 1 test yayında". Row of 4 KPI cards: "Öğrenci 12", "Konu 1", "Onay bekleyen 1", "Yayındaki test 1". Main area 2/3 + 1/3. Left: "Sınıflarım" cards — "7-A Fen Bilimleri · 2026-2027 Güz · 12 öğrenci", active topic "Kuvvet ve Enerji" with a 4-step mini progress (Sorular ✓ → Sıralama Testi ✓ → Gruplar ✓ → Oturumlar) and "Sınıfa Git"; plus a dashed "+ Yeni Sınıf" card. Right: "Onay bekleyen değerlendirmeler" list (item: "Grup 1 oturumu · Kuvvet ve Enerji", AI badge, "İncele" button) and "Aktif / yayınlanmış testler" (item: "Kuvvet ve Enerji — Son Test", status pill "Yayında" or "Canlı" with pulsing dot, buttons "Başlat"/"Canlı İzle"). The current screen is mostly empty white space — fill it with useful, compact information, not decoration.
```
→ `src/app/teacher/page.tsx`, `features/dashboard/Dashboard.tsx`, `features/classes/ClassCard.tsx`

## P3 — Sınıflarım + Sınıf oluştur
```
Using the same design system, create "Sınıflarım": a grid of class cards (title "7-A Fen Bilimleri", term "2026-2027 Güz", student count with avatar stack, number of topics, primary link "Sınıfa Git") and an empty state ("Henüz sınıf yok" + "+ Yeni Sınıf"). Then the "Sınıf Oluştur" form as a focused centered card: Ders adı (placeholder "Fen Bilimleri"), Sınıf seviyesi as a segmented control 5–12, Şube (A, B, C… chips), Dönem ("2026-2027 Güz"), primary "Oluştur". Add a live preview line under the form: "7-A Fen Bilimleri · 2026-2027 Güz".
```
→ `src/app/teacher/classes/page.tsx`, `features/classes/ClassForm.tsx`

## P4 — Sınıf detayı (Öğrenciler / Konular)
```
Using the same design system, create the class page "7-A Fen Bilimleri" with tabs "Öğrenciler (12)", "Konular (1)", "Puan Tablosu".
Öğrenciler tab: a prominent join card — big monospace code "FEN7A2", the invite link "…/join?code=FEN7A2", icon buttons "Kodu kopyala" and "Bağlantıyı kopyala", and a "QR göster" option for projecting in class. Below, a compact student table: avatar + name, joined date, and an overflow "⋯" menu containing "Sınıftan çıkar" (currently a wrapped text button on every row — too noisy). 12 rows: Ahmet Kara, Ahmet Kaya, Ayşe Arslan, Can Yıldız, Defne Öztürk, Ece Koç, Elif Şahin, Emir Aydın, Mehmet Çelik, Selin Özdemir, Yusuf Doğan, Zeynep Demir.
Konular tab: topic cards ("Kuvvet ve Enerji", difficulty pill "Orta", first key concepts as small chips, step progress) and a "Yeni Konu" side panel form: Konu başlığı, Konu zorluğu (segmented Kolay/Orta/Zor), Ana kavramlar as a tag input with removable chips, Materyal özeti textarea, Materyal bağlantıları rows (Başlık + URL + remove), "+ Bağlantı ekle", primary "Oluştur".
```
→ `teacher/classes/[classId]/*`, `features/classes/{JoinCodeBox,MemberList,TopicForm}.tsx`

## P5 — Konu çalışma alanı: Sorular (soru bankası)
```
Using the same design system, create the topic workspace "Kuvvet ve Enerji" (subtitle "7-A Fen Bilimleri", difficulty pill "Orta") with a 4-step stepper: 1 Sorular, 2 Sıralama Testi, 3 Gruplar, 4 Oturumlar (completed steps show a green check).
Sorular step: header counters as three progress chips "Kolay 13/10", "Orta 14/10", "Zor 13/10" (green when ≥10). Filter tabs Tümü/Kolay/Orta/Zor plus a search field. The question list must be COMPACT (the current page is 10,000px tall): one row per question — number, question text (1 line, truncated), difficulty pill, correct answer letter in a green circle, and row actions (edit, delete) on hover; clicking a row expands it to show the five options A–E with the correct one highlighted green. Right side: sticky "Yeni Soru" editor card — Soru metni textarea, five option inputs each with a radio to mark the correct one (letters A–E as circles), difficulty segmented control, primary "Kaydet". Example question: "Kütlenin birimi aşağıdakilerden hangisidir?" A) Newton B) Kilogram ✓ C) Joule D) Metre E) Saniye.
```
→ `teacher/topics/[topicId]/TopicClient.tsx (QuestionsClient)`, `features/topics/TopicStepper.tsx`, `features/questions/*`

## P6 — Konu: Testler (sıralama testi oluşturma + test kartları)
```
Using the same design system, create step 2 "Sıralama Testi" of the topic workspace. Top: test cards — "Kuvvet ve Enerji — Sıralama Testi · 30 soru · 40 dk" with status pill "Kapandı" and button "Sonuçlar"; "Kuvvet ve Enerji — Son Test · 10 soru · 15 dk" with pill "Yayında" and buttons "Başlat" (primary) and "Canlı İzle". Live tests show a red pulsing "Canlı" pill, remaining time and "Testi Kapat".
Below, the builder card "Sıralama Testi Oluştur": button "Tüm soruları otomatik seç: 10/10/10", three composition meters (Kolay, Orta, Zor each needing exactly 10) that turn green at 10/10 and show errors like "Kolay: 8/10 (2 eksik)" / "Zor: 12/10 (2 fazla)", a selectable question list with checkboxes grouped by difficulty, fields "Test adı" and "Süre (dakika)" (default 40), buttons "Yayınla" (disabled until valid) and "Taslak Kaydet". Footer note: "Not: Tarayıcı bir sekmeyi tamamen kilitleyemez. Sistem ihlalleri tespit eder ve caydırır."
```
→ `features/assessments/{PlacementBuilder,AssessmentCard}.tsx`

## P7 — Canlı sınav izleme
```
Using the same design system and teacher shell, create "Canlı Sınav İzleme" for "Kuvvet ve Enerji — Son Test". Header card: test name, status "Canlı · Canlı bağlantı" with a green live dot, a very large countdown "13:19" (tabular, turns red under 5 minutes), summary counters "Çözüyor 3 · Teslim Etti 4 · Başlamadı 5 · İhlal 1", and a danger button "Testi Kapat". Grid of 12 student tiles (4 columns): name, status pill (Başlamadı grey, Çözüyor blue, Teslim Etti green), progress bar with "4/10", and a red badge "1 ihlal"; a tile flashes red briefly when a new violation arrives. Right panel (320px): "İhlal akışı" live feed — "Zeynep Demir · Sekmeden ayrıldı · Soru 5 · 4 sn önce". Add a filter/sort control (Ada göre / İhlale göre / İlerlemeye göre). Keep the note "Tarayıcı bir sekmeyi tamamen kilitleyemez…" small at the bottom.
```
→ `teacher/assessments/[id]/monitor/MonitorContainer.tsx`, `features/monitor/Monitor.tsx`

## P8 — Sonuçlar ve dilimler
```
Using the same design system, create "Kuvvet ve Enerji — Sıralama Testi — Sonuçlar". Top: 4 stat cards (Ortalama 22, Medyan 18, En yüksek 45, En düşük 7 — out of 60 weighted points) plus a small score distribution histogram colored by tier. Tier summary chips: "Üst 4 · Orta 4 · Alt 4". Ranked table: Sıra, Öğrenci (avatar + name), Doğru (24/30), Ağırlıklı puan (45), %, a compact stacked mini-bar per difficulty instead of the current hard-to-read "9-1-0 / 9-1-0 / 6-3-1" text (green correct, red wrong, grey blank, with tooltip), Dilim pill (Üst green / Orta amber / Alt red), İhlal (red badge if >0). Example rows: Selin Özdemir 24/45/75.0 Üst; Elif Şahin 9/13/21.7 Alt with 2 violations; Ahmet Kaya 6/7/11.7 Alt. Section "Teste girmedi" with name chips. Primary CTA top-right "Grupları Oluştur →". Reminder banner: "Bu sonuçlar öğrencilere gösterilmez."
```
→ `features/results/Results.tsx`

## P9 — Grup önizleme
```
Using the same design system, create "Grup Önizleme — Kuvvet ve Enerji". Control bar: "Grup büyüklüğü" segmented control 2/3/4/5 with the recommended value marked by an amber star and the rationale "12 öğrenci, orta zorluk → 3 kişilik 4 grup önerildi."; a balance meter (horizontal gauge from "Çok dengeli" to "Dengesiz") with "Gruplar arası ortalama farkı: 6,0 puan"; buttons "Yeniden Karıştır" (with shuffle icon) and primary "Onayla ve Yayınla". Legend: green Üst, amber Orta, red Alt dots (teacher-only). Group cards in a grid: "Grup 1 · Ort. 19,7" — Ece Koç (green), Zeynep Demir (amber), Ahmet Kara (red); "Grup 2 · Ort. 25,7" — Selin Özdemir, Ayşe Arslan, Elif Şahin; "Grup 3 · Ort. 22,7" — Can Yıldız, Defne Öztürk, Ahmet Kaya; "Grup 4 · Ort. 20,0" — Mehmet Çelik, Yusuf Doğan, Emir Aydın. Each card shows a tiny bar of its average vs class average. Warning banner style for messages like "Grup 3: alt dilimden öğrenci yok."
```
→ `teacher/topics/[topicId]/grouping/GroupingContainer.tsx`, `features/grouping/Grouping.tsx`

## P10 — Konu: Gruplar ve Oturumlar sekmeleri
```
Using the same design system, create topic steps 3 and 4. "Gruplar": header "Yayınlanmış gruplar" with "Gruplama ekranına git"; group cards with member avatars + names and a button "Oturum Oluştur" (or the existing session's status pill + "Oturuma git"). "Oturumlar": list of session rows — "Grup 1 oturumu · Grup 1" with status pill (Taslak, Yüklendi, Transkript ediliyor, Değerlendiriliyor, Değerlendirildi, Onaylandı, Hata), member avatars, date, and action "İncele". Empty states: "Henüz yayınlanmış gruplama yok", "Henüz oturum yok".
```
→ `teacher/topics/[topicId]/TopicTabs.tsx`

## P11 — Oturum: Yükle → Eşleştir → İşle
```
Using the same design system, create "Grup 2 oturumu" (subtitle "Kuvvet ve Enerji") with a 3-step stepper "1 Yükle · 2 Eşleştir · 3 İşle", showing all three states.
Yükle: large drag-and-drop zone "Ses dosyalarını buraya sürükleyin veya seçmek için tıklayın" (m4a, mp3, wav, webm, ogg · en fazla 25 MB), per-file rows with progress and status (Yükleniyor / Tamam / Hata "Dosya çok büyük…"), an info card with a numbered mini-guide for Zoom ("Ayarlar > Kayıt > 'Record a separate audio file for each participant'"), and a secondary button "Demo kayıtlarını kullan (mock)".
Eşleştir: table — Dosya ("audioCanYıldız100011659.m4a"), matched student dropdown with avatar (Can Yıldız) and a confidence pill "%100 güven" (green ≥80, amber 50–79, grey unmatched "— Öğrenci seçin —"), a "Yoksay" toggle (e.g. teacher's own audio), conflict warning row "Çakışma: aynı öğrenciye birden fazla dosya eşleşti.", collapsible "Gelişmiş ayarlar" with a per-file time offset (sn). Primary "Eşleştirmeyi Onayla ve İşle".
İşle: overall progress bar, per-file rows "Ayşe Arslan — audioAyşeArslan1000.m4a" with status Bekliyor / Transkript ediliyor (spinner) / Tamam / Hata + "Tekrar dene", then a final stage "Değerlendiriliyor…" → "Hazır" and primary "Değerlendirmeye Git →".
```
→ `teacher/sessions/[sessionId]/SessionContainer.tsx`, `features/sessions/Sessions.tsx`

## P12 — YZ değerlendirme inceleme (ana demo ekranı)
```
Using the same design system, create "YZ Değerlendirme İnceleme — Grup 1 oturumu". Top bar: amber pill "YZ önerisi — öğretmen onayı gerekir", buttons "Yeniden Değerlendir" and primary "Tümünü Onayla", plus an approval progress "1/4 onaylandı".
Group insights strip (3 columns): "Ortak yanılgılar" (• Hareketin sürmesi için sürekli kuvvet gerektiği düşüncesi • Kütle ile ağırlığın aynı şey olduğu düşüncesi), "Hiç değinilmeyen kavramlar" (chip "enerji dönüşümü"), "Tartışma kalitesi" (short note).
Left 58%: "Birleşik transkript" — full-height scrollable, each line "[03:25] Emir Aydın: Kütle aslında cismin ağırlığıdır, ikisi aynı şey." with a fixed color per speaker (avatar dot), speaker filter chips at the top, and lines that contain a misconception highlighted with a red left border and a small "Yanılgı" tag; clicking a timestamp in the right panel scrolls and pulses the line. (The current transcript box is cut off at ~400px — make it fill the viewport height.)
Right 42%: student tabs with avatar + mini score (Ayşe Arslan 88, Emir Aydın 53, Mehmet Çelik 61, Zeynep Demir 64). Panel: big "Toplam puan 53" with a ring chart, "Konuşma: 66 sn · Pay: %21" bar, four rubric sliders (Kavram Doğruluğu 4/10, Kapsam 5/10, Açıklık 7/10, Katılım 7/10) with weights shown (40/25/15/20), "Gerekçe" text; "Kavram Yanılgıları" cards — severity pill (Yüksek/Orta/Düşük), clickable timestamp "03:25", the exact quote in italics with a red rule, "Açıklama", "Doğrusu" in green, warning chip "Alıntı transkriptte birebir bulunamadı" when unverified, edit/delete icons; "+ Yanılgı ekle"; "Eksik Kavramlar" chips with notes and "+ ekle"; "Güçlü Yönler"; "Özet" editable; sticky footer with "Değişiklikleri Kaydet" and primary "Onayla" (approved state shows green "Onaylandı" + "Onayı Kaldır"). Also show the "Değerlendirilemedi — Değerlendirme için yeterli konuşma yok." card variant.
```
→ `teacher/sessions/[sessionId]/evaluation/EvaluationContainer.tsx`, `features/evaluation/*`

## P13 — Değerlendirmeler (onay kuyruğu)
```
Using the same design system, create "Değerlendirmeler": tabs "Onay bekleyen (1)", "Onaylanan", "Hata". Rows: session name "Grup 1 oturumu", topic "Kuvvet ve Enerji", class "7-A", member avatars, number of misconceptions found (red count), time ago, button "İncele". Empty state "Onay bekleyen değerlendirme yok."
```
→ `src/app/teacher/evaluations/page.tsx`, `features/dashboard/Dashboard.tsx (PendingEvaluationsList)`

## P14 — Puan tablosu (öğretmen + öğrenci)
```
Using the same design system, create "Puan Tablosu — 7-A Fen Bilimleri" in two variants. Top: podium of the top 3 (2nd–1st–3rd layout, avatar, name, total points, amber crown on #1). Below: ranked table — Sıra, avatar + Öğrenci, Toplam puan, Oturum sayısı. Student variant: the current user's row is highlighted and pinned at the bottom if off-screen ("(sen)"). Friendly empty state (current one is a bare sentence): illustration-free icon + "Henüz onaylanmış puan yok" + explanation "Öğretmenin grup oturumlarını onayladığında puanlar burada görünür." Mobile version as cards.
```
→ `features/leaderboard/LeaderboardTable.tsx`

## P15 — Öğrenci ana sayfa (mobil öncelikli)
```
Using the same design system with the student top bar, create the student home for "Zeynep Demir", mobile-first (390px) and desktop. Sections per class "7-A Fen Bilimleri · 2026-2027 Güz": (1) a prominent "Aktif Test" card — "Kuvvet ve Enerji — Son Test", status "Yayında — öğretmenin başlatması bekleniyor" or red "Canlı", big full-width button "Teste Git"; (2) "Grubum" card — "Grup 3 · Kuvvet ve Enerji", teammates as avatar chips (Ahmet Kara, Ece Koç, Selin Özdemir), "Materyaller" as tappable link cards with icons (PhET — Kuvvet ve Hareket: Temeller; PhET — Kaykay Parkında Enerji); (3) a small "Puan Tablosu" entry with the student's rank. Never show any test score or tier. Friendly for 12–17 year olds without being childish.
```
→ `src/app/student/(main)/page.tsx`, `features/student/StudentCards.tsx`

## P16 — Sınıfa katıl (mobil)
```
Using the same design system, create "Sınıfa Katıl" for mobile and desktop: a 6-box segmented code input (auto-uppercase, monospace, auto-advance, paste support) prefilled from the invite link, helper "Öğretmeninin verdiği 6 haneli kodu gir", primary "Katıl", error state "Bu koda ait sınıf bulunamadı." and success state "7-A Fen Bilimleri sınıfına katıldın" with a "Sınıflarıma git" button.
```
→ `src/app/join/JoinClient.tsx`

## P17 — Öğrenci sınav akışı (mobil + masaüstü, layout'suz)
```
Using the same design system but WITHOUT any navigation, create the full-screen exam flow for "Kuvvet ve Enerji — Son Test" (10 soru · 15 dk), mobile 390px first, then desktop. States:
1) Bekleme: calm centered card, title, animated waiting indicator, "Öğretmenin testi başlatması bekleniyor…", short rules list (tam ekran açılacak, sekme değiştirme öğretmene bildirilir, cevaplar otomatik kaydedilir).
2) Başla: "10 soru · 15 dk", rules, big button "Teste Başla".
3) Soru: sticky top bar with "1/10", a thin progress bar, autosave indicator ("Kaydedildi ✓" / "Kaydedilemedi, tekrar deneniyor…") and countdown "14:57" (red under 5 min); large question text "Kütlesi 1 kg olan bir cismin Dünya'daki ağırlığı yaklaşık ne kadardır?"; five large tappable option cards with letter circles A–E (selected = blue border + filled letter); sticky bottom bar on mobile with "← Önceki", "Sonraki →"; a question navigator 1–10 (answered filled, current ringed) that opens as a bottom sheet on mobile; "Testi Bitir" placed so it can't be tapped by accident.
4) Bitirme onayı modal: "9 soru boş, yine de bitirmek istiyor musun?" with "Vazgeç" / danger "Testi Bitir", and a list of blank question numbers to jump back to.
5) İhlal katmanı: fully opaque dark overlay (no question text visible), warning icon, "Test ekranından ayrıldın.", "Bu durum öğretmenine bildirildi. Devam etmek için tam ekrana dön.", button "Tam Ekrana Dön".
6) Teslim edildi: success illustration-free icon, "Testin teslim edildi. Teşekkürler!" and "Ana sayfaya dön" — NO score. Variant: "Süre doldu. Testin otomatik olarak teslim edildi."
```
→ `student/(exam)/assessments/[id]/ExamContainer.tsx`, `features/exam/*`

---

### Ekranlarda gözlenen ve tasarımla çözülecek sorunlar (özet)
- Öğrenci üst menüsü mobilde 3 satıra kırılıyor (P0).
- Soru bankası sayfası çok uzun (≈10.000 px) → kompakt, açılır satırlar (P5).
- Öğrenci listesinde her satırda kırılan "Sınıftan çıkar" metni → "⋯" menüsü (P4).
- Sonuç tablosundaki "9-1-0 / 9-1-0 / 6-3-1" okunması zor → mini çubuk grafik (P8).
- Transkript kutusu ~400 px'te kesiliyor → ekran yüksekliğini doldurmalı (P12).
- Ana sayfa ve puan tablosu boş durumları çok çıplak (P2, P14).
- Sınav ekranı mobilde Önceki/Sonraki ve "Testi Bitir" ekranın altında kayboluyor → yapışkan alt bar (P17).
