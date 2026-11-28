# Stitch Entegrasyon Rehberi

Arayüzler Google Stitch'te tasarlanıp HTML/Tailwind olarak export edilecek ve bu projeye taşınacak
(SPEC §13). Bu dosya: (1) Stitch'e verilecek prompt'lar, (2) entegrasyon prosedürü, (3) ekran ↔ bileşen
eşleme tablosu.

## 1. Stitch prompt'ları (SPEC §13.1 — birebir kopya)

**Ana prompt (Web, ilk prompt):**
```
Design a modern, polished web application called "Birlikte" — a peer-learning platform for middle and high school classrooms in Turkey. ALL UI text must be in Turkish. Desktop-first, 1440px wide.

PRODUCT CONTEXT
Teachers create classes, give a 30-question placement test, and the system splits students into balanced small groups (2–5 students). Groups meet on Zoom, study a topic using teacher-assigned materials and give a short presentation. The session audio is transcribed, and an AI evaluates each student: scores, misconceptions with exact quotes, missing concepts. The teacher reviews and approves the AI results. Students earn points on a class leaderboard.

VISUAL DIRECTION
- Feel: calm, trustworthy and modern, like Linear or Notion meets a friendly education product. Not childish, no cartoon mascots, no clutter.
- Colors: primary deep blue #2B4C9B, accent warm amber #F2A33A (sparingly, for highlights and CTAs), success #2E9E6B, warning #E8A317, danger #D64545. Neutrals: background #F6F7FB, surfaces #FFFFFF, borders #E4E7EE, primary text #1B2233, secondary text #667085.
- Typography: Inter. Clear hierarchy: page title 28px semibold, section title 18px semibold, body 14–15px. Use tabular numbers for scores and timers.
- Shape: 12px radius on cards, 8px on buttons and inputs, subtle 1px borders plus very soft shadows. Generous whitespace, 8px spacing grid.
- Icons: consistent outline icon set (Lucide style).
- Data viz: small, clean charts (sparklines, progress rings, bar charts) in the palette above.
- Every list or table has hover states; status uses soft colored pill badges.

LAYOUT
- Fixed left sidebar (240px): logo "Birlikte" at top, then nav items with icons: Ana Sayfa, Sınıflarım, Değerlendirmeler (with a small count badge "5"), Puan Tablosu. At the bottom: Ayarlar and the teacher's avatar with name "Ayşe Yılmaz", role "Fen Bilimleri Öğretmeni".
- Top bar: breadcrumb, a global search field ("Öğrenci, sınıf veya konu ara..."), notification bell with a dot, and the primary button "+ Yeni Oluştur".

FIRST SCREEN: Teacher dashboard (Ana Sayfa)
1. Greeting row: "Günaydın, Ayşe Hanım" with a short subtitle "Bugün 2 oturum ve 5 bekleyen değerlendirme var."
2. Four KPI cards in a row: "Aktif Öğrenci 124", "Bu Hafta Tamamlanan Oturum 18", "Ortalama Öğrenme Kazanımı %+23" (with a small upward sparkline), "Onay Bekleyen YZ Değerlendirmesi 5".
3. Main area, two columns (2/3 + 1/3):
   - Left: "Sınıflarım" grid of class cards (7-A Fen Bilimleri, 8-B Fen Bilimleri, 10-C Fizik), each with student count, current topic ("Kuvvet ve Enerji"), a progress bar for the topic cycle (Sıralama Testi → Gruplar → Oturumlar → Son Test) and a "Sınıfa Git" link.
   - Below: "Ortak Kavram Yanılgıları" card listing the top 3 misconceptions found across groups this week, each with how many students it affects (e.g. "Kütle ile ağırlığın karıştırılması — 9 öğrenci") and a "Derste Ele Al" action.
   - Right: "Onay Bekleyenler" list of AI evaluations (group name, topic, time ago, "İncele" button), then "Yaklaşan Oturumlar" timeline with group names, times and deadlines in soft pill badges.
4. Use realistic Turkish student and class names throughout. No lorem ipsum.

Make it feel like a premium SaaS product that a teacher would enjoy opening every morning.
```

**Canlı sınav izleme:**
```
Using the exact same design system and sidebar, create the "Canlı Sınav İzleme" screen: test name, big countdown timer, Testi Kapat button, a grid of 30 student tiles with progress (answered/30), status pills (Başlamadı, Çözüyor, Teslim Etti) and a red badge for tab-switch violations, plus a right panel with a live violation feed with timestamps.
```

**Grup önizleme:**
```
Using the same design system, create the "Grup Önizleme" screen: group size selector (2–5) with the recommended value marked and a one-line rationale, "Yeniden Karıştır" button, a balance meter showing the difference between group averages, and 7 group cards with 4 students each; each student has a small tier dot (Üst, Orta, Alt) visible only to the teacher. Bottom-right: "Onayla ve Öğrencilere Gönder".
```

**YZ değerlendirme inceleme:**
```
Using the same design system, create the "YZ Değerlendirme İnceleme" screen: left 60% is the session transcript with colored speaker labels and timestamps, with highlighted sentences linked to findings; right 40% has tabs per student showing a large total score, rubric scores (Kavram Doğruluğu, Kapsam, Açıklık, Katılım) as editable sliders, speaking time and share, a "Kavram Yanılgıları" list with quote + clickable timestamp + explanation + correct concept + severity pill, an "Eksik Kavramlar" list, "Güçlü Yönler", and buttons "Düzenle" and "Onayla". A subtle banner says "YZ önerisi — öğretmen onayı gerekir". Top: group-level insights and "Tümünü Onayla".
```

**Oturum: ses yükleme ve eşleştirme:**
```
Using the same design system, create the "Oturum — Ses Kayıtları" screen with a 3-step stepper (Yükle, Eşleştir, İşle). Step 1: large drag-and-drop zone for multiple audio files with per-file upload progress and a help box about enabling Zoom's separate audio per participant. Step 2: table of files with auto-matched student (dropdown + confidence %), "Yoksay" toggle and conflict warnings. Step 3: per-file processing status (Bekliyor, Transkript ediliyor, Tamam, Hata + Tekrar dene) and an overall progress bar ending in "Değerlendiriliyor…".
```

**Öğrenci sınav ekranı (web):**
```
Using the same design system but without the sidebar, create a distraction-free full-screen exam page for a student: top bar with "12/30" and a countdown timer; a large question card with 5 options (A–E) as big selectable cards; Önceki / Sonraki buttons; a compact question navigator row (1–30, answered ones filled); "Testi Bitir" button. Also show a second state: a full-screen warning overlay "Test ekranından ayrıldın. Bu durum öğretmenine bildirildi." with a "Tam Ekrana Dön" button.
```

**Öğrenci ana sayfa:**
```
Using the same design system with a simple top navigation instead of a sidebar, create the student home page: class cards; a prominent "Aktif Test" card with "Teste Git"; a "Grubum" card showing group name, teammates' names with avatars, topic and material links; and a link to "Puan Tablosu". Friendly, clean, suitable for 12–17 year olds without being childish.
```

**Puan tablosu:**
```
Using the same design system, create the "Puan Tablosu" screen: top 3 highlighted podium-style cards, then a ranked table (rank, avatar, name, total points, number of sessions), with the current user's row highlighted.
```

## 2. Entegrasyon prosedürü

1. **Stitch'ten kodu al:** Stitch'te ekranı tasarla, "Export → HTML/Tailwind" ile kodu kopyala.
2. **Repoya koy:** `docs/stitch/<ekran-adı>.html` olarak kaydet (ör. `docs/stitch/evaluation-review.html`).
   Telefondan: GitHub web arayüzünde "Add file → Create new file" ile yapıştırıp commit edebilirsin.
3. **Claude Code'a ver:** Şunu söyle:
   > `docs/stitch/X.html` tasarımını `src/components/features/...` bileşenine uygula, props ve davranışı değiştirme.
4. **Token'lara çevir:** Stitch'in ürettiği ham renkleri (`#2B4C9B`, `bg-blue-800` vb.) `src/app/globals.css`
   içindeki `@theme` token'larına çevir: `bg-primary`, `text-muted`, `border-border`, `bg-surface`,
   `bg-background`, `text-text`, `bg-accent`, `text-success|warning|danger`, `rounded-card` (12px),
   `rounded-control` (8px). Yeni bir renk gerekiyorsa önce `@theme`'e ekle.
5. **Metinleri taşı:** Hard-coded Türkçe metinleri `src/lib/i18n/tr.ts` içine taşı; bileşen `t.*` kullansın.
   Stitch'in örnek isimleri (Ayşe Yılmaz, 7-A ...) props'tan gelen gerçek veriyle değiştirilmeli.
6. **Erişilebilirlik kontrolü:** her input'un `label`'ı, ikon butonların `aria-label`'ı, kontrast (WCAG AA),
   klavye ile gezinme (Tab sırası, Enter/Space, Escape ile modal kapama), `role="dialog"`, `aria-live`.
7. **Kontrol et:** `npm run typecheck && npm run lint && npm run test && npm run build`.

**Kural:** Stitch entegrasyonu sırasında sadece `src/components/ui/**` ve `src/components/features/**`
dosyalarının JSX/Tailwind'i değişir. Sayfalar (`src/app/**`), hook'lar (`src/hooks/**`) ve
`src/lib/**` değişmez. Önce `components/ui` temel bileşenleri (Button, Card, Badge, Input...) güncelle;
çoğu ekran otomatik olarak yeni görünüme geçer.

## 3. Ekran ↔ bileşen eşleme tablosu

| Ekran (route) | Stitch prompt'u | Container (veri/state) | Sunum bileşenleri (`src/components/...`) |
|---|---|---|---|
| Tüm sayfalar | Ana prompt | — | `ui/*` (Button, Card, Badge, Input/Textarea/Select, Tabs, Modal, ProgressBar, Slider, Table, EmptyState/ErrorState, Skeleton, Toast) |
| Öğretmen layout | Ana prompt (sidebar) | `src/app/teacher/layout.tsx` | `features/layout/AppShell.tsx` → `TeacherShell`, `PageHeader` |
| Öğrenci layout | Öğrenci ana sayfa | `src/app/student/(main)/layout.tsx` | `features/layout/AppShell.tsx` → `StudentShell` |
| `/login`, `/signup`, `/join`, `/setup` | — | `src/app/(auth)/AuthForms.tsx`, `src/app/join/JoinClient.tsx` | `features/auth/AuthCard.tsx` |
| `/teacher` | Ana prompt (dashboard) | `src/app/teacher/page.tsx` | `features/classes/ClassCard.tsx`, `features/dashboard/Dashboard.tsx` (`PendingEvaluationsList`, `ActiveAssessmentsList`) |
| `/teacher/classes`, `/teacher/classes/new` | — | `src/app/teacher/classes/**` (`NewClassClient`) | `features/classes/ClassCard.tsx`, `features/classes/ClassForm.tsx` |
| `/teacher/classes/[classId]` | — | `ClassDetailClient.tsx` (`ClassMembersClient`, `NewTopicClient`) | `features/classes/JoinCodeBox.tsx`, `MemberList.tsx`, `TopicForm.tsx` |
| `/teacher/topics/[topicId]` | — | `TopicClient.tsx` (`QuestionsClient`, `AssessmentsClient`, `CreateSessionButton`), `TopicTabs.tsx` | `features/topics/TopicStepper.tsx`, `features/questions/{QuestionCounters,QuestionList,QuestionForm}.tsx`, `features/assessments/{PlacementBuilder,AssessmentCard}.tsx` |
| `/teacher/assessments/[id]/monitor` | Canlı sınav izleme | `MonitorContainer.tsx` (Realtime + `usePolling`) | `features/monitor/Monitor.tsx` (`MonitorHeader`, `StudentTileGrid`, `StudentTile`) |
| `/teacher/assessments/[id]/results` | — | `results/page.tsx` | `features/results/Results.tsx` (`ResultsTable`, `ResultsSummary`, `DidNotTakeList`) |
| `/teacher/topics/[topicId]/grouping` | Grup önizleme | `GroupingContainer.tsx` | `features/grouping/Grouping.tsx` (`GroupSizeSelector`, `BalanceMeter`, `GroupCard`, `TierLegend`, `GroupingActions`) |
| `/teacher/sessions/[sessionId]` | Oturum: ses yükleme ve eşleştirme | `SessionContainer.tsx` | `features/sessions/Sessions.tsx` (`SessionStepper`, `UploadDropzone`, `MatchTable`, `ProcessList`) |
| `/teacher/sessions/[sessionId]/evaluation` | YZ değerlendirme inceleme | `EvaluationContainer.tsx` | `features/evaluation/Evaluation.tsx` (`TranscriptView`, `GroupInsights`, `RubricEditor`, `MisconceptionCard`), `features/evaluation/StudentEvaluationPanel.tsx` |
| `/teacher/classes/[classId]/leaderboard`, `/teacher/leaderboards` | Puan tablosu | sayfa (server) | `features/leaderboard/LeaderboardTable.tsx` |
| `/student` | Öğrenci ana sayfa | `src/app/student/(main)/page.tsx` | `features/student/StudentCards.tsx` (`ActiveTestCard`, `MyGroupCard`) |
| `/student/assessments/[id]` | Öğrenci sınav ekranı | `ExamContainer.tsx` (`useExamLockdown`, `useServerClock`, `useCountdown`, `useAutosave`, `usePolling`) | `features/exam/{ExamScreens,ExamTopBar,ExamQuestionView,QuestionNavigator,ViolationOverlay}.tsx` |
| `/student/classes/[classId]/leaderboard` | Puan tablosu | sayfa (server) | `features/leaderboard/LeaderboardTable.tsx` (kendi satırı vurgulu) |

> Tablo, bileşenler eklendikçe güncellenir. Bir bileşen adı değişirse burayı da güncelle.
