/**
 * Written-language identification. Pluggable — LANGID_TEXT_PROVIDER.
 *
 * STUBBED — no SDK calls yet. See docs/stubbed.md.
 */
import { AdapterNotImplemented, type LangIdTextAdapter, type LanguageDetection } from './types'

class PluggableLangIdText implements LangIdTextAdapter {
  readonly name = process.env.LANGID_TEXT_PROVIDER ?? 'unset'

  async detect(_text: string): Promise<LanguageDetection> {
    throw new AdapterNotImplemented(
      `langid-text:${this.name}`,
      'Somali is a known weak point. Thresholds come from detector_reliability per language, never a global.',
    )
  }
}

export const langIdText: LangIdTextAdapter = new PluggableLangIdText()
