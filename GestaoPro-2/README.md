# GestãoPro 2.0
React + Vite, Node.js 22, Express, PostgreSQL 17. Aplicação de empresa única, com administrador inicial, sem dados fictícios. Interface original preservada. Todas as operações de negócio passam pela API autenticada. Não há cadastro público.

## Local (Windows / VS Code)
1. Instale Node.js 22 e PostgreSQL 17. No pgAdmin, conectado como postgres ao banco postgres, execute separadamente:
```sql
CREATE ROLE gestaopro LOGIN PASSWORD 'SUA_SENHA_FORTE_DO_BANCO';
CREATE DATABASE gestaopro OWNER gestaopro;
```
2. Na raiz do projeto, no PowerShell: `Copy-Item server/.env.example server/.env`. Edite server/.env: informe a senha real do banco, e-mail e uma senha exclusiva de administrador com pelo menos 12 caracteres. Não confunda as duas senhas.
3. Execute `npm run install:all`, depois `npm run db:setup`.
4. Terminal 1: `npm run server`. Terminal 2: `npm run client`. Abra http://localhost:5173 e use o e-mail e senha definidos em server/.env.
5. Alternativa: `npm run build` e `npm start` servem tudo em http://localhost:3001. Não use NODE_ENV=production sem HTTPS (cookie seguro).

## Hostinger VPS Linux — Docker Compose + HTTPS
Requer Docker Engine e Compose v2, SSH, domínio/subdomínio e um proxy HTTPS. Não é para hospedagem compartilhada. Se já utiliza Dokploy, Nginx ou outro proxy, não instale outro proxy que dispute as portas 80/443. Use o proxy existente apontando para a aplicação (rede do proxy ou host conforme configuração); o exemplo abaixo pressupõe Caddy instalado diretamente no host.
1. Envie o ZIP à VPS via SCP/SFTP, extraia e entre na pasta GestaoPro-2. Execute `cp .env.example .env` e `chmod 600 .env`. Edite com `nano .env` e substitua os placeholders por senhas fortes e exclusivas (preferencialmente alfanuméricas aleatórias de 32 caracteres, evitando interpretação de caracteres pelo Compose). Não publique este arquivo no GitHub.
2. Execute `docker compose config --quiet`, `docker compose up -d --build`, `docker compose ps -a` e `docker compose logs setup app`. O serviço setup deve terminar com código 0; app e db devem ficar saudáveis. Banco criado automaticamente em PostgreSQL 17, volume pgdata. A porta 5432 não é publicada; porta 3001 restrita ao loopback.
3. Crie um registro DNS A para o subdomínio apontando ao IP da VPS. Com Caddy já instalado no host, adicione o bloco de deploy/Caddyfile.example ao Caddyfile existente, substituindo o domínio. Valide com `sudo caddy validate --config /etc/caddy/Caddyfile` e recarregue com `sudo systemctl reload caddy`. Permita portas 80/443 no firewall, mantenha o acesso SSH e não abra 5432/3001. HTTPS é obrigatório em produção. O campo DOMAIN do .env é apenas referência; configure o domínio no proxy.
4. Abra https://SEU_DOMINIO/api/health e confirme {"ok":true}. Acesse a página inicial e entre com ADMIN_EMAIL e ADMIN_PASSWORD do .env raiz. Alterar ADMIN_PASSWORD no .env depois da inicialização não redefine um usuário existente. Não altere DB_PASSWORD sem alterar a senha da role no banco existente.
5. Antes de expor dados reais, execute o checklist TESTES.md. A implantação não foi feita nesta entrega.

## Backup e restauração
Na VPS, na raiz, `umask 077; docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > gestaopro.dump`. Guarde cópia criptografada fora da VPS. Teste a recuperação num banco separado: `docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" gestaopro_restore'` e `docker compose exec -T db sh -c 'pg_restore --exit-on-error -U "$POSTGRES_USER" -d gestaopro_restore' < gestaopro.dump`. Nunca execute `docker compose down -v` sem intenção de apagar os dados. Para atualizar, faça backup antes e execute `docker compose up -d --build`.

## Decisões e limites
- O SQL original continha registros de demonstração, não um dump de produção; não foram importados. Se houver dados MySQL reais, será necessária migração específica, reconciliando vendas e financeiro.
- O login usa scrypt e cookies HttpOnly, SameSite Strict, Secure em produção; sessões armazenadas como hashes no banco, duração de oito horas. Limite de tentativas de login por IP. Sem recuperação de senha ou perfis de usuário nesta versão.
- Vendas e lançamentos vinculados são atômicos, com bloqueio de linhas de estoque. O preço histórico fica registrado. Produtos com vendas não podem ser excluídos. Edição de lançamento de venda deve ocorrer em Vendas.
- Notificações calculadas a partir do estoque. Fechamento do mês corrente; totais gerais no dashboard não representam lucro contábil. Valores monetários NUMERIC no banco.
- O usuário de banco criado pelo Docker possui privilégios administrativos na instância isolada. Para operação empresarial de maior risco, separe roles de migração e aplicação e revise segurança, backups e auditoria.
