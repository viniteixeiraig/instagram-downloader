import { useState } from 'react'
import { ArrowDownToLine, Check, Clipboard, Instagram, Link2, LoaderCircle, ShieldCheck, Sparkles, Video, X, Play } from 'lucide-react'

type Result = { status: 'idle' | 'error' | 'success'; message: string }
type Preview = { previewUrl: string; downloadUrl: string; filename: string }

function isInstagramPost(value: string) {
  try {
    const url = new URL(value.trim())
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    return ['instagram.com', 'instagr.am'].includes(host) &&
      /^\/(reel|reels|p|tv)\/[A-Za-z0-9_-]+/.test(url.pathname)
  } catch {
    return false
  }
}

export default function App() {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [result, setResult] = useState<Result>({ status: 'idle', message: '' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isInstagramPost(url)) {
      setPreview(null)
      setResult({ status: 'error', message: 'Cole um link válido de Reel ou publicação do Instagram.' })
      return
    }

    setBusy(true)
    setPreview(null)
    setResult({ status: 'idle', message: '' })
    try {
      const response = await fetch('/api/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível processar esse link.')
      if (data.previewUrl && data.downloadUrl) {
        setPreview({
          previewUrl: data.previewUrl,
          downloadUrl: data.downloadUrl,
          filename: data.filename || 'instagram-video.mp4',
        })
        setResult({ status: 'success', message: 'Vídeo encontrado! Confira a prévia antes de baixar.' })
      } else {
        throw new Error(data.error || 'Não foi possível preparar a prévia desse vídeo.')
      }
    } catch (error) {
      setResult({ status: 'error', message: error instanceof Error ? error.message : 'Erro inesperado.' })
    } finally {
      setBusy(false)
    }
  }

  async function pasteLink() {
    try {
      const text = await navigator.clipboard.readText()
      setUrl(text)
      setPreview(null)
      setResult({ status: 'idle', message: '' })
    } catch {
      setResult({ status: 'error', message: 'Não foi possível acessar a área de transferência. Cole o link manualmente.' })
    }
  }

  function downloadVideo() {
    if (!preview) return
    const anchor = document.createElement('a')
    anchor.href = preview.downloadUrl
    anchor.download = preview.filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setResult({ status: 'success', message: 'Seu download foi iniciado.' })
  }

  return (
    <main className="page-shell">
      <nav className="topbar">
        <a className="brand" href="/" aria-label="InstaDown início">
          <span className="brand-mark"><Instagram size={19} strokeWidth={2.2} /></span>
          <span>insta<span className="brand-accent">down</span></span>
        </a>
        <span className="top-note"><span className="status-dot" /> simples e direto</span>
      </nav>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={13} /> DOWNLOAD DE VÍDEOS</div>
        <h1>Seu vídeo.<br /><span>Sem complicação.</span></h1>
        <p className="subtitle">Cole o link de um Reel ou publicação pública do Instagram, visualize o vídeo e baixe quando quiser.</p>

        <form className="download-card" onSubmit={handleSubmit}>
          <label htmlFor="instagram-url">Link da publicação</label>
          <div className="input-wrap">
            <Link2 size={18} className="input-icon" />
            <input
              id="instagram-url"
              type="url"
              placeholder="https://www.instagram.com/reel/..."
              value={url}
              onChange={(event) => { setUrl(event.target.value); setPreview(null); setResult({ status: 'idle', message: '' }) }}
              autoComplete="url"
              required
            />
            <button className="paste-button" type="button" onClick={pasteLink}><Clipboard size={15} /> <span>Colar</span></button>
          </div>
          <button className="submit-button" type="submit" disabled={busy || !url.trim()}>
            {busy ? <><LoaderCircle className="spin" size={18} /> Buscando vídeo...</> : <><Play size={18} /> Visualizar vídeo</>}
          </button>
          {result.status !== 'idle' && (
            <div className={`feedback ${result.status}`} role="status">
              {result.status === 'success' ? <Check size={16} /> : <X size={16} />}
              {result.message}
            </div>
          )}
          <div className="card-foot"><ShieldCheck size={14} /> Não solicitamos seu login ou senha do Instagram.</div>
        </form>

        {preview && (
          <section className="preview-card" aria-label="Prévia do vídeo">
            <div className="preview-heading">
              <div><span className="preview-kicker">PRÉ-VISUALIZAÇÃO</span><h2>Confira seu vídeo</h2></div>
              <span className="preview-ready"><Check size={13} /> Pronto</span>
            </div>
            <video className="video-preview" src={preview.previewUrl} controls playsInline preload="metadata">
              Seu navegador não conseguiu reproduzir este vídeo.
            </video>
            <button className="submit-button preview-download" type="button" onClick={downloadVideo}>
              <ArrowDownToLine size={19} /> Baixar vídeo
            </button>
            <p className="preview-hint">Assista antes. Se estiver tudo certo, clique para salvar o MP4.</p>
          </section>
        )}

        <div className="feature-row">
          <div className="feature"><span className="feature-icon"><Video size={18} /></span><span><strong>Reels e vídeos</strong><small>Links de publicações</small></span></div>
          <div className="feature"><span className="feature-icon"><ArrowDownToLine size={18} /></span><span><strong>Formato MP4</strong><small>Quando disponível</small></span></div>
          <div className="feature"><span className="feature-icon"><ShieldCheck size={18} /></span><span><strong>Sem login</strong><small>Sem credenciais</small></span></div>
        </div>
      </section>
      <footer>Use apenas para conteúdos que você tem autorização para baixar.</footer>
    </main>
  )
}
