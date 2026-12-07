import api from '../services/api'
import { useState } from 'react'
import { LayoutDashboard } from 'lucide-react'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')

  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)
  async function entrar(e) {
    e.preventDefault(); setBusy(true); setErro('')
    try { await api.post('/login', {email, senha}); onLogin() }
    catch(e) { setErro(e.response?.data?.erro || 'Servidor indisponível') }
    finally { setBusy(false) }
  }
  return (
    <div className="login-page">
      <form className="login-box" onSubmit={entrar}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="logo-center"><LayoutDashboard size={28} color="#fff" /></div>
        </div>
        <h1 style={{ textAlign: 'center' }}>GestãoPro</h1>
        <p style={{ textAlign: 'center' }}>Plataforma de gestão para micro e pequenas empresas</p>
        <input required autoComplete="username" type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} />
        <input required autoComplete="current-password" type="password" placeholder="Senha" value={senha} onChange={e => setSenha(e.target.value)} />
        <button disabled={busy} type="submit">{busy ? "Entrando..." : "Entrar no Sistema"}</button>
        {erro && <p role="alert" style={{color: "#b91c1c"}}>{erro}</p>}
      </form>
    </div>
  )
}