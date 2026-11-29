# İlerleme Günlüğü

> Her oturumun başında SPEC.md → PROGRESS.md → DECISIONS.md okunur. Sonraki adım = aşağıdaki ilk `[ ]`.

## Durum özeti
- **Son güncelleme:** 2026-11-29
- **Tamamlanan fazlar:** Faz 0–10
- **Sıradaki adım:** Geliştirici: faster-whisper sunucusunu ve Claude anahtarını bağla (`docs/SETUP.md` adım 12). Sonra gerçek bir toplantı kaydıyla uçtan uca prova.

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
- [x] Leaderboard (öğretmen + öğrenci), boş/hata/yükleniyor durumları, 7.3 sızıntı kontrol listesi, README.
- [x] `seed:demo-state` ve mock modda uçtan uca demo provası (PROGRESS.md'ye adım adım demo script'i yaz).

## Faz 11 — Zaman kalırsa
- [ ] AI-10 ortak yanılgı raporu (sınıf/konu bazında `group_insights` + misconceptions birleştirme).
- [ ] SEC-04 ihlal detay görünümü.
- [ ] POST-03 son test + kazanım.

## Demo script'i (mock mod, ~5 dk) — SPEC §2.2

Ön hazırlık: `docs/SETUP.md` adım 1–6 tamam; `.env.local`'de `MOCK_STT=true`, `MOCK_AI=true`.

**A) Sıfırdan akış (canlı sınav ile)** — `npm run seed`
1. `ogretmen@demo.birlikte` / `Demo1234!` ile giriş → Ana Sayfa → "7-A Fen Bilimleri" → Konular → "Kuvvet ve Enerji".
2. Konu ekranı → **Sıralama Testi** sekmesi → "Kuvvet ve Enerji — Sıralama Testi" (Yayında) → **Başlat** → **Canlı İzle**.
3. 2–3 farklı tarayıcı/cihazda `ogrenci1..3@demo.birlikte` ile giriş → Ana sayfada "Teste Git" → "Teste Başla" (tam ekran).
4. Bir öğrenci sekme değiştirir → öğrencide kırmızı uyarı katmanı, öğretmen ekranında kart kırmızı yanıp ihlal rozeti artar (Realtime yoksa ≤3 sn).
5. Öğrenciler "Testi Bitir" → sadece "Testin teslim edildi. Teşekkürler!" (puan yok). Öğretmen **Testi Kapat** → **Sonuçlar** (dilim rozetleri Üst/Orta/Alt, teste girmeyenler listesi).
6. **Grupları Oluştur →** → önerilen büyüklük ★ + gerekçe, denge göstergesi → **Yeniden Karıştır** → **Onayla ve Yayınla**.
7. Öğrenci ana sayfasında "Grubum" kartı (sadece arkadaş adları + materyal linkleri).
8. Konu → **Gruplar** sekmesi → bir grupta **Oturum Oluştur** → "Demo kayıtlarını kullan (mock)" (veya gerçek Zoom dosyalarını sürükle-bırak) → eşleştirme tablosu (güven %) → **Eşleştirmeyi Onayla ve İşle** → Transkript ediliyor → Değerlendiriliyor → inceleme ekranı.
9. İnceleme: transkriptte vurgulu satırlar; 2. öğrenci sekmesinde "Kütle aslında cismin ağırlığıdır, ikisi aynı şey." (03:25) yanılgısı → zamana tıkla → satıra kayar. Bir puanı slider ile değiştir → **Onayla** (veya **Tümünü Onayla**).
10. Sınıf → **Puan Tablosu** güncellenmiş (öğrenci tarafında kendi satırı vurgulu).

**B) Kısayol (adım atlama)** — `npm run seed:demo-state`
- Test kapalı + 12 deneme + dilimler + yayınlanmış gruplar (4'erli) + "Grup 1 oturumu" değerlendirilmiş (onaysız) hazır gelir. Script çıktısındaki `/teacher/sessions/<id>/evaluation` adresinden 9. adımdan devam edin.

**Yedek (H-07):** Canlı STT/YZ çökerse `.env.local`'de `MOCK_STT=true MOCK_AI=true` yapıp yeniden başlatın; aynı akış fixture verileriyle çalışır.

## Bilinen sorunlar
- Uygulama gerçek bir Supabase projesine karşı henüz çalıştırılmadı (hesap yok). Migration'lar ve RLS yerel Postgres 16'da stub'larla doğrulandı (`npm run db:verify`); route/servis katmanının canlı testi SETUP sonrası yapılmalı.
- Supabase Realtime filtreli `violations` aboneliği tablo düzeyinde (assessment filtresi yok); RLS sadece öğretmenin kendi verisini iletir, ekran her olayda API'den yeniden çeker.
- `seed:demo-state` her çalıştırmada demo konusunun denemelerini/gruplarını/oturumlarını **siler** ve yeniden oluşturur.

## Açık sorular
- Zoom katılımcı dosya adı formatı gerçek kayıtla doğrulanmalı (SETUP adım 11) — eşleştirici esnek, manuel seçim her zaman mümkün.
- Güncel Sonnet'te zorunlu `tool_choice` ve `temperature` desteklenmediği için SPEC §10.3 uyarlandı (ADR-015). Farklı bir model kullanılacaksa `ANTHROPIC_MODEL` değiştirilebilir.
- Teste girmeyen öğrenciye gruplamada medyan puan veriliyor (ADR-008) — öğretmen farklı politika isterse (MTC-09) sonra eklenebilir.

## Oturum günlüğü
- **2026-11-29:** ADR-019: sıralama testinde 10/10/10 = 30 soru kuralı kaldırıldı (öğretmen uzunluğu belirler, en az 1 soru); zorluk ağırlıkları kaldırıldı (puan = doğru sayısı). Dilim, gruplama ve denge etiketi buna göre güncellendi; şema değişmedi.
- **2026-11-28:** Faz 0 tamamlandı (Next.js 16.4 iskeleti, token'lar, UI bileşenleri, docs).
- **2026-11-28:** Faz 10 tamamlandı (puan tablosu, dashboard, /setup ekranı, sızıntı/statik güvenlik testleri, seed:demo-state, README, demo script'i).
- **2026-11-28:** Faz 9 tamamlandı (değerlendirme orkestrasyonu, maskeleme + alıntı doğrulama, inceleme ekranı, düzenleme, onay/onay kaldırma, tümünü onayla, score_entries).
- **2026-11-28:** Faz 7–8 tamamlandı (gruplama önizleme/karıştır/yayınla, Grubum kartı; oturum, signed URL ile doğrudan Storage yükleme, eşleştirme ekranı, kayıt bazlı transkript orkestrasyonu, mock demo kayıtları).
- **2026-11-28:** Faz 6 tamamlandı (başlat/kapat, sunucu saati, autosave, lazy finalize, useExamLockdown + ihlal API'leri, Realtime+polling canlı izleme, sonuçlar + dilimler, öğrenci aktif test kartı).
- **2026-11-28:** Faz 5 tamamlandı (soru CRUD + QB-09 kilidi, sıralama testi oluşturma/doğrulama/yayınlama, konu adım göstergesi).
- **2026-11-28:** Faz 4 tamamlandı (SSR istemcileri, proxy, login/signup, rol yönlendirme, sınıf/konu/katılım).
- **2026-11-28:** Faz 3 tamamlandı (STT/LLM provider'ları, fixture'lar, prompt, mock uçtan uca pipeline testi, faster-whisper servisi).
- **2026-11-28:** Faz 2 tamamlandı (şema, RLS, storage/realtime, profil trigger'ı, tipler, seed + 40 soru).
- **2026-11-28:** Faz 1 tamamlandı (tüm saf domain fonksiyonları + DTO'lar + testler).

## 2026-11-29 — Toplantılar, toplantı sonrası testi, grup değerlendirmesi (ADR-020..023)
- [x] Öğrenci testi teslim edince ana sayfaya döner ve teslim mesajı görür.
- [x] Öğretmen her gruba toplantı saati atar; saat öğrencinin grup kartında ve oturum ekranında görünür.
- [x] Toplantı sonrası testi: öğretmen bir kez hazırlar, her gruba kopyalanır, toplantıdan 40 dk sonra kendiliğinden açılır (cron yok, okunurken açılır).
- [x] Toplantı başına tek ses kaydı; Claude toplantıyı grup olarak değerlendirir (işbirliği rubriği); onayda grubun her üyesi aynı puanı alır.
- [x] Puan tablosu = toplantı puanı + test puanı (yüzde); toplantı/test/toplam sütunları.
- [x] Öğrenci arayüzü: ana sayfada canlı testler en üstte, sınıf kartları; sınıfa girince testler, grup ve puan tablosu.
- [x] Migration `0006_meetings_group_evaluation.sql`; demo seed yeni akışa göre güncellendi.
- [x] Hata düzeltmesi: sınav sırasında sayfa yenilenince geri sayım bir an 0 görünüp testi otomatik teslim ediyordu (`useCountdown`).
- [x] 0006 Supabase'de çalıştırıldı; demo seed ve tarayıcıda uçtan uca denendi (mock STT/AI).
- [ ] Geliştirici: faster-whisper sunucusu + Claude anahtarını bağla (SETUP adım 12).

## 2026-11-29 — Birden fazla test, açık test türü (ADR-024)
- [x] Testler sekmesinde "Yeni Test Ekle" her zaman görünür; tür seçimi: toplantı öncesi (sıralama) / toplantı sonrası.
- [x] Test listesi iki bölüm halinde, açıklamalarıyla.
- [x] Yeni gruplama yayınlanınca eski gruplara ait açılmamış kopyalar silinir; kalanlar "Eski gruplama" etiketli.
- [x] Süresi geçmiş grup kopyaları otomatik "Kapandı" olur.
- [x] Toplantı sonrası testi oluştururken grup seçimi (ADR-025).
- [x] Konu arşivi: kapanmış testler ve eski gruplamalar otomatik olarak sadece öğretmenin gördüğü Arşiv sayfasına taşınır (ADR-026).
- [x] Yerel Whisper bağlandı: `services/stt` sunucusu bu bilgisayarın GPU'sunda (`start-local.ps1`), uygulama `.env.local` ile ona bağlı; uygulamada gerçek transkript denendi.
- [x] Whisper sunucusu Windows düzeltmeleri: geçici dosya kilidi, pip ile kurulan CUDA DLL yolları.
- [ ] Geliştirici: `.env.local`'a `ANTHROPIC_API_KEY` ekle, `MOCK_AI=false` yap; sonra gerçek Claude değerlendirmesini dene.
- [x] Gemini (ücretsiz) değerlendirme sağlayıcısı eklendi; `AI_PROVIDER=gemini` (ADR-027).
- [ ] Geliştirici: aistudio.google.com'dan ücretsiz API anahtarı al, `.env.local`'da `GEMINI_API_KEY`'e yaz, `MOCK_AI=false` yap.
