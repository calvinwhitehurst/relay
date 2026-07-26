/**
 * Spoken numerals → digits.
 *
 * This module exists because of a real transcript. ElevenLabs Scribe, given
 * synthesised audio of "12 August 2026 at 2:30pm", returns:
 *
 *   "on twelfth August twenty twenty-six at two thirty PM"
 *
 * A recogniser transcribes what was *said*, and nobody says "colon". The
 * round-trip gate's patterns all expect digits, so without this every entity
 * would come back missing and every audio rendition would block — a gate that
 * fails everything is exactly as useless as one that passes everything.
 *
 * The demo adapter hid this by echoing its input. It is the difference between
 * a round-trip that is simulated in substance and one that is real.
 */

const UNITS: Record<string, number> = {
  zero: 0, oh: 0, nought: 0,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
}

const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}

/** Ordinals, because a date is spoken as "the twelfth of August". */
const ORDINALS: Record<string, number> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7,
  eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13,
  fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18,
  nineteenth: 19, twentieth: 20, thirtieth: 30,
}

const SCALES: Record<string, number> = { hundred: 100, thousand: 1000 }

const isNumberWord = (word: string): boolean =>
  word in UNITS || word in TENS || word in ORDINALS || word in SCALES || word === 'and'

/**
 * Parse a run of number words into a single value.
 *
 * Handles "seventy five" (75), "two hundred and fifty" (250), "twelfth" (12).
 * Returns null where the run does not resolve, so the caller can leave the text
 * alone rather than guess.
 */
const runToNumber = (words: readonly string[]): number | null => {
  let total = 0
  let current = 0
  let seen = false

  for (const word of words) {
    if (word === 'and') continue
    if (word in ORDINALS) {
      current += ORDINALS[word]!
      seen = true
    } else if (word in UNITS) {
      current += UNITS[word]!
      seen = true
    } else if (word in TENS) {
      current += TENS[word]!
      seen = true
    } else if (word === 'hundred') {
      current = (current || 1) * 100
      seen = true
    } else if (word === 'thousand') {
      total += (current || 1) * 1000
      current = 0
      seen = true
    } else {
      return null
    }
  }
  return seen ? total + current : null
}

/** Split text into number-word runs and everything else. */
const runs = (text: string): { text: string; isNumber: boolean }[] => {
  // "twenty-six" and "seventy-five" are one token to a reader and two to us.
  const tokens = text.replace(/([a-z])-([a-z])/gi, '$1 $2').split(/(\s+)/)
  const out: { text: string; isNumber: boolean }[] = []

  for (const token of tokens) {
    const bare = token.toLowerCase().replace(/[^a-z]/g, '')
    const isNumber = bare.length > 0 && isNumberWord(bare)
    const previous = out.at(-1)
    if (previous && previous.isNumber === isNumber && !/^\s+$/.test(token)) {
      previous.text += token
    } else if (/^\s+$/.test(token) && previous?.isNumber) {
      // Whitespace inside a number run stays inside it, so "twenty six" is one
      // run rather than two.
      previous.text += token
    } else {
      out.push({ text: token, isNumber })
    }
  }
  return out
}

/**
 * A year spoken as two pairs: "twenty twenty-six" is 2026, not 20 and 26.
 *
 * Only applied where both halves land in a plausible range, so "twenty six
 * milligrams" is left alone.
 */
const asYear = (words: readonly string[]): number | null => {
  if (words[0] !== 'twenty' || words.length < 2) return null
  const rest = runToNumber(words.slice(1))
  // The remainder must itself be a two-digit-sounding value. "twenty twenty-six"
  // is 2026; "twenty six milligrams" is 26 milligrams, and reading it as 2006
  // would be a dose error invented by a transcript parser.
  if (rest === null || rest < 10 || rest > 99) return null
  return 2000 + rest
}

/** Single-digit words, as used when a number is read out one digit at a time. */
const SINGLE_DIGITS = new Set([
  'zero', 'oh', 'nought', 'one', 'two', 'three', 'four',
  'five', 'six', 'seven', 'eight', 'nine',
])

/**
 * A number read digit by digit, as phone numbers and reference codes are.
 *
 * "oh two oh seven nine four six" is 0207946, not 28. Summing it would produce
 * a number that looks like a number and is not one, which is the worst
 * available failure — the gate would compare it and report a confident
 * mismatch about the wrong thing.
 */
const asDigitSequence = (words: readonly string[]): string | null => {
  // Take the longest run of single digits from the start.
  let split = 0
  while (split < words.length && SINGLE_DIGITS.has(words[split]!)) split += 1

  // "one hundred" is one value, and its "one" was just counted as a digit.
  // Give it back, or 0100 reconstructs as 01100.
  if (split > 0 && split < words.length && (words[split] ?? '') in SCALES) split -= 1

  if (split < 5) return null

  const digits = words
    .slice(0, split)
    .map((w) => (w === 'oh' || w === 'nought' ? '0' : String(UNITS[w])))
    .join('')

  if (split === words.length) return digits

  // A recogniser groups trailing digits the way a person says them: "0100" at
  // the end of a phone number comes back as "zero one hundred". Observed
  // against real Scribe output, and it varies run to run for the same audio.
  //
  // The remainder is parsed as a number and appended as written, so
  // "…six zero one hundred" reconstructs 02079460100 rather than summing to
  // 2900 — a plausible-looking number that is not a phone number at all.
  const remainder = runToNumber(words.slice(split))
  if (remainder === null) return null
  return `${digits}${remainder}`
}

/**
 * Rewrite spelled numbers as digits.
 *
 * Deliberately conservative. Where a run does not resolve cleanly it is left as
 * words, and the gate then reports the entity as missing — which is the safe
 * failure. A gate that guesses at a dose is worse than one that blocks.
 */
export const spokenToDigits = (text: string): string =>
  runs(text)
    .map(({ text: chunk, isNumber }) => {
      if (!isNumber) return chunk

      const leading = chunk.match(/^\s*/)![0]
      const trailing = chunk.match(/\s*$/)![0]
      // Punctuation inside a run is the recogniser's grouping, not meaning:
      // Scribe writes "zero two zero, seven nine four six, zero one hundred".
      // Stripped before lookup, because "zero," matches nothing and the whole
      // phone number would then be left as words.
      let words = chunk
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z]/g, ''))
        .filter(Boolean)
      if (!words.length) return chunk

      // "and" belongs inside a number ("two hundred and fifty"), never at
      // either end. Leaving it attached swallowed the "and" after a spoken
      // phone number and turned eleven digits into their sum.
      let leadingAnd = ''
      let trailingAnd = ''
      while (words[0] === 'and') { leadingAnd += 'and '; words = words.slice(1) }
      while (words.at(-1) === 'and') { trailingAnd = ` and${trailingAnd}`; words = words.slice(0, -1) }
      if (!words.length) return chunk
      const wrap = (value: string) => `${leading}${leadingAnd}${value}${trailingAnd}${trailing}`

      const sequence = asDigitSequence(words)
      if (sequence !== null) return wrap(sequence)

      const year = asYear(words)
      if (year !== null) return wrap(String(year))

      const value = runToNumber(words)
      return value === null ? chunk : wrap(String(value))
    })
    .join('')

/**
 * Recover clock times, on the *word* form and before anything else.
 *
 * Order matters here and getting it wrong is silent. "two thirty PM" run
 * through a general number parser first becomes 32 — two plus thirty — which is
 * a plausible-looking number that means nothing. A clock time is not a sum, so
 * it has to be split before the run collapses.
 *
 * The split is: first word is the hour, everything up to the meridiem is the
 * minutes. "two thirty" is 2:30, "two forty five" is 2:45, "eleven" alone is
 * 11:00.
 */
const HOUR_WORDS = Object.keys({ ...UNITS, ...ORDINALS }).filter(
  (w) => (UNITS[w] ?? ORDINALS[w] ?? 0) >= 1 && (UNITS[w] ?? ORDINALS[w] ?? 0) <= 12,
)

const TIME_WORD_PATTERN = new RegExp(
  `\\b(${HOUR_WORDS.join('|')})((?:\\s+(?:${[...Object.keys(UNITS), ...Object.keys(TENS)].join('|')}))*)` +
    `\\s*(a\\.?m\\.?|p\\.?m\\.?)\\b`,
  'gi',
)

export const recoverSpokenTimes = (text: string): string =>
  text
    // "half past two" / "quarter past two" are said, and mean something exact.
    .replace(/\bhalf\s+past\s+(\w+)/gi, (all, hour: string) => {
      const value = UNITS[hour.toLowerCase()] ?? ORDINALS[hour.toLowerCase()]
      return value === undefined ? all : `${value}:30`
    })
    .replace(/\b(?:a\s+)?quarter\s+past\s+(\w+)/gi, (all, hour: string) => {
      const value = UNITS[hour.toLowerCase()] ?? ORDINALS[hour.toLowerCase()]
      return value === undefined ? all : `${value}:15`
    })
    .replace(/\b(?:a\s+)?quarter\s+to\s+(\w+)/gi, (all, hour: string) => {
      const value = UNITS[hour.toLowerCase()] ?? ORDINALS[hour.toLowerCase()]
      return value === undefined ? all : `${(value + 11) % 12 || 12}:45`
    })
    .replace(TIME_WORD_PATTERN, (all, hourWord: string, minuteWords: string, meridiem: string) => {
      const hour = UNITS[hourWord.toLowerCase()] ?? ORDINALS[hourWord.toLowerCase()]
      if (hour === undefined) return all
      const minuteTokens = minuteWords.trim().split(/\s+/).filter(Boolean)
      const minutes = minuteTokens.length ? runToNumber(minuteTokens.map((w) => w.toLowerCase())) : 0
      // A minute value outside 0–59 means this was not a time at all. Leave it
      // alone rather than inventing one.
      if (minutes === null || minutes > 59) return all
      return `${hour}:${String(minutes).padStart(2, '0')} ${meridiem}`
    })
    .replace(/\b([01]?\d|2[0-3])\s*o'?clock/gi, (_all, hour: string) => `${hour}:00`)

/**
 * Everything, in the order a transcript needs it.
 *
 * Times first, on words. Then the general number pass, which by then has no
 * clock times left to misread as sums.
 */
export const normaliseSpokenText = (text: string): string =>
  spokenToDigits(recoverSpokenTimes(text))
    // A bare hour with a meridiem and no minutes: "11 PM" → "11:00 PM".
    //
    // The lookbehind matters. Without it this matches the "00" in an already
    // recovered "11:00 PM" and produces "11:00:00 PM" — a second pass quietly
    // corrupting the output of the first.
    .replace(
      /(?<![:\d])\b([01]?\d|2[0-3])\s*(a\.?m\.?|p\.?m\.?)\b/gi,
      (all, hour: string, meridiem: string) => `${hour}:00 ${meridiem}`,
    )
