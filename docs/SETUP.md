# Kurulum — Bağlantı Gerektiren İşler (SPEC §17)

Bu adımlar dış hesap gerektirir; Claude Code bunları **yapmaz**. Kod bu bağlantılar hazırmış gibi
yazıldı ama bağlantı olmadan da `npm run typecheck && npm run lint && npm run test && npm run build`
temiz geçer. STT/YZ varsayılan olarak **mock modda** (`MOCK_STT=true`, `MOCK_AI=true`) çalışır.

> Telefondan çalışıyorsan: Supabase ve Vercel panelleri mobil tarayıcıda kullanılabilir.
> SQL dosyalarını GitHub'da açıp "Raw" görünümünden kopyalayarak Supabase SQL Editor'a yapıştırabilirsin.

## 0. Yerel ortam (bilgisayar varsa)

```bash
npm install
cp .env.example .env.local   # değerleri doldur
npm run dev                  # http://localhost:3000
```

## 1. Supabase projesi

1. https://supabase.com → **New project** (bölge: Frankfurt `eu-central-1` önerilir — KVKK/AB yakınlığı).
2. **Project Settings → API** sayfasından şunları al:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY` (**asla** `NEXT_PUBLIC_` ile başlatma, sadece sunucu)
3. Bu değerleri `.env.local` dosyasına ve Vercel env'e ekle (adım 9).

## 2. Migration'lar

**SQL Editor** → New query → sırayla yapıştır ve çalıştır:

1. `supabase/migrations/0001_init.sql` — tablolar, indeksler, `leaderboard_view`
2. `supabase/migrations/0002_rls.sql` — RLS politikaları + yardımcı fonksiyonlar
3. `supabase/migrations/0003_storage_realtime.sql` — `recordings` bucket'ı, storage politikaları, Realtime publication

Alternatif (Supabase CLI): `supabase link --project-ref <ref>` sonra `supabase db push`.

## 3. Auth ayarı

**Authentication → Sign In / Providers → Email**: demo için **"Confirm email" kapalı** olsun
(aksi halde kayıt olan kullanıcı e-posta onayı bekler).

## 4. Storage

`0003_storage_realtime.sql` `recordings` adında **private** bir bucket oluşturur. Oluşmadıysa:
**Storage → New bucket** → ad: `recordings`, **Public: kapalı**. Dosya yolu formatı:
`{class_id}/{session_id}/{dosya-adı}`.

## 5. Realtime

`0003_storage_realtime.sql` `attempts` ve `violations` tablolarını `supabase_realtime` publication'a ekler.
Kontrol: **Database → Publications → supabase_realtime** içinde ikisi de işaretli olmalı.
Realtime çalışmazsa canlı izleme ekranı otomatik olarak 3 saniyelik polling'e düşer.

## 6. Seed (demo verisi)

`.env.local` içinde `NEXT_PUBLIC_SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` dolu olmalı.

```bash
npm run seed              # öğretmen + 12 öğrenci + sınıf FEN7A2 + konu + 40 soru + sıralama testi
npm run seed:demo-state   # (opsiyonel) test tamamlanmış + gruplar yayınlanmış + mock oturum değerlendirilmiş
```

Hesaplar (şifre hepsi için `Demo1234!`):
- Öğretmen: `ogretmen@demo.birlikte` (Ayşe Yılmaz)
- Öğrenciler: `ogrenci1@demo.birlikte` … `ogrenci12@demo.birlikte`

Seed idempotent'tir; tekrar çalıştırmak mevcut kullanıcıları yeniden oluşturmaz.

## 7. Anthropic (Claude)

1. https://console.anthropic.com → API key oluştur, **harcama limiti** koy.
2. `ANTHROPIC_API_KEY=<anahtar>`, `ANTHROPIC_MODEL=<güncel Sonnet model id'si>` (varsayılan `claude-sonnet-5-5`).
3. `MOCK_AI=false`.

## 7b. (Ücretsiz alternatif) Google Gemini

Claude yerine Gemini'nin ücretsiz katmanıyla gerçek YZ değerlendirmesi yapılabilir:

1. https://aistudio.google.com → **Get API key** → anahtar oluştur (kart gerekmez).
2. Env: `MOCK_AI=false`, `AI_PROVIDER=gemini`, `GEMINI_API_KEY=<anahtar>`.
3. `GEMINI_MODEL`: AI Studio'daki güncel ücretsiz model kimliğini yaz (varsayılan `gemini-3.8-flash`; model adları sık değişir, ai.google.dev'de kontrol edin).
4. Not: Ücretsiz katmanda veriler model eğitimi için kullanılabilir. Demo sentetik veri ve maskeli isim kullandığı için sorun yok; gerçek öğrenci verisi için ücretli/sıfır saklama seçeneği gerekir.

## 8. OpenAI (STT — Whisper)

1. https://platform.openai.com → API key.
2. `OPENAI_API_KEY=<anahtar>`, `STT_PROVIDER=openai`, `OPENAI_STT_MODEL=whisper-1`.
3. `MOCK_STT=false`.
4. Dosya başına limit ~25 MB (`MAX_AUDIO_MB=25`). Daha büyük dosyalar anlaşılır bir hatayla reddedilir.

## 9. Vercel

1. https://vercel.com → **Add New → Project** → GitHub reposunu import et (framework: Next.js, otomatik).
2. **Environment Variables**: `.env.example`'daki tüm değişkenleri gir (gizli olanlar dahil — Vercel bunları sunucuda tutar).
3. Deploy.
4. Route handler'larda `maxDuration = 60` ayarlı (transkript ve değerlendirme). Hobby planda 60 sn'ye kadar
   izin verilir; daha uzun kayıtlar için Pro plan gerekebilir.

## 10. Zoom testi

1. Zoom masaüstü uygulaması → **Ayarlar → Kayıt** → **"Record a separate audio file for each participant"** açık.
2. Host bilgisayardan katılsın (ücretsiz hesap local kayıt için yeterli, toplantılar 40 dk ile sınırlı);
   diğerleri telefondan katılabilir.
3. 5–10 dk test toplantısı yap; bir kişi bilerek "kütle ile ağırlık aynı şey" desin.
4. Toplantı bitince kayıt klasöründeki **`Audio Record`** klasöründeki dosyaları oturum ekranından yükle.

## 11. Eşleştirici doğrulama

Gerçek Zoom dosya adlarını `src/lib/domain/__tests__/filenameMatch.test.ts` içindeki
`REAL_ZOOM_FILENAMES` bölümüne örnek olarak ekle; test kırılırsa `src/lib/domain/filenameMatch.ts`
normalizasyonunu güncelle (veya Claude Code'a "şu dosya adları eşleşmiyor" de).

## 12. (Opsiyonel) faster-whisper

`services/stt/README.md`'deki adımlarla Colab/Kaggle GPU'da veya yerel GPU'da çalıştır, sonra:
`STT_PROVIDER=faster-whisper`, `FASTER_WHISPER_URL=<https://...>`, `FASTER_WHISPER_API_KEY=<anahtar>`, `MOCK_STT=false`.

## 13. Demo provası

1. Gerçek modda (`MOCK_STT=false`, `MOCK_AI=false`) bir kez uçtan uca çalıştır.
2. Başarılı çıktıyı yedekle (H-07): oturumun segmentlerini `fixtures/stt/` formatına, değerlendirme
   çıktısını (`evaluations.raw_output`) `fixtures/ai/evaluation.json` formatına kopyala.
3. Demo anında bir şey çökerse `MOCK_STT=true MOCK_AI=true` ile aynı akış fixture'larla çalışır.

## Ek: Bilgisayarda tamamen yerel çalıştırma (hesap gerekmez)

Docker yüklü bir bilgisayarda Supabase'in yerel kopyasıyla her şey denenebilir:

```bash
npx supabase start -x imgproxy,mailpit,studio,edge-runtime,logflare,vector,supavisor,postgres-meta
# çıktıdaki API_URL, ANON_KEY, SERVICE_ROLE_KEY değerlerini .env.local'e yaz (MOCK_AI=true, MOCK_STT=true)
npm run seed:demo-state
npm run build && npm run start   # http://localhost:3000
```
Migration'lar `supabase start` sırasında otomatik uygulanır. Bu akış 2026-11-28'de doğrulandı
(ekran görüntüleri: `docs/screenshots/`).
