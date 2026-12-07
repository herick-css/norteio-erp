import { useEffect, useState, useMemo } from 'react'
import { formatMoney, formatDate } from '../utils/format'
import api from '../services/api'
import Modal from '../components/Modal'
import { Plus, FileText, Pencil } from 'lucide-react'

export default function Financeiro() {
  const [transacoes, setTransacoes] = useState([])
  const [modal, setModal] = useState(null) // null | 'entrada' | 'saida' | objeto transacao
  const [relatorio, setRelatorio] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { carregar() }, [])

  async function carregar() {
    setLoading(true)
    try { const res = await api.get('/transacoes'); setTransacoes(res.data) }
    catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const totalEntradas = useMemo(() => transacoes.filter(t => t.tipo === 'entrada').reduce((s, t) => s + (Number(t.valor) || 0), 0), [transacoes])
  const totalSaidas = useMemo(() => transacoes.filter(t => t.tipo === 'saida').reduce((s, t) => s + (Number(t.valor) || 0), 0), [transacoes])
  const saldo = totalEntradas - totalSaidas

  async function salvarTransacao(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    const payload = { tipo: modal.tipo || modal, descricao: data.descricao, valor: parseFloat(data.valor), categoria: data.categoria, data: data.data }
    try {
      if (modal.id) {
        await api.put(`/transacoes/${modal.id}`, payload)
      } else {
        await api.post('/transacoes', payload)
      }
      setModal(null); carregar()
    } catch (err) { alert('Erro: ' + (err.response?.data?.erro || err.message)) }
  }

  async function abrirRelatorio() {
    try { const res = await api.get('/relatorio'); setRelatorio(res.data) }
    catch (e) { alert('Erro ao gerar relatório') }
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>

  const isEdit = modal && modal.id
  const modalTitle = isEdit ? 'Editar Transação' : (modal === 'entrada' ? 'Nova Entrada' : 'Nova Saída')
  const modalTipo = isEdit ? modal.tipo : modal

  return (
    <>
      <div className="cards">
        <div className="card">
          <div className="card-icon" style={{ background: 'var(--success-light-bg)' }}>⬆️</div>
          <div className="label">Total Entradas</div>
          <div className="value" style={{ color: 'var(--success-main)' }}>{formatMoney(totalEntradas)}</div>
        </div>
        <div className="card">
          <div className="card-icon" style={{ background: 'var(--danger-light-bg)' }}>⬇️</div>
          <div className="label">Total Saídas</div>
          <div className="value" style={{ color: 'var(--danger-main)' }}>{formatMoney(totalSaidas)}</div>
        </div>
        <div className="card">
          <div className="card-icon" style={{ background: saldo >= 0 ? 'var(--primary-light-bg)' : 'var(--danger-light-bg)' }}>💵</div>
          <div className="label">Saldo</div>
          <div className="value" style={{ color: saldo >= 0 ? 'var(--primary-texto)' : 'var(--danger-main)' }}>{formatMoney(saldo)}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>💳 Movimentações</h3>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={() => setModal('entrada')}><Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Entrada</button>
            <button className="btn btn-danger btn-sm" onClick={() => setModal('saida')}><Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Saída</button>
            <button className="btn btn-outline btn-sm" onClick={abrirRelatorio}><FileText size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Fechamento</button>
          </div>
        </div>
        <table>
          <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Ações</th></tr></thead>
          <tbody>
            {[...transacoes].sort((a, b) => new Date(b.data) - new Date(a.data)).map(t => (
              <tr key={t.id}>
                <td>{formatDate(t.data)}</td>
                <td>{t.descricao}</td>
                <td>{t.categoria}</td>
                <td><span className={`tag ${t.tipo === 'entrada' ? 'tag-green' : 'tag-red'}`}>{t.tipo === 'entrada' ? 'Entrada' : 'Saída'}</span></td>
                <td style={{ color: t.tipo === 'entrada' ? 'var(--success-main)' : 'var(--danger-main)', fontWeight: 700 }}>{t.tipo === 'entrada' ? '+' : '-'} {formatMoney(Number(t.valor) || 0)}</td>
                <td>
                  {t.venda_id ? <span>Via venda</span> : <button className="btn btn-outline btn-sm" onClick={() => setModal(t)}><Pencil size={12} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={modalTitle} onClose={() => setModal(null)}
          footer={<><button className="btn btn-outline" onClick={() => setModal(null)}>Cancelar</button><button className="btn btn-primary" form="form-trans" type="submit">{isEdit ? 'Salvar' : 'Salvar'}</button></>}>
          <form id="form-trans" onSubmit={salvarTransacao}>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>Descrição</label><input name="descricao" defaultValue={isEdit ? modal.descricao : ''} placeholder="Ex: Pagamento cliente X" required /></div>
              <div className="form-group"><label>Valor (R$)</label><input name="valor" type="number" step="0.01" defaultValue={isEdit ? modal.valor : ''} required /></div>
              <div className="form-group"><label>Categoria</label>
                <select name="categoria" defaultValue={isEdit ? modal.categoria : ''} required>
                  {modalTipo === 'entrada' ? <><option>Venda</option><option>Serviço</option><option>Outro</option></>
                    : <><option>Salário</option><option>Conta</option><option>Compra</option><option>Outro</option></>}
                </select>
              </div>
              <div className="form-group"><label>Data</label><input name="data" type="date" defaultValue={isEdit ? String(modal.data).split('T')[0] : new Date().toISOString().split('T')[0]} required /></div>
            </div>
          </form>
        </Modal>
      )}

      {relatorio && (
        <Modal title="📄 Fechamento Mensal" onClose={() => setRelatorio(null)}
          footer={<button className="btn btn-primary" onClick={() => setRelatorio(null)}>Fechar</button>}>
          <div style={{ marginBottom: 20 }}>
            <p>Competência: {relatorio.mes}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--neutral-border)' }}>
              <span>Total Vendido (unidades)</span><strong>{relatorio.total_vendido}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--neutral-border)' }}>
              <span>Total em Entradas</span><strong style={{ color: 'var(--success-main)' }}>{formatMoney(Number(relatorio.total_entradas) || 0)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--neutral-border)' }}>
              <span>Total em Saídas</span><strong style={{ color: 'var(--danger-main)' }}>{formatMoney(Number(relatorio.total_saidas) || 0)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0', fontSize: 16 }}>
              <span><strong>Resultado Final</strong></span>
              <strong style={{ color: (Number(relatorio.saldo) || 0) >= 0 ? 'var(--success-main)' : 'var(--danger-main)' }}>
                {(Number(relatorio.saldo) || 0) >= 0 ? 'Saldo positivo' : 'Saldo negativo'}: {formatMoney(Math.abs(Number(relatorio.saldo) || 0))}
              </strong>
            </div>
          </div>
          <h4 style={{ marginBottom: 10, fontSize: 14 }}>🏆 Mais Vendidos</h4>
          <table style={{ marginBottom: 20 }}>
            <thead><tr><th>Produto</th><th>Qtd</th><th>Receita</th></tr></thead>
            <tbody>{relatorio.mais_vendidos.map((p, i) => <tr key={i}><td>{p.nome}</td><td>{p.vendas}</td><td>{formatMoney(Number(p.receita) || 0)}</td></tr>)}</tbody>
          </table>
          <h4 style={{ marginBottom: 10, fontSize: 14 }}>📉 Menos Vendidos</h4>
          <table>
            <thead><tr><th>Produto</th><th>Qtd</th><th>Receita</th></tr></thead>
            <tbody>{relatorio.menos_vendidos.map((p, i) => <tr key={i}><td>{p.nome}</td><td>{p.vendas}</td><td>{formatMoney(Number(p.receita) || 0)}</td></tr>)}</tbody>
          </table>
        </Modal>
      )}
    </>
  )
}