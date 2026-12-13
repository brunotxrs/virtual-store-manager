import { pool } from "./database";
import { Order, OrderItem, OrderStatus } from "./types";

// Interface para facilitar o envio dos itens do pedido
interface CreateOrderDTO {
    client_id: number;
    items: {
        product_id: number;
        quantity: number
    }[];
}

// Realizar um novo pedido (com transação)
export async function createOrder(data: CreateOrderDTO): Promise<number> {
  // Pega um cliente do pool exclusivo para a transação
  const client = await pool.connect();

  try {
    await client.query('BEGIN'); // Inicia a transação

    // Verifica se o cliente existe
    const clientCheck = await client.query('SELECT id FROM clients WHERE id = $1', [data.client_id]);
    if (clientCheck.rowCount === 0) {
      throw new Error('Cliente não encontrado.');
    }

    let totalOrder = 0;
    const itemsToInsert = [];

    // Valida os produtos e o estoque, e calcula o total
    for (const item of data.items) {
      // Busca o produto e o estoque
      const productRes = await client.query(
        `SELECT p.id, p.name, p.price, i.quantity AS stock 
         FROM products p 
         LEFT JOIN inventory i ON p.id = i.product_id 
         WHERE p.id = $1`, 
        [item.product_id]
      );

      if (productRes.rowCount === 0) {
        throw new Error(`Produto ID ${item.product_id} não encontrado.`);
      }

      const product = productRes.rows[0];
      const stock = product.stock || 0;

      // Valida estoque
      if (stock < item.quantity) {
        throw new Error(`Estoque insuficiente para o produto "${product.name}". Disponível: ${stock}. Solicitado: ${item.quantity}.`);
      }

      // Soma ao total do pedido
      totalOrder += Number(product.price) * item.quantity;
      
      itemsToInsert.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: Number(product.price)
      });
    }

    // Insere o pedido (status PENDING)
    const orderRes = await client.query(
      `INSERT INTO orders (client_id, status, total) VALUES ($1, 'PENDING', $2) RETURNING id`,
      [data.client_id, totalOrder]
    );
    const orderId = orderRes.rows[0].id;

    // Insere os itens do pedido e dá baixa no estoque
    for (const item of itemsToInsert) {
      // Insere o item
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price) 
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.product_id, item.quantity, item.unit_price]
      );

      // Baixa no estoque (caso o estoque tenha mudado entre a validação e agora, o WHERE garante a segurança)
      const updateStock = await client.query(
        `UPDATE inventory SET quantity = quantity - $1 WHERE product_id = $2 AND quantity >= $1 RETURNING quantity`,
        [item.quantity, item.product_id]
      );

      if (updateStock.rowCount === 0) {
        throw new Error('Erro concorrente: O estoque mudou durante a realização do pedido.');
      }
    }

    await client.query('COMMIT'); // Confirma a transação (salva tudo)
    return orderId;

  } catch (error: any) {
    await client.query('ROLLBACK'); // Desfaz tudo se der erro
    throw new Error(`Erro ao criar pedido: ${error.message}`);
  } finally {
    client.release(); // Devolve o cliente para o pool
  }
}

// Cancelar pedido (com transação)
export async function cancelOrder(orderId: number): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Verifica o status do pedido
    const orderCheck = await client.query('SELECT status FROM orders WHERE id = $1', [orderId]);
    if (orderCheck.rowCount === 0) {
      throw new Error('Pedido não encontrado.');
    }
    if (orderCheck.rows[0].status === 'CANCELED') {
      throw new Error('Este pedido já está cancelado.');
    }

    // 2. Devolve os itens ao estoque
    const items = await client.query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [orderId]);
    for (const item of items.rows) {
      await client.query(
        `UPDATE inventory SET quantity = quantity + $1 WHERE product_id = $2`,
        [item.quantity, item.product_id]
      );
    }

    // 3. Atualiza o status do pedido
    await client.query(`UPDATE orders SET status = 'CANCELED' WHERE id = $1`, [orderId]);

    await client.query('COMMIT');
  } catch (error: any) {
    await client.query('ROLLBACK');
    throw new Error(`Erro ao cancelar pedido: ${error.message}`);
  } finally {
    client.release();
  }
}

// Consultar pedidos com JOINs (Para o RF12 e RF17)
export async function listOrders(): Promise<any[]> {
  const query = `
    SELECT 
      o.id AS pedido_id,
      c.name AS cliente,
      o.status,
      o.total,
      o.created_at AS data_pedido,
      STRING_AGG(p.name || ' (x' || oi.quantity || ')', ', ') AS produtos
    FROM orders o
    INNER JOIN clients c ON o.client_id = c.id
    INNER JOIN order_items oi ON o.id = oi.order_id
    INNER JOIN products p ON oi.product_id = p.id
    GROUP BY o.id, c.name, o.status, o.total, o.created_at
    ORDER BY o.created_at DESC;
  `;
  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (error: any) {
    throw new Error(`Erro ao listar pedidos: ${error.message}`);
  }
}