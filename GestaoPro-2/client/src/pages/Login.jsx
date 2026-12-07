import api from '../services/api'
import { useState } from 'react'
import { LogoCompleta } from '../components/Logo'
import FundoVideo from '../components/FundoVideo'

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
        <h1><LogoCompleta /></h1>
        <input required autoComplete="username" type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} />
        <input required autoComplete="current-password" type="password" placeholder="Senha" value={senha} onChange={e => setSenha(e.target.value)} />
        <button disabled={busy} type="submit">{busy ? "Entrando..." : "Entrar no Sistema"}</button>
        {erro && <p role="alert" className="erro">{erro}</p>}
      </form>
      <FundoVideo />
    </div>
  )
}