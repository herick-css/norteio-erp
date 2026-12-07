import { useEffect, useState } from 'react'
import { formatMoney, formatDate } from '../utils/format'
import api from '../services/api'
import Modal from '../components/Modal'
import { Plus, Pencil } from 'lucide-react'

export default function Vendas() {
  const [vendas, setVendas] = useState([])
  const [produtos, setProdutos] = useState([])
  const [modal, setModal] = useState(null) // null | 'nova' | objeto venda
  const [loading, setLoading] = useState(true)

  useEffect(() => { carregar() }, [])

  async function carregar() {
    setLoading(true)
    try {
      const [vRes, pRes] = await Promise.all([api.get('/vendas'), api.get('/produtos')])
      setVendas(vRes.data); setProdutos(pRes.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function salvarVenda(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    const payload = { produto_id: parseInt(data.produto_id), quantidade: parseInt(data.quantidade), data: data.data }
    try {
      if (modal && modal.id) {
        await api.put(`/vendas/${modal.id}`, payload)
      } else {
        await api.post('/vendas', payload)
      }
      setModal(null); carregar()
    } catch (err) { alert('Erro: ' + (err.response?.data?.erro || err.message)) }
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>

  const isEdit = modal && modal.id

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <h3>🛒 Vendas Registradas</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setModal('nova')}>
            <Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Nova Venda
          </button>
        </div>
        <table>
          <thead><tr><th>Data</th><th>Produto</th><th>Qtd</th><th>Valor Unit.</th><th>Total</th><th>Tipo</th><th>Ações</th></tr></thead>
          <tbody>
            {vendas.map(v => (
              <tr key={v.id}>
                <td>{formatDate(v.data)}</td>
                <td>{v.produto_nome}</td>
                <td>{v.quantidade}</td>
                <td>{formatMoney(Number(v.valor_unitario) || 0)}</td>
                <td><strong>{formatMoney(Number(v.total) || 0)}</strong></td>
                <td><span className="tag tag-green">Entrada</span></td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={() => setModal(v)}>
                    <Pencil size={12} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {vendas.length === 0 && <div className="empty-state"><div className="icon">🛒</div><h4>Nenhuma venda</h4></div>}
      </div>

      {modal && (
        <Modal title={isEdit ? 'Editar Venda' : 'Nova Venda'} onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-outline" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn btn-success" form="form-venda" type="submit">{isEdit ? 'Salvar Alterações' : 'Confirmar Venda'}</button>
          </>}>
          <form id="form-venda" onSubmit={salvarVenda}>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Produto</label>
                <select name="produto_id" defaultValue={isEdit ? modal.produto_id : ''} required>
                  <option value="">Selecione...</option>
                  {produtos.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.nome} — {formatMoney(Number(p.preco) || 0)} (Estoque: {p.estoque})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Quantidade</label>
                <input name="quantidade" type="number" min="1" defaultValue={isEdit ? modal.quantidade : 1} required />
              </div>
              <div className="form-group">
                <label>Data</label>
                <input name="data" type="date" defaultValue={isEdit ? String(modal.data).split('T')[0] : new Date().toISOString().split('T')[0]} required />
              </div>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}