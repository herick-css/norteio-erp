import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import api from './services/api'
import Login from './pages/Login'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Produtos from './pages/Produtos'
import Vendas from './pages/Vendas'
import Financeiro from './pages/Financeiro'
import Notificacoes from './pages/Notificacoes'
import Configuracoes from './pages/Configuracoes'
import { LogoIcone } from './components/Logo'

function App() {
  const [autenticado, setAutenticado] = useState(null)
  useEffect(() => {
    api.get('/session').then(() => setAutenticado(true)).catch(() => setAutenticado(false))
    const expired = () => setAutenticado(false)
    window.addEventListener('session-expired', expired)
    return () => window.removeEventListener('session-expired', expired)
  }, [])
  const handleLogin = () => setAutenticado(true)
  const handleLogout = async () => {
    try { await api.post('/logout', {}); setAutenticado(false) }
    catch { alert('Não foi possível encerrar a sessão. Tente novamente.') }
  }
  if (autenticado === null) return (
    <div className="verificando" role="status"><LogoIcone /><p>Verificando sessão...</p></div>
  )

  if (!autenticado) {
    return <Login onLogin={handleLogin} />
  }

  return (
    <Layout onLogout={handleLogout}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/produtos" element={<Produtos />} />
        <Route path="/vendas" element={<Vendas />} />
        <Route path="/financeiro" element={<Financeiro />} />
        <Route path="/notificacoes" element={<Notificacoes />} />
        <Route path="/configuracoes" element={<Configuracoes />} />
      </Routes>
    </Layout>
  )
}

export default App