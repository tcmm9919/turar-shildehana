import { StrictMode, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react'
import './index.css'
import { EV, MAP_URL, SCENES } from '@/content'
import { COUNT_LABELS, downloadIcs, useCountdown } from '@/lib/event'

// облака (three.js) грузятся отдельным куском, пока идёт трейлер
const CloudAtlas = lazy(() => import('@/components/react-bits/cloud-atlas'))

// Слабый телефон или плохая сеть: без WebGL-облаков и без размытия в анимациях
type Net = { saveData?: boolean; effectiveType?: string }
const nav = navigator as Navigator & { connection?: Net; deviceMemory?: number }
const perf = {
  lite: !!(nav.connection?.saveData || /2g|3g/.test(nav.connection?.effectiveType ?? '') || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2)),
}
const bl = (px: number) => (perf.lite ? 'blur(0px)' : `blur(${px}px)`)

const ease = [0.16, 1, 0.3, 1] as const
const bouncy = { type: 'spring', stiffness: 260, damping: 13, mass: 0.9 } as const
const soft = { type: 'spring', stiffness: 120, damping: 16 } as const
const SEEN = 'turar-trailer-seen'
const seen = { get: () => { try { return localStorage.getItem(SEEN) === '1' } catch { return false } }, set: () => { try { localStorage.setItem(SEEN, '1') } catch { /* приватный режим */ } } }

type Phase = 'gate' | 'trailer' | 'burst' | 'day'

const STARS = [
  [8, 14, 14], [23, 6, 10], [71, 9, 13], [88, 27, 11], [14, 33, 9], [82, 47, 15], [6, 62, 12],
  [93, 68, 9], [31, 79, 11], [66, 84, 14], [47, 12, 8], [57, 71, 8], [19, 90, 10], [78, 93, 9],
]

function Stars({ color, count = STARS.length }: { color: string; count?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {STARS.slice(0, count).map(([x, y, s], i) => (
        <span key={i} className="tw absolute" style={{ left: `${x}%`, top: `${y}%`, fontSize: s, color, animationDelay: `${(i % 7) * 0.45}s` }}>
          ✦
        </span>
      ))}
    </div>
  )
}

function Moon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 92 92" className={className} aria-hidden>
      <circle cx="46" cy="46" r="40" fill="#fff3cf" />
      <path d="M60 14a34 34 0 1 0 18 46A28 28 0 0 1 60 14z" fill="#ffd98a" />
      <circle cx="36" cy="52" r="3" fill="#e9b85a" />
      <circle cx="48" cy="66" r="2" fill="#e9b85a" />
    </svg>
  )
}

/* ───────── Музыка: «Әлди-әлди», песня мамы Тұрара ───────── */

const MUTED = 'turar-muted'
const VOLUME = 0.55

function useMusic() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const fade = useRef(0)
  const [playing, setPlaying] = useState(false)
  const wanted = useRef((() => { try { return localStorage.getItem(MUTED) !== '1' } catch { return true } })())

  const ramp = useCallback((to: number, then?: () => void) => {
    const a = audio.current
    if (!a) return
    clearInterval(fade.current)
    fade.current = window.setInterval(() => {
      const next = a.volume + Math.sign(to - a.volume) * 0.04
      if (Math.abs(to - a.volume) <= 0.04) { a.volume = to; clearInterval(fade.current); then?.() } else a.volume = next
    }, 60)
  }, [])

  const start = useCallback(() => {
    if (!audio.current) {
      const a = new Audio(import.meta.env.BASE_URL + 'aldi.mp3')
      a.loop = true
      a.preload = 'auto'
      a.volume = 0
      audio.current = a
    }
    const a = audio.current
    if (!a.paused) return
    a.play().then(() => { setPlaying(true); ramp(VOLUME) }).catch(() => { /* браузер ждёт первого касания */ })
  }, [ramp])

  const stop = useCallback(() => {
    setPlaying(false)
    ramp(0, () => audio.current?.pause())
  }, [ramp])

  const toggle = useCallback(() => {
    const on = audio.current ? !audio.current.paused && playing : false
    wanted.current = !on
    try { localStorage.setItem(MUTED, on ? '1' : '0') } catch { /* приватный режим */ }
    if (on) stop(); else start()
  }, [playing, start, stop])

  useEffect(() => {
    // звук можно включить только после касания: пробуем сразу и на первом жесте
    const first = () => { if (wanted.current) start() }
    first()
    const evs = ['pointerdown', 'touchend', 'keydown'] as const
    evs.forEach((e) => window.addEventListener(e, first, { passive: true }))
    const vis = () => {
      const a = audio.current
      if (!a) return
      if (document.hidden) a.pause()
      else if (wanted.current && a.volume > 0) a.play().catch(() => {})
    }
    document.addEventListener('visibilitychange', vis)
    return () => {
      evs.forEach((e) => window.removeEventListener(e, first))
      document.removeEventListener('visibilitychange', vis)
      clearInterval(fade.current)
      audio.current?.pause()
    }
  }, [start])

  return { playing, toggle }
}

function SoundButton({ playing, toggle, dark }: { playing: boolean; toggle: () => void; dark: boolean }) {
  return (
    <motion.button
      onClick={(e) => { e.stopPropagation(); toggle() }}
      onPointerDown={(e) => e.stopPropagation()}
      whileTap={{ scale: 0.9 }}
      aria-label={playing ? 'Музыканы өшіру' : 'Музыканы қосу'}
      aria-pressed={playing}
      className={`fixed right-4 top-[max(30px,calc(env(safe-area-inset-top)+16px))] z-[60] flex h-11 items-center gap-2 rounded-full px-3.5 text-[13px] font-extrabold backdrop-blur-md transition-colors duration-700 focus-visible:outline-2 focus-visible:outline-offset-2 ${dark ? 'bg-white/15 text-white focus-visible:outline-white' : 'bg-white/80 text-[#2b4a6f] shadow-[0_10px_30px_-16px_rgba(43,74,111,.6)] focus-visible:outline-[#2b4a6f]'}`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor" />
        {playing ? <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" /> : <path d="M16 9.500l5 5M21 9.500l-5 5" />}
      </svg>
      {!playing && <span>Музыка</span>}
    </motion.button>
  )
}

/* ───────── Трейлер: ночь, одна звезда, фразы по одной ───────── */

function Phrase({ text }: { text: string }) {
  return (
    <motion.p
      className="absolute inset-x-0 mx-auto max-w-[min(100%,620px)] px-5 text-center text-balance text-[clamp(36px,10.2vw,84px)] font-black leading-[1.1] tracking-[-.02em]"
      exit={{ opacity: 0, scale: 1.08, filter: bl(14), transition: { duration: 0.4 } }}
    >
      {text.split(' ').map((w, i) => (
        <motion.span
          key={i}
          className="-mb-[.14em] mx-[.12em] inline-block bg-gradient-to-b from-white to-[#ffd98a] bg-clip-text pb-[.14em] text-transparent"
          initial={{ opacity: 0, y: 30, scale: 0.9, filter: bl(14) }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.85, ease, delay: 0.1 + i * 0.13 }}
        >
          {w}
        </motion.span>
      ))}
    </motion.p>
  )
}

/* ───────── Вход: одно касание открывает приглашение и включает музыку (без касания браузер звук не даст) ───────── */

function Gate({ onOpen }: { onOpen: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[linear-gradient(180deg,#101832,#1f2e55_60%,#324b7a)] px-8 text-center text-white"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      onClick={onOpen}
    >
      <Stars color="#ffe7ad" />
      <motion.div
        aria-hidden
        className="absolute top-[22%] -mt-6 size-12 rounded-full bg-[radial-gradient(circle,#ffe7ad_0,#ffe7ad_12%,rgba(255,226,160,.45)_30%,rgba(255,226,160,0)_70%)]"
        animate={{ scale: [1, 1.5, 1], opacity: [1, 0.6, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div className="relative" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
        <div className="text-[12px] font-extrabold uppercase tracking-[.16em] text-[#ffe7ad]/80">{EV.kicker}</div>
        <div className="mt-4 text-[clamp(30px,8.600vw,44px)] font-black leading-[1.12] text-[#fff3cf] text-balance">Сізге шақыру келді</div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          className="mt-9 inline-flex h-14 items-center gap-2.5 rounded-full bg-[#ffe7ad] px-8 text-[16px] font-black text-[#1f2e55] shadow-[0_14px_40px_-12px_rgba(255,231,173,.7)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Шақыруды ашу
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M9 18V6.500l10-2V16a2.500 2.500 0 1 1-2-2.450V8.100l-6 1.200V18a2.500 2.500 0 1 1-2-2.450z" /></svg>
        </motion.button>
        <div className="mt-4 text-[13px] font-bold text-white/55">Музыкамен ашылады</div>
      </motion.div>
    </motion.div>
  )
}

function Trailer({ phase, onDone }: { phase: Phase; onDone: () => void }) {
  const [scene, setScene] = useState(0)
  const last = SCENES.length - 1
  const next = useCallback(() => {
    setScene((s) => {
      if (s >= last) { onDone(); return s }
      return s + 1
    })
  }, [last, onDone])

  useEffect(() => {
    if (phase !== 'trailer') return
    const id = setTimeout(next, SCENES[scene].ms)
    return () => clearTimeout(id)
  }, [scene, phase, next])

  const grow = 0.55 + (scene / last) * 0.75

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#101832,#1f2e55_60%,#324b7a)]"
      onClick={phase === 'trailer' ? next : undefined}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeOut' } }}
    >
      <Stars color="#ffe9b8" />

      {/* прогресс как в сторис: видно, сколько осталось, тап — дальше */}
      <div className="absolute inset-x-4 top-[max(14px,env(safe-area-inset-top))] flex gap-1.5">
        {SCENES.map((s, i) => (
          <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
            {i <= scene && (
              <motion.div
                key={`${i}-${i === scene}`}
                className="h-full origin-left rounded-full bg-white/90"
                initial={{ scaleX: i < scene ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: i < scene ? 0 : s.ms / 1000, ease: 'linear' }}
              />
            )}
          </div>
        ))}
      </div>

      {/* звезда растёт от фразы к фразе, а в конце разгорается в утро */}
      <div className="absolute top-[22%] flex items-center justify-center">
        <motion.div
          className="absolute size-40 rounded-full bg-[radial-gradient(circle,rgba(255,226,160,.55),rgba(255,226,160,0)_65%)]"
          animate={{ scale: [grow, grow * 1.18, grow] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.svg
          viewBox="0 0 40 40"
          className="relative size-12"
          animate={{ scale: grow, rotate: scene * 45 }}
          transition={bouncy}
          aria-hidden
        >
          <path d="M20 0c1.6 11.6 6.8 18.4 20 20-13.2 1.6-18.4 8.4-20 20-1.6-11.6-6.8-18.4-20-20C13.2 18.400 18.400 11.600 20 0z" fill="#ffe7ad" />
        </motion.svg>
        {phase === 'burst' && (
          <motion.div
            className="absolute size-24 rounded-full bg-[radial-gradient(circle,#fffdf5_35%,#fff1c9_60%,rgba(206,227,246,0)_72%)]"
            initial={{ scale: 0.2, opacity: 0.9 }}
            animate={{ scale: 34, opacity: 1 }}
            transition={{ duration: 0.85, ease: [0.5, 0, 0.9, 0.4] }}
          />
        )}
      </div>

      <div aria-live="polite" className="relative mt-[14svh] flex w-full items-center justify-center">
        <AnimatePresence>
          {phase === 'trailer' && <Phrase key={scene} text={SCENES[scene].text} />}
        </AnimatePresence>
      </div>

      {phase === 'trailer' && (
        <button
          onClick={(e) => { e.stopPropagation(); onDone() }}
          className="absolute bottom-[max(28px,env(safe-area-inset-bottom))] rounded-full border border-white/25 px-5 py-3 text-[13px] font-bold text-white/75 transition active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
        >
          Өткізіп жіберу
        </button>
      )}
    </motion.div>
  )
}

/* ───────── Hero: утро, живые облака, имя ───────── */

function SoftClouds() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] overflow-hidden">
      <div className="puff" style={{ width: '82%', height: '34%', left: '-22%', bottom: '14%' }} />
      <div className="puff" style={{ width: '74%', height: '30%', right: '-20%', bottom: '26%', animationDelay: '-14s' }} />
      <div className="puff" style={{ width: '120%', height: '36%', left: '-10%', bottom: '-12%', animationDelay: '-27s' }} />
      <div className="puff" style={{ width: '46%', height: '18%', left: '30%', bottom: '46%', opacity: 0.6, animationDelay: '-8s' }} />
    </div>
  )
}

function Hero({ show, instant, lite }: { show: boolean; instant: boolean; lite: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const moonY = useTransform(p, [0, 1], [0, -260])
  const moonR = useTransform(p, [0, 1], [0, -40])
  const textY = useTransform(p, [0, 1], [0, -110])
  const textS = useTransform(p, [0, 1], [1, 0.86])
  const fade = useTransform(p, [0, 0.65], [1, 0])
  const d = (x: number) => (instant ? 0 : x)
  const state = show ? 'in' : 'out'
  const rise = (delay: number) => ({
    variants: { out: { opacity: 0, y: 26, filter: bl(10) }, in: { opacity: 1, y: 0, filter: 'blur(0px)' } },
    initial: instant ? false : ('out' as const),
    animate: state,
    transition: { duration: 1.1, ease, delay: d(delay) },
  })

  return (
    <section ref={ref} className="relative h-svh min-h-[620px] overflow-hidden bg-[linear-gradient(180deg,#86bff0,#9fcff5_50%,#b9dcf8)]">
      {lite ? <SoftClouds /> : (
      <Suspense fallback={<SoftClouds />}>
      <CloudAtlas
        className="absolute inset-0 h-full w-full"
        backgroundColor="transparent"
        colors={['#ffffff', '#cfe2f6']}
        height={0.7}
        coverage={0.62}
        density={0.68}
        scale={1.25}
        towers={0.9}
        opacity={1}
        wind={-0.12}
        billow={0.7}
        speed={0.7}
        cursorStrength={1.3}
        cursorRadius={0.2}
        seed={7}
      />
      </Suspense>
      )}
        <Stars color="#ffffff" count={8} />
        <div className="relative z-10 flex h-full flex-col items-center px-6 pt-[13svh] text-center">
          <motion.div style={{ y: moonY, rotate: moonR }}>
            <motion.div
              initial={instant ? false : { scale: 0, rotate: -90 }}
              animate={show ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -90 }}
              transition={{ ...bouncy, delay: d(0.15) }}
            >
              <Moon className="float size-[104px] drop-shadow-[0_10px_24px_rgba(255,217,138,.55)]" />
            </motion.div>
          </motion.div>

          <motion.div style={{ y: textY, scale: textS, opacity: fade }} className="flex flex-col items-center">
            <motion.div {...rise(0.5)} className="mt-7 text-[12px] font-extrabold uppercase tracking-[.2em] text-[#52719a]">
              {EV.kicker}
            </motion.div>
            <h1 aria-label={EV.name} className="my-1 flex text-[clamp(96px,28vw,200px)] font-black leading-[1.05] tracking-[-.02em] text-[#1f3f68]">
              {Array.from(EV.name).map((ch, i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  className="inline-block origin-bottom"
                  initial={instant ? false : { y: 90, opacity: 0, scale: 0.5, rotate: i % 2 ? 14 : -14 }}
                  animate={show ? { y: 0, opacity: 1, scale: 1, rotate: 0 } : { y: 90, opacity: 0, scale: 0.5, rotate: i % 2 ? 14 : -14 }}
                  transition={{ ...bouncy, delay: d(0.7 + i * 0.09) }}
                  whileTap={{ y: -18, rotate: i % 2 ? 8 : -8, transition: { type: 'spring', stiffness: 500, damping: 9 } }}
                >
                  {ch}
                </motion.span>
              ))}
            </h1>
            <motion.p {...rise(1.35)} className="max-w-[22ch] text-[19px] font-bold leading-snug text-[#3f5f89]">
              {EV.sub}
            </motion.p>
            <motion.div {...rise(1.6)} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/75 px-4 py-2 text-[14px] font-extrabold text-[#2b4a6f] shadow-[0_10px_30px_-16px_rgba(43,74,111,.5)] backdrop-blur-sm">
              <span>{EV.day}</span>
              <span className="size-1 rounded-full bg-[#e9ad52]" />
              <span>{EV.time}</span>
              <span className="size-1 rounded-full bg-[#e9ad52]" />
              <span>{EV.venue}</span>
            </motion.div>
          </motion.div>
        </div>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-[linear-gradient(180deg,rgba(243,248,253,0),#f3f8fd)]" />
      <motion.div style={{ opacity: fade }} className="absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-10 flex justify-center">
        <motion.button
          {...rise(2.1)}
          whileTap={{ scale: 0.94 }}
          onClick={() => document.getElementById('invite')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="flex flex-col items-center gap-2 px-6 pt-3 text-[#2b4a6f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2b4a6f]"
        >
          <span className="text-[12px] font-extrabold uppercase tracking-[.16em]">Шақыруды оқу</span>
          <span className="nudge flex size-12 items-center justify-center rounded-full bg-white shadow-[0_12px_30px_-12px_rgba(43,74,111,.6)]">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9.500l6 6 6-6" /></svg>
          </span>
        </motion.button>
      </motion.div>
    </section>
  )
}

/* ───────── Приглашение: слова зажигаются вместе со скроллом ───────── */

function Word({ p, from, to, children }: { p: MotionValue<number>; from: number; to: number; children: string }) {
  const opacity = useTransform(p, [from, to], [0.16, 1])
  const y = useTransform(p, [from, to], [6, 0])
  return <motion.span className="mx-[.13em] inline-block" style={{ opacity, y }}>{children}</motion.span>
}

function Invite({ reduce }: { reduce: boolean }) {
  const box = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress: p } = useScroll({ target: box, offset: ['start 0.9', 'end 0.72'] })
  const words = EV.invite.split(' ')
  return (
    <div id="invite" className="flex scroll-mt-0 flex-col items-center px-2 pt-20 pb-24 text-center">
      <motion.p
        className="max-w-[30ch] text-balance text-[13px] font-extrabold uppercase leading-relaxed tracking-[.12em] text-[#6f86a3]"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.9, ease }}
      >
        {EV.greeting.replaceAll('-', '\u2011')}
      </motion.p>
      <p ref={box} aria-label={EV.invite} className="mt-7 max-w-[21ch] text-balance text-[clamp(26px,7vw,40px)] font-black leading-[1.3] tracking-[-.015em] text-[#1f3a5f]">
        {words.map((w, i) =>
          reduce ? <span key={i} className="mx-[.13em] inline-block">{w}</span> : (
            <Word key={i} p={p} from={(i / words.length) * 0.85} to={(i / words.length) * 0.85 + 0.15}>{w}</Word>
          ),
        )}
      </p>
    </div>
  )
}

/* ───────── 40 шелпек: счёт идёт вместе со скроллом ───────── */

function Bread({ on, i }: { on: boolean; i: number }) {
  return (
    <motion.span
      className="block aspect-square w-full rounded-full"
      initial={false}
      animate={on ? { scale: 1, rotate: (i * 37) % 360, backgroundColor: '#f1b95c' } : { scale: 0.42, rotate: 0, backgroundColor: '#dfe9f5' }}
      transition={on ? { type: 'spring', stiffness: 420, damping: 11 } : { duration: 0.25 }}
      style={{
        backgroundImage: on
          ? 'radial-gradient(circle at 38% 32%,#ffe9b8 0 10%,transparent 40%),radial-gradient(circle at 68% 66%,rgba(176,106,28,.55) 0 7%,transparent 9%),radial-gradient(circle at 30% 70%,rgba(176,106,28,.45) 0 5%,transparent 7%),radial-gradient(circle at 62% 30%,rgba(176,106,28,.4) 0 4%,transparent 6%)'
          : 'none',
        boxShadow: on ? 'inset 0 -3px 0 rgba(176,106,28,.35), 0 6px 12px -6px rgba(176,106,28,.6)' : 'none',
      }}
    />
  )
}

function Forty({ reduce }: { reduce: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.8 })
  const [n, setN] = useState(reduce ? 40 : 0)
  // счёт идёт сам, как только блок появился на экране
  useEffect(() => {
    if (!inView || reduce) return
    const c = animate(0, 40, { duration: 2.8, ease: [0.3, 0, 0.3, 1], delay: 0.2, onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [inView, reduce])
  const full = n === 40

  return (
    <section className="flex flex-col items-center overflow-hidden px-6 pt-4 pb-20 text-center">
      <div ref={ref} className="relative w-full max-w-[380px]">
        <motion.div
          aria-hidden
          initial={false}
          animate={{ scale: 0.5 + (n / 40) * 0.75, opacity: 0.25 + (n / 40) * 0.75 }}
          transition={{ duration: 0.4 }}
          className="absolute -top-8 left-1/2 -ml-[170px] size-[340px] rounded-full bg-[radial-gradient(circle,rgba(255,224,160,.75),rgba(255,224,160,0)_68%)]"
        />
        <div className="relative">
          <div className="text-[12px] font-extrabold uppercase tracking-[.16em] text-[#6f86a3]">Қырқынан шығару</div>
          <motion.div
            key={full ? 'full' : 'count'}
            initial={full && !reduce ? { scale: 1.18 } : false}
            animate={{ scale: 1 }}
            transition={bouncy}
            className="bg-gradient-to-b from-[#f6c463] to-[#c98522] bg-clip-text text-[clamp(120px,40vw,190px)] font-black leading-[.95] tracking-[-.04em] text-transparent tabular-nums"
          >
            {n}
          </motion.div>
          <div aria-hidden className="mx-auto mt-3 grid w-full max-w-[320px] grid-cols-8 gap-[9px]">
            {Array.from({ length: 40 }, (_, i) => <Bread key={i} i={i} on={i < n} />)}
          </div>
          <div className="mt-7 text-[28px] font-black leading-tight tracking-[-.01em]">
            {EV.shelpek.map((l, i) => (
              <motion.div
                key={l}
                initial={false}
                animate={full ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 22, filter: bl(8) }}
                transition={{ duration: 0.7, ease, delay: full && !reduce ? 0.15 + i * 0.28 : 0 }}
              >
                {l}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────── Когда и где ───────── */

function Card({ children, className = '', tilt = 0, delay = 0 }: { children: React.ReactNode; className?: string; tilt?: number; delay?: number }) {
  return (
    <motion.div
      className={`rounded-[32px] bg-white p-6 shadow-[0_24px_60px_-30px_rgba(43,74,111,.45)] ${className}`}
      initial={{ opacity: 0, y: 60, scale: 0.92, rotate: tilt }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ ...soft, delay }}
    >
      {children}
    </motion.div>
  )
}

const label = 'text-[12px] font-extrabold uppercase tracking-[.1em] text-[#6f86a3]'

function Ticket() {
  return (
    <Card tilt={-4} className="relative overflow-hidden !p-0">
      <div className="grid grid-cols-[1.25fr_1fr]">
        <div className="p-6 pr-4">
          <div className={label}>Күні</div>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-[84px] font-black leading-[.82] tracking-[-.04em]">{EV.day.split(' ')[0]}</span>
            <span className="pb-1 text-[24px] font-black leading-none">{EV.day.split(' ')[1]}</span>
          </div>
          <div className="mt-3 text-[14px] font-bold text-[#6f86a3]">{EV.dayNote}</div>
        </div>
        <div className="relative border-l-2 border-dashed border-[#d4e4f4] p-6 pl-5">
          <span aria-hidden className="absolute -top-3 -left-[13px] size-6 rounded-full bg-[#eef5fc]" />
          <span aria-hidden className="absolute -bottom-3 -left-[13px] size-6 rounded-full bg-[#eef5fc]" />
          <div className={label}>Уақыты</div>
          <div className="mt-2 text-[40px] font-black leading-none tracking-[-.02em] tabular-nums">{EV.time}</div>
          <div className="mt-3 text-[14px] font-bold text-[#6f86a3]">басталуы</div>
        </div>
      </div>
    </Card>
  )
}

function Venue() {
  return (
    <Card tilt={3} delay={0.05} className="mt-3 text-center">
      <motion.svg
        viewBox="0 0 24 24" className="mx-auto size-9" aria-hidden
        initial={{ y: -40, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }}
        transition={{ ...bouncy, delay: 0.35 }}
      >
        <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7z" fill="#e9ad52" />
        <circle cx="12" cy="9" r="2.600" fill="#fff" />
      </motion.svg>
      <div className={`${label} mt-2`}>Мекенжай</div>
      <div className="mt-1 text-[38px] font-black leading-tight tracking-[-.02em]">{EV.venue}</div>
      <div className="text-[14px] font-bold text-[#6f86a3]">{EV.venueKind}</div>
      <div className="mt-2 text-[16px] font-bold">{EV.city}, {EV.street}</div>
      <div className="mt-5 grid gap-2">
        <motion.a
          href={MAP_URL} target="_blank" rel="noopener" whileTap={{ scale: 0.96 }}
          className="flex h-14 items-center justify-center gap-2 rounded-[20px] bg-[#2b4a6f] text-[15px] font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b4a6f]"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.6A2.6 2.6 0 1 1 12 6.400a2.600 2.600 0 0 1 0 5.200z" fill="currentColor" /></svg>
          2GIS-те ашу
        </motion.a>
        <motion.button
          onClick={downloadIcs} whileTap={{ scale: 0.96 }}
          className="flex h-14 items-center justify-center gap-2 rounded-[20px] border-2 border-[#d4e4f4] bg-white text-[15px] font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b4a6f]"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><rect x="3.500" y="5" width="17" height="15.500" rx="4" /><path d="M8 3v4M16 3v4M3.500 10.500h17" /></svg>
          Күнтізбеге қосу
        </motion.button>
      </div>
    </Card>
  )
}

function Roll({ value }: { value: number }) {
  return (
    <span className="relative inline-flex h-[1em] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} className="inline-block" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={soft}>
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function Countdown() {
  const t = useCountdown()
  if (t.done) return null
  return (
    <Card tilt={-3} delay={0.05} className="mt-3 text-center">
      <div className={label}>Тойға дейін</div>
      <div className="mt-3 grid grid-cols-3 divide-x-2 divide-[#eef5fc]">
        {(['d', 'h', 'm'] as const).map((k) => (
          <div key={k}>
            <div className="text-[46px] font-black leading-none tabular-nums"><Roll value={t[k]} /></div>
            <div className="mt-1 text-[13px] font-bold text-[#6f86a3]">{COUNT_LABELS[k]}</div>
          </div>
        ))}
      </div>
    </Card>
  )
}

/* ───────── Страница ───────── */

function App() {
  const reduce = !!useReducedMotion()
  const [instant] = useState(() => reduce || seen.get())
  const [phase, setPhase] = useState<Phase>('gate')
  const [replayed, setReplayed] = useState(false)
  const [lite, setLite] = useState(perf.lite)
  const music = useMusic()

  // если первые секунды идут рывками — переключаемся на лёгкий режим
  useEffect(() => {
    if (perf.lite || reduce) return
    let raf = 0, frames = 0, start = 0
    const tick = (t: number) => {
      if (!start) start = t
      frames++
      if (t - start < 2400) { raf = requestAnimationFrame(tick); return }
      if (frames / ((t - start) / 1000) < 34) { perf.lite = true; setLite(true) }
    }
    const id = setTimeout(() => { raf = requestAnimationFrame(tick) }, 900)
    return () => { clearTimeout(id); cancelAnimationFrame(raf) }
  }, [reduce])

  const open = useCallback(() => setPhase((ph) => (ph === 'gate' ? (instant ? 'day' : 'trailer') : ph)), [instant])
  const finish = useCallback(() => setPhase((ph) => (ph === 'trailer' ? 'burst' : ph)), [])
  useEffect(() => {
    if (phase !== 'burst') return
    seen.set()
    const id = setTimeout(() => setPhase('day'), 620)
    return () => clearTimeout(id)
  }, [phase])

  // пока идёт трейлер, страница не скроллится, а системные панели тёмные
  useEffect(() => {
    const day = phase === 'day'
    const root = document.documentElement
    root.style.overflow = day ? '' : 'hidden'
    root.style.background = day ? '#ffffff' : '#101832'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', day ? '#86bff0' : '#101832')
  }, [phase])

  const replay = () => {
    window.scrollTo(0, 0)
    setReplayed(true)
    setPhase('trailer')
  }

  return (
    <main className="overflow-x-clip">
      {phase !== 'gate' && <SoundButton playing={music.playing} toggle={music.toggle} dark={phase !== 'day'} />}
      <AnimatePresence>
        {phase === 'gate' && <Gate key="gate" onOpen={open} />}
        {(phase === 'trailer' || phase === 'burst') && <Trailer key="trailer" phase={phase} onDone={finish} />}
      </AnimatePresence>

      <Hero key={replayed ? 'again' : 'first'} show={phase === 'day'} instant={instant && !replayed} lite={lite} />

      <div className="bg-[linear-gradient(180deg,#f3f8fd,#eef5fc_30%,#eef5fc_80%,#dcebf9)]">
        <div className="mx-auto max-w-[460px] px-4">
          <Invite reduce={reduce} />
        </div>
        <Forty reduce={reduce} />
        <div className="mx-auto max-w-[460px] px-4 pt-6 pb-20">
          <Ticket />
          <Venue />
          <Countdown />
          <footer className="relative pt-16 text-center">
            <motion.div
              className="mx-auto w-fit"
              initial={{ scale: 0, rotate: -60 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={bouncy}
            >
              <Moon className="float size-14" />
            </motion.div>
            <div className="mx-auto mt-5 max-w-[20ch] text-[24px] font-black leading-snug">{EV.come}</div>
            <div className="mt-4 text-[14px] font-bold text-[#6f86a3]">Құрметпен, {EV.sign}</div>
            {!reduce && (
              <motion.button
                onClick={replay} whileTap={{ scale: 0.95 }}
                className="mt-8 rounded-full bg-white px-5 py-3 text-[13px] font-extrabold text-[#4a678c] shadow-[0_10px_30px_-16px_rgba(43,74,111,.5)] focus-visible:outline-2 focus-visible:outline-[#2b4a6f]"
              >
                ↺ Басынан қайта көру
              </motion.button>
            )}
          </footer>
        </div>
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
