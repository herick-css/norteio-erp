import { Sun, Moon } from 'lucide-react'
import { useTema } from '../utils/tema'

// Componente próprio: trocar o tema só redesenha este botão (as cores mudam pelo CSS).
export default function BotaoTema() {
  const { tema, alternar } = useTema()
  return (
    <button type="button" className="tema-btn" onClick={alternar}>
      {tema === 'escuro' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      {tema === 'escuro' ? 'Tema claro' : 'Tema escuro'}
    </button>
  )
}
