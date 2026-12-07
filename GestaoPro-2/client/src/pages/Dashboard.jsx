import { useEffect, useState, useMemo } from 'react'
import { formatMoney } from '../utils/format'
import api from '../services/api'
import { TrendingUp, TrendingDown, Package, DollarSign } from 'lucide-react'

// Tipos com cor do tema; outro tipo usa a cor enviada pela API (cor_bg), como antes.
const TIPOS_COM_COR = ['alerta', 'warn', 'info']

export default function Dashboard() {
  const [produtos, setProdutos] = useState([])
  const [transacoes, setTransacoes] = useState([])
  const [notificacoes, setNotificacoes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function carregar() {
      try {
        const [pRes, tRes, nRes] = await Promise.all([
          api.get('/produtos'), api.get('/transacoes'), api.get('/notificacoes')
        ])
        setProdutos(pRes.data)
        setTransacoes(tRes.data)
        setNotificacoes(nRes.data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    carregar()
  }, [])

  const totalEstoque = useMemo(() => produtos.reduce((s, p) => s + (Number(p.estoque) || 0), 0), [produtos])
  const estoqueBaixo = useMemo(() => produtos.filter(p => (Number(p.estoque) || 0) <= (Number(p.estoque_minimo) || 0)).length, [produtos])
  const totalEntradas = useMemo(() => transacoes.filter(t => t.tipo === 'entrada').reduce((s, t) => s + (Number(t.valor) || 0), 0), [transacoes])
  const totalSaidas = useMemo(() => transacoes.filter(t => t.tipo === 'saida').reduce((s, t) => s + (Number(t.valor) || 0), 0), [transacoes])
  const saldo = totalEntradas - totalSaidas
  const totalVendas = useMemo(() => produtos.reduce((s, p) => s + (Number(p.vendas) || 0), 0), [produtos])

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>

  return (
    <>
      <div className="cards">
        <div className="card">
          <div className="card-icon" style={{ background: 'var(--primary-light-bg)', color: 'var(--primary-main)' }}><DollarSign size={20} /></div>
          <div className="label">Saldo Atual</div>
          <div className="value" style={{ color: saldo >= 0 ? 'var(--success-main)' : 'var(--danger-main)' }}>{formatMoney(saldo)}</div>
          <div className={`change ${saldo >= 0 ? 'up' : 'down'}`}>{saldo >= 0 ? '✓ Positivo' : '✗ Negativo'}</div>
        </div>
        <div className="card">
          <div className="card-icon" style={{ background: 'var(--success-light-bg)', color: 'var(--success-main)' }}><Package size={20} /></div>
          <div className="label">Total em Estoque</div>
          <div className="value">{totalEstoque}</div>
          <div className="change down">{estoqueBaixo} produto(s) com estoque baixo</div>
        </div>
        <div className="card">
          <div className="card-icon" style={{ background: 'var(--warning-light-bg)', color: 'var(--warning-main)' }}><TrendingUp size={20} /></div>
          <div className="label">Total de Vendas</div>
          <div className="value">{totalVendas}</div>
          <div className="change up">Unidades vendidas</div>
        </div>
        <div className="card">
          <div className="card-icon" style={{ background: 'var(--danger-light-bg)', color: 'var(--danger-main)' }}><TrendingDown size={20} /></div>
          <div className="label">Total de Saídas</div>
          <div className="value">{formatMoney(totalSaidas)}</div>
          <div className="change down">Movimentações registradas</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="panel">
          <div className="panel-header"><h3>📊 Resumo Financeiro Geral</h3></div>
          <div style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14 }}>
              <span style={{ color: 'var(--neutral-text-secondary)' }}>Entradas</span>
              <span style={{ fontWeight: 700, color: 'var(--success-main)' }}>{formatMoney(totalEntradas)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14 }}>
              <span style={{ color: 'var(--neutral-text-secondary)' }}>Saídas</span>
              <span style={{ fontWeight: 700, color: 'var(--danger-main)' }}>{formatMoney(totalSaidas)}</span>
            </div>
            <div style={{ height: 1, background: 'var(--neutral-border)', margin: '12px 0' }}></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
              <span style={{ fontWeight: 600 }}>Saldo de caixa</span>
              <span style={{ fontWeight: 700, color: saldo >= 0 ? 'var(--success-main)' : 'var(--danger-main)' }}>{formatMoney(saldo)}</span>
            </div>
            <div className="progress" style={{ marginTop: 16 }}>
              <div className="progress-bar" style={{ width: `${Math.min(100, (totalEntradas / (totalEntradas + totalSaidas || 1)) * 100)}%`, background: 'var(--success-main)' }}></div>
            </div>
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--neutral-text-secondary)', marginTop: 6 }}>Proporção Entradas / Saídas</div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header"><h3>🔔 Notificações & Insights</h3></div>
          <div style={{ padding: 16 }}>
            <div className="notif-list">
              {notificacoes.slice(0, 4).map(n => (
                <div key={n.id} className="notif-item">
                  <div className={`icon ${TIPOS_COM_COR.includes(n.tipo) ? n.tipo : ''}`} style={TIPOS_COM_COR.includes(n.tipo) ? undefined : { background: n.cor_bg }}>{n.icone}</div>
                  <div><div className="title">{n.titulo}</div><div className="desc">{n.descricao}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-header"><h3>📈 Produtos Mais Vendidos</h3></div>
        <table>
          <thead><tr><th>Produto</th><th>Categoria</th><th>Qtd Vendida</th><th>Receita</th><th>Status</th></tr></thead>
          <tbody>
            {[...produtos].sort((a, b) => (Number(b.vendas) || 0) - (Number(a.vendas) || 0)).slice(0, 5).map(p => (
              <tr key={p.id}>
                <td><strong>{p.nome}</strong><br/><span style={{ fontSize: 11, color: 'var(--neutral-text-secondary)' }}>{p.sku}</span></td>
                <td>{p.categoria}</td>
                <td>{p.vendas}</td>
                <td>{formatMoney(Number(p.receita) || 0)}</td>
                <td><span className={`tag ${(Number(p.estoque) || 0) <= (Number(p.estoque_minimo) || 0) ? 'tag-red' : 'tag-green'}`}>{(Number(p.estoque) || 0) <= (Number(p.estoque_minimo) || 0) ? 'Estoque Baixo' : 'OK'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}