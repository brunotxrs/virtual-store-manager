import { pool } from "./database";
import { Inventory } from "./types";

// Consultar o estoque de um produto específico
export async function getStock(productId: number): Promise<number> {
    const query = `SELECT quantity FROM inventory WHERE product_id = $1;`;

    try {
        const result = await pool.query(query, [productId]);

        if(result.rowCount === 0){
            throw new Error("Produto não encontrado no controle de estoque.");
        }

        return result.rows[0].quantity;
        
    } catch (error:any) {
        throw new Error(`Erro ao consultar estoque: ${error.message}`);
    }
}

// Registrar entrada de estoque (ex: reposição)
export async function addStock(productId: number, quantity: number): Promise<Inventory> {
  if (quantity <= 0) {
    throw new Error('A quantidade de entrada deve ser maior que zero.');
  }

  // O ON CONFLICT permite criar o registro de estoque caso o produto ainda não tenha um,
  // ou atualizar somando a quantidade caso já exista.
  const query = `
    INSERT INTO inventory (product_id, quantity, updated_at) 
    VALUES ($1, $2, NOW())
    ON CONFLICT (product_id) 
    DO UPDATE SET quantity = inventory.quantity + EXCLUDED.quantity, updated_at = NOW()
    RETURNING product_id, quantity, updated_at;
  `;
  
  try {
    const result = await pool.query(query, [productId, quantity]);
    return result.rows[0];
  } catch (error: any) {
    if (error.code === '23503') {
      throw new Error('Produto não existe.');
    }
    throw new Error(`Erro ao adicionar estoque: ${error.message}`);
  }
}

// Registrar saída de estoque (ex: realização de pedido)
export async function removeStock(productId: number, quantity: number): Promise<Inventory> {
  if (quantity <= 0) {
    throw new Error('A quantidade de saída deve ser maior que zero.');
  }

  // O UPDATE condicional (WHERE quantity >= $2) evita que o estoque fique negativo
  const query = `
    UPDATE inventory 
    SET quantity = quantity - $1, updated_at = NOW()
    WHERE product_id = $2 AND quantity >= $1
    RETURNING product_id, quantity, updated_at;
  `;

  try {
    const result = await pool.query(query, [quantity, productId]);
    
    if (result.rowCount === 0) {
      // Se não atualizou, ou o produto não existe no estoque, ou não tem quantidade suficiente
      const checkQuery = `SELECT quantity FROM inventory WHERE product_id = $1;`;
      const checkResult = await pool.query(checkQuery, [productId]);
      
      if (checkResult.rowCount === 0) {
        throw new Error('Produto não encontrado no controle de estoque.');
      } else {
        throw new Error(`Estoque insuficiente. Disponível: ${checkResult.rows[0].quantity}, Solicitado: ${quantity}.`);
      }
    }
    
    return result.rows[0];
  } catch (error: any) {
    throw new Error(`Erro ao remover estoque: ${error.message}`);
  }
}

// Listar todos os produtos com suas respectivas quantidades
export async function listInventory(): Promise<any[]> {
  const query = `
    SELECT p.id, p.name, p.price, COALESCE(i.quantity, 0) AS quantity
    FROM products p
    LEFT JOIN inventory i ON p.id = i.product_id
    ORDER BY p.name ASC;
  `;
  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (error: any) {
    throw new Error(`Erro ao listar estoque: ${error.message}`);
  }
}