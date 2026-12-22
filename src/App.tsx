import { useState } from 'react'
import { ArrowDownToLine, Check, Clipboard, Instagram, Link2, LoaderCircle, ShieldCheck, Sparkles, Video, X, Play, Youtube, ExternalLink } from 'lucide-react'

type Platform = 'instagram' | 'youtube' | 'direct'
type Result = { status: 'idle' | 'error' | 'success'; message: string }
type Preview = { previewUrl: string; downloadUrl: string; filename: string }

function isInstagramPost(value: string) {
  try {
    const url = new URL(value.trim())
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    return ['instagram.com', 'instagr.am'].includes(host) &&
      /^\/(reel|reels|p|tv)\/[A-Za-z0-9_-]+/.test(url.pathname)
  } catch { return false }
}

function getYouTubeVideoId(value: string): string | null {
  try {
    const url = new URL(value.trim())
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '')
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0]
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
    }
    if (!['youtube.com', 'youtube-nocookie.com'].includes(host)) return null
    const id = url.searchParams.get('v') ||
      url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/)?.[1]
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
  } catch { return null }
}

export default function App() {
  const [platform, setPlatform] = useState<Platform>('instagram')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [youtubeId, setYoutubeId] = useState<string | null>(null)
  const [directMediaUrl, setDirectMediaUrl] = useState<string | null>(null)
  const [result, setResult] = useState<Result>({ status: 'idle', message: '' })

  function changePlatform(next: Platform) {
    setPlatform(next); setUrl(''); setPreview(null); setYoutubeId(null); setDirectMediaUrl(null)
    setResult({ status: 'idle', message: '' })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPreview(null); setYoutubeId(null); setDirectMediaUrl(null); setResult({ status: 'idle', message: '' })

    if (platform === 'direct') {
      try {
        const directUrl = new URL(url.trim())
        const host = directUrl.hostname.toLowerCase().replace(/^www\\./, '')
        if (directUrl.protocol !== 'https:' || ['youtube.com', 'youtu.be', 'instagram.com', 'instagr.am'].includes(host) || !/\\.(mp4|webm|mov|m4v)(?:$|\\?)/i.test(directUrl.href)) {
          throw new Error('Cole um link HTTPS direto para um arquivo MP4, WebM ou MOV. Links de páginas de plataformas não são aceitos aqui.')
        }
        setDirectMediaUrl(directUrl.href)
        setResult({ status: 'success', message: 'Arquivo de vídeo localizado. Confira a prévia abaixo.' })
      } catch (error) {
        setResult({ status: 'error', message: error instanceof Error ? error.message : 'Link direto inválido.' })
      }
      return
    }

    if (platform === 'youtube') {
      const id = getYouTubeVideoId(url)
      if (!id) {
        setResult({ status: 'error', message: 'Cole um link válido de vídeo, Short ou live do YouTube.' })
        return
      }
      setYoutubeId(id)
      setResult({ status: 'success', message: 'Vídeo localizado. Você pode assistir à prévia abaixo.' })
      return
    }

    if (!isInstagramPost(url)) {
      setResult({ status: 'error', message: 'Cole um link válido de Reel ou publicação do Instagram.' })
      return
    }

    setBusy(true)
    try {
      const response = await fetch('/api/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível processar esse link.')
      if (data.previewUrl && data.downloadUrl) {
        setPreview({ previewUrl: data.previewUrl, downloadUrl: data.downloadUrl, filename: data.filename || 'instagram-video.mp4' })
        setResult({ status: 'success', message: 'Vídeo encontrado! Confira a prévia antes de baixar.' })
      } else throw new Error(data.error || 'Não foi possível preparar a prévia desse vídeo.')
    } catch (error) {
      setResult({ status: 'error', message: error instanceof Error ? error.message : 'Erro inesperado.' })
    } finally { setBusy(false) }
  }

  async function pasteLink() {
    try {
      const text = await navigator.clipboard.readText()
      setUrl(text); setPreview(null); setYoutubeId(null); setDirectMediaUrl(null); setResult({ status: 'idle', message: '' })
    } catch {
      setResult({ status: 'error', message: 'Não foi possível acessar a área de transferência. Cole o link manualmente.' })
    }
  }

  function downloadVideo() {
    if (!preview) return
    const anchor = document.createElement('a')
    anchor.href = preview.downloadUrl; anchor.download = preview.filename
    document.body.appendChild(anchor); anchor.click(); anchor.remove()
    setResult({ status: 'success', message: 'Seu download foi iniciado.' })
  }

  return (
    <main className="page-shell">
      <nav className="topbar">
        <a className="brand" href="/" aria-label="MediaDown início">
          <span className="brand-mark"><Video size={19} strokeWidth={2.2} /></span>
          <span>media<span className="brand-accent">down</span></span>
        </a>
        <span className="top-note"><span className="status-dot" /> simples e direto</span>
      </nav>
      <section className="hero">
        <div className="eyebrow"><Sparkles size={13} /> DOWNLOAD DE VÍDEOS</div>
        <h1>Seu vídeo.<br /><span>Sem complicação.</span></h1>
        <p className="subtitle">Escolha a plataforma, cole o link e visualize o conteúdo antes de continuar.</p>
        <form className="download-card" onSubmit={handleSubmit}>
          <label>Escolha a plataforma</label>
          <div className={`platform-switch platform-${platform}`} role="group" aria-label="Plataforma">
            <button type="button" className={`platform-option ${platform === 'instagram' ? 'active instagram' : ''}`} onClick={() => changePlatform('instagram')} aria-pressed={platform === 'instagram'}>
              <Instagram size={17} /> Instagram
            </button>
            <button type="button" className={`platform-option ${platform === 'youtube' ? 'active youtube' : ''}`} onClick={() => changePlatform('youtube')} aria-pressed={platform === 'youtube'}>
              <Youtube size={18} /> YouTube
            </button>
            <button type="button" className={`platform-option ${platform === 'direct' ? 'active direct' : ''}`} onClick={() => changePlatform('direct')} aria-pressed={platform === 'direct'}>
              <Link2 size={17} /> Link direto
            </button>
          </div>
          <label htmlFor="media-url">{platform === 'instagram' ? 'Link da publicação' : platform === 'youtube' ? 'Link do vídeo' : 'Link direto do arquivo'}</label>
          <div className="input-wrap">
            <Link2 size={18} className="input-icon" />
            <input id="media-url" type="url" placeholder={platform === 'instagram' ? 'https://www.instagram.com/reel/...' : platform === 'youtube' ? 'https://www.youtube.com/watch?v=...' : 'https://site.com/video.mp4'} value={url}
              onChange={(event) => { setUrl(event.target.value); setPreview(null); setYoutubeId(null); setDirectMediaUrl(null); setResult({ status: 'idle', message: '' }) }} autoComplete="url" required />
            <button className="paste-button" type="button" onClick={pasteLink}><Clipboard size={15} /> <span>Colar</span></button>
          </div>
          <button className="submit-button" type="submit" disabled={busy || !url.trim()}>
            {busy ? <><LoaderCircle className="spin" size={18} /> Buscando vídeo...</> : <><Play size={18} /> {platform === 'instagram' ? 'Visualizar vídeo' : 'Pré-visualizar vídeo'}</>}
          </button>
          {result.status !== 'idle' && <div className={`feedback ${result.status}`} role="status">
            {result.status === 'success' ? <Check size={16} /> : <X size={16} />}{result.message}
          </div>}
          <div className="card-foot"><ShieldCheck size={14} /> Não solicitamos seu login ou senha das plataformas.</div>
        </form>

        {preview && platform === 'instagram' && <section className="preview-card" aria-label="Prévia do vídeo">
          <div className="preview-heading">
            <div><span className="preview-kicker">PRÉ-VISUALIZAÇÃO</span><h2>Confira seu vídeo</h2></div>
            <span className="preview-ready"><Check size={13} /> Pronto</span>
          </div>
          <video className="video-preview" src={preview.previewUrl} controls playsInline preload="metadata">Seu navegador não conseguiu reproduzir este vídeo.</video>
          <button className="submit-button preview-download" type="button" onClick={downloadVideo}><ArrowDownToLine size={19} /> Baixar vídeo</button>
          <p className="preview-hint">Assista antes. Se estiver tudo certo, clique para salvar o MP4.</p>
        </section>}

        {directMediaUrl && platform === 'direct' && <section className="preview-card direct-preview-card" aria-label="Prévia do arquivo de vídeo">
          <div className="preview-heading">
            <div><span className="preview-kicker">ARQUIVO DE VÍDEO</span><h2>Confira seu vídeo</h2></div>
            <span className="preview-ready"><Check size={13} /> Link direto</span>
          </div>
          <video className="video-preview direct-video-preview" src={directMediaUrl} controls playsInline preload="metadata">Seu navegador não conseguiu reproduzir este arquivo.</video>
          <button className="submit-button preview-download" type="button" onClick={() => window.open(directMediaUrl, '_blank', 'noopener,noreferrer')}><ArrowDownToLine size={19} /> Abrir arquivo para baixar</button>
          <p className="preview-hint">O arquivo é aberto na origem. Se aparecer no player do navegador, use o menu do player para salvar.</p>
        </section>}

        {youtubeId && platform === 'youtube' && <section className="preview-card youtube-preview-card" aria-label="Prévia do vídeo do YouTube">
          <div className="preview-heading">
            <div><span className="preview-kicker">PRÉ-VISUALIZAÇÃO DO YOUTUBE</span><h2>Confira seu vídeo</h2></div>
            <span className="preview-ready"><Check size={13} /> Encontrado</span>
          </div>
          <div className="youtube-player">
            <iframe src={`https://www.youtube-nocookie.com/embed/${youtubeId}`} title="Prévia do vídeo do YouTube"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          </div>
          <div className="youtube-download-note">
            <strong>Prévia de vídeos do YouTube</strong>
            <p>Para baixar vídeos que você publicou, use o YouTube Studio. Para outros conteúdos, utilize os recursos de download disponibilizados pelo próprio titular ou pela plataforma.</p>
            <a className="studio-link" href="https://studio.youtube.com/" target="_blank" rel="noreferrer">Abrir YouTube Studio <ExternalLink size={15} /></a>
            <small>Este modo exibe a prévia oficial. O MediaDown não extrai arquivos diretamente de páginas do YouTube.</small>
          </div>
        </section>}

        <div className="feature-row">
          <div className="feature"><span className="feature-icon"><Video size={18} /></span><span><strong>3 tipos de link</strong><small>Instagram, YouTube e arquivo direto</small></span></div>
          <div className="feature"><span className="feature-icon"><Play size={18} /></span><span><strong>Pré-visualização</strong><small>Confira antes</small></span></div>
          <div className="feature"><span className="feature-icon"><ShieldCheck size={18} /></span><span><strong>Sem login</strong><small>Sem credenciais no site</small></span></div>
        </div>
      </section>
      <footer>Use apenas para conteúdos que você tem direito ou autorização para baixar.</footer>
    </main>
  )
}
