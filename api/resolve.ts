import type { VercelRequest, VercelResponse } from '@vercel/node'

function isPublicInstagramPost(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    return ['instagram.com', 'instagr.am'].includes(host) &&
      /^\/(reel|reels|p|tv)\/[A-Za-z0-9_-]+/.test(url.pathname)
  } catch {
    return false
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' })
  }

  const { url } = req.body ?? {}
  if (!isPublicInstagramPost(url)) {
    return res.status(400).json({ error: 'Link inválido. Envie uma publicação ou Reel do Instagram.' })
  }

  // Extraction provider will be connected in the next implementation step.
  // Do not scrape private content or bypass Instagram access controls.
  return res.status(503).json({
    error: 'A interface está pronta, mas o serviço de extração ainda precisa ser conectado. Estamos preparando essa integração.',
  })
}