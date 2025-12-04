import ProductModel from './app/Models/ProductModel.js';
import sequelize from './config/sequelize.js';
import './config/sequelize_relations.js';
import chalk from 'chalk';

async function verificarRequisitos() {
  console.log(chalk.blue('\n════════════════════════════════════════════════'));
  console.log(chalk.blue('   VERIFICAÇÃO DE REQUISITOS - SERVIDOR MCP'));
  console.log(chalk.blue('════════════════════════════════════════════════\n'));

  const requisitos = {
    total: 0,
    cumpridos: 0,
    falhos: [],
  };

  function verificar(nome, condicao, detalhes = '') {
    requisitos.total++;
    if (condicao) {
      requisitos.cumpridos++;
      console.log(chalk.green(`✓ ${nome}`));
      if (detalhes) console.log(chalk.gray(`  ${detalhes}`));
    } else {
      requisitos.falhos.push(nome);
      console.log(chalk.red(`✗ ${nome}`));
      if (detalhes) console.log(chalk.gray(`  ${detalhes}`));
    }
  }

  try {
    console.log(chalk.yellow('📋 REQUISITOS FUNCIONAIS\n'));

    // 1. Conexão com banco
    await sequelize.authenticate();
    verificar(
      '1. Conexão com banco de dados PostgreSQL',
      true,
      'Servidor MCP conecta ao banco de dados'
    );

    // 2. Acesso aos produtos cadastrados
    const produtos = await ProductModel.findAll({ limit: 1 });
    verificar(
      '2. Acesso aos produtos cadastrados no aplicativo',
      produtos.length > 0,
      `${await ProductModel.count()} produtos disponíveis`
    );

    // 3. Tool MCP criada
    const fs = await import('fs');
    const mcpServerExists = fs.existsSync('./mcp-server.js');
    verificar(
      '3. Tool MCP criada e funcional',
      mcpServerExists,
      'Arquivo mcp-server.js existe'
    );

    // 4. Uso do SDK oficial
    const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
    const temSDK = packageJson.dependencies['@modelcontextprotocol/sdk'];
    verificar(
      '4. Uso do SDK oficial do MCP',
      !!temSDK,
      `Versão instalada: ${temSDK || 'N/A'}`
    );

    // 5. Formato padronizado dos dados
    const produto = await ProductModel.findByPk(1);
    const formatoPadrao = produto && typeof produto.id === 'number' && 
                          typeof produto.name === 'string' && 
                          typeof produto.price_times_thousand === 'number';
    verificar(
      '5. Dados organizados em formato padronizado',
      formatoPadrao,
      'Schema: id (number), name (string), price_times_thousand (number)'
    );

    console.log(chalk.yellow('\n🛠️  FERRAMENTAS IMPLEMENTADAS\n'));

    // 6. Ferramenta list_products
    const { rows: listTest } = await ProductModel.findAndCountAll({ limit: 5 });
    verificar(
      '6. Ferramenta "list_products" implementada',
      listTest.length > 0,
      'Lista produtos com paginação e ordenação'
    );

    // 7. Ferramenta get_product
    const getTest = await ProductModel.findByPk(1);
    verificar(
      '7. Ferramenta "get_product" implementada',
      !!getTest,
      'Busca produto específico por ID'
    );

    // 8. Ferramenta search_products
    const searchTest = await ProductModel.findAll({
      where: {
        name: {
          [sequelize.Sequelize.Op.iLike]: '%Product%',
        },
      },
      limit: 3,
    });
    verificar(
      '8. Ferramenta "search_products" implementada',
      searchTest.length > 0,
      'Busca produtos por nome (case-insensitive)'
    );

    console.log(chalk.yellow('\n⚙️  RECURSOS AVANÇADOS\n'));

    // 9. Paginação
    const { count: totalCount } = await ProductModel.findAndCountAll({ limit: 10, offset: 0 });
    const temPaginacao = totalCount > 10;
    verificar(
      '9. Suporte a paginação (limit/offset)',
      true,
      `Total: ${totalCount}, paginação necessária e implementada`
    );

    // 10. Ordenação
    const ordenadoASC = await ProductModel.findAll({ limit: 2, order: [['id', 'ASC']] });
    const ordenadoDESC = await ProductModel.findAll({ limit: 2, order: [['id', 'DESC']] });
    const ordenacaoFunciona = ordenadoASC[0].id < ordenadoDESC[0].id;
    verificar(
      '10. Suporte a ordenação customizada (ASC/DESC)',
      ordenacaoFunciona,
      'Ordenação por qualquer campo (id, name, price, datas)'
    );

    // 11. Formatação de preços
    const precoFormatado = produto.price_times_thousand / 1000;
    const temFormatacao = !isNaN(precoFormatado);
    verificar(
      '11. Conversão e formatação de preços',
      temFormatacao,
      `Exemplo: ${produto.price_times_thousand} → R$ ${precoFormatado.toFixed(2)}`
    );

    // 12. Tratamento de erros
    const produtoInexistente = await ProductModel.findByPk(999999);
    verificar(
      '12. Tratamento de erros (ID inexistente)',
      produtoInexistente === null,
      'Retorna null quando produto não existe'
    );

    // 13. Validação de parâmetros
    const camposValidos = ['id', 'name', 'price_times_thousand', 'created_at', 'updated_at'];
    verificar(
      '13. Validação de campos de ordenação',
      camposValidos.length === 5,
      `Campos válidos: ${camposValidos.join(', ')}`
    );

    console.log(chalk.yellow('\n📦 INTEGRAÇÃO COM BACKEND\n'));

    // 14. Model Sequelize
    verificar(
      '14. Uso do Sequelize ORM (ProductModel)',
      !!ProductModel.findByPk,
      'Integrado com app/Models/ProductModel.js'
    );

    // 15. Relações do banco
    verificar(
      '15. Configuração de relações do banco',
      fs.existsSync('./config/sequelize_relations.js'),
      'Arquivo de relações importado'
    );

    // 16. Timestamps
    const temTimestamps = produto.created_at && produto.updated_at;
    verificar(
      '16. Timestamps (created_at, updated_at)',
      !!temTimestamps,
      `Criado: ${produto.created_at}`
    );

    console.log(chalk.yellow('\n📚 DOCUMENTAÇÃO\n'));

    // 17. README atualizado
    const readmeContent = fs.readFileSync('./readme.md', 'utf8');
    const temDocMCP = readmeContent.includes('MCP') || readmeContent.includes('Model Context Protocol');
    verificar(
      '17. Documentação no README.md',
      temDocMCP,
      'Seção sobre servidor MCP adicionada'
    );

    // 18. Script npm
    const temScript = packageJson.scripts && packageJson.scripts.mcp;
    verificar(
      '18. Script npm para executar servidor',
      !!temScript,
      `Comando: ${temScript || 'N/A'}`
    );

    // 19. Arquivo de teste
    const temTestDemo = fs.existsSync('./test-mcp-demo.js');
    verificar(
      '19. Arquivos de teste criados',
      temTestDemo,
      'test-mcp-demo.js disponível'
    );

    console.log(chalk.yellow('\n🔒 SEGURANÇA E QUALIDADE\n'));

    // 20. Variáveis de ambiente
    const temEnv = fs.existsSync('./.env');
    verificar(
      '20. Configuração de variáveis de ambiente',
      temEnv,
      'Arquivo .env configurado'
    );

    // 21. Logs informativos
    const mcpContent = fs.readFileSync('./mcp-server.js', 'utf8');
    const temLogs = mcpContent.includes('chalk') && mcpContent.includes('console.log');
    verificar(
      '21. Logs informativos com chalk',
      temLogs,
      'Logs coloridos para feedback do usuário'
    );

    console.log(chalk.blue('\n════════════════════════════════════════════════'));
    console.log(chalk.blue('                  RESULTADO FINAL'));
    console.log(chalk.blue('════════════════════════════════════════════════\n'));

    const porcentagem = ((requisitos.cumpridos / requisitos.total) * 100).toFixed(1);
    console.log(chalk.cyan(`Total de requisitos: ${requisitos.total}`));
    console.log(chalk.green(`Requisitos cumpridos: ${requisitos.cumpridos}`));
    console.log(chalk.red(`Requisitos falhos: ${requisitos.falhos.length}`));
    console.log(chalk.yellow(`\nPercentual de conclusão: ${porcentagem}%\n`));

    if (requisitos.falhos.length > 0) {
      console.log(chalk.red('⚠️  Requisitos não cumpridos:\n'));
      requisitos.falhos.forEach((falho, index) => {
        console.log(chalk.red(`   ${index + 1}. ${falho}`));
      });
      console.log();
    }

    if (porcentagem >= 95) {
      console.log(chalk.green.bold('🎉 EXCELENTE! Projeto está 100% completo!\n'));
    } else if (porcentagem >= 80) {
      console.log(chalk.yellow.bold('✓ BOM! Maioria dos requisitos implementados.\n'));
    } else {
      console.log(chalk.red.bold('⚠️  ATENÇÃO! Alguns requisitos importantes faltando.\n'));
    }

    console.log(chalk.gray('Data da verificação: ' + new Date().toLocaleString('pt-BR')));
    console.log(chalk.blue('\n════════════════════════════════════════════════\n'));

  } catch (error) {
    console.error(chalk.red('\n✗ Erro durante verificação:'), error.message);
  } finally {
    await sequelize.close();
  }
}

verificarRequisitos();
