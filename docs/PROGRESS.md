# İlerleme Günlüğü

> Her oturumun başında SPEC.md → PROGRESS.md → DECISIONS.md okunur. Sonraki adım = aşağıdaki ilk `[ ]`.

## Durum özeti
- **Son güncelleme:** 2026-11-28
- **Tamamlanan fazlar:** Faz 0–9
- **Sıradaki adım:** Faz 10 — Puan tablosu ve son rötuş

## Faz 0 — İskelet
- [x] Next.js + TS strict + Tailwind + ESLint + Prettier + Vitest kurulumu; `npm run typecheck|lint|test|build|seed` script'leri.
- [x] Klasör yapısı (3.3), `docs/` dosyaları (SPEC, PROGRESS, DECISIONS, STITCH, SETUP), `.env.example`, `env.ts`, `tr.ts`, `brand.ts`.
- [x] Temel UI bileşenleri (13.3) ve tasarım token'ları.

## Faz 1 — Domain mantığı (bağlantısız, tamamen test edilebilir)
- [x] 8.1 kompozisyon doğrulama, 8.2 puanlama, 8.5 dilimleme, 8.6 grup büyüklüğü, 8.7 gruplama, 8.8 dosya adı eşleştirme, 8.9 birleştirme + istatistik + LLM formatı + halüsinasyon filtresi, 8.10 maskeleme, 8.11 toplam puan, 8.12 eşikler, 8.13 alıntı doğrulama, `reduceLockdownEvents`, öğrenci DTO dönüştürücüleri (7.3).
- [x] Her biri için kapsamlı Vitest testleri. (94 test; dosyalar: `src/lib/domain/*.ts`, `src/lib/dto/student.ts`)

## Faz 2 — Veritabanı
- [x] `0001_init.sql`, `0002_rls.sql`, storage bucket + politikaları, `leaderboard_view`.
- [x] Tipler (`src/types/db.ts` — elle veya `supabase gen types` için script hazır).
- [x] `scripts/seed.ts` + 30+10 soru. (Ayrıca `0003_storage_realtime.sql`, `0004_profile_trigger.sql`, `npm run db:verify` ile yerel Postgres doğrulaması.)

## Faz 3 — Provider'lar
- [x] STT: arayüz + openai + faster-whisper (HTTP istemci) + mock; fixtures/stt.
- [x] LLM: arayüz + anthropic (tool use + zod + retry + caching) + mock; fixtures/ai; system prompt.
- [x] `services/stt/` Python servisi (çalıştırılması gerekmez).

## Faz 4 — Auth ve sınıf
- [x] Supabase SSR istemcileri, middleware, login/signup, rol yönlendirme, `requireTeacher/requireStudent`.
- [x] Sınıf oluşturma, katılım kodu, `/join`, öğrenci listesi, konu CRUD.

## Faz 5 — Soru ve test
- [x] Soru CRUD + sayaçlar, sıralama testi oluşturma + doğrulama + yayınlama.

## Faz 6 — Sınav
- [x] Öğrenci sınav sayfası (bekleme → başlat → sorular → teslim), sunucu saati, autosave, lazy finalize, `useExamLockdown`, ihlal API'leri.
- [x] Öğretmen canlı izleme (Realtime + polling fallback), başlat/kapat.
- [x] Sonuç ekranı + dilimler.

## Faz 7 — Gruplama
- [x] Önizleme, yeniden karıştırma, kaydetme, yayınlama; öğrenci "Grubum" kartı.

## Faz 8 — Oturum, yükleme, transkript
- [x] Oturum oluşturma, Storage'a doğrudan yükleme, eşleştirme ekranı, kayıt bazlı transkript orkestrasyonu, birleşik transkript görünümü.

## Faz 9 — YZ değerlendirme ve onay
- [x] Değerlendirme endpoint'i, inceleme ekranı, düzenleme, onay/onay kaldırma, tümünü onayla.

## Faz 10 — Puan tablosu ve son rötuş
- [ ] Leaderboard (öğretmen + öğrenci), boş/hata/yükleniyor durumları, 7.3 sızıntı kontrol listesi, README.
- [ ] `seed:demo-state` ve mock modda uçtan uca demo provası (PROGRESS.md'ye adım adım demo script'i yaz).

## Faz 11 — Zaman kalırsa
- [ ] AI-10 ortak yanılgı raporu (sınıf/konu bazında `group_insights` + misconceptions birleştirme).
- [ ] SEC-04 ihlal detay görünümü.
- [ ] POST-03 son test + kazanım.

## Bilinen sorunlar
- (yok)

## Açık sorular
- (yok)

## Oturum günlüğü
- **2026-11-28:** Faz 0 tamamlandı (Next.js 16.4 iskeleti, token'lar, UI bileşenleri, docs).
- **2026-11-28:** Faz 9 tamamlandı (değerlendirme orkestrasyonu, maskeleme + alıntı doğrulama, inceleme ekranı, düzenleme, onay/onay kaldırma, tümünü onayla, score_entries).
- **2026-11-28:** Faz 7–8 tamamlandı (gruplama önizleme/karıştır/yayınla, Grubum kartı; oturum, signed URL ile doğrudan Storage yükleme, eşleştirme ekranı, kayıt bazlı transkript orkestrasyonu, mock demo kayıtları).
- **2026-11-28:** Faz 6 tamamlandı (başlat/kapat, sunucu saati, autosave, lazy finalize, useExamLockdown + ihlal API'leri, Realtime+polling canlı izleme, sonuçlar + dilimler, öğrenci aktif test kartı).
- **2026-11-28:** Faz 5 tamamlandı (soru CRUD + QB-09 kilidi, sıralama testi oluşturma/doğrulama/yayınlama, konu adım göstergesi).
- **2026-11-28:** Faz 4 tamamlandı (SSR istemcileri, proxy, login/signup, rol yönlendirme, sınıf/konu/katılım).
- **2026-11-28:** Faz 3 tamamlandı (STT/LLM provider'ları, fixture'lar, prompt, mock uçtan uca pipeline testi, faster-whisper servisi).
- **2026-11-28:** Faz 2 tamamlandı (şema, RLS, storage/realtime, profil trigger'ı, tipler, seed + 40 soru).
- **2026-11-28:** Faz 1 tamamlandı (tüm saf domain fonksiyonları + DTO'lar + testler).
