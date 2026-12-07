import { useEffect, useState } from 'react'
import api from '../services/api'

// Tipos com cor do tema; outro tipo usa a cor enviada pela API (cor_bg), como antes.
const TIPOS_COM_COR = ['alerta', 'warn', 'info']

export default function Notificacoes() {
  const [notificacoes, setNotificacoes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function carregar() {
      try { const res = await api.get('/notificacoes'); setNotificacoes(res.data) }
      catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    carregar()
  }, [])

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>

  return (
    <div className="panel">
      <div className="panel-header"><h3>🔔 Central de Notificações</h3></div>
      <div style={{ padding: 20 }}>
        <div className="notif-list">
          {notificacoes.map(n => (
            <div key={n.id} className="notif-item">
              <div className={`icon ${TIPOS_COM_COR.includes(n.tipo) ? n.tipo : ''}`} style={TIPOS_COM_COR.includes(n.tipo) ? undefined : { background: n.cor_bg }}>{n.icone}</div>
              <div style={{ flex: 1 }}>
                <div className="title">{n.titulo}</div>
                <div className="desc">{n.descricao}</div>
              </div>
              <span className={`tag ${n.tipo === 'alerta' ? 'tag-red' : n.tipo === 'warn' ? 'tag-yellow' : 'tag-blue'}`}>
                {n.tipo === 'alerta' ? 'Alerta' : n.tipo === 'warn' ? 'Aviso' : 'Info'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}