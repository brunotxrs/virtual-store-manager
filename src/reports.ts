import { pool } from "./database";

// 1. Produtos com estoque disponível
export async function getProductsInStock() {
  const query = `
    SELECT p.name, i.quantity 
    FROM products p
    INNER JOIN inventory i ON p.id = i.product_id
    WHERE i.quantity > 0
    ORDER BY i.quantity DESC;
  `;
  const result = await pool.query(query);
  return result.rows;
}

// 2. Produtos sem estoque
export async function getOutOfStockProducts() {
  const query = `
    SELECT p.name, COALESCE(i.quantity, 0) as quantity
    FROM products p
    LEFT JOIN inventory i ON p.id = i.product_id
    WHERE i.quantity = 0 OR i.quantity IS NULL
    ORDER BY p.name ASC;
  `;
  const result = await pool.query(query);
  return result.rows;
}

// 3. Total de pedidos e valor gasto por cliente
export async function getClientSalesReport() {
  const query = `
    SELECT c.name AS cliente, 
           COUNT(o.id) AS total_pedidos, 
           SUM(o.total) AS valor_total_gasto
    FROM clients c
    INNER JOIN orders o ON c.id = o.client_id
    WHERE o.status != 'CANCELED'
    GROUP BY c.id, c.name
    ORDER BY valor_total_gasto DESC
    LIMIT 10;
  `;
  const result = await pool.query(query);
  return result.rows;
}

// 4. Quantidade vendida por produto
export async function getProductSalesReport() {
  const query = `
    SELECT p.name AS produto, 
           SUM(oi.quantity) AS quantidade_vendida,
           SUM(oi.quantity * oi.unit_price) AS receita_gerada
    FROM order_items oi
    INNER JOIN products p ON oi.product_id = p.id
    INNER JOIN orders o ON oi.order_id = o.id
    WHERE o.status != 'CANCELED'
    GROUP BY p.id, p.name
    ORDER BY quantidade_vendida DESC;
  `;
  const result = await pool.query(query);
  return result.rows;
}

// 5. Pedidos pendentes de pagamento
export async function getPendingOrders() {
  const query = `
    SELECT o.id AS pedido, c.name AS cliente, o.total, o.created_at
    FROM orders o
    INNER JOIN clients c ON o.client_id = c.id
    LEFT JOIN payments p ON o.id = p.order_id
    WHERE p.id IS NULL AND o.status != 'CANCELED'
    ORDER BY o.created_at ASC;
  `;
  const result = await pool.query(query);
  return result.rows;
}