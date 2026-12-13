// Cloudflare отдаёт статику целиком (200) даже на запрос Range, а Safari на iPhone без ответа 206 музыку не играет.
// Воркер работает только для /lullaby.mp3: читает файл (меньше 1 МБ) и отдаёт запрошенный кусок.
export default {
  async fetch(request, env) {
    const range = request.headers.get('Range')
    const m = range && range.match(/^bytes=(\d*)-(\d*)$/)
    if (!m || request.method !== 'GET') return env.ASSETS.fetch(request)
    const full = await env.ASSETS.fetch(new Request(new URL(request.url).origin + '/lullaby.mp3'))
    if (full.status !== 200) return full
    const buf = await full.arrayBuffer()
    const size = buf.byteLength
    let start = m[1] === '' ? size - Number(m[2]) : Number(m[1])
    let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1)
    if (start < 0) start = 0
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' } })
    return new Response(buf.slice(start, end + 1), {
      status: 206,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  },
}
