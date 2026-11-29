# Birlikte — Claude Code notları

**Proje:** Ortaokul/lise için akran öğrenme platformu. Öğretmen sıralama testiyle öğrencileri dengeli gruplara ayırır ve her gruba toplantı saati atar; toplantının tek ses kaydı Whisper ile yazıya dökülür ve Claude ile grup olarak değerlendirilir. Toplantıdan 40 dk sonra toplantı sonrası testi açılır. Puan tablosu = onaylı toplantı puanı + test puanı.

**Önce oku:** `docs/SPEC.md` (tek doğruluk kaynağı) → `docs/PROGRESS.md` (sıradaki adım) → `docs/DECISIONS.md`. Arayüz rehberi: `docs/STITCH.md`. Dış hesap kurulumu: `docs/SETUP.md`.

## Komutlar
```bash
npm run dev          # geliştirme sunucusu
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run test         # vitest (src/**/*.test.ts)
npm run build        # next build
npm run check        # typecheck + lint + test
npm run seed         # demo verisi (Supabase service role gerekir)
```
Her anlamlı adımdan sonra typecheck + lint + test (+ build) temiz olmalı, sonra İngilizce commit.

## Kritik kurallar
- Next.js **16**: `middleware` yerine `src/proxy.ts`; `params`/`cookies()` async. Şüphede `node_modules/next/dist/docs/` oku.
- TS strict, `any` yok; dış girdi (body, form, LLM/STT çıktısı) **zod** ile doğrulanır.
- İş mantığı `src/lib/domain/` altında **saf fonksiyon + Vitest testi**; Supabase/Next/ağ bağımlılığı yok.
- STT/LLM/depolama provider arayüzleri arkasında; `MOCK_STT=true`/`MOCK_AI=true` iken `fixtures/` ile uçtan uca çalışır.
- Türkçe UI metinleri sadece `src/lib/i18n/tr.ts`'te. Kod/commit/yorum İngilizce.
- Sunum bileşenleri (`src/components/features/**`) sadece props + callback alır; veri/state container'da (Stitch için).
- **Güvenlik (pazarlık yok):** cevap anahtarı (`correct_index`), sıralama testi puanı/dilimi, transkript ve YZ değerlendirmesi **asla** öğrenciye gitmez. Öğrenciye giden veri `src/lib/dto/student.ts` DTO'larından geçer. Her route önce `requireTeacher()`/`requireStudent()` + sahiplik kontrolü yapar. Service role ve API anahtarları sadece `import 'server-only'` modüllerde; `NEXT_PUBLIC_` ile gizli değer yok. Öğrenci adları LLM'e maskeli gider.
- Dış hesap (Supabase, Vercel, API anahtarı, Zoom) kurmaya çalışma; adımları `docs/SETUP.md`'ye yaz.
- Kararları `docs/DECISIONS.md`'ye, ilerlemeyi `docs/PROGRESS.md`'ye yaz.
