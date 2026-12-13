import { useEffect, useState } from 'react'
import { EV, START } from '@/content'

export function useCountdown() {
  const calc = () => {
    const s = Math.max(0, Math.floor((START.getTime() - Date.now()) / 1000))
    return { done: s === 0, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60) }
  }
  const [t, setT] = useState(calc)
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 15000)
    return () => clearInterval(id)
  }, [])
  return t
}

export const COUNT_LABELS = { d: 'күн', h: 'сағат', m: 'минут' } as const

export function downloadIcs() {
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//shildehana//KK', 'BEGIN:VEVENT',
    'UID:turar-shildehana-20270103', 'DTSTAMP:20261214T000000Z',
    'DTSTART:20270103T090000Z', 'DTEND:20270103T130000Z',
    `SUMMARY:${EV.name} — ${EV.ceremony}`,
    `LOCATION:${EV.venue} ${EV.venueKind}\\, ${EV.city}\\, ${EV.street.replace(',', '\\,')}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:Ертең — Тұрардың тойы`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = 'turar-toi.ics'
  a.click()
}
