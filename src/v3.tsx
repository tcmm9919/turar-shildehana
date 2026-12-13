import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import './index.css'
import DappledLight from '@/components/react-bits/dappled-light'
import StaggeredText from '@/components/react-bits/staggered-text'
import { EV, MAP_URL } from '@/content'
import { COUNT_LABELS, downloadIcs, useCountdown } from '@/lib/event'

/* «Таң» — утренний свет, строгая газетная сетка, один зелёный */
const C = { wall: '#f3f0e6', ink: '#131511', mute: '#5f6458', green: '#2b7a3b', rule: '#131511', hair: '#cfcbbd' }
const display = 'Unbounded, system-ui, sans-serif'
const mono = '"JetBrains Mono", ui-monospace, monospace'
const body = 'Onest, system-ui, sans-serif'
const snap = [0.7, 0, 0.2, 1] as const

function Row({ n, title, children, i = 0 }: { n: string; title: string; children: React.ReactNode; i?: number }) {
  return (
    <motion.section
      className="grid grid-cols-4 gap-x-4 border-t py-7 sm:grid-cols-12"
      style={{ borderColor: C.rule }}
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      whileInView={{ clipPath: 'inset(0 0 0% 0)' }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 0.7, ease: snap, delay: i * 0.05 }}
    >
      <div className="col-span-4 mb-4 flex gap-3 text-[12px] uppercase sm:col-span-3 sm:mb-0" style={{ fontFamily: mono, color: C.mute }}>
        <span style={{ color: C.green }}>{n}</span>
        <span>{title}</span>
      </div>
      <div className="col-span-4 sm:col-span-9">{children}</div>
    </motion.section>
  )
}

function Countdown() {
  const t = useCountdown()
  if (t.done) return <div style={{ fontFamily: display }} className="text-[28px]">Той басталды</div>
  return (
    <div className="flex gap-6 sm:gap-10">
      {(['d', 'h', 'm'] as const).map((k) => (
        <div key={k}>
          <div className="text-[clamp(48px,14vw,88px)] font-semibold leading-none tracking-[-.04em] tabular-nums" style={{ fontFamily: display }}>
            {String(t[k]).padStart(2, '0')}
          </div>
          <div className="mt-2 text-[12px] uppercase" style={{ fontFamily: mono, color: C.mute }}>{COUNT_LABELS[k]}</div>
        </div>
      ))}
    </div>
  )
}

function App() {
  return (
    <main className="min-h-svh overflow-x-clip" style={{ background: C.wall, color: C.ink, fontFamily: body }}>
      {/* 1 · утро, тени листьев, заголовок полосы */}
      <section className="relative h-svh min-h-[640px]">
        <DappledLight
          className="absolute inset-0"
          backgroundColor={C.wall}
          plant="olive"
          placement="top-right"
          shadowColor="#2f3d22"
          shadowStrength={0.85}
          softness={1.1}
          depth={0.8}
          wind={0.45}
          windSpeed={0.8}
          grain={0.3}
          dpr={1.5}
        >
          <div className="relative z-10 flex h-full flex-col px-5 pt-5 pb-8 sm:px-10">
            <div className="flex items-baseline justify-between border-b-[3px] bg-[#f3f0e6]/85 pb-3" style={{ borderColor: C.rule }}>
              <span className="text-[15px] font-semibold uppercase tracking-[-.01em]" style={{ fontFamily: display }}>{EV.feast}</span>
              <span className="text-[12px]" style={{ fontFamily: mono }}>№ 40 · {EV.dateNum}</span>
            </div>
            <div className="flex justify-between border-b bg-[#f3f0e6]/85 py-2 text-[11px] uppercase" style={{ fontFamily: mono, borderColor: C.rule, color: C.mute }}>
              <span>{EV.city}</span>
              <span>{EV.weekday} · {EV.time}</span>
            </div>

            <div className="mt-auto" style={{ fontFamily: display }}>
              <StaggeredText
                as="h1"
                text="Тұрарға|қырық|күн"
                separator="|"
                segmentBy="lines"
                delay={140}
                duration={0.7}
                direction="bottom"
                blur={false}
                easing={(t: number) => 1 - Math.pow(1 - t, 4)}
                className="text-[clamp(52px,15.8vw,200px)] font-extrabold uppercase leading-[.86] tracking-[-.055em] [&>*:nth-child(2)]:text-[#2b7a3b]"
              />
            </div>
            <motion.div
              className="mt-6 grid grid-cols-4 gap-x-4 border-t pt-3 text-[12px] uppercase sm:grid-cols-12"
              style={{ fontFamily: mono, borderColor: C.rule }}
              initial={{ opacity: 0.001 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.5 }}
            >
              <span className="col-span-2 sm:col-span-3">{EV.ceremony}</span>
              <span className="col-span-2 text-right sm:col-span-9 sm:text-left">{EV.venue}</span>
            </motion.div>
          </div>
        </DappledLight>
      </section>

      {/* 2 · полоса */}
      <div className="px-5 pb-10 sm:px-10">
        <Row n="01" title="Шақыру">
          <p className="text-[15px]" style={{ color: C.mute }}>{EV.greeting}</p>
          <p className="mt-4 text-[clamp(24px,6.6vw,40px)] font-semibold leading-[1.12] tracking-[-.03em]" style={{ fontFamily: display }}>
            {EV.invite}
          </p>
        </Row>

        <Row n="02" title="Ырым" i={1}>
          <div className="grid gap-px sm:grid-cols-3" style={{ background: C.hair }}>
            {EV.rites.map(([t, d], i) => (
              <div key={t} className="py-4 sm:px-4 sm:first:pl-0" style={{ background: C.wall }}>
                <div className="text-[12px]" style={{ fontFamily: mono, color: C.green }}>40 / 0{i + 1}</div>
                <div className="mt-2 text-[18px] font-semibold tracking-[-.02em]" style={{ fontFamily: display }}>{t}</div>
                <div className="mt-1 text-[14px] leading-relaxed" style={{ color: C.mute }}>{d}</div>
              </div>
            ))}
          </div>
        </Row>

        <Row n="03" title="Уақыты" i={2}>
          <dl className="grid grid-cols-2 gap-y-5 sm:grid-cols-3">
            {[
              ['Күні', EV.dateNum],
              ['Апта күні', EV.weekday],
              ['Сағат', EV.time],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[12px] uppercase" style={{ fontFamily: mono, color: C.mute }}>{k}</dt>
                <dd className="mt-1 text-[clamp(22px,6vw,32px)] font-semibold tracking-[-.03em]" style={{ fontFamily: display }}>{v}</dd>
              </div>
            ))}
          </dl>
        </Row>

        <Row n="04" title="Орны" i={3}>
          <div className="text-[clamp(28px,8.4vw,64px)] font-extrabold uppercase leading-none tracking-[-.05em]" style={{ fontFamily: display }}>
            {EV.venue}
          </div>
          <div className="mt-3 text-[15px]" style={{ color: C.mute }}>{EV.venueKind} · {EV.city}, {EV.street}</div>
          <div className="mt-7 grid grid-cols-2 gap-2 sm:max-w-[520px]">
            <a href={MAP_URL} target="_blank" rel="noopener" className="flex h-14 items-center justify-center text-[14px] font-semibold uppercase transition hover:bg-[#2b7a3b] active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: C.ink, color: C.wall, fontFamily: mono, outlineColor: C.green }}>
              {EV.mapLabel}
            </a>
            <button onClick={downloadIcs} className="flex h-14 items-center justify-center border-2 text-[14px] font-semibold uppercase transition hover:bg-black/5 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-4" style={{ borderColor: C.ink, fontFamily: mono, outlineColor: C.green }}>
              {EV.calLabel}
            </button>
          </div>
        </Row>

        <Row n="05" title="Тойға дейін" i={4}>
          <Countdown />
        </Row>

        <footer className="flex flex-wrap items-baseline justify-between gap-3 border-t-[3px] pt-4" style={{ borderColor: C.rule }}>
          <span className="text-[18px] font-semibold tracking-[-.02em]" style={{ fontFamily: display }}>{EV.come}</span>
          <span className="text-[12px] uppercase" style={{ fontFamily: mono, color: C.mute }}>{EV.sign}</span>
        </footer>
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
