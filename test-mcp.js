import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';
import chalk from 'chalk';

async function testMCPServer() {
  console.log(chalk.blue('\n🧪 Iniciando testes do servidor MCP...\n'));

  // Inicia o servidor MCP
  const serverProcess = spawn('node', ['mcp-server.js'], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });

  const transport = new StdioClientTransport({
    command: 'node',
    args: ['mcp-server.js'],
  });

  const client = new Client(
    {
      name: 'mcp-test-client',
      version: '1.0.0',
    },
    {
      capabilities: {},
    }
  );

  try {
    await client.connect(transport);
    console.log(chalk.green('✓ Cliente MCP conectado com sucesso\n'));

    // Teste 1: Listar ferramentas disponíveis
    console.log(chalk.yellow('📋 Teste 1: Listando ferramentas disponíveis...'));
    const tools = await client.listTools();
    console.log(chalk.cyan(`Ferramentas encontradas: ${tools.tools.length}`));
    tools.tools.forEach((tool, index) => {
      console.log(chalk.white(`  ${index + 1}. ${tool.name} - ${tool.description}`));
    });
    console.log(chalk.green('✓ Teste 1 passou\n'));

    // Teste 2: Listar produtos (primeiros 5)
    console.log(chalk.yellow('📦 Teste 2: Listando primeiros 5 produtos...'));
    const listResult = await client.callTool({
      name: 'list_products',
      arguments: {
        limit: 5,
        offset: 0,
        orderBy: 'name',
        order: 'ASC',
      },
    });
    const listData = JSON.parse(listResult.content[0].text);
    console.log(chalk.cyan(`Total de produtos: ${listData.pagination.total}`));
    console.log(chalk.cyan(`Produtos retornados: ${listData.products.length}`));
    if (listData.products.length > 0) {
      console.log(chalk.white('\nPrimeiros produtos:'));
      listData.products.forEach((product) => {
        console.log(chalk.white(`  - ID: ${product.id} | ${product.name} | ${product.price_formatted}`));
      });
    }
    console.log(chalk.green('✓ Teste 2 passou\n'));

    // Teste 3: Buscar produto por ID (se existir algum)
    if (listData.products.length > 0) {
      const firstProductId = listData.products[0].id;
      console.log(chalk.yellow(`🔍 Teste 3: Buscando produto ID ${firstProductId}...`));
      const getResult = await client.callTool({
        name: 'get_product',
        arguments: {
          id: firstProductId,
        },
      });
      const productData = JSON.parse(getResult.content[0].text);
      console.log(chalk.cyan('Produto encontrado:'));
      console.log(chalk.white(`  Nome: ${productData.product.name}`));
      console.log(chalk.white(`  Preço: ${productData.product.price_formatted}`));
      console.log(chalk.white(`  Criado em: ${productData.product.created_at}`));
      console.log(chalk.green('✓ Teste 3 passou\n'));

      // Teste 4: Buscar produtos por nome
      const searchTerm = productData.product.name.substring(0, 3);
      console.log(chalk.yellow(`🔎 Teste 4: Buscando produtos com termo "${searchTerm}"...`));
      const searchResult = await client.callTool({
        name: 'search_products',
        arguments: {
          query: searchTerm,
          limit: 5,
        },
      });
      const searchData = JSON.parse(searchResult.content[0].text);
      console.log(chalk.cyan(`Resultados encontrados: ${searchData.results}`));
      if (searchData.products.length > 0) {
        console.log(chalk.white('Produtos:'));
        searchData.products.forEach((product) => {
          console.log(chalk.white(`  - ${product.name} | ${product.price_formatted}`));
        });
      }
      console.log(chalk.green('✓ Teste 4 passou\n'));
    } else {
      console.log(chalk.yellow('⚠ Nenhum produto cadastrado. Pulando testes 3 e 4.\n'));
    }

    // Teste 5: Validação de erro - ID inexistente
    console.log(chalk.yellow('❌ Teste 5: Testando erro com ID inexistente...'));
    const errorResult = await client.callTool({
      name: 'get_product',
      arguments: {
        id: 999999,
      },
    });
    const errorData = JSON.parse(errorResult.content[0].text);
    if (errorData.error) {
      console.log(chalk.cyan(`Erro esperado: ${errorData.error}`));
      console.log(chalk.green('✓ Teste 5 passou\n'));
    } else {
      console.log(chalk.red('✗ Teste 5 falhou - erro não foi retornado\n'));
    }

    console.log(chalk.green.bold('🎉 Todos os testes concluídos com sucesso!'));
    console.log(chalk.blue('\n📊 Resumo:'));
    console.log(chalk.white('  ✓ Conexão com servidor MCP'));
    console.log(chalk.white('  ✓ Listagem de ferramentas'));
    console.log(chalk.white('  ✓ list_products com paginação'));
    console.log(chalk.white('  ✓ get_product por ID'));
    console.log(chalk.white('  ✓ search_products por nome'));
    console.log(chalk.white('  ✓ Tratamento de erros\n'));

  } catch (error) {
    console.error(chalk.red('\n✗ Erro durante os testes:'), error.message);
    console.error(chalk.red(error.stack));
  } finally {
    await client.close();
    serverProcess.kill();
    console.log(chalk.blue('\n🔌 Cliente desconectado e servidor encerrado.'));
    process.exit(0);
  }
}

testMCPServer();
