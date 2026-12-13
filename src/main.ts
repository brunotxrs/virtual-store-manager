import { pool, testConnection } from './database';
import { ClientClass, ProductClass } from './types';
import { createClient } from './clients';
import { createProduct } from './products';
import { addStock, getStock } from './inventory';
import { createOrder, cancelOrder, listOrders } from './orders';
import { registerPayment, findPaymentByOrder } from './payment';
import { 
  getProductsInStock, 
  getOutOfStockProducts, 
  getClientSalesReport, 
  getProductSalesReport, 
  getPendingOrders 
} from './reports';

async function main() {
  console.log('🚀 Iniciando Virtual Store Manager...\n');
  
  try {
    await testConnection();
    console.log('\n--- 🧑‍💼 CADASTRANDO CLIENTES E PRODUTOS ---');
    
    // 1. Cadastrando Clientes (Usando Classes)
    const client1 = new ClientClass("Bruno Teixeira", "bruno@email.com", "92999999999");
    const savedClient1 = await createClient(client1);
    console.log(`Cliente cadastrado: ${savedClient1.name} (ID: ${savedClient1.id})`);

    const client2 = new ClientClass("Ana Silva", "ana@email.com", "92988888888");
    const savedClient2 = await createClient(client2);
    console.log(`Cliente cadastrado: ${savedClient2.name} (ID: ${savedClient2.id})`);

    // 2. Cadastrando Produtos (Usando Classes)
    const prod1 = new ProductClass("Camisa Polo", 79.90);
    const savedProd1 = await createProduct(prod1);
    console.log(`Produto cadastrado: ${savedProd1.name} - R$ ${savedProd1.price} (ID: ${savedProd1.id})`);

    const prod2 = new ProductClass("Calça Jeans", 150.00);
    const savedProd2 = await createProduct(prod2);
    console.log(`Produto cadastrado: ${savedProd2.name} - R$ ${savedProd2.price} (ID: ${savedProd2.id})`);

    console.log('\n--- 📦 CONTROLE DE ESTOQUE ---');
    // 3. Dando entrada no estoque
    await addStock(savedProd1.id!, 10);
    console.log(`Entrada de 10 unidades no estoque do produto: ${savedProd1.name}`);
    await addStock(savedProd2.id!, 5);
    console.log(`Entrada de 5 unidades no estoque do produto: ${savedProd2.name}`);
    
    const stock1 = await getStock(savedProd1.id!);
    console.log(`Estoque atual de ${savedProd1.name}: ${stock1} unidades.`);

    console.log('\n--- 🛒 REALIZANDO PEDIDO ---');
    // 4. Criando um pedido com sucesso
    const orderId = await createOrder({
      client_id: savedClient1.id!,
      items: [
        { product_id: savedProd1.id!, quantity: 2 },
        { product_id: savedProd2.id!, quantity: 1 }
      ]
    });
    console.log(`Pedido #${orderId} realizado com sucesso!`);
    
    const newStock1 = await getStock(savedProd1.id!);
    console.log(`Estoque de ${savedProd1.name} após o pedido: ${newStock1} unidades (Baixa realizada).`);

    console.log('\n--- ⚠️ TENTANDO OPERAÇÃO INVÁLIDA (Estoque Insuficiente) ---');
    // 5. Tentando fazer um pedido sem estoque (Tratamento de Erro)
    try {
      await createOrder({
        client_id: savedClient2.id!,
        items: [{ product_id: savedProd2.id!, quantity: 10 }] // Só tem 4 restantes
      });
    } catch (error: any) {
      console.log(`✅ Erro capturado com sucesso: ${error.message}`);
    }

    console.log('\n--- 💳 REGISTRANDO PAGAMENTO ---');
    // 6. Pagando o pedido (O valor tem que bater com o total do pedido)
    // Total do pedido: 2 * 79.90 + 1 * 150.00 = 309.80
    const payment = await registerPayment(orderId, 'PIX', 309.80);
    console.log(`Pagamento registrado via ${payment.method} no valor de R$ ${payment.amount}.`);

    console.log('\n--- ❌ CANCELANDO PEDIDO ---');
    // 7. Cancelando o pedido e devolvendo ao estoque
    await cancelOrder(orderId);
    console.log(`Pedido #${orderId} cancelado.`);
    const stockAfterCancel = await getStock(savedProd1.id!);
    console.log(`Estoque de ${savedProd1.name} após cancelamento: ${stockAfterCancel} unidades (Devolvido ao estoque).`);

    console.log('\n--- 📊 RELATÓRIOS GERENCIAIS ---');
    
    console.log('\n1. Produtos com estoque disponível:');
    console.table(await getProductsInStock());

    console.log('\n2. Produtos sem estoque:');
    console.table(await getOutOfStockProducts());

    console.log('\n3. Total de pedidos e valor gasto por cliente:');
    console.table(await getClientSalesReport());

    console.log('\n4. Quantidade vendida por produto:');
    console.table(await getProductSalesReport());

    console.log('\n5. Pedidos pendentes de pagamento:');
    console.table(await getPendingOrders());

  } catch (error: any) {
    console.error(`\n❌ Erro fatal na execução: ${error.message}`);
  } finally {
    // Fecha o pool de conexões para o processo encerrar
    await pool.end();
    console.log('\n🏁 Execução finalizada.');
  }
}

main();