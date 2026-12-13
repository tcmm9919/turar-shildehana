import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

/* Служебная страница выбора направления */
const V = [
  { href: '1/', n: '01', t: 'Қырық жұлдыз', d: 'Түнгі аспан, қырық жұлдыз, шам жарығы', bg: '#0c0a07', fg: '#f2b65c' },
  { href: '2/', n: '02', t: 'Дастархан', d: 'Қырық шелпек жауады — ұстап, лақтыруға болады', bg: '#f1e6d2', fg: '#b4532a' },
  { href: '3/', n: '03', t: 'Таң', d: 'Таңғы жарық, жапырақ көлеңкесі, газет торы', bg: '#f3f0e6', fg: '#2b7a3b' },
]

function App() {
  return (
    <main className="min-h-svh bg-[#111] px-5 py-8 text-white sm:px-10" style={{ fontFamily: 'Onest, sans-serif' }}>
      <div className="text-[13px] uppercase tracking-[.2em] text-white/50">Тұрар · үш нұсқа</div>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {V.map((v) => (
          <a key={v.n} href={v.href} className="group flex aspect-[4/5] flex-col justify-between rounded-2xl p-6 transition hover:-translate-y-1" style={{ background: v.bg, color: v.fg }}>
            <span className="text-[13px] font-semibold">{v.n}</span>
            <div>
              <div className="text-[34px] font-semibold leading-none tracking-[-.02em]">{v.t}</div>
              <div className="mt-3 max-w-[24ch] text-[14px] opacity-80">{v.d}</div>
            </div>
          </a>
        ))}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
