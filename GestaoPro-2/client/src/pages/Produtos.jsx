import { useEffect, useState } from 'react'
import { formatMoney } from '../utils/format'
import api from '../services/api'
import Modal from '../components/Modal'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'

export default function Produtos() {
  const [produtos, setProdutos] = useState([])
  const [busca, setBusca] = useState('')
  const [modal, setModal] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { carregar() }, [])

  async function carregar() {
    setLoading(true)
    try { const res = await api.get('/produtos'); setProdutos(res.data) }
    catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const estoqueBaixo = produtos.filter(p => (Number(p.estoque) || 0) <= (Number(p.estoque_minimo) || 0)).length

  const filtrados = produtos.filter(p =>
    p.nome.toLowerCase().includes(busca.toLowerCase()) ||
    p.sku.toLowerCase().includes(busca.toLowerCase())
  )

  async function salvar(e) {
    e.preventDefault()
    const form = e.target
    const data = Object.fromEntries(new FormData(form))
    const payload = {
      nome: data.nome, sku: data.sku, categoria: data.categoria,
      preco: parseFloat(data.preco), custo: parseFloat(data.custo),
      estoque: parseInt(data.estoque), estoque_minimo: parseInt(data.estoque_minimo)
    }
    try {
      if (modal.id) { await api.put(`/produtos/${modal.id}`, payload) }
      else { await api.post('/produtos', payload) }
      setModal(null); carregar()
    } catch (e) { alert('Erro: ' + (e.response?.data?.erro || e.message)) }
  }

  async function excluir(id) {
    if (!confirm('Deseja realmente excluir?')) return
    try { await api.delete(`/produtos/${id}`); carregar() }
    catch (e) { alert('Erro: ' + (e.response?.data?.erro || e.message)) }
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>

  return (
    <>
      {estoqueBaixo > 0 && (
        <div className="alert-bar">⚠️ <strong>Atenção:</strong> {estoqueBaixo} produto(s) atingiram o estoque mínimo.</div>
      )}
      <div className="panel">
        <div className="panel-header">
          <h3>📦 Produtos</h3>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: 10, top: 8, color: 'var(--neutral-text-secondary)' }} />
              <input type="text" placeholder="Buscar..." value={busca} onChange={e => setBusca(e.target.value)}
                style={{ padding: '6px 12px 6px 32px', borderRadius: 8, border: '1px solid var(--campo-borda)', fontSize: 13, background: 'var(--neutral-surface)', color: 'var(--neutral-text-primary)' }} />
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setModal({})}>
              <Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Novo
            </button>
          </div>
        </div>
        <table>
          <thead>
            <tr><th>Produto</th><th>SKU</th><th>Categoria</th><th>Preço</th><th>Custo</th><th>Estoque</th><th>Mínimo</th><th>Status</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {filtrados.map(p => {
              const estoque = Number(p.estoque) || 0
              const minimo = Number(p.estoque_minimo) || 0
              return (
                <tr key={p.id}>
                  <td><strong>{p.nome}</strong></td>
                  <td>{p.sku}</td>
                  <td>{p.categoria}</td>
                  <td>{formatMoney(Number(p.preco) || 0)}</td>
                  <td>{formatMoney(Number(p.custo) || 0)}</td>
                  <td><strong>{estoque}</strong></td>
                  <td>{minimo}</td>
                  <td>
                    {estoque <= minimo ? <span className="tag tag-red">🔴 Baixo</span> :
                     estoque <= minimo + 3 ? <span className="tag tag-yellow">🟡 Próximo</span> :
                     <span className="tag tag-green">🟢 OK</span>}
                  </td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => setModal(p)} style={{ marginRight: 6 }}><Pencil size={12} /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => excluir(p.id)}><Trash2 size={12} /></button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtrados.length === 0 && (
          <div className="empty-state"><div className="icon">📦</div><h4>Nenhum produto encontrado</h4></div>
        )}
      </div>

      {modal && (
        <Modal title={modal.id ? 'Editar Produto' : 'Novo Produto'} onClose={() => setModal(null)}
          footer={<><button className="btn btn-outline" onClick={() => setModal(null)}>Cancelar</button><button className="btn btn-primary" form="form-produto" type="submit">Salvar</button></>}>
          <form id="form-produto" onSubmit={salvar}>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Nome</label><input name="nome" defaultValue={modal.nome || ''} required />
              </div>
              <div className="form-group"><label>SKU</label><input name="sku" defaultValue={modal.sku || ''} required /></div>
              <div className="form-group"><label>Categoria</label><input name="categoria" defaultValue={modal.categoria || ''} required /></div>
              <div className="form-group"><label>Preço</label><input name="preco" type="number" step="0.01" defaultValue={modal.preco || ''} required /></div>
              <div className="form-group"><label>Custo</label><input name="custo" type="number" step="0.01" defaultValue={modal.custo || ''} required /></div>
              <div className="form-group"><label>Estoque</label><input name="estoque" type="number" defaultValue={modal.estoque ?? 0} required /></div>
              <div className="form-group"><label>Mínimo</label><input name="estoque_minimo" type="number" defaultValue={modal.estoque_minimo ?? 0} required /></div>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}