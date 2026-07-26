import { useState } from 'react'
import { Signal, Wifi, Battery } from 'lucide-react'

interface Message {
  id: string
  from: 'service' | 'patient'
  text: string
  time: string
  isCorrection?: boolean
}

const THREAD_NORMAL: Message[] = [
  {
    id: 'm1',
    from: 'service',
    text: 'Your eye operation is Tue 12 Aug at 7:30am at St. Thomas\'s Hospital, Day Surgery, Level 2.\n\nDo not eat or drink after midnight on Mon 11 Aug.\n\nReply YES to confirm or CALL to speak to someone.',
    time: '09:14',
  },
  {
    id: 'm2',
    from: 'patient',
    text: 'YES',
    time: '09:41',
  },
  {
    id: 'm3',
    from: 'service',
    text: 'Thank you. Your appointment is confirmed.\n\nIf anything changes, reply CALL or phone 020 7188 7188.',
    time: '09:41',
  },
]

const THREAD_CORRECTION: Message[] = [
  {
    id: 'c1',
    from: 'service',
    text: 'Your eye operation is Tue 12 Aug at 9:30am at St. Thomas\'s Hospital, Day Surgery, Level 2.\n\nDo not eat or drink after midnight on Mon 11 Aug.\n\nReply YES to confirm or CALL to speak to someone.',
    time: 'Tue 09:14',
  },
  {
    id: 'c2',
    from: 'patient',
    text: 'YES',
    time: 'Tue 09:52',
  },
  {
    id: 'c3',
    from: 'service',
    isCorrection: true,
    text: 'CORRECTION: The message sent on Tuesday about your eye operation had an error. Please ignore it.\n\nCorrect information: your operation is Tue 12 Aug at 7:30am — not 9:30am.\n\nDo not eat or drink after midnight on Mon 11 Aug.\n\nReply YES to confirm the correct time, or CALL to speak to someone.',
    time: 'Wed 14:07',
  },
  {
    id: 'c4',
    from: 'patient',
    text: 'Yes confirmed',
    time: 'Wed 14:19',
  },
  {
    id: 'c5',
    from: 'service',
    text: 'Thank you. Your appointment is confirmed for Tue 12 Aug at 7:30am.\n\nIf anything changes, reply CALL or phone 020 7188 7188.',
    time: 'Wed 14:19',
  },
]

function PhoneMockup({ thread, title }: { thread: Message[]; title: string }) {
  return (
    <div
      style={{
        width: '340px',
        flexShrink: 0,
        background: '#1c1c1e',
        borderRadius: '44px',
        padding: '12px',
        boxShadow: '0 24px 64px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {/* Screen */}
      <div
        style={{
          background: '#f2f2f7',
          borderRadius: '36px',
          overflow: 'hidden',
          height: '680px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Status bar */}
        <div
          style={{
            background: '#ffffff',
            padding: '14px 20px 4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: '13px', fontWeight: 600, fontFamily: 'var(--font-family-base)', color: '#1c1c1e' }}>9:41</span>
          <div style={{ width: '120px', height: '28px', background: '#1c1c1e', borderRadius: '14px' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#1c1c1e' }}>
            <Signal size={13} />
            <Wifi size={13} />
            <Battery size={13} />
          </div>
        </div>

        {/* Message header */}
        <div
          style={{
            background: '#ffffff',
            padding: 'var(--space-3) var(--space-4)',
            borderBottom: '1px solid #e5e5ea',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: 0, fontSize: '11px', color: '#8e8e93', fontFamily: 'var(--font-family-base)' }}>Messages</p>
          <p style={{ margin: '2px 0 0', fontSize: '17px', fontWeight: 600, color: '#1c1c1e', fontFamily: 'var(--font-family-base)' }}>
            St. Thomas's Hospital
          </p>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#005eb8', fontFamily: 'var(--font-family-base)' }}>
            Verified health contact
          </p>
        </div>

        {/* Thread label */}
        <div style={{ padding: '8px 16px', textAlign: 'center' }}>
          <span style={{ fontSize: '11px', color: '#8e8e93', fontFamily: 'var(--font-family-base)', background: '#e5e5ea', padding: '3px 8px', borderRadius: '8px' }}>
            {title}
          </span>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {thread.map((msg) => (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: msg.from === 'patient' ? 'flex-end' : 'flex-start',
                gap: '2px',
              }}
            >
              {msg.isCorrection && (
                <div
                  style={{
                    width: '100%',
                    textAlign: 'center',
                    marginBottom: '4px',
                  }}
                >
                  <span style={{ fontSize: '11px', color: '#ff9500', background: '#fff3e0', padding: '3px 8px', borderRadius: '8px', fontWeight: 600, fontFamily: 'var(--font-family-base)' }}>
                    Correction sent
                  </span>
                </div>
              )}
              <div
                style={{
                  maxWidth: '80%',
                  padding: '10px 14px',
                  borderRadius: msg.from === 'patient' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  background: msg.from === 'patient'
                    ? '#005eb8'
                    : msg.isCorrection
                    ? '#fff3e0'
                    : '#ffffff',
                  color: msg.from === 'patient' ? '#ffffff' : '#1c1c1e',
                  fontSize: '15px',
                  fontFamily: 'var(--font-family-base)',
                  lineHeight: '1.45',
                  whiteSpace: 'pre-line',
                  border: msg.isCorrection ? '1.5px solid #ff9500' : 'none',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                }}
              >
                {msg.text}
              </div>
              <span style={{ fontSize: '11px', color: '#8e8e93', fontFamily: 'var(--font-family-base)', padding: '0 4px' }}>
                {msg.time}
              </span>
            </div>
          ))}
        </div>

        {/* Input bar */}
        <div
          style={{
            background: '#ffffff',
            borderTop: '1px solid #e5e5ea',
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <div
            style={{
              flex: 1,
              background: '#f2f2f7',
              borderRadius: '18px',
              padding: '8px 14px',
              fontSize: '15px',
              color: '#8e8e93',
              fontFamily: 'var(--font-family-base)',
            }}
          >
            Reply YES, NO or CALL…
          </div>
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: '#005eb8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ color: '#fff', fontSize: '14px' }}>↑</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PatientSMS() {
  const [activeThread, setActiveThread] = useState<'normal' | 'correction'>('normal')

  return (
    <div
      style={{
        fontFamily: 'var(--font-family-base)',
        background: 'var(--color-grey-50)',
        minHeight: '100%',
        padding: 'var(--space-8)',
      }}
    >
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
          Relay · Patient-facing · SMS
        </p>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-900)' }}>
          SMS conversation — phone mockup
        </h1>
        <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
          Patient: Amara Okafor · Eye surgery pathway · Same appointment, same patient — demonstrating two scenarios
        </p>
      </div>

      {/* Toggle */}
      <div
        style={{
          display: 'inline-flex',
          background: 'var(--color-grey-100)',
          borderRadius: 'var(--radius-lg)',
          padding: '3px',
          marginBottom: 'var(--space-8)',
          gap: '3px',
        }}
      >
        {[
          { key: 'normal', label: 'Confirmation thread' },
          { key: 'correction', label: 'Correction thread' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveThread(key as 'normal' | 'correction')}
            style={{
              padding: 'var(--space-2) var(--space-5)',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: activeThread === key ? 'var(--color-white)' : 'transparent',
              color: activeThread === key ? 'var(--color-grey-900)' : 'var(--color-grey-500)',
              fontWeight: activeThread === key ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: 'var(--font-family-base)',
              cursor: 'pointer',
              boxShadow: activeThread === key ? 'var(--shadow-sm)' : 'none',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <PhoneMockup
          thread={activeThread === 'normal' ? THREAD_NORMAL : THREAD_CORRECTION}
          title={activeThread === 'normal' ? 'Appointment confirmation' : 'Correction + reconfirmation'}
        />

        {/* Annotation */}
        <div style={{ maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
            {activeThread === 'normal' ? 'What this shows' : 'Correction flow'}
          </h2>
          {activeThread === 'normal' ? (
            <ul style={{ margin: 0, padding: '0 0 0 var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {[
                'Action-first: the appointment date and time lead. No greeting, no preamble.',
                'Sender is a named, recognisable contact — "St. Thomas\'s Hospital" — not an anonymous short code.',
                'Each message is a single short action, not a paragraph.',
                'A clear path to a real person is in every service message: "Reply CALL to speak to someone."',
                'The patient\'s reply (YES) triggers an immediate confirmation — the loop is closed.',
              ].map((point) => (
                <li key={point} style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-snug)' }}>
                  {point}
                </li>
              ))}
            </ul>
          ) : (
            <ul style={{ margin: 0, padding: '0 0 0 var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {[
                'The correction opens with "CORRECTION:" — the word is first, not buried.',
                'It names the original wrong message by date ("Tuesday") so the patient can identify it.',
                'It says explicitly "please ignore it" before giving the correct information.',
                'The correct information is repeated in full — the patient does not need to remember the original.',
                'The patient\'s reconfirmation ("Yes confirmed") triggers a fresh confirmation of the corrected time.',
              ].map((point) => (
                <li key={point} style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-snug)' }}>
                  {point}
                </li>
              ))}
            </ul>
          )}

          <div
            style={{
              padding: 'var(--space-4)',
              background: 'var(--color-white)',
              border: `var(--border-width-sm) solid var(--border-color-default)`,
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)' }}>Channel: SMS</p>
            <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Rendered from: Plain language (auto)</p>
            <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Safety gate: Pass — all entities verified</p>
            <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Patient: Amara Okafor · No recorded communication adjustment</p>
          </div>
        </div>
      </div>
    </div>
  )
}
