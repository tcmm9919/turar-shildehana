import { StrictMode, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, useInView } from 'motion/react'
import './index.css'
import GlimmerWrap from '@/components/react-bits/glimmer-wrap'
import LuminousType from '@/components/react-bits/luminous-type'
import { EV, MAP_URL } from '@/content'
import { COUNT_LABELS, downloadIcs, useCountdown } from '@/lib/event'

/* «Қырық жұлдыз» — тёплая ночь, медленно и церемониально */
const C = { bg: '#0c0a07', milk: '#fff3dd', amber: '#f2b65c', dim: 'rgba(255,243,221,.56)', line: 'rgba(242,182,92,.28)' }
const serif = '"Cormorant Garamond", serif'
const sans = 'Manrope, system-ui, sans-serif'
const ease = [0.16, 1, 0.3, 1] as const

function Label({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`text-[11px] font-semibold uppercase tracking-[.32em] ${className}`} style={{ fontFamily: sans, color: C.amber }}>
      {children}
    </div>
  )
}

function Rise({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ y: 28, filter: 'blur(8px)' }}
      whileInView={{ y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 1.6, ease, delay }}
    >
      {children}
    </motion.div>
  )
}

/* 40 огней — по одному на каждый день */
function FortyLights() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-20% 0px' })
  return (
    <div ref={ref} className="grid grid-cols-8 gap-x-4 gap-y-5 w-fit">
      {Array.from({ length: 40 }, (_, i) => (
        <motion.span
          key={i}
          className="block size-[9px] rounded-full"
          initial={{ backgroundColor: 'rgba(255,243,221,.10)', boxShadow: '0 0 0 rgba(242,182,92,0)' }}
          animate={inView ? { backgroundColor: i === 39 ? C.milk : C.amber, boxShadow: i === 39 ? '0 0 18px 4px rgba(255,233,194,.9)' : '0 0 10px 1px rgba(242,182,92,.55)' } : {}}
          transition={{ delay: 0.25 + i * 0.07, duration: 0.6, ease }}
        />
      ))}
    </div>
  )
}

function Countdown() {
  const t = useCountdown()
  if (t.done) return null
  return (
    <div className="flex gap-8">
      {(['d', 'h', 'm'] as const).map((k) => (
        <div key={k}>
          <div className="text-[44px] leading-none font-light tabular-nums" style={{ fontFamily: serif, color: C.milk }}>{t[k]}</div>
          <div className="mt-2 text-[11px] uppercase tracking-[.24em]" style={{ fontFamily: sans, color: C.dim }}>{COUNT_LABELS[k]}</div>
        </div>
      ))}
    </div>
  )
}

function App() {
  return (
    <main style={{ background: C.bg, color: C.milk, fontFamily: sans, fontVariantNumeric: 'lining-nums' }} className="min-h-svh overflow-x-clip">
      {/* 1 · ночь и имя */}
      <section className="relative h-svh min-h-[620px]">
        <GlimmerWrap
          className="absolute inset-0"
          backgroundColor={C.bg}
          colors={['#fff1d6', '#f2a84a']}
          count={1100}
          size={1.4}
          speed={0.16}
          hollow={0.22}
          centerY={0.62}
          glitter={0.75}
          twinkle={0.7}
          aperture={0.6}
          boost={4}
          dpr={1.5}
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c0a07] via-[#0c0a07]/30 to-transparent" />
          <div className="relative z-10 flex h-full flex-col justify-between px-6 pt-7 pb-10 sm:px-12 sm:pt-10">
            <div className="flex items-start justify-between">
              <Label>{EV.ceremony}</Label>
              <Label className="text-right">03 · 01 · 27</Label>
            </div>
            <div>
              <motion.div
                initial={{ opacity: 0.001, y: 40, filter: 'blur(14px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 2.4, ease, delay: 0.6 }}
              >
                <div className="text-[24px] italic font-light" style={{ fontFamily: serif, color: C.amber }}>
                  қырық күндік қуаныш
                </div>
                <h1 className="-ml-[.06em] font-light leading-[.82] tracking-[-.03em] text-[clamp(112px,34vw,300px)]" style={{ fontFamily: serif }}>
                  {EV.name}
                </h1>
              </motion.div>
              <motion.div
                className="mt-8 flex items-center gap-4 text-[11px] uppercase tracking-[.3em]"
                style={{ color: C.dim }}
                initial={{ opacity: 0.001 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.6, duration: 1.4 }}
              >
                <span className="h-px w-10" style={{ background: C.amber }} />
                {EV.feast}
              </motion.div>
            </div>
          </div>
        </GlimmerWrap>
      </section>

      {/* 2 · приглашение при свете свечи */}
      <section className="px-6 pt-20 pb-24 sm:px-12 max-w-[860px]">
        <Rise><Label>{EV.greeting}</Label></Rise>
        <div className="mt-10" style={{ fontFamily: serif }}>
          <LuminousType
            as="p"
            text={EV.invite}
            align="left"
            maxWidth="18ch"
            fontSize="clamp(34px, 9vw, 64px)"
            fontWeight={400}
            letterSpacing="-0.01em"
            lineHeight={1.08}
            color={C.milk}
            tint={C.amber}
            baseOpacity={0.42}
            radius={3.2}
            softness={0.75}
            trail={0.7}
            driftSpeed={0.55}
          />
        </div>
        <Rise delay={0.2} className="mt-10 max-w-[30ch] text-[15px] leading-relaxed" >
          <p style={{ color: C.dim }}>{EV.ritual}</p>
        </Rise>
      </section>

      {/* 3 · сорок дней */}
      <section className="border-t px-6 py-20 sm:px-12" style={{ borderColor: C.line }}>
        <div className="flex flex-wrap items-end justify-between gap-10">
          <div>
            <Label>Қырық күн</Label>
            <div className="mt-4 text-[clamp(120px,36vw,240px)] font-light leading-[.8]" style={{ fontFamily: serif, color: C.amber }}>40</div>
          </div>
          <FortyLights />
        </div>
      </section>

      {/* 4 · когда и где */}
      <section className="border-t px-6 pt-20 pb-16 sm:px-12" style={{ borderColor: C.line }}>
        <Rise>
          <Label>Той уақыты</Label>
          <div className="mt-6 flex items-end gap-5">
            <span className="text-[clamp(150px,44vw,280px)] font-light leading-[.78]" style={{ fontFamily: serif }}>{EV.day}</span>
            <div className="pb-3">
              <div className="text-[40px] italic font-light leading-none" style={{ fontFamily: serif, color: C.amber }}>{EV.month}</div>
              <div className="mt-3 text-[13px] uppercase tracking-[.24em]" style={{ color: C.dim }}>{EV.weekday} · {EV.time}</div>
            </div>
          </div>
        </Rise>

        <Rise delay={0.1} className="mt-16">
          <Label>Мекенжай</Label>
          <div className="mt-4 text-[44px] leading-none" style={{ fontFamily: serif }}>{EV.venue}</div>
          <div className="mt-3 text-[15px]" style={{ color: C.dim }}>{EV.venueKind}<br />{EV.city}, {EV.street}</div>
        </Rise>

        <Rise delay={0.15} className="mt-14"><Countdown /></Rise>

        <div className="mt-14 grid gap-3 sm:grid-cols-2 sm:max-w-[560px]">
          <a href={MAP_URL} target="_blank" rel="noopener" className="flex h-14 items-center justify-center rounded-full text-[15px] font-semibold transition active:scale-[.98] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: C.amber, color: C.bg, outlineColor: C.amber }}>
            {EV.mapLabel}
          </a>
          <button onClick={downloadIcs} className="flex h-14 items-center justify-center rounded-full border text-[15px] font-semibold transition active:scale-[.98] hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4" style={{ borderColor: C.line, color: C.milk, outlineColor: C.amber }}>
            {EV.calLabel}
          </button>
        </div>
      </section>

      <footer className="px-6 pt-10 pb-16 sm:px-12">
        <div className="text-[30px] italic font-light leading-tight" style={{ fontFamily: serif, color: C.amber }}>{EV.come}</div>
        <div className="mt-3 text-[13px] uppercase tracking-[.24em]" style={{ color: C.dim }}>{EV.sign}</div>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
