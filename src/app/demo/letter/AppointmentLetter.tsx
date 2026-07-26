/**
 * The designer's AppointmentLetter, ported verbatim from `Figma Build V2`.
 *
 * Unchanged. Its content is placeholder rather than live — see the banner the
 * route renders above it.
 */
'use client'

import { useState } from 'react'
import { Volume2, Phone } from 'lucide-react'

function LetterNormal() {
  return (
    <div
      style={{
        background: 'var(--color-white)',
        maxWidth: 'var(--letter-max-width)',
        margin: '0 auto',
        padding: 'var(--space-12) var(--space-10)',
        boxShadow: 'var(--shadow-lg)',
        minHeight: '900px',
        position: 'relative',
      }}
    >
      {/* Letterhead */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 'var(--space-8)',
          paddingBottom: 'var(--space-6)',
          borderBottom: `var(--border-width-lg) solid var(--color-nhs-blue)`,
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 'var(--font-size-xl)',
              fontWeight: 'var(--font-weight-bold)',
              color: 'var(--color-nhs-blue)',
              fontFamily: 'var(--font-family-base)',
            }}
          >
            St. Thomas&apos;s Hospital
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--font-size-base)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)' }}>
            Westminster Bridge Road · London SE1 7EH
          </p>
        </div>
        <div
          style={{
            background: 'var(--color-nhs-blue)',
            color: 'var(--color-white)',
            padding: 'var(--space-2) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 'var(--font-weight-bold)',
            fontFamily: 'var(--font-family-base)',
            letterSpacing: '0.05em',
          }}
        >
          NHS
        </div>
      </div>

      {/* Key information — large print, leading content */}
      <div
        style={{
          background: 'var(--color-grey-50)',
          border: `var(--border-width-lg) solid var(--color-nhs-blue)`,
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--space-6)',
          marginBottom: 'var(--space-8)',
        }}
      >
        <p
          lang="bn"
          style={{
            margin: '0 0 var(--space-3)',
            fontSize: 'calc(var(--letter-font-size) * 1.2)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-grey-900)',
            fontFamily: 'var(--font-family-base)',
            lineHeight: 'var(--line-height-tight)',
          }}
        >
          আপনার চোখের অপারেশন মঙ্গলবার ১২ আগস্ট সকাল ৭:৩০ মিনিটে।
        </p>
        <p
          lang="bn"
          style={{
            margin: 0,
            fontSize: 'var(--letter-font-size)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-red)',
            fontFamily: 'var(--font-family-base)',
            lineHeight: 'var(--letter-line-height)',
          }}
        >
          সোমবার ১১ আগস্ট রাত ১২টার পর কিছু খাবেন না বা পান করবেন না।
        </p>
      </div>

      {/* Body content in Bengali */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', marginBottom: 'var(--space-8)' }}>
        <p
          lang="bn"
          style={{
            margin: 0,
            fontSize: 'var(--letter-font-size)',
            lineHeight: 'var(--letter-line-height)',
            color: 'var(--letter-body-color)',
            fontFamily: 'var(--font-family-base)',
          }}
        >
          কোথায় যাবেন: ডে সার্জারি ইউনিট, লেভেল ২, সেন্ট থমাস হাসপাতাল, ওয়েস্টমিনস্টার ব্রিজ রোড, লন্ডন SE1 7EH।
        </p>
        <p
          lang="bn"
          style={{
            margin: 0,
            fontSize: 'var(--letter-font-size)',
            lineHeight: 'var(--letter-line-height)',
            color: 'var(--letter-body-color)',
            fontFamily: 'var(--font-family-base)',
          }}
        >
          সকাল ৭:০০ মিনিটের মধ্যে পৌঁছান। এই চিঠিটি সাথে আনুন।
        </p>
        <p
          lang="bn"
          style={{
            margin: 0,
            fontSize: 'var(--letter-font-size)',
            lineHeight: 'var(--letter-line-height)',
            color: 'var(--letter-body-color)',
            fontFamily: 'var(--font-family-base)',
          }}
        >
          যদি আপনার অ্যাপয়েন্টমেন্ট পরিবর্তন বা বাতিল করার প্রয়োজন হয়, যত তাড়াতাড়ি সম্ভব ০২০ ৭১৮৮ ৭১৮৮ নম্বরে ফোন করুন।
        </p>
      </div>

      {/* Audio access option */}
      <div
        style={{
          display: 'flex',
          gap: 'var(--space-5)',
          padding: 'var(--space-5)',
          background: 'var(--color-grey-50)',
          border: `var(--border-width-sm) solid var(--border-color-default)`,
          borderRadius: 'var(--radius-lg)',
          marginBottom: 'var(--space-8)',
          alignItems: 'flex-start',
        }}
      >
        {/* QR placeholder */}
        <div
          style={{
            width: '80px',
            height: '80px',
            flexShrink: 0,
            background: 'var(--color-grey-100)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `var(--border-width-sm) solid var(--border-color-default)`,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '4px', padding: '8px' }}>
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} style={{ width: '10px', height: '10px', background: Math.random() > 0.4 ? 'var(--color-grey-900)' : 'transparent' }} />
            ))}
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
            <Volume2 size={18} color="var(--color-nhs-blue)" />
            <span
              lang="bn"
              style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}
            >
              এই চিঠিটি শুনুন
            </span>
          </div>
          <p
            lang="bn"
            style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-base)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)', lineHeight: 'var(--line-height-snug)' }}
          >
            QR কোডটি স্ক্যান করুন অথবা ০২০ ৭১৮৮ ৭১৮৯ নম্বরে ফোন করুন।
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Phone size={14} color="var(--color-grey-500)" />
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
              020 7188 7189
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop: `var(--border-width-sm) solid var(--border-color-default)`, paddingTop: 'var(--space-5)' }}>
        <p lang="bn" style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)', lineHeight: 'var(--line-height-relaxed)' }}>
          রোগীর রেফারেন্স: OKA-2026-7742 · তারিখ: ২৪ জুলাই ২০২৬ · চোখের বিভাগ, সেন্ট থমাস হাসপাতাল
        </p>
      </div>
    </div>
  )
}

function LetterCorrection() {
  return (
    <div
      style={{
        background: 'var(--color-white)',
        maxWidth: 'var(--letter-max-width)',
        margin: '0 auto',
        padding: 'var(--space-12) var(--space-10)',
        boxShadow: 'var(--shadow-lg)',
        minHeight: '900px',
      }}
    >
      {/* Letterhead */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 'var(--space-8)',
          paddingBottom: 'var(--space-6)',
          borderBottom: `var(--border-width-lg) solid var(--color-nhs-blue)`,
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-nhs-blue)', fontFamily: 'var(--font-family-base)' }}>
            St. Thomas&apos;s Hospital
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--font-size-base)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)' }}>
            Westminster Bridge Road · London SE1 7EH
          </p>
        </div>
        <div style={{ background: 'var(--color-nhs-blue)', color: 'var(--color-white)', padding: 'var(--space-2) var(--space-4)', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', fontFamily: 'var(--font-family-base)', letterSpacing: '0.05em' }}>
          NHS
        </div>
      </div>

      {/* Correction notice — must come first */}
      <div
        style={{
          background: 'var(--color-red-light)',
          border: `var(--border-width-lg) solid var(--color-red)`,
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--space-6)',
          marginBottom: 'var(--space-8)',
        }}
      >
        <p
          lang="bn"
          style={{
            margin: '0 0 var(--space-3)',
            fontSize: 'calc(var(--letter-font-size) * 1.1)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-red)',
            fontFamily: 'var(--font-family-base)',
            lineHeight: 'var(--line-height-tight)',
          }}
        >
          সংশোধন বিজ্ঞপ্তি
        </p>
        <p
          lang="bn"
          style={{
            margin: 0,
            fontSize: 'var(--letter-font-size)',
            color: 'var(--color-grey-900)',
            fontFamily: 'var(--font-family-base)',
            lineHeight: 'var(--letter-line-height)',
            fontWeight: 'var(--font-weight-medium)',
          }}
        >
          মঙ্গলবার ২২ জুলাই ২০২৬ তারিখে আপনার চোখের অপারেশন সম্পর্কে যে চিঠিটি পাঠানো হয়েছিল সেটিতে একটি ভুল ছিল। অনুগ্রহ করে সেই চিঠিটি উপেক্ষা করুন।
        </p>
      </div>

      {/* Correct information */}
      <div
        style={{
          background: 'var(--color-grey-50)',
          border: `var(--border-width-lg) solid var(--color-nhs-blue)`,
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--space-6)',
          marginBottom: 'var(--space-8)',
        }}
      >
        <p lang="bn" style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-nhs-blue)', fontFamily: 'var(--font-family-base)' }}>
          সঠিক তথ্য:
        </p>
        <p
          lang="bn"
          style={{
            margin: '0 0 var(--space-3)',
            fontSize: 'calc(var(--letter-font-size) * 1.2)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-grey-900)',
            fontFamily: 'var(--font-family-base)',
            lineHeight: 'var(--line-height-tight)',
          }}
        >
          আপনার চোখের অপারেশন মঙ্গলবার ১২ আগস্ট সকাল ৭:৩০ মিনিটে।
        </p>
        <p
          lang="bn"
          style={{
            margin: 0,
            fontSize: 'var(--letter-font-size)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-red)',
            fontFamily: 'var(--font-family-base)',
            lineHeight: 'var(--letter-line-height)',
          }}
        >
          সোমবার ১১ আগস্ট রাত ১২টার পর কিছু খাবেন না বা পান করবেন না।
        </p>
      </div>

      {/* Rest of letter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', marginBottom: 'var(--space-8)' }}>
        <p lang="bn" style={{ margin: 0, fontSize: 'var(--letter-font-size)', lineHeight: 'var(--letter-line-height)', color: 'var(--letter-body-color)', fontFamily: 'var(--font-family-base)' }}>
          কোথায় যাবেন: ডে সার্জারি ইউনিট, লেভেল ২, সেন্ট থমাস হাসপাতাল।
        </p>
        <p lang="bn" style={{ margin: 0, fontSize: 'var(--letter-font-size)', lineHeight: 'var(--letter-line-height)', color: 'var(--letter-body-color)', fontFamily: 'var(--font-family-base)' }}>
          প্রশ্ন আছে? ০২০ ৭১৮৮ ৭১৮৮ নম্বরে ফোন করুন।
        </p>
      </div>

      <div style={{ borderTop: `var(--border-width-sm) solid var(--border-color-default)`, paddingTop: 'var(--space-5)' }}>
        <p lang="bn" style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)', lineHeight: 'var(--line-height-relaxed)' }}>
          রোগীর রেফারেন্স: OKA-2026-7742 · সংশোধন তারিখ: ২৫ জুলাই ২০২৬ · চোখের বিভাগ, সেন্ট থমাস হাসপাতাল
        </p>
      </div>
    </div>
  )
}

export default function AppointmentLetter() {
  const [version, setVersion] = useState<'original' | 'correction'>('original')

  return (
    <div style={{ fontFamily: 'var(--font-family-base)', background: 'var(--color-grey-100)', minHeight: '100%', paddingBottom: 'var(--space-16)' }}>
      {/* Header */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: 'var(--space-5) var(--space-8)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
        }}
      >
        <div>
          <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
            Relay · Patient-facing · Letter
          </p>
          <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-900)' }}>
            Appointment letter — Bengali, large print
          </h1>
          <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
            Patient: Amara Okafor · Format: Bengali + large print · Channel: Royal Mail
          </p>
        </div>
        <div style={{ display: 'inline-flex', background: 'var(--color-grey-100)', borderRadius: 'var(--radius-lg)', padding: '3px', gap: '3px' }}>
          {[
            { key: 'original', label: 'Original letter' },
            { key: 'correction', label: 'Correction letter' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setVersion(key as 'original' | 'correction')}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: version === key ? 'var(--color-white)' : 'transparent',
                color: version === key ? 'var(--color-grey-900)' : 'var(--color-grey-500)',
                fontWeight: version === key ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
                fontSize: 'var(--font-size-sm)',
                fontFamily: 'var(--font-family-base)',
                cursor: 'pointer',
                boxShadow: version === key ? 'var(--shadow-sm)' : 'none',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Letter paper simulation */}
      <div style={{ padding: 'var(--space-8) var(--space-6)' }}>
        {version === 'original' ? <LetterNormal /> : <LetterCorrection />}
      </div>
    </div>
  )
}
