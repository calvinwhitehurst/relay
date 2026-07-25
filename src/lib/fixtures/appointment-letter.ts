/**
 * The v0 fixture letter (docs/decisions.md D9).
 *
 * An appointment and preparation letter, because it carries every entity class
 * the gate checks — a date, a time, a location, a dose, a quantity and a phone
 * number — and because the persona set and the 60-second film both put the
 * hero patient on a pre-operative pathway.
 *
 * Everything is visibly synthetic. No plausible NHS number, no real trust name.
 */
import type { Payload } from '../payload/types'

export const APPOINTMENT_LETTER: Payload = {
  id: 'PL-APPT-01',
  type: 'inform',
  safetyClass: 'routine',
  frame: [
    'Your [[procedure]] is on {{appt_date}} at {{appt_time}}.',
    'Please come to {{location}}.',
    'Do not eat anything after {{fast_from}} the night before.',
    'Take {{dose}} of your usual [[anticoagulant]] with a sip of water.',
    'Bring {{tablet_count}} with you.',
    'If you cannot come, call {{phone}} and ask for {{contact}}.',
  ].join(' '),
  slots: [
    { id: 'appt_date', kind: 'date', value: '12 August 2026', label: 'Appointment date' },
    { id: 'appt_time', kind: 'time', value: '2:30pm', label: 'Appointment time' },
    { id: 'location', kind: 'location', value: 'Northfield Day Unit', label: 'Where to go' },
    { id: 'fast_from', kind: 'time', value: '11:00pm', label: 'Stop eating from' },
    { id: 'dose', kind: 'dose', value: '75mg', label: 'Dose' },
    { id: 'tablet_count', kind: 'quantity', value: '14 tablets', label: 'How many to bring' },
    { id: 'phone', kind: 'phone', value: '020 7946 0100', label: 'Phone number' },
    { id: 'contact', kind: 'named_contact', value: 'the day unit team', label: 'Ask for' },
  ],
  glossary: [
    {
      id: 'procedure',
      term: 'cataract operation',
      approved: {
        ur: 'موتیا بند کا آپریشن',
        pl: 'operacja zaćmy',
        so: 'qalliinka indhaha',
        pa: 'ਮੋਤੀਆਬਿੰਦ ਦਾ ਆਪਰੇਸ਼ਨ',
      },
    },
    {
      id: 'anticoagulant',
      term: 'blood-thinning medicine',
      approved: {
        ur: 'خون پتلا کرنے والی دوا',
        pl: 'lek rozrzedzający krew',
        so: 'dawada dhiigga khafiifisa',
        // Punjabi is deliberately absent. A term with no approved translation
        // is not free-translated — the rendition blocks and routes to a human.
        // This is the guard being visible rather than theoretical.
      },
    },
  ],
}
