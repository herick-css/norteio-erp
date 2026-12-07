import { useEffect, useState } from 'react'

// Tema da interface.
// Sem escolha salva, o CSS segue o tema do aparelho sozinho (@media prefers-color-scheme).
// Com escolha salva neste aparelho (localStorage "norteio-tema": "claro" | "escuro"),
// data-theme é gravado no <html>. Nada vai para o servidor.
const CHAVE = 'norteio-tema'
const raiz = () => document.documentElement
const midia = () => (window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null)
function lerEscolha() { try { return localStorage.getItem(CHAVE) } catch { return null } }

// Chamado em main.jsx antes do React renderizar.
export function aplicarTemaSalvo() {
  const escolha = lerEscolha()
  if (escolha === 'claro' || escolha === 'escuro') raiz().setAttribute('data-theme', escolha === 'escuro' ? 'dark' : 'light')
}

function temaAtual() {
  const attr = raiz().getAttribute('data-theme')
  if (attr) return attr === 'dark' ? 'escuro' : 'claro'
  return midia()?.matches ? 'escuro' : 'claro'
}

export function useTema() {
  const [tema, setTema] = useState(temaAtual)

  useEffect(() => {
    // Outra aba trocou o tema: aplica aqui também.
    const outraAba = e => {
      if (e.key !== CHAVE) return
      if (e.newValue === 'claro' || e.newValue === 'escuro') raiz().setAttribute('data-theme', e.newValue === 'escuro' ? 'dark' : 'light')
      else raiz().removeAttribute('data-theme')
      setTema(temaAtual())
    }
    window.addEventListener('storage', outraAba)
    return () => window.removeEventListener('storage', outraAba)
  }, [])

  useEffect(() => {
    // Sem escolha salva, o ícone do botão acompanha a mudança de tema do aparelho.
    const mq = midia()
    if (!mq) return
    const mudou = () => { if (!raiz().getAttribute('data-theme')) setTema(temaAtual()) }
    mq.addEventListener ? mq.addEventListener('change', mudou) : mq.addListener(mudou)
    return () => { mq.removeEventListener ? mq.removeEventListener('change', mudou) : mq.removeListener(mudou) }
  }, [])

  const alternar = () => {
    const novo = tema === 'escuro' ? 'claro' : 'escuro'
    raiz().setAttribute('data-theme', novo === 'escuro' ? 'dark' : 'light')
    setTema(novo)
    try { localStorage.setItem(CHAVE, novo) } catch { /* sem armazenamento: vale só nesta visita */ }
  }

  return { tema, alternar }
}
