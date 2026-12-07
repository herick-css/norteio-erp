import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

// Vídeo de fundo do Login (decorativo, sem som).
// - Cada carregamento começa pelo vídeo seguinte ao da última vez; ao terminar, toca o próximo, em ciclo.
// - Só começa a baixar depois que a tela de login está pronta, para não atrasar a primeira pintura.
// - AV1 só quando o aparelho decodifica com eficiência; senão H.264 (hardware em quase todos).
// - Movimento reduzido: mostra só o primeiro quadro, parado. Economia de dados, rede 2G ou abaixo de 1 Mbps: sem vídeo.
// - Vídeo com erro: pula para o próximo (uma volta no máximo); se todos falharem, some com o botão.
// - Botão para pausar (WCAG 2.2.2: conteúdo em movimento que começa sozinho precisa poder parar).
const VIDEOS = ['01', '02', '03', '04'].map(n => `/videos/norteio-login-${n}`)
const CHAVE = 'norteio-video-login'
const AV1 = 'video/mp4; codecs="av01.0.05M.08"'

function lerIndice() {
  try {
    const v = parseInt(localStorage.getItem(CHAVE), 10)
    return Number.isInteger(v) && v >= 0 && v < VIDEOS.length ? v : -1
  } catch { return -1 }
}
function gravarIndice(i) { try { localStorage.setItem(CHAVE, String(i)) } catch { /* sem armazenamento: só não gira */ } }

function economizarDados() {
  const c = navigator.connection
  return !!c && (c.saveData === true || /(^|-)2g$/.test(c.effectiveType || '') || (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 1))
}

async function escolherFormato(video) {
  const mc = navigator.mediaCapabilities
  if (mc && mc.decodingInfo && video.canPlayType(AV1)) {
    try {
      const r = await mc.decodingInfo({ type: 'file', video: { contentType: AV1, width: 1280, height: 720, bitrate: 900000, framerate: 25 } })
      if (r.supported && r.smooth && r.powerEfficient) return 'av1'
    } catch { /* sem resposta: usa H.264 */ }
  }
  return 'h264'
}

export default function FundoVideo() {
  const ref = useRef(null)
  const [visivel, setVisivel] = useState(false)
  const [pausado, setPausado] = useState(false)
  const [comBotao, setComBotao] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video || economizarDados()) return
    const reduzido = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let indice = (lerIndice() + 1) % VIDEOS.length
    let formato = 'h264', cancelado = false, idleId = null, timerId = null, falhasSeguidas = 0

    video.muted = true
    const carregar = () => { video.src = `${VIDEOS[indice]}.${formato}.mp4`; gravarIndice(indice) }
    const tocar = () => { const p = video.play(); if (p && p.catch) p.catch(() => setPausado(true)) }
    const terminou = () => { indice = (indice + 1) % VIDEOS.length; carregar(); tocar() }
    const tocando = () => { falhasSeguidas = 0; setVisivel(true); setPausado(false) }
    const falhou = () => {
      if (cancelado || !video.getAttribute('src')) return
      falhasSeguidas += 1
      if (falhasSeguidas >= VIDEOS.length) { setComBotao(false); setVisivel(false); return }
      terminou()
    }
    const pausou = () => { if (!video.ended) setPausado(true) }
    const primeiroQuadro = () => setVisivel(true)

    video.addEventListener('ended', terminou)
    video.addEventListener('playing', tocando)
    video.addEventListener('pause', pausou)
    video.addEventListener('error', falhou)

    const iniciar = async () => {
      idleId = timerId = null
      formato = await escolherFormato(video)
      if (cancelado) return
      if (reduzido) {
        video.preload = 'metadata'
        video.addEventListener('loadeddata', primeiroQuadro, { once: true })
        carregar()
        return
      }
      setComBotao(true)
      carregar()
      tocar()
    }
    const agendar = () => {
      if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(iniciar, { timeout: 2000 })
      else timerId = window.setTimeout(iniciar, 300)
    }
    if (document.readyState === 'complete') agendar()
    else window.addEventListener('load', agendar, { once: true })

    return () => {
      cancelado = true
      window.removeEventListener('load', agendar)
      if (idleId !== null) window.cancelIdleCallback(idleId)
      if (timerId !== null) window.clearTimeout(timerId)
      video.removeEventListener('ended', terminou)
      video.removeEventListener('playing', tocando)
      video.removeEventListener('pause', pausou)
      video.removeEventListener('error', falhou)
      video.removeEventListener('loadeddata', primeiroQuadro)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [])

  const alternar = () => {
    const video = ref.current
    if (!video) return
    if (video.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}) }
    else video.pause()
  }

  return (
    <>
      <video ref={ref} className={`login-video${visivel ? ' ativo' : ''}`} muted playsInline preload="auto"
        aria-hidden="true" tabIndex={-1} disablePictureInPicture disableRemotePlayback />
      {comBotao && (
        <button type="button" className="video-pausa" onClick={alternar}
          aria-label={pausado ? 'Retomar vídeo de fundo' : 'Pausar vídeo de fundo'}
          title={pausado ? 'Retomar vídeo de fundo' : 'Pausar vídeo de fundo'}>
          {pausado ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
      )}
    </>
  )
}
