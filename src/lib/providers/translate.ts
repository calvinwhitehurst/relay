/**
 * Translation. Pluggable — selected by TRANSLATION_PROVIDER.
 *
 * Must be swappable without touching a screen or a service.
 *
 * STUBBED — no SDK calls yet. See docs/stubbed.md.
 */
import {
  AdapterNotImplemented,
  type TranslateAdapter,
  type TranslationRequest,
  type TranslationResult,
} from './types'

class PluggableTranslate implements TranslateAdapter {
  readonly name = process.env.TRANSLATION_PROVIDER ?? 'unset'

  async translateFrame(_request: TranslationRequest): Promise<TranslationResult> {
    throw new AdapterNotImplemented(
      `translate:${this.name}`,
      'The frame is translated; typed slots and glossary terms never leave the service.',
    )
  }
}

export const translate: TranslateAdapter = new PluggableTranslate()
