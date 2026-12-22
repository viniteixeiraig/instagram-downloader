import { useState } from 'react'
import { ArrowDownToLine, Check, Clipboard, Instagram, Link2, LoaderCircle, ShieldCheck, Sparkles, Video, X, Play, Youtube, ExternalLink } from 'lucide-react'

type Platform = 'instagram' | 'youtube'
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
  const [result, setResult] = useState<Result>({ status: 'idle', message: '' })

  function changePlatform(next: Platform) {
    setPlatform(next); setUrl(''); setPreview(null); setYoutubeId(null)
    setResult({ status: 'idle', message: '' })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPreview(null); setYoutubeId(null); setResult({ status: 'idle', message: '' })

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
      setUrl(text); setPreview(null); setYoutubeId(null); setResult({ status: 'idle', message: '' })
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
          <div className={`platform-switch ${platform === 'youtube' ? 'youtube-selected' : ''}`} role="group" aria-label="Plataforma">
            <button type="button" className={`platform-option ${platform === 'instagram' ? 'active instagram' : ''}`} onClick={() => changePlatform('instagram')} aria-pressed={platform === 'instagram'}>
              <Instagram size={17} /> Instagram
            </button>
            <button type="button" className={`platform-option ${platform === 'youtube' ? 'active youtube' : ''}`} onClick={() => changePlatform('youtube')} aria-pressed={platform === 'youtube'}>
              <Youtube size={18} /> YouTube
            </button>
          </div>
          <label htmlFor="media-url">{platform === 'instagram' ? 'Link da publicação' : 'Link do vídeo'}</label>
          <div className="input-wrap">
            <Link2 size={18} className="input-icon" />
            <input id="media-url" type="url" placeholder={platform === 'instagram' ? 'https://www.instagram.com/reel/...' : 'https://www.youtube.com/watch?v=...'} value={url}
              onChange={(event) => { setUrl(event.target.value); setPreview(null); setYoutubeId(null); setResult({ status: 'idle', message: '' }) }} autoComplete="url" required />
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
            <strong>Para baixar vídeos do seu próprio canal</strong>
            <p>O YouTube disponibiliza o download dos vídeos que você enviou pelo YouTube Studio. Abra seu conteúdo, clique nos três pontinhos e escolha “Fazer download”.</p>
            <a className="studio-link" href="https://studio.youtube.com/" target="_blank" rel="noreferrer">Abrir YouTube Studio <ExternalLink size={15} /></a>
            <small>O YouTube não oferece download direto de vídeos de outros canais por esse fluxo. Para conteúdos de terceiros, use as opções oficiais da plataforma ou obtenha autorização do titular.</small>
          </div>
        </section>}

        <div className="feature-row">
          <div className="feature"><span className="feature-icon"><Video size={18} /></span><span><strong>Instagram e YouTube</strong><small>Escolha a plataforma</small></span></div>
          <div className="feature"><span className="feature-icon"><Play size={18} /></span><span><strong>Pré-visualização</strong><small>Confira antes</small></span></div>
          <div className="feature"><span className="feature-icon"><ShieldCheck size={18} /></span><span><strong>Sem login</strong><small>Sem credenciais no site</small></span></div>
        </div>
      </section>
      <footer>Use apenas para conteúdos que você tem direito ou autorização para baixar.</footer>
    </main>
  )
}
