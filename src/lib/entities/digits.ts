/**
 * Digit normalisation across the scripts in the demo language set.
 *
 * This exists because of one decision: an Urdu rendition writes 2:30pm as
 * ۲:۳۰. The source and a correct rendition of it share no characters, so a
 * string comparison in the safety gate would either block every translation or
 * catch nothing.
 *
 * Nothing here decides whether two values match. It only gets both sides into
 * a form that can be parsed. The comparison happens on parsed semantic values.
 */

/** Digit ranges by script. Each entry's index is the digit's value. */
const DIGIT_SETS: Record<string, string> = {
  // Extended Arabic-Indic. Urdu, Persian.
  extArabicIndic: '۰۱۲۳۴۵۶۷۸۹',
  // Arabic-Indic. Arabic.
  arabicIndic: '٠١٢٣٤٥٦٧٨٩',
  // Gurmukhi. Punjabi as written in India.
  gurmukhi: '੦੧੨੩੪੫੬੭੮੯',
  // Bengali/Assamese. Present because the hero patient's record says bn.
  bengali: '০১২৩৪৫৬৭৮৯',
  devanagari: '०१२३४५६७८९',
}

const TO_ASCII = new Map<string, string>()
for (const set of Object.values(DIGIT_SETS)) {
  for (let value = 0; value < 10; value += 1) {
    TO_ASCII.set(set[value]!, String(value))
  }
}

/** Numeral systems a rendition may be rendered in. Recorded on the rendition
 *  row so a re-gate reproduces the same output. */
export type NumeralSystem = 'latn' | 'arab' | 'guru' | 'beng'

const FROM_ASCII: Record<NumeralSystem, string> = {
  latn: '0123456789',
  arab: DIGIT_SETS.extArabicIndic!,
  guru: DIGIT_SETS.gurmukhi!,
  beng: DIGIT_SETS.bengali!,
}

/**
 * Rewrite every non-ASCII digit as its ASCII equivalent, leaving everything
 * else untouched. Also folds Arabic-Indic and Extended Arabic-Indic decimal
 * separators, which matter for doses: ٥٫٥ mg is 5.5 mg.
 */
export const toAsciiDigits = (input: string): string => {
  let out = ''
  for (const char of input) {
    const ascii = TO_ASCII.get(char)
    if (ascii !== undefined) {
      out += ascii
      continue
    }
    // Arabic decimal separator (U+066B) and thousands separator (U+066C).
    if (char === '٫') {
      out += '.'
      continue
    }
    if (char === '٬') {
      continue
    }
    out += char
  }
  return out
}

/** Render ASCII digits in a target numeral system. Used when producing a
 *  rendition, never when comparing one. */
export const toNumeralSystem = (input: string, system: NumeralSystem): string => {
  const digits = FROM_ASCII[system]
  if (system === 'latn') return input
  return input.replace(/[0-9]/g, (d) => digits[Number(d)]!)
}

/** Whether a string contains digits from more than one script. A rendition
 *  that mixes numeral systems is a rendering defect, not a style choice — it
 *  is also unreadable to the person it was rendered for. */
export const hasMixedNumerals = (input: string): boolean => {
  const scripts = new Set<string>()
  for (const char of input) {
    if (/[0-9]/.test(char)) {
      scripts.add('latn')
      continue
    }
    for (const [name, set] of Object.entries(DIGIT_SETS)) {
      if (set.includes(char)) scripts.add(name)
    }
  }
  return scripts.size > 1
}
