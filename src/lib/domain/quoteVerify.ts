import { normalizeText } from "./textNormalize";

export interface QuoteSegment {
  start: number;
  text: string;
}

export interface QuoteCheck {
  quoteVerified: boolean;
  timestampSec: number | null;
}

export const QUOTE_TOKEN_OVERLAP_THRESHOLD = 0.8;

function overlap(quoteTokens: string[], segTokens: Set<string>): number {
  if (!quoteTokens.length) return 0;
  return quoteTokens.filter((q) => segTokens.has(q)).length / quoteTokens.length;
}

/**
 * AI-04 guard (SPEC §8.13): is `quote` (normalised) a substring of what THIS student said,
 * or ≥ 80% token overlap with one segment / two adjacent segments? Timestamp is corrected to
 * the best-matching segment start.
 */
export function verifyQuote(
  quote: string,
  studentSegments: readonly QuoteSegment[],
  fallbackTimestampSec: number | null = null,
): QuoteCheck {
  const q = normalizeText(quote);
  const segs = [...studentSegments]
    .sort((a, b) => a.start - b.start)
    .map((s) => ({ start: s.start, norm: normalizeText(s.text) }));
  if (!q || !segs.length) return { quoteVerified: false, timestampSec: fallbackTimestampSec };

  // Substring over the joined transcript (handles quotes that span segment boundaries).
  let joined = "";
  const startsAt: Array<{ offset: number; start: number }> = [];
  for (const s of segs) {
    if (joined) joined += " ";
    startsAt.push({ offset: joined.length, start: s.start });
    joined += s.norm;
  }
  const idx = joined.indexOf(q);
  if (idx !== -1) {
    const seg = [...startsAt].reverse().find((x) => x.offset <= idx) ?? startsAt[0];
    return { quoteVerified: true, timestampSec: seg.start };
  }

  const qTokens = q.split(" ");
  let best = { score: 0, start: fallbackTimestampSec };
  // Single segments first; a two-segment window only wins if it is strictly better.
  for (const s of segs) {
    const score = overlap(qTokens, new Set(s.norm.split(" ")));
    if (score > best.score) best = { score, start: s.start };
  }
  for (let i = 0; i + 1 < segs.length; i++) {
    const score = overlap(qTokens, new Set(`${segs[i].norm} ${segs[i + 1].norm}`.split(" ")));
    if (score > best.score) best = { score, start: segs[i].start };
  }
  return {
    quoteVerified: best.score >= QUOTE_TOKEN_OVERLAP_THRESHOLD,
    timestampSec: best.score >= 0.5 ? best.start : fallbackTimestampSec,
  };
}

export function verifyQuotes<M extends { quote: string; timestampSec: number | null }>(
  misconceptions: readonly M[],
  studentSegments: readonly QuoteSegment[],
): Array<M & { quoteVerified: boolean }> {
  return misconceptions.map((m) => {
    const r = verifyQuote(m.quote, studentSegments, m.timestampSec);
    return { ...m, quoteVerified: r.quoteVerified, timestampSec: r.timestampSec };
  });
}
