import { pool } from "./database";
import { Product, ProductClass } from "./types";


// Cadastrar um novo produto
export async function createProduct(product:ProductClass): Promise<Product> {
    const query = `
        INSERT INTO products (name, price)
        VALUES ($1, $2)
        RETURNING id, name, price, created_at;
    `;

    const values = [product.name, product.price];

    try {
        const result = await pool.query(query, values);
        return result.rows[0];

    } catch (error:any) {
        throw new Error(`Erro ao cadastrar produto: ${error.message}`);
    }
}

// Listar todos os produtos
export async function listProduct(): Promise<Product[]> {
    const query = `SELECT * FROM products ORDER BY name ASC;`;
    try {
       const result = await pool.query(query);
       
       return result.rows;
        
    } catch (error:any) {
        throw new Error(`Erro ao listar produtos: ${error.message}`);
    }
}

// Buscar produto por ID
export async function findProductByID(id:number): Promise<Product | null> {
    const query = `SELECT * FROM products WHERE id = 1$;`;

    try {
        const result = await pool.query(query, [id]);
        if(result.rowCount === 0) return null;
        return result.rows[0];

    } catch (error:any) {
        throw new Error(`Erro ao buscar produto: ${error.message}`);
    }

}


// Atualizar produto
export async function updateProduct(id: number, product: Partial<Product>): Promise<Product | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (product.name !== undefined) {
    fields.push(`name = $${paramIndex++}`);
    values.push(product.name);
  }
  if (product.price !== undefined) {
    fields.push(`price = $${paramIndex++}`);
    values.push(product.price);
  }

  if (fields.length === 0) {
    throw new Error('Nenhum dado fornecido para atualização.');
  }

  values.push(id);
  const query = `
    UPDATE products 
    SET ${fields.join(', ')} 
    WHERE id = $${paramIndex} 
    RETURNING id, name, price, created_at;
  `;

  try {
    const result = await pool.query(query, values);
    if (result.rowCount === 0) return null;
    return result.rows[0];
  } catch (error: any) {
    throw new Error(`Erro ao atualizar produto: ${error.message}`);
  }
}

// Remover produto
export async function deleteProduct(id: number): Promise<boolean> {
  const query = `DELETE FROM products WHERE id = $1;`;
  try {
    const result = await pool.query(query, [id]);
    return (result.rowCount ?? 0) > 0;
  } catch (error: any) {
    // Tratamento para não deletar produtos que estão em pedidos (FK)
    if (error.code === '23503') {
      throw new Error('Não é possível excluir um produto que possui pedidos vinculados.');
    }
    throw new Error(`Erro ao deletar produto: ${error.message}`);
  }
}
