/**
 * The designer's VideoCall, ported verbatim from `Figma Build V2`.
 *
 * Unchanged. Its content is placeholder rather than live — see the banner the
 * route renders above it.
 */
'use client'

import { useState } from 'react'
import { Mic, MicOff, Video, VideoOff, PhoneOff, Captions, MessageSquare, CheckCircle2, AlertCircle, Clock } from 'lucide-react'

type CallState = 'waiting' | 'connected' | 'lost'

function WaitingState() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        gap: 'var(--space-6)',
        padding: 'var(--space-8)',
        textAlign: 'center',
      }}
    >
      {/* Pulsing avatar placeholder */}
      <div style={{ position: 'relative' }}>
        <div
          style={{
            width: '80px',
            height: '80px',
            borderRadius: 'var(--radius-full)',
            background: 'rgba(255,255,255,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
          }}
        >
          🧑‍💼
        </div>
        <div
          style={{
            position: 'absolute',
            inset: '-8px',
            borderRadius: 'var(--radius-full)',
            border: '2px solid rgba(255,255,255,0.25)',
            animation: 'pulse 2s ease-in-out infinite',
          }}
        />
      </div>
      <div>
        <p style={{ margin: '0 0 var(--space-2)', fontSize: '22px', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>
          Interpreter joining
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', justifyContent: 'center' }}>
          <Clock size={16} color="rgba(255,255,255,0.7)" />
          <p style={{ margin: 0, fontSize: '16px', color: 'rgba(255,255,255,0.8)', fontFamily: 'var(--font-family-base)' }}>
            About 3 minutes
          </p>
        </div>
        <p style={{ margin: 'var(--space-3) 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.55)', fontFamily: 'var(--font-family-base)' }}>
          Nadia F. · Registered BSL interpreter · Briefed on your appointment
        </p>
      </div>
      <div
        style={{
          background: 'rgba(255,255,255,0.1)',
          borderRadius: 'var(--radius-xl)',
          padding: 'var(--space-4) var(--space-5)',
          maxWidth: '280px',
          border: '1px solid rgba(255,255,255,0.15)',
        }}
      >
        <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.75)', fontFamily: 'var(--font-family-base)', lineHeight: 1.5, textAlign: 'left' }}>
          Your clinician (Dr. Ajayi) is also waiting. The interpreter will join this call, then signal when you can begin.
        </p>
      </div>
    </div>
  )
}

function ConnectedState() {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '10px', gap: '10px' }}>
      {/* Interpreter tile — largest, top */}
      <div
        style={{
          flex: 2,
          borderRadius: '16px',
          background: '#1a2438',
          position: 'relative',
          overflow: 'hidden',
          minHeight: '220px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px solid rgba(255,255,255,0.12)',
        }}
      >
        {/* Placeholder — never an avatar/animation */}
        <div style={{ textAlign: 'center', padding: '24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '8px', filter: 'grayscale(0.3)' }}>🧑‍💼</div>
          <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.4)', fontFamily: 'var(--font-family-base)', fontStyle: 'italic' }}>
            Interpreter session — placeholder for demo
          </p>
        </div>
        {/* Interpreter badge */}
        <div
          style={{
            position: 'absolute',
            bottom: '12px',
            left: '12px',
            background: 'rgba(0,0,0,0.7)',
            borderRadius: '8px',
            padding: '6px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>Nadia F.</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={11} color="#4ade80" />
            <span style={{ fontSize: '11px', color: '#4ade80', fontFamily: 'var(--font-family-base)', fontWeight: 500 }}>
              Registered interpreter · Verified today
            </span>
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            top: '10px',
            left: '10px',
            background: 'rgba(0,94,184,0.85)',
            borderRadius: '6px',
            padding: '3px 8px',
            fontSize: '11px',
            fontWeight: 600,
            color: '#fff',
            fontFamily: 'var(--font-family-base)',
          }}
        >
          Interpreter
        </div>
      </div>

      {/* Clinician + patient tiles side by side */}
      <div style={{ flex: 1, display: 'flex', gap: '10px', minHeight: '130px' }}>
        {/* Clinician */}
        <div
          style={{
            flex: 1,
            borderRadius: '12px',
            background: '#1a2438',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '28px', marginBottom: '4px' }}>👨‍⚕️</div>
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: '8px',
              left: '8px',
              background: 'rgba(0,0,0,0.65)',
              borderRadius: '6px',
              padding: '4px 8px',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>Dr. Ajayi</span>
          </div>
          <div style={{ position: 'absolute', top: '8px', left: '8px', background: 'rgba(0,0,0,0.5)', borderRadius: '5px', padding: '2px 7px', fontSize: '10px', color: 'rgba(255,255,255,0.75)', fontFamily: 'var(--font-family-base)' }}>Clinician</div>
        </div>

        {/* Patient (self-view) */}
        <div
          style={{
            flex: 1,
            borderRadius: '12px',
            background: '#0f1923',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #005eb8',
          }}
        >
          <div style={{ fontSize: '28px' }}>🙋</div>
          <div style={{ position: 'absolute', bottom: '8px', left: '8px', background: 'rgba(0,0,0,0.65)', borderRadius: '6px', padding: '4px 8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>You</span>
          </div>
          <div style={{ position: 'absolute', top: '8px', left: '8px', background: 'rgba(0,94,184,0.7)', borderRadius: '5px', padding: '2px 7px', fontSize: '10px', color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>Patient</div>
        </div>
      </div>
    </div>
  )
}

function LostConnectionState({ onReconnect }: { onReconnect: () => void }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        gap: 'var(--space-5)',
        padding: 'var(--space-8)',
        textAlign: 'center',
      }}
    >
      <AlertCircle size={48} color="rgba(255,255,255,0.7)" />
      <div>
        <p style={{ margin: '0 0 var(--space-2)', fontSize: '20px', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>
          Connection lost
        </p>
        <p style={{ margin: 0, fontSize: '14px', color: 'rgba(255,255,255,0.65)', fontFamily: 'var(--font-family-base)' }}>
          The call dropped. Nadia F. (your interpreter) is still available.
        </p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', width: '100%', maxWidth: '280px' }}>
        <button
          onClick={onReconnect}
          style={{
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: '12px',
            border: 'none',
            background: '#005eb8',
            color: '#ffffff',
            fontSize: '15px',
            fontFamily: 'var(--font-family-base)',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Rejoin video call
        </button>
        <button
          style={{
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: '12px',
            border: '1.5px solid rgba(255,255,255,0.25)',
            background: 'rgba(255,255,255,0.1)',
            color: '#ffffff',
            fontSize: '15px',
            fontFamily: 'var(--font-family-base)',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Continue by text with Nadia
        </button>
        <p style={{ margin: 0, fontSize: '12px', color: 'rgba(255,255,255,0.45)', fontFamily: 'var(--font-family-base)' }}>
          Text relay keeps the same interpreter and saves your session
        </p>
      </div>
    </div>
  )
}

function CallControls({ state, setState }: { state: CallState; setState: (s: CallState) => void }) {
  const [muted, setMuted] = useState(false)
  const [videoOff, setVideoOff] = useState(false)
  const [captionsOn, setCaptionsOn] = useState(true)

  if (state === 'lost') return null

  return (
    <div
      style={{
        padding: '12px 20px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
      }}
    >
      <button
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? 'Unmute' : 'Mute'}
        style={{ width: '48px', height: '48px', borderRadius: '50%', border: 'none', background: muted ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.15)', color: muted ? '#1c1c1e' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        {muted ? <MicOff size={20} /> : <Mic size={20} />}
      </button>
      <button
        onClick={() => setState('lost')}
        aria-label="End call"
        style={{ width: '64px', height: '64px', borderRadius: '50%', border: 'none', background: '#da291c', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 16px rgba(218,41,28,0.5)' }}>
        <PhoneOff size={24} />
      </button>
      <button
        onClick={() => setVideoOff((v) => !v)}
        aria-label={videoOff ? 'Turn video on' : 'Turn video off'}
        style={{ width: '48px', height: '48px', borderRadius: '50%', border: 'none', background: videoOff ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.15)', color: videoOff ? '#1c1c1e' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        {videoOff ? <VideoOff size={20} /> : <Video size={20} />}
      </button>
      <button
        onClick={() => setCaptionsOn((c) => !c)}
        aria-label={captionsOn ? 'Turn captions off' : 'Turn captions on'}
        style={{ width: '48px', height: '48px', borderRadius: '50%', border: 'none', background: captionsOn ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.15)', color: captionsOn ? '#005eb8' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <Captions size={20} />
      </button>
      <button
        aria-label="Text chat"
        style={{ width: '48px', height: '48px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.15)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <MessageSquare size={20} />
      </button>
    </div>
  )
}

function TabletMockup({ callState, setCallState }: { callState: CallState; setCallState: (s: CallState) => void }) {
  return (
    <div
      style={{
        width: '380px',
        flexShrink: 0,
        background: '#111827',
        borderRadius: '28px',
        padding: '10px',
        boxShadow: '0 24px 64px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.06)',
      }}
    >
      <div
        style={{
          background: '#0f1923',
          borderRadius: '20px',
          overflow: 'hidden',
          height: '580px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Call header */}
        <div
          style={{
            padding: '12px 16px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.5)', fontFamily: 'var(--font-family-base)' }}>St. Thomas's Hospital</p>
            <p style={{ margin: '2px 0 0', fontSize: '15px', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-family-base)' }}>
              {callState === 'waiting' ? 'Connecting…' : callState === 'lost' ? 'Call ended' : 'Eye clinic · In call'}
            </p>
          </div>
          {callState === 'connected' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }} />
              <span style={{ fontSize: '12px', color: '#4ade80', fontFamily: 'var(--font-family-base)' }}>Live</span>
            </div>
          )}
        </div>

        {callState === 'waiting' && <WaitingState />}
        {callState === 'connected' && <ConnectedState />}
        {callState === 'lost' && <LostConnectionState onReconnect={() => setCallState('connected')} />}

        <CallControls state={callState} setState={setCallState} />
      </div>
    </div>
  )
}

export default function VideoCall() {
  const [callState, setCallState] = useState<CallState>('waiting')

  return (
    <div style={{ fontFamily: 'var(--font-family-base)', background: 'var(--color-grey-50)', minHeight: '100%', padding: 'var(--space-8)' }}>
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
          Relay · Patient-facing · Video call
        </p>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-900)' }}>
          Video call with sign language interpreter
        </h1>
        <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
          Patient: Amara Okafor · BSL preferred · Eye surgery appointment
        </p>
      </div>

      {/* State switcher */}
      <div style={{ display: 'inline-flex', background: 'var(--color-grey-100)', borderRadius: 'var(--radius-lg)', padding: '3px', marginBottom: 'var(--space-8)', gap: '3px' }}>
        {[
          { key: 'waiting', label: 'Waiting' },
          { key: 'connected', label: 'In call' },
          { key: 'lost', label: 'Connection lost' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setCallState(key as CallState)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: callState === key ? 'var(--color-white)' : 'transparent',
              color: callState === key ? 'var(--color-grey-900)' : 'var(--color-grey-500)',
              fontWeight: callState === key ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: 'var(--font-family-base)',
              cursor: 'pointer',
              boxShadow: callState === key ? 'var(--shadow-sm)' : 'none',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <TabletMockup callState={callState} setCallState={setCallState} />

        <div style={{ maxWidth: '360px', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>Design notes</h2>
          {[
            {
              title: 'Interpreter tile is largest',
              body: 'The interpreter\'s video is shown at least as large as the clinician\'s. Their hands and signing space are never cropped — the interpreter is the channel through which the conversation actually happens.',
            },
            {
              title: 'Real person, always labelled',
              body: 'Interpreter is identified by name and professional registration status as visible text. No avatar, no AI signing. If no real video is available, a labelled placeholder states "Interpreter session — placeholder for demo."',
            },
            {
              title: 'Waiting state gives a concrete estimate',
              body: '"About 3 minutes" — never a vague "Connecting…" spinner. The patient is told who is joining and that the clinician is also waiting.',
            },
            {
              title: 'Connection lost offers a fallback',
              body: '"Continue by text with Nadia" keeps the same registered interpreter and saves the session — the call ending is not the end of the appointment.',
            },
          ].map((note) => (
            <div
              key={note.title}
              style={{ padding: 'var(--space-4)', background: 'var(--color-white)', border: `var(--border-width-sm) solid var(--border-color-default)`, borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}
            >
              <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>{note.title}</p>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-snug)' }}>{note.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
