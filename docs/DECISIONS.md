# Mimari Kararlar (ADR-lite)

Format: **ADR-NNN — Başlık** · Tarih · Karar · Gerekçe. Spesifikasyondan sapmalar burada.

## ADR-001 — Next.js 16.4 + React 19 + Tailwind v4

- **Tarih:** 2026-11-28
- **Karar:** `create-next-app@16.4.6` (App Router, `src/` dizini, TypeScript strict, Turbopack, Tailwind v4 `@tailwindcss/turbopack` loader).
- **Gerekçe:** SPEC "en güncel stabil sürüm" diyor. Tailwind v4'te token'lar `tailwind.config` yerine `src/app/globals.css` içindeki `@theme` bloğunda (SPEC §13.2 buna izin veriyor).

## ADR-002 — `middleware.ts` yerine `src/proxy.ts`

- **Tarih:** 2026-11-28
- **Karar:** Next.js 16'da `middleware` dosya kuralı kullanımdan kaldırıldı ve `proxy` olarak yeniden adlandırıldı. Oturum yenileme + rol bazlı rota koruması `src/proxy.ts` içinde.
- **Gerekçe:** SPEC §3.3'teki `middleware.ts` ile aynı işlev; sadece framework'ün yeni adı.

## ADR-003 — `cacheComponents` kapalı

- **Tarih:** 2026-11-28
- **Karar:** create-next-app'in varsayılan açtığı `cacheComponents` ve `partialPrefetching` kapatıldı.
- **Gerekçe:** Tüm sayfalar kullanıcıya özel ve cookie tabanlı (dinamik). Cache Components her dinamik erişimi `<Suspense>` içine almayı zorunlu kılar; hackathon için gereksiz karmaşıklık. Route handler'larda `maxDuration` doğrudan kullanılabilir.

## ADR-004 — Enum'lar için `text + check`

- **Tarih:** 2026-11-28
- **Karar:** Postgres `enum` tipi yerine `text` + `check (... in (...))`.
- **Gerekçe:** SPEC §6 şeması bu şekilde yazılmış; yeni değer eklemek `alter type` gerektirmez, migration'lar basit kalır.

## ADR-005 — Bağımlılıklar

- **Tarih:** 2026-11-28
- `zod` — tüm dış girdi doğrulaması (SPEC zorunlu).
- `@supabase/supabase-js`, `@supabase/ssr` — DB/Auth/Storage/Realtime ve cookie tabanlı SSR oturumu (SPEC §3.1).
- `@anthropic-ai/sdk` — Claude değerlendirmesi (SPEC §10).
- `server-only` — gizli anahtar kullanan modüllerin istemci paketine girmesini derleme zamanında engeller (SPEC §7.1, H-04).
- `vitest` — birim testleri (SPEC §3.1).
- `prettier`, `eslint-config-prettier` — biçimlendirme; ESLint ile çakışmasın diye.
- `tsx` — `scripts/seed.ts` gibi TypeScript script'lerini derlemeden çalıştırmak için.
- `@types/node@22` — vitest 5'in peer gereksinimi (Node 20 tipleri ile çakışıyordu).
- OpenAI SDK **eklenmedi**: Whisper çağrısı tek bir multipart `fetch` ile yapılır.
- `clsx` **eklenmedi**: `src/components/ui/cn.ts` küçük bir yardımcı.

## ADR-006 — Font: Inter, `next/font` olmadan

- **Tarih:** 2026-11-28
- **Karar:** Font yığını `"Inter", system-ui, ...` CSS ile tanımlı; `next/font/google` kullanılmıyor.
- **Gerekçe:** `next/font/google` build sırasında ağdan font indirir; ağsız/kısıtlı ortamlarda build kırılabilir. Stitch entegrasyonunda `next/font` eklenebilir.

## ADR-007 — Env doğrulaması tembel (lazy)

- **Tarih:** 2026-11-28
- **Karar:** `getServerEnv()` ilk çağrıda zod ile doğrular; modül yüklenirken değil.
- **Gerekçe:** `next build` ve testler Supabase/API anahtarı olmadan geçmeli (SPEC §0.1). Eksik değişken, ilgili istek geldiğinde açık Türkçe bir hatayla raporlanır.

## ADR-008 — Teste girmeyen öğrenciler: `mid` + sınıf medyanı

- **Tarih:** 2026-11-28
- **Karar:** Teste girmeyen öğrenciler gruplamaya `mid` dilimiyle girer (SPEC §8.5) ve gruplama ortalamaları bozulmasın diye `weightedScore` olarak teste girenlerin **medyan** ağırlıklı puanını alır. Öğretmen ekranında "Teste girmedi" etiketiyle gösterilir; `student_tiers` tablosuna yazılmaz.
- **Gerekçe:** 0 puan verilirse bulundukları grubun ortalaması yapay olarak düşer ve `balanceDelta` yanıltıcı olur.

## ADR-009 — Gruplama ayrıntıları

- **Tarih:** 2026-11-28
- Sıralama: dilim sırası (high → mid → low) korunur, dilim içinde seed'li karıştırma (mulberry32 PRNG).
- Artanlar `k+1` sınırına uyacak şekilde en düşük ortalamalı gruba gider; tüm gruplar dolduysa (ör. N=7, k=4 → G=1) en küçük gruba eklenir (sınır aşılır, tek kişilik grup oluşmaz).
- Onarım: high'ı olmayan gruba, 2+ high'ı olan gruptan bir high gelir; karşılığında alıcı grup bir `mid` (yoksa fazla olan `low`/`high`) verir. Kısıt imkânsızsa (high veya low sayısı < grup sayısı) uyarı döner.
- `balanceDelta` yorumu (0–60 ölçeği): ≤3 "çok dengeli", ≤8 "dengeli", üstü "dengesiz".
- `suggestGroupSize`: N < 2 için de 2 döner (2..5 kuralı N'den önceliklidir).

## ADR-010 — Maskeleme ve eşleştirme belirsizlikleri

- **Tarih:** 2026-11-28
- Maske etiketleri öğrencilerin Türkçe alfabetik ad sırasına göre (`localeCompare('tr')`, eşitlikte id) atanır. Mock STT fixture sırası da aynı sıralamayı kullanır, böylece `fixtures/stt/student_2.json` ↔ `Öğrenci_2` tutarlı kalır.
- Transkriptte iki öğrencinin paylaştığı bir ad parçası (ör. iki "Ahmet") genel "Öğrenci" etiketiyle maskelenir (gizlilik > doğruluk). 3 harften kısa ad parçaları tek başına maskelenmez.
- Dosya adında sadece paylaşılan bir ilk ad varsa (ör. `audioAhmet123.m4a`) eşleştirici `null` döner; öğretmen adaylar arasından seçer.
- Eşleştirme skoru: tam eşleşme 1.0 > tüm ad parçaları 0.9 > Jaccard (0.4–0.75) / Levenshtein×0.75; eşik 0.5.

## ADR-011 — Öğrenci DTO'ları `src/lib/dto/student.ts`

- **Tarih:** 2026-11-28
- **Karar:** SPEC §7.3 "domain dışında" dediği için DTO dönüştürücüleri `src/lib/dto/` altında. Her DTO izin listesiyle yeni nesne kurar; `findForbiddenKeys` testlerde derin tarama yapar. Puan tablosu sırası öğrenciye `position` adıyla gider (`rank` yasaklı anahtar listesinde, sıralama testi sırası ile karışmasın).

## ADR-012 — Elle yazılmış DB tipleri + depo katmanı

- **Tarih:** 2026-11-28
- **Karar:** `src/types/db.ts` satır tiplerini elle tanımlar; Supabase istemcisi tip parametresiz kullanılır ve sunucu modülleri sorgu sonuçlarını bu satır tiplerine daraltır. İç içe (embedded) select yerine ayrı sorgular tercih edilir. Proje oluşunca `npm run db:types` (`SUPABASE_PROJECT_ID` ile) resmi tipleri `src/types/supabase.generated.ts`'e üretebilir.
- **Gerekçe:** Supabase projesi yok; elle `Database` generic'i (Relationships dahil) yazmak hataya açık ve embedded select tiplerini bozar.

## ADR-013 — Şemaya eklenen kolonlar / dosyalar

- **Tarih:** 2026-11-28
- `sessions.group_insights jsonb` (SPEC §10.5 zaten istiyor), `evaluations.score_rationale text` (YZ gerekçesi UI'da gösteriliyor), `recordings.ignored boolean` + `recordings.match_confidence` (eşleştirme ekranı "Yoksay" ve güven %), `grouping_runs.warnings jsonb`, tüm tablolara `created_at`.
- `questions.options` için `jsonb_array_length = 5` check'i; `assessment_questions (assessment_id, position)` unique; `assessment_questions.question_id` `on delete restrict` (testte kullanılan soru silinemez).
- `leaderboard_view` `security_invoker = true` (RLS çağıranın yetkisiyle uygulanır) ve ek `source_count` kolonu (puan tablosundaki "oturum sayısı").
- `0003_storage_realtime.sql`: `recordings` bucket'ı (25 MB) + storage politikaları + Realtime publication. `0004_profile_trigger.sql`: kayıtta `profiles` satırını metadata'dan otomatik oluşturur (geçersiz rol → `student`).
- `scripts/verify-migrations.sh` (`npm run db:verify`): migration'ları Supabase stub'larıyla yerel bir Postgres'e uygular ve RLS duman testini (`supabase/tests/rls_smoke.sql`) çalıştırır. Postgres gerektirdiği için `npm test`'e dahil değil.

## ADR-014 — Demo öğrenci isimleri

- **Tarih:** 2026-11-28
- **Karar:** SPEC'teki örnek listeden "Mert Kurt" yerine "Ahmet Kara" kullanıldı; "Ahmet Kaya / Ahmet Kara" eşleştirici için benzer isim çifti. Türkçe karakterli isimler: Elif Şahin, Mehmet Çelik, Defne Öztürk, Selin Özdemir...

## ADR-015 — Claude çağrısının güncel Sonnet API'sine uyarlanması

- **Tarih:** 2026-11-28
- **Karar:** Varsayılan `ANTHROPIC_MODEL=claude-sonnet-5-5` (SPEC "güncel bir Sonnet" diyor). Bu modelde SPEC §10.3'teki iki parametre **400 hatası** verdiği için:
  - `tool_choice: {type:'tool', name:'submit_evaluation'}` yerine `tool_choice: {type:'auto'}` + tool'da `strict: true` + system prompt kural 12 ("yalnızca submit_evaluation aracını çağır"). Model aracı çağırmazsa bu, şema hatası gibi yeniden denemeye (en fazla 2) sayılır.
  - `temperature: 0.2` gönderilmiyor (varsayılan dışı sampling değerleri reddediliyor). Tutarlılık için `output_config.effort: "medium"`.
- Ek: `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`) — güvenlik sınıflandırıcısı reddederse istek sunucu tarafında başka modelle yeniden çalışır; zincir yine reddederse `stop_reason: refusal` → oturum `failed`.
- Prompt caching: system iki bloğa ayrıldı — sabit kurallar (`cache_control: ephemeral`) + konuya özel BAĞLAM bloğu. Bu yüzden prompt metninde `{gradeLevel}` kurallardan BAĞLAM'a taşındı (anlam aynı). `PROMPT_VERSION` `eval-v1` kaldı (ilk sürüm).
- `max_tokens: 16000` (non-streaming için güvenli üst sınır; 4 öğrencilik çıktı ~3-5K token).
- JSON Schema'da sayısal sınırlar (0-10) açıklamada; asıl sınır zod'da (strict şemalar her anahtar kelimeyi kabul etmeyebilir).

## ADR-016 — Fixture'lar statik import

- **Tarih:** 2026-11-28
- **Karar:** `fixtures/stt/*.json` ve `fixtures/ai/evaluation.json` `import` ile yüklenir (fs değil).
- **Gerekçe:** Vercel serverless paketine otomatik girer; çalışma zamanında dosya yolu sorunu olmaz. Mock STT, öğrencinin grup içindeki maske sırasına göre fixture seçer (ADR-010). Öğrenci_4 bilinçli olarak eşiklerin hemen üstünde (≈32 sn, 61 kelime) — değerlendirilebilir ama katılımı düşük. Fixture'da "enerji dönüşümü" hiç geçmez; sessizlik halüsinasyonu ("Altyazı M.K.") filtre testi için eklidir.

## ADR-017 — Auth ve sunucu veri erişimi

- **Tarih:** 2026-11-28
- Sunucu, kimlik + rol + sahiplik kontrolünden (`src/lib/auth`, `src/lib/server/ownership.ts`) sonra service-role istemcisiyle sorgu yapar (SPEC §7.1). Yabancı bir id "bulunamadı" (404) döner, varlığı sızdırılmaz.
- **Yetkili rol kaynağı `profiles.role`'dür.** `src/proxy.ts` sadece yönlendirme için `user_metadata.role`'ü kullanır (kullanıcı metadata'yı değiştirebilir; bu yüzden asıl kontrol her sayfa/route'ta tekrar yapılır).
- Sayfalar API'ye HTTP ile değil, aynı servis fonksiyonlarını (`src/lib/server/services/*`) doğrudan çağırır; istemci mutasyonları `/api/*` route'larına `fetch` ile gider (`useApiAction` → `router.refresh()`).
- `joinClass` server action yerine `POST /api/join` route'u (istemcide satır içi hata göstermek için); login/signup/signout server action.
- Öğrenci sınav sayfası öğrenci layout'u olmadan render edilsin diye öğrenci sayfaları `src/app/student/(main)/` route group'u altında; sınav sayfası `src/app/student/(exam)/`.
- `npm run typecheck` = `next typegen && tsc --noEmit` (Next 16 `PageProps`/`LayoutProps` global tipleri için).
- Supabase env yoksa: build geçer, sayfalar global `error.tsx` ile "Supabase yapılandırılmamış" mesajı gösterir, API'ler 503 `not_configured` döner.

## ADR-018 — Oturum yükleme ve işleme ayrıntıları

- **Tarih:** 2026-11-28
- Yükleme: sunucu `POST /api/sessions/[id]/upload-urls` ile tür/boyut doğrular ve service role ile **signed upload URL** üretir; tarayıcı `uploadToSignedUrl` ile dosyayı doğrudan Storage'a yükler (Vercel gövde limiti aşılmaz, storage RLS'ine bağımlı kalmaz). Sonra `POST /api/sessions/[id]/recordings` ile kayıtlar bildirilir (SPEC §11'e ek route). supabase-js yükleme ilerlemesi vermediği için ilerleme çubuğu "tamamlanan dosya / toplam" gösterir.
- Eşleştirme sadece **grubun üyeleriyle** yapılır (öğretmenin sesi gibi yabancı dosyalar `null` kalır → "Yoksay").
- Mock demo kısayolu: `MOCK_STT=true` iken "Demo kayıtlarını kullan" butonu her grup üyesi için `audio<AdSoyad><rakam>.m4a` adlı sahte kayıt (`mock://` yolu) oluşturur; gerçek ses yüklemeden uçtan uca demo yapılabilir (H-07). `mock://` kayıtlar gerçek STT ile işlenmeye çalışılırsa anlaşılır hata verilir.
- İstemci orkestrasyonu en fazla 2 paralel transkript isteği atar; hepsi bitince otomatik `evaluate` çağırır. Her transkript isteği `maxDuration = 60`.
- Grup önizleme sunucuda her zaman `(groupSize, seed)`'den yeniden hesaplanır; istemcinin gönderdiği grup listesine güvenilmez.

## ADR-019 — İzleme ekranında polling her zaman açık; ihlal katmanı tam opak
- **Tarih:** 2026-11-28
- Yerel Supabase ile yapılan uçtan uca testte Realtime kanalı abone olduğu hâlde `attempts` değişikliklerini iletmedi. Bu yüzden canlı izleme 3 sn polling'i her zaman çalıştırır; Realtime sadece güncellemeyi hızlandırır.
- İhlal katmanı yarı saydamdı ve soru metni seçilebiliyordu; SEC-03 gereği tam opak yapıldı.

## ADR-020 — Geri sayım "bilinmiyor" ile "bitti"yi ayırır
- **Tarih:** 2026-11-29
- **Hata:** `useCountdown` kalan süreyi state'te tutuyordu; `endsAt` gelmeden ilk değer 0'dı ve ilk 500 ms'lik tike kadar 0 kalıyordu. Test sayfası açıkken öğretmen başlatınca bazı öğrenciler anında "Süre doldu" ile otomatik teslim ediliyordu (yerel uçtan uca testte yakalandı).
- **Düzeltme:** State'te sadece "şimdi" tutulur, kalan süre her render'da saf `remainingMs()` ile hesaplanır ve `endsAt` yokken `null` döner. Otomatik teslim yalnızca `left === 0` iken tetiklenir. Regresyon senaryosu (bekleme ekranı → başlat → 4 öğrenci) elle doğrulandı.

## ADR-021 — Gemini, ikinci (ücretsiz katmanlı) değerlendirme sağlayıcısı
- **Tarih:** 2026-11-29
- **Karar:** `AI_PROVIDER=anthropic|gemini` (varsayılan `anthropic`, SPEC'teki Claude). Gemini, `generateContent` REST çağrısıyla (`fetch`, yeni bağımlılık yok) JSON modunda çalışır; aynı kurallar (kural 12 "aracı çağır" yerine "şemaya uyan tek JSON nesnesi") ve aynı zod doğrulaması + en fazla 2 düzeltici yeniden deneme kullanılır. Maskeleme, alıntı doğrulama ve toplam puan değişmez (sağlayıcıdan bağımsız).
- **Gerekçe:** Hackathon bütçesi için ücretsiz katmanlı bir seçenek. Şema alanının adına (`responseSchema` / `responseJsonSchema`) bağımlı kalmamak için şema prompt'a yazılır; doğruluk zod ile garanti edilir.
- Model adı `GEMINI_MODEL` env'inden gelir; kaynaklar arasında güncel model adları tutarsız olduğundan varsayılan değer doğrulanmamıştır.
