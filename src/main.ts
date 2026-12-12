import { pool, testConnection } from "./database";

async function main() {
    console.log('🚀 Iniciando Virtual Store Manager...\n');

    try {
        
        await testConnection();

    } catch (error) {
        console.error('Falha na execução:', error);
    } finally {
        // Fecha a conexão com o banco para o script não ficar travado
        await pool.end();
    }
}

main();