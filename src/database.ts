import { Pool } from "pg";
import dotenv from 'dotenv';

// Carrega as variáveis de ambiente do arquivo .env
dotenv.config();

// Cria a conexão com o banco de dados
export const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

});

// Função para testar a conexão (vamos usar no main.ts)
export async function testConnection(): Promise<void> {
    try {
        
        const result  = await pool.query('SELECT NOW() AS now');
        console.log('✅ Conexão com o PostgreSQL estabelecida com sucesso!');
        console.log(`   Hora do banco: ${result.rows[0].now}`);

    } catch (error) {
        console.error('❌ Erro ao conectar no PostgreSQL:', (error as Error).message);
        throw error;
    }
}