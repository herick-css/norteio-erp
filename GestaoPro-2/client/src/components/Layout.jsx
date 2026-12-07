import { NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { LayoutDashboard, Package, ShoppingCart, Wallet, Bell, Settings, LogOut } from 'lucide-react'
import api from '../services/api'
import { LogoIcone, LogoNome } from './Logo'
import BotaoTema from './BotaoTema'

export default function Layout({ children, onLogout }) {
  const location = useLocation()
  const [nomeEmpresa, setNomeEmpresa] = useState('Carregando...')

  useEffect(() => {
    async function carregarEmpresa() {
      try {
        const res = await api.get('/empresa')
        if (res.data) {
          setNomeEmpresa(res.data.razao_social || 'Minha Empresa')
          localStorage.setItem('nomeEmpresa', res.data.razao_social || 'Minha Empresa')
        }
      } catch (e) {
        const saved = localStorage.getItem('nomeEmpresa')
        if (saved) setNomeEmpresa(saved)
      }
    }
    carregarEmpresa()

    const handleStorage = () => {
      const saved = localStorage.getItem('nomeEmpresa')
      if (saved) setNomeEmpresa(saved)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/produtos', icon: Package, label: 'Produtos' },
    { to: '/vendas', icon: ShoppingCart, label: 'Vendas' },
    { to: '/financeiro', icon: Wallet, label: 'Financeiro' },
    { to: '/notificacoes', icon: Bell, label: 'Notificações' },
    { to: '/configuracoes', icon: Settings, label: 'Configurações' },
  ]

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <LogoIcone />
          <LogoNome />
        </div>
        {navItems.map(item => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <item.icon size={18} />{item.label}
          </NavLink>
        ))}
        <BotaoTema />
        <button className="logout" onClick={onLogout}><LogOut size={18} /> Sair</button>
      </aside>
      <div className="main">
        <div className="topbar">
          <h2>{navItems.find(n => n.to === location.pathname)?.label || 'Norteio'}</h2>
          <div className="user">
            <span>{nomeEmpresa}</span>
            <div className="avatar">{nomeEmpresa.charAt(0).toUpperCase()}</div>
          </div>
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  )
}