# Birlikte

Ortaokul/lise için **akran öğrenme ve YZ destekli değerlendirme** platformu (Hackathon MVP).
Öğretmen 30 soruluk sıralama testiyle öğrencileri dengeli gruplara ayırır; grupların Zoom ses kayıtları
Whisper ile yazıya dökülür, Claude öğrenci başına rubrik puanı ve kavram yanılgısı (birebir alıntı +
zaman) önerir; öğretmen onaylayınca puan tablosuna yansır.

| Doküman | İçerik |
|---|---|
| [`docs/SPEC.md`](docs/SPEC.md) | Tam spesifikasyon (tek doğruluk kaynağı) |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Faz durumu, demo script'i, açık sorular |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Mimari kararlar (ADR-lite) |
| [`docs/SETUP.md`](docs/SETUP.md) | Supabase, Vercel, API anahtarları, Zoom kurulumu |
| [`docs/STITCH.md`](docs/STITCH.md) | Google Stitch prompt'ları ve ekran↔bileşen tablosu |

## Yığın
Next.js 16 (App Router) · TypeScript strict · Tailwind v4 · Supabase (Postgres, Auth, Storage, Realtime) ·
zod · Vitest · Anthropic Claude (değerlendirme) · OpenAI Whisper / faster-whisper / mock (STT).

## Hızlı başlangıç
```bash
npm install
cp .env.example .env.local     # Supabase değerlerini doldur (docs/SETUP.md)
npm run dev                    # http://localhost:3000
```
Supabase yapılandırılmadan da `npm run build` ve testler çalışır; uygulama sayfaları `/setup` ekranına yönlenir.
`MOCK_STT=true` ve `MOCK_AI=true` (varsayılan) iken STT/YZ dış API çağırmaz, `fixtures/` kullanır.

## Komutlar
| Komut | Açıklama |
|---|---|
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run test` | Vitest (domain, DTO sızıntı, provider, mock pipeline testleri) |
| `npm run build` | Production build |
| `npm run seed` | Demo hesapları + sınıf + 40 soru + sıralama testi |
| `npm run seed:demo-state` | Testi tamamlanmış, grupları yayınlanmış, bir oturumu değerlendirilmiş demo durumu |
| `npm run db:verify` | Migration'ları yerel Postgres'e uygular + RLS duman testi (Postgres gerekir) |

## Klasörler
- `src/lib/domain/` — saf iş mantığı + testleri (puanlama, dilim, gruplama, eşleştirme, transkript, maskeleme, rubrik, alıntı doğrulama, sınav kilidi)
- `src/lib/providers/` — STT ve LLM sağlayıcıları (arayüz + gerçek + mock)
- `src/lib/server/` — yetki/sahiplik kontrolü ve servis katmanı (sadece sunucu)
- `src/lib/dto/student.ts` — öğrenciye giden her verinin izin listesi
- `src/components/ui`, `src/components/features` — sunum bileşenleri (Stitch ile değişecek)
- `supabase/migrations/` — şema, RLS, storage/realtime · `fixtures/` — mock STT/YZ verisi · `services/stt/` — faster-whisper servisi
