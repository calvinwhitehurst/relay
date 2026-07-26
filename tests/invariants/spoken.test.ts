/**
 * Spoken numerals → digits.
 *
 * Every case here came from a real ElevenLabs Scribe transcript of the fixture
 * letter, not from imagination. The demo adapter echoed its input and hid all
 * of them.
 */
import { describe, expect, it } from 'vitest'
import { normaliseSpokenText } from '@/lib/entities/spoken'
import { normalise, equal } from '@/lib/entities/normalise'

const same = (kind: any, a: string, b: string) => equal(normalise(kind, a), normalise(kind, b))

describe('observed Scribe output', () => {
  it.each([
    ['on twelfth August twenty twenty-six at two thirty PM', 'on 12 August 2026 at 2:30 PM'],
    ['on 12th August, twenty twenty-six', 'on 12th August, 2026'],
    ['after eleven PM the night before', 'after 11:00 PM the night before'],
    ['Take seventy-five milligrams', 'Take 75 milligrams'],
    ['Bring fourteen tablets', 'Bring 14 tablets'],
  ])('%s', (raw, expected) => {
    expect(normaliseSpokenText(raw)).toBe(expected)
  })
})

describe('a clock time is not a sum', () => {
  it('reads "two thirty PM" as 2:30, not 32', () => {
    expect(normaliseSpokenText('at two thirty PM')).toBe('at 2:30 PM')
    expect(same('time', normaliseSpokenText('two thirty PM'), '2:30pm')).toBe(true)
  })

  it.each([
    ['two forty five PM', '2:45 PM'],
    ['half past two', '2:30'],
    ['a quarter past nine AM', '9:15 AM'],
    ['eleven PM', '11:00 PM'],
  ])('%s', (raw, expected) => {
    expect(normaliseSpokenText(raw)).toBe(expected)
  })

  it('does not double-apply the bare-hour pass', () => {
    // "11:00 PM" once recovered must not become "11:00:00 PM".
    expect(normaliseSpokenText('after eleven PM')).toBe('after 11:00 PM')
  })
})

describe('a phone number is not a sum', () => {
  it('reconstructs digits read one at a time', () => {
    expect(normaliseSpokenText('call zero two zero seven nine four six zero one zero zero and ask'))
      .toContain('02079460100')
  })

  it('handles the recogniser grouping the last digits', () => {
    // Real Scribe output: "0100" comes back as "zero one hundred".
    expect(normaliseSpokenText('call zero two zero seven nine four six zero one hundred and ask'))
      .toContain('02079460100')
  })

  it('handles the recogniser inserting commas', () => {
    expect(normaliseSpokenText('call zero two zero, seven nine four six, zero one hundred and ask'))
      .toContain('02079460100')
  })

  it('does not swallow the "and" that follows', () => {
    // Leaving "and" inside the run summed eleven digits into 29.
    expect(normaliseSpokenText('call zero two zero seven nine four six zero one zero zero and ask'))
      .toMatch(/and ask/)
  })
})

describe('conservative where it should be', () => {
  it('does not read "twenty six milligrams" as a year', () => {
    expect(normaliseSpokenText('twenty six milligrams')).toBe('26 milligrams')
  })

  it('still reads "twenty twenty-six" as a year', () => {
    expect(normaliseSpokenText('twenty twenty-six')).toBe('2026')
  })

  it('handles hundreds inside a dose', () => {
    expect(normaliseSpokenText('two hundred and fifty milligrams')).toBe('250 milligrams')
  })

  it('leaves unparseable runs as words, so the gate blocks rather than guesses', () => {
    expect(normaliseSpokenText('a few tablets')).toBe('a few tablets')
  })
})

describe('round-trip equivalence', () => {
  it('makes spoken and written forms compare equal', () => {
    expect(same('time', normaliseSpokenText('two thirty PM'), '2:30pm')).toBe(true)
    expect(same('date', normaliseSpokenText('twelfth August twenty twenty-six'), '12 August 2026')).toBe(true)
    expect(same('dose', normaliseSpokenText('seventy-five milligrams'), '75mg')).toBe(true)
    expect(same('quantity', normaliseSpokenText('fourteen tablets'), '14 tablets')).toBe(true)
  })
})
