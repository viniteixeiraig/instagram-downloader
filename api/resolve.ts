import type { VercelRequest, VercelResponse } from '@vercel/node'

type InstagramItem = {
  type?: string
  videoUrl?: string
  videoDownloadUrl?: string
  downloadedVideoUrl?: string
  childPosts?: Array<{ videoUrl?: string; type?: string }>
}

function normalizeInstagramUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null

  try {
    const url = new URL(value.trim())
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    if (!['instagram.com', 'instagr.am'].includes(host)) return null
    if (!/^\/(reel|reels|p|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return null

    return `https://www.instagram.com${url.pathname}`
  } catch {
    return null
  }
}

function findVideoUrl(item: InstagramItem): string | null {
  const candidates = [
    item.videoUrl,
    item.videoDownloadUrl,
    item.downloadedVideoUrl,
    ...(item.childPosts ?? []).map((post) => post.videoUrl),
  ]

  return candidates.find((candidate) => {
    if (typeof candidate !== 'string') return false
    try {
      const url = new URL(candidate)
      return url.protocol === 'https:' && url.hostname.endsWith('.cdninstagram.com')
    } catch {
      return false
    }
  }) ?? null
}

export const maxDuration = 60

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' })
  }

  const instagramUrl = normalizeInstagramUrl(req.body?.url)
  if (!instagramUrl) {
    return res.status(400).json({ error: 'Link inválido. Envie uma publicação ou Reel público do Instagram.' })
  }

  const token = process.env.APIFY_API_TOKEN
  if (!token) {
    return res.status(503).json({
      error: 'A integração ainda não está ativada. Configure a variável APIFY_API_TOKEN nas configurações da Vercel.',
    })
  }

  try {
    const endpoint = 'https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items?clean=true&format=json&timeout=55'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 55_000)

    let providerResponse: Response
    try {
      providerResponse = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          directUrls: [instagramUrl],
          resultsType: 'posts',
          resultsLimit: 1,
        }),
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timeout)
    }

    if (!providerResponse.ok) {
      const detail = await providerResponse.text()
      console.error('Apify error:', providerResponse.status, detail.slice(0, 500))
      if (providerResponse.status === 401 || providerResponse.status === 403) {
        return res.status(502).json({ error: 'A autenticação do serviço de extração falhou. Confira o token da Apify.' })
      }
      if (providerResponse.status === 408 || providerResponse.status === 504) {
        return res.status(504).json({ error: 'A extração demorou mais que o esperado. Tente novamente em alguns instantes.' })
      }
      return res.status(502).json({ error: 'O serviço de extração não conseguiu processar esse link.' })
    }

    const items = await providerResponse.json() as InstagramItem[]
    const item = Array.isArray(items) ? items[0] : undefined
    if (!item) {
      return res.status(404).json({ error: 'Nenhuma mídia pública foi encontrada nesse link.' })
    }

    const videoUrl = findVideoUrl(item)
    if (!videoUrl) {
      return res.status(422).json({ error: 'Essa publicação não contém um vídeo disponível para download.' })
    }

    const encodedMediaUrl = encodeURIComponent(videoUrl)
    return res.status(200).json({
      previewUrl: `/api/download?mode=preview&url=${encodedMediaUrl}`,
      downloadUrl: `/api/download?url=${encodedMediaUrl}`,
      filename: 'instagram-video.mp4',
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return res.status(504).json({ error: 'A extração excedeu o tempo limite. Tente novamente.' })
    }
    console.error('Instagram resolve error:', error)
    return res.status(500).json({ error: 'Ocorreu um erro ao preparar o vídeo. Tente novamente.' })
  }
}
