# Checklist de homologação
Execute após instalação (não realizado integralmente no ambiente de geração).
1. /api/health retorna 200; /api/produtos sem login retorna 401.
2. Senha errada é rejeitada; login correto abre dashboard; atualizar página mantém sessão; logout invalida sessão.
3. Crie produto Teste, SKU TESTE, preço 10, custo 5, estoque 10, mínimo 3. SKU repetido deve falhar.
4. Venda 4 unidades: estoque 6, vendas 4, financeiro entrada 40.
5. Edite venda para 8 unidades: estoque 2, entrada 80 (somente um lançamento), alerta de estoque.
6. Tente editar para 11 unidades: erro e valores permanecem 2 e 80. Tente excluir produto vendido: erro.
7. Altere preço do produto para 20: venda anterior permanece 80. Registre venda nova de 1: entrada 20.
8. Tente editar lançamento gerado por venda diretamente: bloqueado. Crie e edite saída manual.
9. Edite dados da empresa; recarregue e confirme persistência.
10. Fechamento mensal considera datas do mês corrente. Reinicie contêineres e confirme persistência.
11. Teste backup/restauração separada; verifique HTTPS e que 5432/3001 não estão acessíveis externamente.
