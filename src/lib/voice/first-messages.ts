/**
 * Per-language automated-service disclosures (CLAUDE.md invariant 5).
 *
 * The voice agent identifies itself as automated in its FIRST SENTENCE, in the
 * patient's language, every time. This is implemented as a per-language
 * `first_message` on the agent — never as a system prompt instruction, because
 * a prompt instruction can be edited away, ignored under load, or lost when
 * someone tunes the persona. A first message is a fixed string the agent
 * speaks before the model is involved at all.
 *
 * From persona P1's trust profile: neutral if declared, actively hostile if
 * discovered. Being misled once ends the channel permanently.
 *
 * Copy rules, from the content guidelines and P1's calibration:
 *   - Name the machine. "This is an automated call", not "Hi there!"
 *   - Say it first. Not after the greeting, not after the reason for calling.
 *   - Never reassure. The disclosure states a fact; it does not soften one.
 */

export interface FirstMessage {
  language: string
  text: string
  /**
   * Whether a native speaker has signed this off.
   *
   * All of these are currently FALSE. They are machine-drafted and must not
   * reach a patient in that state — build-readiness §5 is explicit that voice
   * quality is verified with a native speaker, not by listening yourself. A
   * poorly worded disclosure is worse than none, because it signals the
   * service did not care enough to check.
   */
  verified: boolean
  verifiedBy?: string
}

const ORG = 'Northfield Community Health'

export const FIRST_MESSAGES: readonly FirstMessage[] = [
  {
    language: 'en',
    text: `This is an automated call from ${ORG}. You are speaking to a computer, not a person.`,
    verified: false,
  },
  {
    language: 'ur',
    text: 'یہ نارتھ فیلڈ کمیونٹی ہیلتھ کی جانب سے ایک خودکار کال ہے۔ آپ کسی شخص سے نہیں، ایک کمپیوٹر سے بات کر رہے ہیں۔',
    verified: false,
  },
  {
    language: 'pl',
    text: `To jest automatyczne połączenie z ${ORG}. Rozmawiasz z komputerem, nie z osobą.`,
    verified: false,
  },
  {
    language: 'so',
    text: `Kani waa wac otomaatig ah oo ka yimid ${ORG}. Waxaad la hadlaysaa kombuyuutar, ma aha qof.`,
    verified: false,
  },
  {
    language: 'pa',
    text: 'ਇਹ ਨੌਰਥਫੀਲਡ ਕਮਿਊਨਿਟੀ ਹੈਲਥ ਵੱਲੋਂ ਇੱਕ ਆਟੋਮੈਟਿਕ ਕਾਲ ਹੈ। ਤੁਸੀਂ ਕਿਸੇ ਵਿਅਕਤੀ ਨਾਲ ਨਹੀਂ, ਇੱਕ ਕੰਪਿਊਟਰ ਨਾਲ ਗੱਲ ਕਰ ਰਹੇ ਹੋ।',
    verified: false,
  },
  {
    language: 'bn',
    text: 'এটি নর্থফিল্ড কমিউনিটি হেলথ থেকে একটি স্বয়ংক্রিয় কল। আপনি একজন ব্যক্তির সাথে নয়, একটি কম্পিউটারের সাথে কথা বলছেন।',
    verified: false,
  },
]

/**
 * Languages the ElevenLabs **Agents platform** accepts as a language preset.
 *
 * Reported by the API itself, which rejects anything outside this list:
 *   en zh es hi pt fr de ja ar ko id it nl tr pl ru sv tl ms ro uk el cs da
 *   fi bg hr sk ta vi no hu pt-br fil
 *
 * From the demo set that leaves **English and Polish**. Urdu, Punjabi, Somali,
 * Bengali and Sylheti are all rejected — see docs/decisions.md N7.
 */
export const AGENT_LANGUAGES = ['en', 'pl'] as const

/**
 * Languages that one-way synthesis covers, via eleven_v3 direct
 * text-to-speech. Verified against the live API rather than the docs.
 *
 * This is a wider set than the agent supports, and the gap is the whole point:
 * an audio *rendition* of a letter can be voiced in Urdu, while a two-way
 * *conversation* in Urdu cannot happen. One is a recording, the other is a
 * product capability we do not have.
 */
export const TTS_LANGUAGES = ['en', 'ur', 'pl', 'so', 'pa', 'bn'] as const

/**
 * Languages with a recorded need that the agent cannot serve, and which
 * therefore resolve to a live interpreter.
 *
 * This is a channel class change, structurally identical to BSL: re-rendering
 * cannot fix it, because the problem is not the format of the message but the
 * absence of a machine that can hold the conversation. Routing these to an
 * English agent and hoping would be the exact failure the product exists to
 * make visible.
 */
export const AGENT_UNSUPPORTED = ['ur', 'so', 'pa', 'bn', 'syl'] as const

export const agentCanSpeak = (language: string): boolean =>
  (AGENT_LANGUAGES as readonly string[]).includes(language)

/** @deprecated Use AGENT_LANGUAGES or TTS_LANGUAGES — the distinction matters. */
export const VOICE_LANGUAGES = TTS_LANGUAGES

export const firstMessageFor = (language: string): FirstMessage => {
  const found = FIRST_MESSAGES.find((m) => m.language === language)
  if (!found) {
    throw new Error(
      `no first_message configured for "${language}". The agent must identify itself as ` +
        'automated in the first sentence, in the patient\'s language, every time. ' +
        'A language with no disclosure has no agent path — see invariant 5.',
    )
  }
  return found
}

/**
 * Startup assertion. Fails the build if any configured voice language lacks a
 * disclosure. Called from the agent provisioning script and from the invariant
 * tests.
 */
export const assertEveryLanguageHasDisclosure = (): void => {
  // Every language we can speak at all — agent or one-way audio — needs a
  // disclosure. An audio rendition delivered by phone is still an automated
  // contact and still has to say so.
  const missing = TTS_LANGUAGES.filter(
    (language) => !FIRST_MESSAGES.some((m) => m.language === language),
  )
  if (missing.length) {
    throw new Error(
      `languages configured for voice with no first_message: ${missing.join(', ')}. ` +
        'Invariant 5 is not satisfiable for these and the agent must not be provisioned.',
    )
  }

  const empty = FIRST_MESSAGES.filter((m) => m.text.trim().length === 0)
  if (empty.length) {
    throw new Error(`empty first_message for: ${empty.map((m) => m.language).join(', ')}`)
  }
}

/** Disclosures still awaiting native-speaker sign-off. Surfaced on the demo
 *  stub overlay rather than quietly shipped. */
export const unverifiedDisclosures = (): readonly FirstMessage[] =>
  FIRST_MESSAGES.filter((m) => !m.verified)
