// Pure text logic: emoji -> words, tones -> voice settings, text -> spoken segments.
// No DOM here, so it can be tested in Node.

const TONES = {
  colloquial: { label: 'Colloquial', icon: '💬', pitch: 1.0, rate: 1.05, volume: 1.0 },
  ironic:     { label: 'Ironic',     icon: '🙃', pitch: 1.2, rate: 0.85, volume: 1.0 },
  sad:        { label: 'Sad',        icon: '😢', pitch: 0.75, rate: 0.78, volume: 0.75 },
  loving:     { label: 'Loving',     icon: '🥰', pitch: 1.15, rate: 0.88, volume: 0.85 },
  angry:      { label: 'Angry',      icon: '😡', pitch: 0.85, rate: 1.22, volume: 1.0 },
};

const SKIN_AND_VS = /[︎️\u{1F3FB}-\u{1F3FF}]/gu;
const norm = (e) => e.replace(SKIN_AND_VS, '');

const EMOJI = new Map();
for (const [e, en, de, tone] of EMOJI_ROWS) EMOJI.set(norm(e), { en, de, tone: tone || null });

const EMOTICON = new Map(EMOTICON_ROWS);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMOTICON_RE = new RegExp(
  '(^|\\s)(' + [...EMOTICON.keys()].sort((a, b) => b.length - a.length).map(escapeRe).join('|') + ')(?=$|\\s|[.,!?])',
  'g'
);

const EMOJI_RE = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}[︎️\u{1F3FB}-\u{1F3FF}]*(?:‍\p{Extended_Pictographic}[︎️\u{1F3FB}-\u{1F3FF}]*)*)/gu;

function emojiLang(lang) {
  return (lang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
}

function lookupEmoji(seq) {
  const n = norm(seq);
  if (EMOJI.has(n)) return EMOJI.get(n);
  const first = n.split('‍')[0];
  return EMOJI.get(first) || null;
}

// Split text into pieces: { kind: 'text', text } | { kind: 'emoji', text, tone }
function tokenize(text, lang, speakEmoji) {
  const L = emojiLang(lang);
  // Turn text emoticons into emoji first.
  text = text.replace(EMOTICON_RE, (_, pre, emo) => pre + EMOTICON.get(emo));

  const pieces = [];
  let last = 0;
  let prevEmoji = null;
  for (const m of text.matchAll(EMOJI_RE)) {
    const before = text.slice(last, m.index);
    if (before) { pieces.push({ kind: 'text', text: before }); }
    last = m.index + m[0].length;
    const hit = lookupEmoji(m[0]);
    // Digits, #, * and ©/® are "pictographic" too: keep them as text if unknown.
    if (!hit) {
      if (/^[0-9#*©®™]/.test(m[0])) { pieces.push({ kind: 'text', text: m[0] }); continue; }
      // Not in our list: hand the emoji itself to the phone's voice, which reads its name
      // ("saluting face"), instead of going silent.
      if (!speakEmoji) continue;
      const blank = !before.trim();
      if (prevEmoji === norm(m[0]) && blank) continue;
      pieces.push({ kind: 'emoji', text: norm(m[0]).split('\u200D')[0], tone: null, raw: true });
      prevEmoji = norm(m[0]);
      continue;
    }
    if (!speakEmoji) { prevEmoji = null; continue; }
    // Collapse runs of the same emoji (😂😂😂 is said once).
    const blankBetween = !before.trim();
    if (prevEmoji === norm(m[0]) && blankBetween) continue;
    pieces.push({ kind: 'emoji', text: hit[L], tone: hit.tone });
    prevEmoji = norm(m[0]);
  }
  const rest = text.slice(last);
  if (rest) pieces.push({ kind: 'text', text: rest });
  return pieces;
}

// Break text into sentence-sized chunks (Chrome stops long utterances after ~15s).
function sentences(text) {
  // End of sentence = punctuation followed by a space or the end (keeps "x.com" and "3.5" whole).
  return text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s && /[\p{L}\p{N}]/u.test(s));
}

// Tone-specific text tweaks.
function shapeText(text, tone) {
  let t = text.trim();
  if (tone === 'sad') {
    t = t.replace(/,\s*/g, '... ').replace(/[.!]+$/, '') + '...';
  } else if (tone === 'angry') {
    t = t.replace(/[.…]+$/, '');
    if (!/[!?]$/.test(t)) t += '!';
  } else if (tone === 'loving') {
    t = t.replace(/!+$/, '.');
  }
  return t;
}

const words = (s) => (s.toLowerCase().match(/[\p{L}']+/gu) || []).map((w) => w.replace(/'/g, ''));
function repeats(emojiText, before) {
  const have = new Set(words(before));
  const need = words(emojiText);
  return need.length > 0 && need.every((w) => have.has(w));
}

// Build the list of utterances to speak.
// Returns [{ text, tone, pitch, rate, volume }]
function plan(text, opts) {
  const { tone = 'colloquial', lang = 'en-US', speakEmoji = true, autoTone = false, speed = 1 } = opts || {};
  const pieces = tokenize(text, lang, speakEmoji);

  // Turn pieces into segments with an optional tone override.
  const segs = [];
  for (const p of pieces) {
    if (p.kind === 'emoji') {
      if (autoTone && p.tone) {
        // An emoji right after a sentence sets that sentence's tone ("I hate this 😡").
        const prev = segs[segs.length - 1];
        if (prev && prev.kind === 'text' && !prev.toneSet) { prev.tone = p.tone; prev.toneSet = true; }
      }
      // Skip an emoji that only repeats the words right before it ("I love you ❤️").
      const prev = segs[segs.length - 1];
      if (prev && prev.kind === 'text' && repeats(p.text, prev.text)) continue;
      segs.push({ kind: 'emoji', text: p.text, tone: autoTone && p.tone ? p.tone : null });
    } else {
      for (const s of sentences(p.text)) segs.push({ kind: 'text', text: s, tone: null });
    }
  }

  const out = [];
  for (const s of segs) {
    const toneName = s.tone || tone;
    const T = TONES[toneName] || TONES.colloquial;
    const shaped = shapeText(s.text, toneName);
    if (toneName === 'ironic') {
      // Sing-song: alternate pitch on each clause, drawn out.
      const clauses = shaped.split(/(?<=,)\s+/).filter(Boolean);
      clauses.forEach((c, i) => {
        const up = i % 2 === 0;
        out.push({ text: c, tone: toneName, pitch: up ? 1.35 : 0.9, rate: T.rate * speed, volume: T.volume });
      });
      // Stretch the last clause a bit more for the eye-roll.
      if (out.length) out[out.length - 1].rate = Math.max(0.5, out[out.length - 1].rate * 0.9);
    } else {
      out.push({ text: shaped, tone: toneName, pitch: T.pitch, rate: T.rate * speed, volume: T.volume });
    }
  }
  return out;
}

if (typeof module !== 'undefined') module.exports = { plan, repeats, tokenize, sentences, shapeText, TONES, lookupEmoji };
