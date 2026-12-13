import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { animate, motion, useInView } from 'motion/react'
import './index.css'
import TumbleWall from '@/components/react-bits/tumble-wall'
import StaggeredText from '@/components/react-bits/staggered-text'
import { EV, MAP_URL } from '@/content'
import { COUNT_LABELS, downloadIcs, useCountdown } from '@/lib/event'

/* «Дастархан» — лён, терракота, тёплое и тактильное */
const C = { linen: '#f1e6d2', paper: '#f8f0e1', ink: '#3b2416', mute: '#7d6350', clay: '#b4532a', line: '#dccbb0' }
const display = '"Yeseva One", serif'
const body = 'Onest, system-ui, sans-serif'
const ease = [0.22, 1, 0.36, 1] as const
const BASE = import.meta.env.BASE_URL

const SHELPEK = Array.from({ length: 6 }, (_, i) => ({ src: `${BASE}shelpek/${i + 1}.svg`, alt: 'Шелпек' }))
const STAGGER = 70

/* 0 → 40 синхронно с дождём из шелпек */
function Tally({ start }: { start: boolean }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!start) return
    const c = animate(0, 40, { duration: (40 * STAGGER) / 1000 + 0.4, ease: 'linear', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [start])
  return <span className="tabular-nums">{n}</span>
}

function Countdown() {
  const t = useCountdown()
  if (t.done) return null
  return (
    <div className="grid grid-cols-3 border-t" style={{ borderColor: C.line }}>
      {(['d', 'h', 'm'] as const).map((k, i) => (
        <div key={k} className={`pt-4 ${i ? 'pl-4 border-l' : ''}`} style={{ borderColor: C.line }}>
          <div className="text-[40px] leading-none tabular-nums" style={{ fontFamily: display }}>{t[k]}</div>
          <div className="mt-2 text-[12px] font-medium" style={{ color: C.mute }}>{COUNT_LABELS[k]}</div>
        </div>
      ))}
    </div>
  )
}

function App() {
  const pileRef = useRef<HTMLDivElement>(null)
  const pileIn = useInView(pileRef, { once: true, amount: 0.3 })

  return (
    <main
      className="min-h-svh overflow-x-clip"
      style={{
        color: C.ink,
        fontFamily: body,
        background: C.linen,
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(59,36,22,.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(59,36,22,.03) 0 1px, transparent 1px 4px)',
      }}
    >
      {/* 1 · сорок шелпек */}
      <section className="relative flex min-h-svh flex-col">
        <div className="flex items-center justify-between px-5 pt-6 text-[12px] font-semibold uppercase tracking-[.18em] sm:px-10" style={{ color: C.clay }}>
          <span>{EV.feast}</span>
          <span>3 қаңтар · {EV.time}</span>
        </div>

        <div className="px-5 pt-10 sm:px-10" style={{ fontFamily: display }}>
          <StaggeredText
            as="h1"
            text="Қырық|шелпек"
            separator="|"
            segmentBy="words"
            delay={160}
            duration={0.9}
            direction="bottom"
            className="text-[clamp(72px,22vw,190px)] leading-[.88] tracking-[-.02em]"
          />
          <motion.p
            className="mt-5 max-w-[22ch] text-[19px] leading-snug"
            style={{ fontFamily: body }}
            initial={{ y: 12, opacity: 0.001 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.9, ease }}
          >
            <b className="font-semibold">{EV.name}</b> — қырық күн толды. {EV.ceremony} тойына шақырамыз.
          </motion.p>
        </div>

        <div ref={pileRef} className="relative mt-6 min-h-[380px] flex-1">
          <TumbleWall
            items={SHELPEK}
            count={40}
            shape="circle"
            size={104}
            sizeVariance={0.28}
            fill={0.5}
            frame="none"
            shadow={0.7}
            showTitles={false}
            hoverScale={1.04}
            bounce={0.22}
            friction={0.5}
            spin={0.8}
            entrance="rain"
            stagger={STAGGER}
            ariaLabel="Қырық шелпек"
            className="absolute inset-0"
          />
          <div className="pointer-events-none absolute top-3 right-5 text-right sm:right-10">
            <div className="text-[56px] leading-none" style={{ fontFamily: display, color: C.clay }}>
              <Tally start={pileIn} />
            </div>
            <div className="mt-1 text-[12px] font-medium" style={{ color: C.mute }}>шелпек</div>
          </div>
          <div className="pointer-events-none absolute top-4 left-5 max-w-[16ch] text-[13px] leading-snug sm:left-10" style={{ color: C.mute }}>
            Шелпекті ұстап, лақтырып көріңіз
          </div>
        </div>
      </section>

      {/* 2 · приглашение */}
      <section className="px-5 pt-20 pb-16 sm:px-10" style={{ background: C.paper }}>
        <div className="max-w-[640px]">
          <div className="text-[13px] font-semibold uppercase tracking-[.16em]" style={{ color: C.clay }}>{EV.greeting}</div>
          <p className="mt-6 text-[clamp(28px,7.4vw,46px)] leading-[1.12]" style={{ fontFamily: display }}>{EV.invite}</p>
        </div>

        <ol className="mt-16 grid gap-0 border-t sm:grid-cols-3" style={{ borderColor: C.ink }}>
          {EV.rites.map(([t, d], i) => (
            <motion.li
              key={t}
              className="border-b py-6 sm:border-b-0 sm:pr-6"
              style={{ borderColor: C.line }}
              initial={{ y: 18, opacity: 0.001 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, margin: '-10% 0px' }}
              transition={{ delay: i * 0.12, duration: 0.8, ease }}
            >
              <div className="text-[13px] font-semibold tabular-nums" style={{ color: C.clay }}>0{i + 1}</div>
              <div className="mt-2 text-[26px] leading-tight" style={{ fontFamily: display }}>{t}</div>
              <div className="mt-2 text-[15px] leading-relaxed" style={{ color: C.mute }}>{d}</div>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* 3 · билет на той */}
      <section className="px-5 py-16 sm:px-10">
        <motion.div
          className="relative mx-auto max-w-[560px] rounded-[28px] p-7 sm:p-10"
          style={{ background: C.clay, color: C.paper }}
          initial={{ rotate: -2.5, y: 30 }}
          whileInView={{ rotate: -1, y: 0 }}
          viewport={{ once: true, margin: '-10% 0px' }}
          transition={{ duration: 1, ease }}
        >
          <div className="text-[12px] font-semibold uppercase tracking-[.2em] opacity-80">{EV.dateLong}</div>
          <div className="mt-4 flex items-end gap-4">
            <span className="text-[128px] leading-[.8]" style={{ fontFamily: display }}>{EV.day}</span>
            <div className="pb-2">
              <div className="text-[34px] leading-none" style={{ fontFamily: display }}>{EV.month}</div>
              <div className="mt-2 text-[16px] font-medium opacity-90">{EV.weekday}, сағат {EV.time}</div>
            </div>
          </div>
          <div className="relative my-8 border-t-2 border-dashed" style={{ borderColor: 'rgba(248,240,225,.45)' }}>
            <span className="absolute -left-[46px] -top-[14px] size-7 rounded-full" style={{ background: C.linen }} />
            <span className="absolute -right-[46px] -top-[14px] size-7 rounded-full" style={{ background: C.linen }} />
          </div>
          <div className="text-[38px] leading-none" style={{ fontFamily: display }}>{EV.venue}</div>
          <div className="mt-3 text-[16px] leading-relaxed opacity-90">{EV.venueKind}<br />{EV.city}, {EV.street}</div>
        </motion.div>

        <div className="mx-auto mt-12 max-w-[560px]">
          <Countdown />
          <div className="mt-10 grid gap-3">
            <a href={MAP_URL} target="_blank" rel="noopener" className="flex h-14 items-center justify-center rounded-2xl text-[16px] font-semibold transition hover:brightness-110 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: C.ink, color: C.paper, outlineColor: C.clay }}>
              {EV.mapLabel}
            </a>
            <button onClick={downloadIcs} className="flex h-14 items-center justify-center rounded-2xl border-2 text-[16px] font-semibold transition hover:bg-black/5 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-4" style={{ borderColor: C.ink, outlineColor: C.clay }}>
              {EV.calLabel}
            </button>
          </div>
        </div>
      </section>

      <footer className="px-5 pt-6 pb-16 text-center sm:px-10">
        <div className="text-[30px] leading-tight" style={{ fontFamily: display }}>{EV.come}</div>
        <div className="mt-3 text-[15px]" style={{ color: C.mute }}>{EV.sign}</div>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
