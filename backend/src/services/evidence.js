// Keep case, accents, numbers and punctuation significant. NFC combines only
// canonically equivalent sequences, unlike compatibility normalization.
function normalize(text) {
  return text.normalize('NFC')
    .replace(/[“”„‟]/gu, '"')
    .replace(/[‘’‚‛]/gu, "'")
    .replace(/\s+/gu, ' ')
}

// Build the offset map only if a literal search fails. Offsets use UTF-16,
// like String.slice in both Node and the browser. A collapsed run of spaces
// maps to the entire run, and a composed accent maps to its whole source.
function indexTranscript(text) {
  const normalized = normalize(text)
  const offsets = new Uint32Array(normalized.length + 1)
  const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
  let cursor = 0
  for (const { 0: run, index } of text.matchAll(/\s+|\S+/gu)) {
    if (/^\s/u.test(run)) {
      offsets[cursor++] = index
    } else if (run.normalize('NFC') === run) {
      for (let i = 0; i < run.length; i++) offsets[cursor++] = index + i
    } else {
      for (const { segment, index: local } of segmenter.segment(run)) {
        offsets[cursor] = index + local
        cursor += segment.normalize('NFC').length
      }
    }
  }
  offsets[cursor] = text.length
  return { normalized, offsets }
}

function findExcerpt(text, quote) {
  let start = text.indexOf(quote)
  // Do not verify a clipped word or number, e.g. "approved" in "disapproved".
  const startsWord = /^[\p{L}\p{M}\p{N}_]/u
  const endsWord = /[\p{L}\p{M}\p{N}_]$/u
  while (start !== -1) {
    const end = start + quote.length
    const before = text.slice(Math.max(0, start - 2), start)
    const after = text.slice(end, end + 2)
    const clippedStart = endsWord.test(before) && startsWord.test(quote)
    const clippedEnd = endsWord.test(quote) && startsWord.test(after)
    if (!clippedStart && !clippedEnd) return start
    start = text.indexOf(quote, start + 1)
  }
  return -1
}

export function createMatcher(transcript) {
  let index
  return function match(evidence) {
    const quote = evidence?.trim()
    if (!quote) return null
    const exact = findExcerpt(transcript, quote)
    if (exact >= 0) return { start: exact, end: exact + quote.length }

    index ??= indexTranscript(transcript)
    const needle = normalize(quote)
    const position = findExcerpt(index.normalized, needle)
    if (position < 0) return null
    const start = index.offsets[position]
    const end = index.offsets[position + needle.length]
    if (normalize(transcript.slice(start, end)) !== needle) return null
    return { start, end }
  }
}
