CREATE TABLE IF NOT EXISTS usuarios (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email text UNIQUE NOT NULL, senha_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS sessoes (
 token_hash text PRIMARY KEY, usuario_id integer NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, expira timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS empresa (
 id integer PRIMARY KEY CHECK(id=1), razao_social text NOT NULL, nome_fantasia text DEFAULT '', cnpj text DEFAULT '', telefone text DEFAULT '', email text DEFAULT '', endereco text DEFAULT '', cidade text DEFAULT '', estado text DEFAULT '', cep text DEFAULT ''
);
INSERT INTO empresa(id,razao_social) VALUES(1,'Minha Empresa') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS produtos (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nome varchar(255) NOT NULL, sku varchar(100) UNIQUE NOT NULL, categoria varchar(100) NOT NULL, preco numeric(12,2) NOT NULL CHECK(preco>=0), custo numeric(12,2) NOT NULL CHECK(custo>=0), estoque integer NOT NULL CHECK(estoque>=0), estoque_minimo integer NOT NULL CHECK(estoque_minimo>=0), vendas integer NOT NULL DEFAULT 0 CHECK(vendas>=0), created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS vendas (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, produto_id integer NOT NULL REFERENCES produtos(id) ON DELETE RESTRICT, quantidade integer NOT NULL CHECK(quantidade>0), valor_unitario numeric(12,2) NOT NULL CHECK(valor_unitario>=0), total numeric(14,2) GENERATED ALWAYS AS (quantidade * valor_unitario) STORED, data date NOT NULL, created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS transacoes (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, tipo text NOT NULL CHECK(tipo IN ('entrada','saida')), descricao text NOT NULL, valor numeric(14,2) NOT NULL CHECK(valor>=0), categoria text NOT NULL, data date NOT NULL, venda_id integer UNIQUE REFERENCES vendas(id) ON DELETE RESTRICT, created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vendas_data_idx ON vendas(data);
CREATE INDEX IF NOT EXISTS vendas_produto_idx ON vendas(produto_id);
CREATE INDEX IF NOT EXISTS transacoes_data_idx ON transacoes(data);
CREATE INDEX IF NOT EXISTS sessoes_expira_idx ON sessoes(expira);
