import { useState } from 'react'
import { ArrowDownToLine, Check, Clipboard, Instagram, Link2, LoaderCircle, ShieldCheck, Sparkles, Video, X } from 'lucide-react'

type Result = { status: 'idle' | 'error' | 'success'; message: string }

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
  const [result, setResult] = useState<Result>({ status: 'idle', message: '' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isInstagramPost(url)) {
      setResult({ status: 'error', message: 'Cole um link válido de Reel ou publicação do Instagram.' })
      return
    }

    setBusy(true)
    setResult({ status: 'idle', message: '' })
    try {
      const response = await fetch('/api/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível processar esse link.')
      if (data.downloadUrl) {
        const anchor = document.createElement('a')
        anchor.href = data.downloadUrl
        anchor.download = data.filename || 'instagram-video.mp4'
        anchor.target = '_blank'
        anchor.rel = 'noopener noreferrer'
        anchor.click()
        setResult({ status: 'success', message: 'Seu download foi iniciado.' })
      } else {
        setResult({ status: 'error', message: data.error || 'O serviço de extração ainda não está configurado.' })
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
      setResult({ status: 'idle', message: '' })
    } catch {
      setResult({ status: 'error', message: 'Não foi possível acessar a área de transferência. Cole o link manualmente.' })
    }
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
        <p className="subtitle">Cole o link de um Reel ou publicação pública do Instagram e prepare seu download.</p>

        <form className="download-card" onSubmit={handleSubmit}>
          <label htmlFor="instagram-url">Link da publicação</label>
          <div className="input-wrap">
            <Link2 size={18} className="input-icon" />
            <input
              id="instagram-url"
              type="url"
              placeholder="https://www.instagram.com/reel/..."
              value={url}
              onChange={(event) => { setUrl(event.target.value); setResult({ status: 'idle', message: '' }) }}
              autoComplete="url"
              required
            />
            <button className="paste-button" type="button" onClick={pasteLink}><Clipboard size={15} /> <span>Colar</span></button>
          </div>
          <button className="submit-button" type="submit" disabled={busy || !url.trim()}>
            {busy ? <><LoaderCircle className="spin" size={18} /> Processando...</> : <><ArrowDownToLine size={19} /> Baixar vídeo</>}
          </button>
          {result.status !== 'idle' && (
            <div className={`feedback ${result.status}`} role="status">
              {result.status === 'success' ? <Check size={16} /> : <X size={16} />}
              {result.message}
            </div>
          )}
          <div className="card-foot"><ShieldCheck size={14} /> Não solicitamos seu login ou senha do Instagram.</div>
        </form>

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