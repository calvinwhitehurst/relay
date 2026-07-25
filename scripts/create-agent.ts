/**
 * Provisions the ElevenLabs voice agent.
 *
 * Done in code rather than through the dashboard so that the per-language
 * disclosure is versioned, reviewable and reproducible. Invariant 5 says the
 * agent identifies itself as automated in its first sentence every time — a
 * setting clicked into a UI cannot be code-reviewed, and cannot be asserted on
 * in a test.
 *
 * Run:  npm run agent:create
 * Then: paste the printed id into ELEVENLABS_AGENT_ID in .env.local
 *
 * Idempotent-ish: pass --replace to delete an existing agent of the same name
 * first, so re-running does not litter the account.
 */
import { readFileSync } from 'node:fs'
import {
  AGENT_LANGUAGES,
  AGENT_UNSUPPORTED,
  assertEveryLanguageHasDisclosure,
  firstMessageFor,
  unverifiedDisclosures,
} from '../src/lib/voice/first-messages'

const AGENT_NAME = 'Relay — patient contact (SYNTHETIC DEMO)'
const API = 'https://api.elevenlabs.io/v1'

const env = () => {
  const raw = readFileSync('.env.local', 'utf8')
  const map = new Map<string, string>()
  for (const line of raw.split('\n')) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (match) map.set(match[1]!, match[2]!.trim())
  }
  return map
}

const call = async (key: string, path: string, init?: RequestInit) => {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'xi-api-key': key, 'content-type': 'application/json', ...(init?.headers ?? {}) },
  })
  const text = await response.text()
  if (!response.ok) {
    throw new Error(`${init?.method ?? 'GET'} ${path} → ${response.status}\n${text}`)
  }
  return text ? JSON.parse(text) : null
}

const main = async () => {
  // Invariant 5's startup assertion. Nothing is provisioned if a configured
  // language has no disclosure.
  assertEveryLanguageHasDisclosure()

  const key = env().get('ELEVENLABS_API_KEY')
  if (!key) throw new Error('ELEVENLABS_API_KEY missing from .env.local')

  if (process.argv.includes('--replace')) {
    const existing = await call(key, '/convai/agents')
    for (const agent of existing.agents ?? []) {
      if (agent.name === AGENT_NAME) {
        await call(key, `/convai/agents/${agent.agent_id}`, { method: 'DELETE' })
        console.log(`removed previous agent ${agent.agent_id}`)
      }
    }
  }

  const english = firstMessageFor('en')

  // Per-language overrides. Each carries its own first message, so the
  // disclosure is spoken in the patient's language rather than translated at
  // runtime by the model.
  const languagePresets: Record<string, unknown> = {}
  for (const language of AGENT_LANGUAGES) {
    if (language === 'en') continue
    languagePresets[language] = {
      overrides: {
        agent: {
          first_message: firstMessageFor(language).text,
          language,
        },
        // The base agent runs an English-only model, so every non-English
        // preset overrides to the multilingual one.
        tts: { model_id: 'eleven_flash_v2_5' },
      },
    }
  }

  const body = {
    name: AGENT_NAME,
    conversation_config: {
      agent: {
        first_message: english.text,
        language: 'en',
        prompt: {
          prompt: [
            'You are an automated assistant for a synthetic demonstration of a patient',
            'communications platform. All patients and appointments are fictional.',
            '',
            'You confirm appointment attendance and capture short structured answers.',
            '',
            'Absolute limits:',
            '- You never assess, characterise, rate or triage a symptom.',
            '- You never tell anyone their symptoms are or are not serious.',
            '- You never give clinical advice. Anything clinical routes to a named human.',
            '- If a field is unclear, ask again. Never guess a value.',
            '- You speak one instruction at a time and wait.',
          ].join('\n'),
          llm: 'gemini-2.0-flash',
          temperature: 0.1,
        },
      },
      tts: {
        // NOT eleven_v3, despite it being the only model that genuinely covers
        // the demo language set. v3 ("Expressive TTS") is blocked for agents on
        // the Creator tier — the API returns feature_not_available — while
        // remaining available for direct text-to-speech.
        //
        // So the audio *renditions* can be voiced in Urdu, Punjabi, Somali and
        // Bengali, and the voice *agent* cannot. Flash v2.5 officially covers
        // English and Polish out of our set. It will happily return audio for
        // Urdu too, which is the trap: a 200 and a plausible-sounding file is
        // not the same as correct pronunciation.
        //
        // See docs/decisions.md N7.
        // An English-language agent is required to use turbo or flash v2 —
        // the API rejects anything else outright. Non-English presets override
        // this to flash v2.5 below.
        model_id: 'eleven_flash_v2',
      },
      asr: {
        quality: 'high',
      },
      language_presets: languagePresets,
    },
  }

  const created = await call(key, '/convai/agents/create', {
    method: 'POST',
    body: JSON.stringify(body),
  })

  const id = created.agent_id ?? created.id
  console.log(`\nAgent created.\n\n  ELEVENLABS_AGENT_ID=${id}\n`)
  console.log(`  name:      ${AGENT_NAME}`)
  console.log(`  languages: ${AGENT_LANGUAGES.join(', ')}`)
  console.log(`  tts model: eleven_flash_v2_5`)
  console.log(
    `\n  ${AGENT_UNSUPPORTED.join(', ')} are not supported by the agent platform and` +
      '\n  resolve to a live interpreter — a channel class change, like BSL.',
  )

  const unverified = unverifiedDisclosures()
  if (unverified.length) {
    console.log(
      `\n  ${unverified.length} disclosures are machine-drafted and` +
        ' await native-speaker sign-off:',
    )
    for (const message of unverified) console.log(`    ${message.language}  ${message.text}`)
    console.log('\n  Logged in docs/first-messages.requested.md.')
  }
}

main().catch((error) => {
  console.error(`\n${error.message}\n`)
  process.exit(1)
})
