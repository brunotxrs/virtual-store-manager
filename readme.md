# 🛒 Virtual Store Manager

O **Virtual Store Manager** é um sistema de gerenciamento de loja virtual executado via terminal (CLI). Ele foi desenvolvido como projeto final avaliativo do Módulo 01 (Semana 13) do curso Carreira Tech - Trilha Desenvolvimento de Software.

A aplicação permite o gerenciamento completo de **Clientes, Produtos, Estoque, Pedidos e Pagamentos**, utilizando o **PostgreSQL** como banco de dados relacional para persistência das informações.

## 👨‍💻 Autor
- **Bruno Teixeira** - [https://github.com/brunotxrs](https://github.com/brunotxrs)

## 🛠️ Tecnologias Utilizadas
- **Node.js** (Ambiente de execução)
- **TypeScript** (Tipagem estática, Interfaces e Programação Orientada a Objetos)
- **PostgreSQL** (Banco de dados relacional)
- **Biblioteca `pg`** (Driver de conexão com o PostgreSQL)
- **`tsx`** (Execução de arquivos TypeScript de forma rápida)
- **`dotenv`** (Gerenciamento de variáveis de ambiente)

## 📋 Pré-requisitos
Antes de executar o projeto, você precisará ter instalado em sua máquina:
- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- [PostgreSQL](https://www.postgresql.org/) (versão 14 ou superior)
- Git

---

## 🚀 Passo a Passo para Execução

### 1. Clonar o Repositório
```bash
git clone https://github.com/brunotxrs/virtual-store-manager.git
cd virtual-store-manager
```

### 2. Instalar as Dependências
```bash
npm install
```

### 3. Configurar o Banco de Dados
Acesse o terminal do PostgreSQL como usuário administrador:
```bash
sudo -u postgres psql
```

Dentro do prompt do `psql`, execute os comandos para criar o banco e o usuário (sinta-se livre para alterar a senha):
```sql
CREATE DATABASE nome_banco_de_dados;
CREATE USER nome_user WITH PASSWORD 'pass_user';
GRANT ALL PRIVILEGES ON DATABASE nome_banco_de_dados TO nome_user;
ALTER DATABASE nome_banco_de_dados OWNER TO nome_user;
\q
```

### 4. Criar as Tabelas (Schema)
Execute o script SQL disponibilizado no projeto para criar a estrutura das tabelas, relacionamentos e restrições:
```bash
psql -h localhost -U nome_user -d nome_banco_de_dados -f src/database/schema.sql
```
*(Será solicitada a senha que você definiu no passo anterior: `pass_user`)*

### 5. Configurar as Variáveis de Ambiente
Crie um arquivo chamado `.env` na raiz do projeto (você pode copiar o `.env.example`) e preencha com as suas credenciais:
```env
DB_HOST=localhost
DB_PORT=port_do_banco
DB_USER=seu_usuario
DB_PASSWORD=sua_senha
DB_NAME=nome_do_banco_de_dados
```

### 6. Executar a Aplicação
Para rodar o roteiro de demonstração do sistema, execute:
```bash
npm run dev
```

---

## 📁 Estrutura e Organização do Código
O código foi dividido em arquivos por responsabilidade, seguindo os princípios de Clean Code e modularização:

```text
├── src
│   ├── database
│   │   └── schema.sql      # Script de criação das tabelas (DDL)
│   ├── clients.ts          # CRUD e regras de negócio de Clientes
│   ├── database.ts         # Configuração do Pool de conexão com o PostgreSQL
│   ├── inventory.ts        # Controle de estoque (entradas, saídas e validações)
│   ├── main.ts             # Roteiro de demonstração da aplicação
│   ├── orders.ts           # Criação/cancelamento de pedidos e transações SQL
│   ├── payment.ts          # Registro e validação de pagamentos
│   ├── products.ts         # CRUD e regras de negócio de Produtos
│   ├── reports.ts          # Consultas SQL complexas para os relatórios
│   └── types.ts            # Interfaces, Types e Classes (POO) do sistema
├── .env.example            # Exemplo de configuração das variáveis de ambiente
├── .gitignore
├── package.json
└── tsconfig.json
```

---

## ⚙️ Funcionalidades Implementadas

### Clientes e Produtos
- Cadastro, listagem, consulta por ID, atualização e remoção.
- Validação de e-mails duplicados.
- Restrição de exclusão de clientes/produtos que possuam vínculos (pedidos).

### Estoque
- Controle atômico de entradas e saídas.
- **Regra de Negócio:** O estoque nunca poderá ficar negativo. Tentativas de retirada sem saldo são bloqueadas diretamente no banco de dados.

### Pedidos
- Criação de pedidos com múltiplos produtos.
- Cálculo automático do valor total e registro do preço unitário vigente no momento da venda.
- **Transações SQL (BEGIN / COMMIT / ROLLBACK):** Se um item do pedido falhar (ex: falta de estoque), o pedido inteiro é cancelado e o estoque não sofre alterações.
- Cancelamento de pedidos com devolução automática dos itens ao estoque.

### Pagamentos
- Registro de pagamento único por pedido (Cartão, Boleto ou Pix).
- Validação do valor pago (deve ser idêntico ao total do pedido).
- Atualização automática do status do pedido para `PAID`.

### Relatórios Gerenciais
O sistema conta com consultas relacionais avançadas (`INNER JOIN`, `LEFT JOIN`, `GROUP BY`, `ORDER BY`, funções de agregação) que exibem:
1. Produtos com estoque disponível.
2. Produtos sem estoque.
3. Total de pedidos e valor gasto por cliente.
4. Quantidade vendida por produto.
5. Pedidos pendentes de pagamento.

---

## 💻 Exemplo de Saída do Terminal
Ao executar `npm run dev`, o roteiro demonstra passo a passo o funcionamento do sistema:

```text
🚀 Iniciando Virtual Store Manager...

✅ Conexão com o PostgreSQL estabelecida com sucesso!
   Hora do banco: Sat Dec 12 2026 20:23:12 GMT-0400

--- 🧑‍💼 CADASTRANDO CLIENTES E PRODUTOS ---
Cliente cadastrado: Bruno Teixeira (ID: 1)
Cliente cadastrado: Ana Silva (ID: 2)
Produto cadastrado: Camisa Polo - R$ 79.90 (ID: 1)
Produto cadastrado: Calça Jeans - R$ 150.00 (ID: 2)

--- 📦 CONTROLE DE ESTOQUE ---
Entrada de 10 unidades no estoque do produto: Camisa Polo
Entrada de 5 unidades no estoque do produto: Calça Jeans
Estoque atual de Camisa Polo: 10 unidades.

--- 🛒 REALIZANDO PEDIDO ---
Pedido #1 realizado com sucesso!
Estoque de Camisa Polo após o pedido: 8 unidades (Baixa realizada).

--- ⚠️ TENTANDO OPERAÇÃO INVÁLIDA (Estoque Insuficiente) ---
✅ Erro capturado com sucesso: Erro ao criar pedido: Estoque insuficiente para o produto "Calça Jeans". Disponível: 4. Solicitado: 10.

--- 💳 REGISTRANDO PAGAMENTO ---
Pagamento registrado via PIX no valor de R$ 309.80.

--- ❌ CANCELANDO PEDIDO ---
Pedido #1 cancelado.
Estoque de Camisa Polo após cancelamento: 10 unidades (Devolvido ao estoque).

--- 📊 RELATÓRIOS GERENCIAIS ---
[... Exibição das tabelas via console.table ...]

🏁 Execução finalizada.
```

---

## 📌 Observações Técnicas
- O projeto utiliza tipagem estrita no TypeScript (`strict: true`).
- O código base de domínio segue boas práticas, com nomes de variáveis e funções em inglês, mas mantendo as mensagens do sistema em português para melhor experiência do usuário.
- Todas as credenciais sensíveis estão isoladas no arquivo `.env`, que está devidamente ignorado pelo Git.
