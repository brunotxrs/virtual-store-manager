import { pool } from "./database";
import { Client, ClientClass } from "./types";

// Cadastrar um novo cliente
export async function createClient(client: ClientClass): Promise<Client> {
    const query = `
        INSERT INTO clients (name, email, phone)
        VALUES ($1, $2, $3)
        RETURNING id, name, email, phone, created_at;
    `;

    const values = [client.name, client.email, client.phone];

    try {
        const result = await pool.query(query, values);
        return result.rows[0];

    } catch (error: any) {
        // Tratamento específico para e-mail duplicado (Constraint do banco)
        if(error.code === '23505'){
            throw new Error('á existe um cliente cadastrado com este e-mail.');
        }

        throw new Error(`Erro ao cadastrar cliente: ${error.message}`);
    }
}


// Listar todos os clientes
export async function listClients(): Promise<Client[]> {
    const query = `SELECT * FROM clients ORDER BY name ASC;`;

    try {
        const result = await pool.query(query);

        return result.rows;

    } catch (error: any) {
        throw new Error(`Erro ao listar clientes: ${error.message}`);
    }
}

// Buscar cliente por ID
export async function findClientById(id:number): Promise<Client | null> {
    const query = `SELECT * FROM clients WHERE id = $1;`;

    try {

        const result = await pool.query(query, [id]);
        
        if(result.rowCount === 0){
            return null; // Cliente não encontrado
        }
        
        return result.rows[0];
        
    } catch (error:any) {
        throw new Error(`Erro ao buscar cliente: ${error.message}`);
    }
}

// Atualizar cliente
export async function updateClient(id: number, client: Partial<Client>): Promise<Client | null> {
  // Monta a query dinamicamente apenas com os campos enviados
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (client.name !== undefined) {
    fields.push(`name = $${paramIndex++}`);
    values.push(client.name);
  }
  if (client.email !== undefined) {
    fields.push(`email = $${paramIndex++}`);
    values.push(client.email);
  }
  if (client.phone !== undefined) {
    fields.push(`phone = $${paramIndex++}`);
    values.push(client.phone);
  }

  if (fields.length === 0) {
    throw new Error('Nenhum dado fornecido para atualização.');
  }

  values.push(id);
  const query = `
    UPDATE clients 
    SET ${fields.join(', ')} 
    WHERE id = $${paramIndex} 
    RETURNING id, name, email, phone, created_at;
  `;

  try {
    const result = await pool.query(query, values);
    if (result.rowCount === 0) return null;
    return result.rows[0];
  } catch (error: any) {
    if (error.code === '23505') {
      throw new Error('E-mail já cadastrado para outro cliente.');
    }
    throw new Error(`Erro ao atualizar cliente: ${error.message}`);
  }
}

// Remover cliente
export async function deleteClient(id: number): Promise<boolean> {
  const query = `DELETE FROM clients WHERE id = $1;`;
  try {
    const result = await pool.query(query, [id]);
    return (result.rowCount ?? 0) > 0; // Retorna true se deletou, false se não encontrou
  } catch (error: any) {
    // Tratamento para não deletar clientes que já possuem pedidos (FK)
    if (error.code === '23503') {
      throw new Error('Não é possível excluir um cliente que possui pedidos vinculados.');
    }
    throw new Error(`Erro ao deletar cliente: ${error.message}`);
  }
}
