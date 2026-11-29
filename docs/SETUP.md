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
4. `supabase/migrations/0004_profile_trigger.sql` ve `0005_attempt_meta.sql`
5. `supabase/migrations/0006_meetings_group_evaluation.sql` — toplantı saati, grup başına toplantı sonrası testi, grup değerlendirmesi, 50 MB kayıt limiti (ADR-020..023). Sadece ekleme yapar; çalışan eski sürümü bozmaz.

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

## 8. OpenAI (STT — Whisper)

1. https://platform.openai.com → API key.
2. `OPENAI_API_KEY=<anahtar>`, `STT_PROVIDER=openai`, `OPENAI_STT_MODEL=whisper-1`.
3. `MOCK_STT=false`.
4. OpenAI'nin dosya limiti 25 MB'tır (`MAX_AUDIO_MB=25`); bir toplantının tamamı bunu aşabilir. Uzun toplantılar için faster-whisper (adım 12) önerilir.

## 9. Vercel

1. https://vercel.com → **Add New → Project** → GitHub reposunu import et (framework: Next.js, otomatik).
2. **Environment Variables**: `.env.example`'daki tüm değişkenleri gir (gizli olanlar dahil — Vercel bunları sunucuda tutar).
3. Deploy.
4. Transkript ve değerlendirme route'larında `maxDuration = 300` ayarlı (bir toplantının tamamı birkaç dakika
   sürebilir). Vercel bunu varsayılan Fluid Compute ile Hobby planda da destekler.

## 10. Zoom testi

1. Zoom masaüstü uygulamasında local kayıt yeterli; katılımcı başına ayrı dosya **gerekmez** (ADR-022).
2. Host bilgisayardan katılsın (ücretsiz hesap local kayıt için yeterli, toplantılar 40 dk ile sınırlı);
   diğerleri telefondan katılabilir.
3. 5–10 dk test toplantısı yap; bir kişi bilerek "kütle ile ağırlık aynı şey" desin.
4. Toplantı bitince kayıt klasöründeki **`audio_only.m4a`** dosyasını oturum ekranından yükle (tek dosya).

## 11. (Kaldırıldı) Eşleştirici doğrulama

Toplantı başına tek kayıt kullanıldığı için dosya adı eşleştirmesi yok (ADR-022).

## 12. faster-whisper (kendi Whisper sunucun) + Claude'u bağlama

Bu projede seçilen STT budur (dosya boyutu sınırı yok, dakika başı ücret yok).

1. `services/stt/README.md`'deki adımlarla servisi çalıştır: GPU önerilir (Colab/Kaggle T4 ücretsiz;
   `large-v3-turbo` 40 dk'lık bir toplantıyı ~1–2 dk'da yazar). CPU'da `MODEL_SIZE=small` kullan; çok daha yavaştır
   ve Vercel'in 300 sn sınırını aşabilir.
2. Servis adresini dışarı aç (cloudflared veya ngrok) ve bir `API_KEY` belirle.
3. `.env.local` ve Vercel env:
   `STT_PROVIDER=faster-whisper`, `FASTER_WHISPER_URL=<https://...>`, `FASTER_WHISPER_API_KEY=<API_KEY ile aynı>`,
   `MOCK_STT=false`, `MAX_AUDIO_MB=50`.
4. Claude: adım 7 (`ANTHROPIC_API_KEY`, `MOCK_AI=false`).
5. Sunucuyu yeniden başlat (yerelde `npm run dev`, Vercel'de yeniden deploy). Oturum ekranındaki "Demo kaydını kullan"
   butonu kaybolur; gerçek kayıt yükleyip "Transkript Et ve Değerlendir"e bas.
6. Colab adresi her oturumda değişir; demo öncesi `FASTER_WHISPER_URL`'i güncelle.

### 12a. Hackathon kurulumu: Whisper bu bilgisayarda (Windows + NVIDIA GPU)

Uygulama ve Whisper aynı bilgisayarda çalışır; tünel gerekmez (Vercel sitesi bu Whisper'a erişemez).

1. Python ortamı: `C:\whisper-testenv` (faster-whisper + CUDA kütüphaneleri kurulu). Eksikse:
   `C:\whisper-testenv\Scripts\python.exe -m pip install -r services/stt/requirements.txt`
2. Model: `large-v3-turbo` (ilk çalıştırmada Hugging Face önbelleğine iner, ~1,5 GB; bu bilgisayarda zaten var).
3. Whisper'ı başlat (repo kökünden, ayrı bir terminalde):
   `.\services\stt\start-local.ps1` — `http://127.0.0.1:8000`, GPU. GPU yoksa `-Cpu` (small model, yavaş).
   Betik `.env.local`'daki `FASTER_WHISPER_API_KEY`'i sunucuya verir; uygulama aynı anahtarı gönderir.
4. `.env.local`: `STT_PROVIDER=faster-whisper`, `FASTER_WHISPER_URL=http://127.0.0.1:8000`, `FASTER_WHISPER_API_KEY=<rastgele>`,
   `MOCK_STT=false`, `MAX_AUDIO_MB=50`.
5. Değerlendirme modeli (ücretsiz, ADR-027): https://aistudio.google.com → **Get API key** → anahtarı `.env.local`'da `GEMINI_API_KEY=`'e yaz; `AI_PROVIDER=gemini`, `MOCK_AI=false`. (Ücretli alternatif: `AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY`.) Anahtar yokken `MOCK_AI=true` kalmalı, yoksa uygulama açılmaz.
6. `.env.local` değişince `npm run dev`'i yeniden başlat.
   Gemini anahtarını/modelini uygulamadan bağımsız denemek için: `npx tsx scripts/try-gemini.ts [model]` (HTTP durumunu ve yanıtı yazar, anahtarı yazmaz). `503 high demand` geçici yoğunluktur; başka bir model deneyin.
7. Test: 62 sn'lik bir kayıt RTX 3060'ta ~4 sn'de yazıya döküldü.

## 13. Demo provası

1. Gerçek modda (`MOCK_STT=false`, `MOCK_AI=false`) bir kez uçtan uca çalıştır.
2. Başarılı çıktıyı yedekle (H-07): oturumun segmentlerini `fixtures/stt/` formatına, değerlendirme
   çıktısını (`evaluations.raw_output`) `fixtures/ai/evaluation.json` formatına kopyala.
3. Demo anında bir şey çökerse `MOCK_STT=true MOCK_AI=true` ile aynı akış fixture'larla çalışır.
