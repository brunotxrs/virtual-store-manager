import { pool } from "./database";
import { Payment, PaymentMethod } from "./types";

// Registrar um pagamento
export async function registerPayment(orderId: number, method: PaymentMethod, amount: number): Promise<Payment> {
  // Como precisamos validar o valor do pedido antes de inserir, vamos usar uma transação
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Verifica se o pedido existe e pega o valor total
    const orderRes = await client.query('SELECT total, status FROM orders WHERE id = $1', [orderId]);
    
    if (orderRes.rowCount === 0) {
      throw new Error('Pedido não encontrado.');
    }

    const order = orderRes.rows[0];

    if (order.status === 'CANCELED') {
      throw new Error('Não é possível pagar um pedido cancelado.');
    }

    // Valida se o valor bate com o total (usamos Number para evitar problemas com casas decimais do banco)
    if (Number(order.total) !== Number(amount)) {
      throw new Error(`Valor do pagamento (R$ ${amount}) é diferente do total do pedido (R$ ${order.total}).`);
    }

    // Verifica se o pedido já foi pago (a constraint UNIQUE no banco também impede, mas aqui damos uma mensagem amigável)
    const paymentCheck = await client.query('SELECT id FROM payments WHERE order_id = $1', [orderId]);
    if (paymentCheck.rowCount && paymentCheck.rowCount > 0) {
      throw new Error('Este pedido já possui um pagamento registrado.');
    }

    // Registra o pagamento
    const insertRes = await client.query(
      `INSERT INTO payments (order_id, method, amount) 
       VALUES ($1, $2, $3) 
       RETURNING id, order_id, method, amount, paid_at`,
      [orderId, method, amount]
    );

    // Atualiza o status do pedido para PAID
    await client.query(`UPDATE orders SET status = 'PAID' WHERE id = $1`, [orderId]);

    await client.query('COMMIT');
    return insertRes.rows[0];

  } catch (error: any) {
    await client.query('ROLLBACK');
    if (error.code === '23505') { // Erro de constraint UNIQUE do banco
      throw new Error('Este pedido já possui um pagamento registrado.');
    }
    throw new Error(`Erro ao registrar pagamento: ${error.message}`);
  } finally {
    client.release();
  }
}

// Consultar pagamento de um pedido
export async function findPaymentByOrder(orderId: number): Promise<Payment | null> {
  const query = `SELECT * FROM payments WHERE order_id = $1;`;
  try {
    const result = await pool.query(query, [orderId]);
    if (result.rowCount === 0) return null;
    return result.rows[0];
  } catch (error: any) {
    throw new Error(`Erro ao buscar pagamento: ${error.message}`);
  }
}