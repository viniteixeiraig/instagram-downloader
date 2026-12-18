import type { VercelRequest, VercelResponse } from '@vercel/node'
import { Readable } from 'node:stream'

function isInstagramCdnUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 8192) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      (url.hostname === 'cdninstagram.com' || url.hostname.endsWith('.cdninstagram.com'))
  } catch {
    return false
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido.' })
  }

  const mediaUrl = req.query.url
  const previewMode = req.query.mode === 'preview'
  if (!isInstagramCdnUrl(mediaUrl)) {
    return res.status(400).json({ error: 'Endereço de mídia inválido.' })
  }

  try {
    const upstream = await fetch(mediaUrl, {
      redirect: 'manual',
      headers: { Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.1' },
      signal: AbortSignal.timeout(25_000),
    })

    if (!upstream.ok || !upstream.body) {
      return res.status(502).json({ error: 'Não foi possível obter o arquivo de vídeo. Gere um novo link e tente novamente.' })
    }

    const contentType = upstream.headers.get('content-type') ?? ''
    if (!contentType.toLowerCase().startsWith('video/')) {
      return res.status(415).json({ error: 'O endereço retornado não contém um arquivo de vídeo.' })
    }

    res.status(200)
    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', previewMode ? 'inline; filename="instagram-video.mp4"' : 'attachment; filename="instagram-video.mp4"')
    res.setHeader('Accept-Ranges', 'none')
    const contentLength = upstream.headers.get('content-length')
    if (contentLength && /^\d+$/.test(contentLength)) {
      res.setHeader('Content-Length', contentLength)
    }

    Readable.fromWeb(upstream.body as never).pipe(res)
  } catch (error) {
    console.error('Instagram download proxy error:', error)
    if (!res.headersSent) {
      return res.status(502).json({ error: 'Falha ao transferir o vídeo. Tente novamente.' })
    }
    res.end()
  }
}
