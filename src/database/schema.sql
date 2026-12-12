-- Virtual Store Manager - Schema do Banco de Dados

-- Tabela de Clientes
CREATE TABLE IF NOT EXISTS clients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(30),
    created_at TIMESTAMP DEFAULT NOW()

);

-- Tabela de Produtos
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    price NUMERIC(10, 2) NOT NULL check (price >= 0),
    created_at TIMESTAMP DEFAULT NOW()

);

-- Tabela de Estoque (1:1 com Produto)
CREATE TABLE IF NOT EXISTS inventory (
    product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0 check (quantity >= 0),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabela de Pedidos
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES clients(id),
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    total NUMERIC(10, 2) NOT NULL DEFAULT 0 check (total >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()

);

-- Tabela de Itens do Pedido
CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL check (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL check (unit_price >= 0),
    UNIQUE (order_id, product_id)
);

-- Tabela de Pagamentos (1:1 com Pedido)
CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    method VARCHAR(50) NOT NULL check (method IN ('CARD', 'BOLETO', 'PIX', 'CASH')),
    amount NUMERIC(10, 2) NOT NULL check (amount >= 0),
    paid_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Índices auxiliares
CREATE INDEX IF NOT EXISTS idx_orders_client_id ON orders(client_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);
