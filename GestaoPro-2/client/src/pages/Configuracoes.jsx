import { useEffect, useState } from 'react'
import api from '../services/api'
import { Building2, Save } from 'lucide-react'

export default function Configuracoes() {
  const [empresa, setEmpresa] = useState(null)
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    async function carregar() {
      try { const res = await api.get('/empresa'); setEmpresa(res.data) }
      catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    carregar()
  }, [])

  async function salvar(e) {
    e.preventDefault()
    if (!empresa) return
    setSalvando(true)
    setMensagem('')
    try {
      const form = e.target
      const data = Object.fromEntries(new FormData(form))
      await api.put(`/empresa/${empresa.id}`, {
        razao_social: data.razao_social,
        nome_fantasia: data.nome_fantasia,
        cnpj: data.cnpj,
        telefone: data.telefone,
        email: data.email,
        endereco: data.endereco,
        cidade: data.cidade,
        estado: data.estado,
        cep: data.cep
      })
      setMensagem('✅ Dados salvos com sucesso!')
      // Atualiza o nome no localStorage para refletir no topbar
      localStorage.setItem('nomeEmpresa', data.razao_social)
      window.dispatchEvent(new Event('storage'))
    } catch (err) {
      setMensagem('❌ Erro ao salvar: ' + (err.response?.data?.erro || err.message))
    } finally { setSalvando(false) }
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>
  if (!empresa) return <div style={{ padding: 40, textAlign: 'center' }}>Nenhuma empresa cadastrada.</div>

  return (
    <div className="panel">
      <div className="panel-header">
        <h3><Building2 size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Dados da Empresa</h3>
      </div>
      <div style={{ padding: 24 }}>
        {mensagem && (
          <div style={{ padding: 12, borderRadius: 8, marginBottom: 20, fontSize: 14, fontWeight: 500,
            background: mensagem.startsWith('✅') ? 'var(--success-light-bg)' : 'var(--danger-light-bg)',
            color: mensagem.startsWith('✅') ? 'var(--success-dark-text)' : 'var(--danger-dark-text)',
            border: `1px solid ${mensagem.startsWith('✅') ? 'var(--success-border)' : 'var(--danger-border)'}`
          }}>{mensagem}</div>
        )}
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Razão Social</label>
              <input name="razao_social" defaultValue={empresa.razao_social || ''} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Nome Fantasia</label>
              <input name="nome_fantasia" defaultValue={empresa.nome_fantasia || ''} />
            </div>
            <div className="form-group">
              <label>CNPJ</label>
              <input name="cnpj" defaultValue={empresa.cnpj || ''} placeholder="00.000.000/0000-00" />
            </div>
            <div className="form-group">
              <label>Telefone</label>
              <input name="telefone" defaultValue={empresa.telefone || ''} placeholder="(00) 00000-0000" />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>E-mail</label>
              <input name="email" type="email" defaultValue={empresa.email || ''} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Endereço</label>
              <input name="endereco" defaultValue={empresa.endereco || ''} />
            </div>
            <div className="form-group">
              <label>Cidade</label>
              <input name="cidade" defaultValue={empresa.cidade || ''} />
            </div>
            <div className="form-group">
              <label>Estado</label>
              <input name="estado" defaultValue={empresa.estado || ''} maxLength={2} placeholder="SP" />
            </div>
            <div className="form-group">
              <label>CEP</label>
              <input name="cep" defaultValue={empresa.cep || ''} placeholder="00000-000" />
            </div>
          </div>
          <div style={{ marginTop: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={salvando}>
              <Save size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {salvando ? 'Salvando...' : 'Salvar Dados'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}