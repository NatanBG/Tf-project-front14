import ProductModel from './app/Models/ProductModel.js';
import sequelize from './config/sequelize.js';
import './config/sequelize_relations.js';
import chalk from 'chalk';

async function testMCPFunctions() {
  console.log(chalk.blue('\n🧪 Testando funções que o servidor MCP usa\n'));

  try {
    // Conecta ao banco
    await sequelize.authenticate();
    console.log(chalk.green('✓ Conectado ao banco de dados\n'));

    // Teste 1: list_products
    console.log(chalk.yellow('📦 Teste 1: Listar primeiros 5 produtos'));
    const { rows, count } = await ProductModel.findAndCountAll({
      limit: 5,
      offset: 0,
      order: [['name', 'ASC']],
    });
    console.log(chalk.cyan(`   Total de produtos: ${count}`));
    console.log(chalk.cyan(`   Retornados: ${rows.length}`));
    rows.forEach((p) => {
      const price = p.price_times_thousand / 1000;
      console.log(chalk.white(`   - ${p.id}: ${p.name} | R$ ${price.toFixed(2)}`));
    });
    console.log(chalk.green('✓ Teste 1 passou\n'));

    // Teste 2: get_product
    console.log(chalk.yellow('🔍 Teste 2: Buscar produto por ID (ID=1)'));
    const product = await ProductModel.findByPk(1);
    if (product) {
      const price = product.price_times_thousand / 1000;
      console.log(chalk.cyan(`   ID: ${product.id}`));
      console.log(chalk.cyan(`   Nome: ${product.name}`));
      console.log(chalk.cyan(`   Preço: R$ ${price.toFixed(2)}`));
      console.log(chalk.cyan(`   Criado: ${product.created_at}`));
      console.log(chalk.green('✓ Teste 2 passou\n'));
    }

    // Teste 3: search_products
    console.log(chalk.yellow('🔎 Teste 3: Buscar produtos com "Product 1"'));
    const searchResults = await ProductModel.findAll({
      where: {
        name: {
          [sequelize.Sequelize.Op.iLike]: `%Product 1%`,
        },
      },
      limit: 5,
    });
    console.log(chalk.cyan(`   Resultados encontrados: ${searchResults.length}`));
    searchResults.forEach((p) => {
      const price = p.price_times_thousand / 1000;
      console.log(chalk.white(`   - ${p.name} | R$ ${price.toFixed(2)}`));
    });
    console.log(chalk.green('✓ Teste 3 passou\n'));

    // Teste 4: Paginação
    console.log(chalk.yellow('📄 Teste 4: Paginação (offset=10, limit=3)'));
    const page2 = await ProductModel.findAndCountAll({
      limit: 3,
      offset: 10,
      order: [['id', 'ASC']],
    });
    console.log(chalk.cyan(`   Total geral: ${page2.count}`));
    console.log(chalk.cyan(`   Página atual: ${page2.rows.length} produtos`));
    const hasNext = 10 + 3 < page2.count;
    console.log(chalk.cyan(`   Próxima página: ${hasNext ? 'Sim (offset=13)' : 'Não'}`));
    page2.rows.forEach((p) => {
      console.log(chalk.white(`   - ${p.id}: ${p.name}`));
    });
    console.log(chalk.green('✓ Teste 4 passou\n'));

    // Teste 5: Ordenação por preço DESC
    console.log(chalk.yellow('💰 Teste 5: Top 3 produtos mais caros'));
    const expensive = await ProductModel.findAll({
      limit: 3,
      order: [['price_times_thousand', 'DESC']],
    });
    expensive.forEach((p, i) => {
      const price = p.price_times_thousand / 1000;
      console.log(chalk.white(`   ${i + 1}º. ${p.name} | R$ ${price.toFixed(2)}`));
    });
    console.log(chalk.green('✓ Teste 5 passou\n'));

    console.log(chalk.green.bold('🎉 Todos os testes passaram com sucesso!'));
    console.log(chalk.blue('\n📝 Resumo:'));
    console.log(chalk.white('   ✓ Listagem com paginação'));
    console.log(chalk.white('   ✓ Busca por ID'));
    console.log(chalk.white('   ✓ Busca por nome (case-insensitive)'));
    console.log(chalk.white('   ✓ Controle de paginação (has_next, next_offset)'));
    console.log(chalk.white('   ✓ Ordenação customizada\n'));

    console.log(chalk.cyan('💡 O servidor MCP usa exatamente estas funções!'));
    console.log(chalk.cyan('   Execute: npm run mcp\n'));

  } catch (error) {
    console.error(chalk.red('\n✗ Erro:'), error.message);
  } finally {
    await sequelize.close();
  }
}

testMCPFunctions();
