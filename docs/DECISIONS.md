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
