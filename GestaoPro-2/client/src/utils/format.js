export const formatMoney = (v) => {
  if (v == null) return 'R$ 0,00'
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export const formatDate = (d) => {
  if (!d) return '-'
  // A API pode retornar como Date object ou string ISO (2026-07-28T00:00:00.000Z)
  // ou string simples (2026-07-28). Lidamos com todos os casos:
  const str = String(d).trim()
  // Se já vem com T ou Z, extrai só a parte da data
  const datePart = str.split('T')[0]
  const [year, month, day] = datePart.split('-')
  if (!year || !month || !day) return str
  return `${day}/${month}/${year}`
}