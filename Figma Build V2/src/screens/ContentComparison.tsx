import { useState } from 'react'
import { Flag, CheckCircle2, ShieldCheck, MessageSquare, X } from 'lucide-react'

const MESSAGE_VERSIONS = [
  {
    key: 'plain',
    label: 'Plain language',
    lang: 'en',
    content: `Your eye operation is on Tuesday 12 August at 7:30am.

Do not eat or drink anything after midnight on Monday 11 August.

Arrive at the Day Surgery Unit, Level 2, St. Thomas's Hospital, by 7:00am.

Bring this letter with you.

If you need to change or cancel your appointment, call 020 7188 7188 as soon as possible. Do not eat before calling if you are unsure whether your appointment is going ahead.`,
  },
  {
    key: 'easy-read',
    label: 'Easy read',
    lang: 'en',
    content: `YOUR EYE OPERATION

When is it?
Tuesday 12 August
Time: 7:30 in the morning

Where do you need to go?
Day Surgery Unit
Level 2
St. Thomas's Hospital

What should you do?
Stop eating and drinking after midnight on Monday 11 August.
Arrive by 7:00am.
Bring this letter.

Need help?
Call 020 7188 7188.`,
  },
  {
    key: 'large-print',
    label: 'Large print',
    lang: 'en',
    content: `YOUR EYE OPERATION IS ON:

Tuesday 12 August
at 7:30am

DO NOT EAT OR DRINK after midnight
on Monday 11 August.

Go to: Day Surgery Unit, Level 2,
St. Thomas's Hospital

Arrive by 7:00am.
Bring this letter.

Questions? Call: 020 7188 7188`,
  },
  {
    key: 'bengali',
    label: 'Bengali translation',
    lang: 'bn',
    content: `আপনার চোখের অপারেশন:

মঙ্গলবার ১২ আগস্ট
সকাল ৭:৩০ মিনিটে

সোমবার ১১ আগস্ট রাত ১২টার পর কিছু খাবেন না বা পান করবেন না।

কোথায় যাবেন:
ডে সার্জারি ইউনিট, লেভেল ২,
সেন্ট থমাস হাসপাতাল

সকাল ৭:০০ মিনিটের মধ্যে পৌঁছান।
এই চিঠিটি সাথে আনুন।

প্রশ্ন আছে? ফোন করুন: ০২০ ৭১৮৮ ৭১৮৮`,
    backTranslation: `Your eye operation:

Tuesday 12 August
at 7:30 in the morning

Do not eat or drink after midnight on Monday 11 August.

Where to go:
Day Surgery Unit, Level 2,
St. Thomas's Hospital

Arrive by 7:00 in the morning.
Bring this letter with you.

Questions? Call: 020 7188 7188`,
  },
  {
    key: 'audio',
    label: 'Audio — transcript',
    lang: 'en',
    content: `[Audio message — St. Thomas's Hospital — read at 80 words per minute]

Hello. This is a message about your eye operation.

Your operation is on Tuesday the twelfth of August, at seven thirty in the morning.

Please do not eat or drink anything after midnight on Monday the eleventh of August.

Please arrive at the Day Surgery Unit on Level Two of St. Thomas's Hospital by seven o'clock in the morning.

Please bring this letter, or the reference number on it, with you.

If you have any questions or need to change your appointment, please call zero two zero, seven one eight eight, seven one eight eight.

[End of message]`,
  },
]

interface FlagState {
  key: string
  comment: string
}

export default function ContentComparison() {
  const [flags, setFlags] = useState<FlagState[]>([])
  const [flagging, setFlagging] = useState<string | null>(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [showBackTranslation, setShowBackTranslation] = useState(false)

  const submitFlag = (key: string) => {
    if (!commentDraft.trim()) return
    setFlags((prev) => [...prev.filter((f) => f.key !== key), { key, comment: commentDraft }])
    setFlagging(null)
    setCommentDraft('')
  }
  const removeFlag = (key: string) => setFlags((prev) => prev.filter((f) => f.key !== key))

  return (
    <div style={{ fontFamily: 'var(--font-family-base)', background: 'var(--color-grey-50)', minHeight: '100%' }}>
      {/* Header */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: 'var(--space-5) var(--space-8)',
        }}
      >
        <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>Relay · Content QA</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-tight)' }}>
              Appointment letter — eye surgery
            </h1>
            <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
              Payload ID: #7742 · 5 versions · Created 24 Jul 2026
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showBackTranslation}
                onChange={(e) => setShowBackTranslation(e.target.checked)}
                style={{ accentColor: 'var(--color-nhs-blue)' }}
              />
              Show back-translation
            </label>
            <button
              style={{
                padding: 'var(--space-2) var(--space-4)',
                background: flags.length > 0 ? 'var(--color-grey-200)' : 'var(--color-green)',
                color: flags.length > 0 ? 'var(--color-grey-700)' : 'var(--color-white)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--font-size-sm)',
                fontFamily: 'var(--font-family-base)',
                fontWeight: 'var(--font-weight-semibold)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
              }}
            >
              <CheckCircle2 size={14} />
              {flags.length > 0 ? `${flags.length} version${flags.length > 1 ? 's' : ''} flagged` : 'Approve all versions'}
            </button>
          </div>
        </div>

        {/* Auto-verified notice */}
        <div
          style={{
            marginTop: 'var(--space-4)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-green-light)',
            border: `var(--border-width-sm) solid var(--color-green)`,
            borderRadius: 'var(--radius-md)',
          }}
        >
          <ShieldCheck size={16} color="var(--color-green)" />
          <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)' }}>
            <strong>Critical details automatically verified as identical across all versions:</strong> date (Tue 12 Aug), time (7:30am), location (Day Surgery Unit, Level 2, St. Thomas's Hospital), telephone (020 7188 7188). Your job is to review tone, warmth, and clarity — not to fact-check.
          </p>
        </div>
      </div>

      {/* Column layout */}
      <div style={{ padding: 'var(--space-4) var(--space-8)', overflowX: 'auto' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${MESSAGE_VERSIONS.length}, minmax(260px, 1fr))`,
            gap: 'var(--space-3)',
            minWidth: '1200px',
          }}
        >
          {MESSAGE_VERSIONS.map((v) => {
            const flagged = flags.find((f) => f.key === v.key)
            return (
              <div
                key={v.key}
                style={{
                  background: 'var(--color-white)',
                  border: flagged ? `var(--border-width-md) solid var(--color-amber)` : `var(--border-width-sm) solid var(--border-color-default)`,
                  borderRadius: 'var(--radius-xl)',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Column header */}
                <div
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: flagged ? 'var(--color-amber-light)' : 'var(--color-grey-50)',
                    borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                    {v.label}
                  </span>
                  {flagged ? (
                    <button
                      onClick={() => removeFlag(v.key)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '3px 6px',
                        borderRadius: 'var(--radius-sm)',
                        border: `var(--border-width-sm) solid var(--color-amber)`,
                        background: 'var(--color-amber-light)',
                        color: 'var(--color-amber)',
                        fontSize: 'var(--font-size-xs)',
                        fontFamily: 'var(--font-family-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        cursor: 'pointer',
                      }}
                    >
                      <Flag size={10} />
                      Flagged
                      <X size={10} />
                    </button>
                  ) : (
                    <button
                      onClick={() => { setFlagging(v.key); setCommentDraft('') }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '3px 6px',
                        borderRadius: 'var(--radius-sm)',
                        border: `var(--border-width-sm) solid var(--border-color-default)`,
                        background: 'transparent',
                        color: 'var(--color-grey-500)',
                        fontSize: 'var(--font-size-xs)',
                        fontFamily: 'var(--font-family-base)',
                        cursor: 'pointer',
                      }}
                    >
                      <Flag size={10} />
                      Flag
                    </button>
                  )}
                </div>

                {/* Flag form */}
                {flagging === v.key && (
                  <div style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: `var(--border-width-sm) solid var(--border-color-default)`, background: 'var(--color-amber-light)' }}>
                    <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                      Flag for review — note what needs improving:
                    </p>
                    <textarea
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      placeholder="e.g. Tone feels too clinical for this patient group. The phrase 'nil by mouth' may not be understood."
                      style={{
                        width: '100%',
                        padding: 'var(--space-2)',
                        border: `var(--border-width-sm) solid var(--border-color-default)`,
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--font-size-xs)',
                        fontFamily: 'var(--font-family-base)',
                        resize: 'vertical',
                        minHeight: '60px',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                    <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                      <button
                        onClick={() => submitFlag(v.key)}
                        disabled={!commentDraft.trim()}
                        style={{
                          flex: 1,
                          padding: 'var(--space-2)',
                          borderRadius: 'var(--radius-md)',
                          border: 'none',
                          background: commentDraft.trim() ? 'var(--color-amber)' : 'var(--color-grey-200)',
                          color: commentDraft.trim() ? 'var(--color-white)' : 'var(--color-grey-500)',
                          fontSize: 'var(--font-size-xs)',
                          fontFamily: 'var(--font-family-base)',
                          fontWeight: 'var(--font-weight-semibold)',
                          cursor: commentDraft.trim() ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 'var(--space-1)',
                        }}
                      >
                        <MessageSquare size={11} />
                        Send flag
                      </button>
                      <button
                        onClick={() => setFlagging(null)}
                        style={{ padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-md)', border: `var(--border-width-sm) solid var(--border-color-default)`, background: 'var(--color-white)', color: 'var(--color-grey-700)', fontSize: 'var(--font-size-xs)', fontFamily: 'var(--font-family-base)', cursor: 'pointer' }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Flag comment display */}
                {flagged && (
                  <div style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: `var(--border-width-sm) solid var(--border-color-default)`, background: 'var(--color-amber-light)' }}>
                    <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontWeight: 'var(--font-weight-semibold)' }}>
                      Flagged for review:
                    </p>
                    <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-900)', fontStyle: 'italic' }}>
                      "{flagged.comment}"
                    </p>
                  </div>
                )}

                {/* Content */}
                <div style={{ padding: 'var(--space-4)', flex: 1 }}>
                  <p
                    lang={v.lang}
                    style={{
                      margin: 0,
                      fontSize: 'var(--font-size-sm)',
                      lineHeight: 'var(--line-height-relaxed)',
                      color: 'var(--color-grey-900)',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {v.content}
                  </p>
                </div>

                {/* Back translation */}
                {showBackTranslation && v.key === 'bengali' && (v as { backTranslation?: string }).backTranslation && (
                  <div
                    style={{
                      borderTop: `var(--border-width-sm) solid var(--border-color-default)`,
                      padding: 'var(--space-4)',
                      background: 'var(--color-grey-50)',
                    }}
                  >
                    <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)' }}>
                      Back-translation (Bengali → English)
                    </p>
                    <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-relaxed)', whiteSpace: 'pre-line', fontStyle: 'italic' }}>
                      {(v as { backTranslation?: string }).backTranslation}
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
