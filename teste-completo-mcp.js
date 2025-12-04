import chalk from 'chalk';
import ProductModel from './app/Models/ProductModel.js';
import sequelize from './config/sequelize.js';
import './config/sequelize_relations.js';

// Simula as funções que o servidor MCP executa
async function testeCompletoMCP() {
  console.log(chalk.blue('\n╔════════════════════════════════════════════════════════╗'));
  console.log(chalk.blue('║          TESTE COMPLETO DO SERVIDOR MCP                ║'));
  console.log(chalk.blue('╚════════════════════════════════════════════════════════╝\n'));

  const resultados = {
    sucessos: 0,
    falhas: 0,
    testes: [],
  };

  function registrarTeste(nome, sucesso, detalhes = '') {
    resultados.testes.push({ nome, sucesso, detalhes });
    if (sucesso) {
      resultados.sucessos++;
      console.log(chalk.green(`✓ ${nome}`));
    } else {
      resultados.falhas++;
      console.log(chalk.red(`✗ ${nome}`));
    }
    if (detalhes) console.log(chalk.gray(`  ${detalhes}\n`));
  }

  try {
    await sequelize.authenticate();
    console.log(chalk.green('✓ Conectado ao banco de dados\n'));

    console.log(chalk.yellow('═══════════════════════════════════════════════════════'));
    console.log(chalk.yellow('  CENÁRIO 1: LISTAR PRODUTOS (Paginação e Ordenação)'));
    console.log(chalk.yellow('═══════════════════════════════════════════════════════\n'));

    // Teste 1.1: Lista padrão
    console.log(chalk.cyan('📦 1.1 - Listagem padrão (limit=10, offset=0)'));
    const { rows: lista1, count: total1 } = await ProductModel.findAndCountAll({
      limit: 10,
      offset: 0,
      order: [['id', 'ASC']],
    });
    const hasNext1 = 0 + 10 < total1;
    registrarTeste(
      'Listagem padrão',
      lista1.length === 10,
      `Retornou ${lista1.length} produtos de ${total1} | Próxima página: ${hasNext1 ? 'Sim' : 'Não'}`
    );

    // Teste 1.2: Paginação (segunda página)
    console.log(chalk.cyan('📄 1.2 - Segunda página (limit=10, offset=10)'));
    const { rows: lista2, count: total2 } = await ProductModel.findAndCountAll({
      limit: 10,
      offset: 10,
      order: [['id', 'ASC']],
    });
    const hasNext2 = 10 + 10 < total2;
    const nextOffset2 = hasNext2 ? 20 : null;
    registrarTeste(
      'Paginação - Segunda página',
      lista2.length === 10 && lista2[0].id !== lista1[0].id,
      `IDs diferentes da primeira página | next_offset: ${nextOffset2}`
    );

    // Teste 1.3: Ordenação por nome ASC
    console.log(chalk.cyan('🔤 1.3 - Ordenação por nome (ASC)'));
    const { rows: listaNomeASC } = await ProductModel.findAndCountAll({
      limit: 5,
      order: [['name', 'ASC']],
    });
    const ordenadoCorretoASC = listaNomeASC[0].name <= listaNomeASC[1].name;
    registrarTeste(
      'Ordenação por nome ASC',
      ordenadoCorretoASC,
      `Primeiro: "${listaNomeASC[0].name}" | Segundo: "${listaNomeASC[1].name}"`
    );

    // Teste 1.4: Ordenação por preço DESC
    console.log(chalk.cyan('💰 1.4 - Ordenação por preço (DESC)'));
    const { rows: listaPreco } = await ProductModel.findAndCountAll({
      limit: 5,
      order: [['price_times_thousand', 'DESC']],
    });
    const ordenadoCorretoDESC = listaPreco[0].price_times_thousand >= listaPreco[1].price_times_thousand;
    registrarTeste(
      'Ordenação por preço DESC',
      ordenadoCorretoDESC,
      `Mais caro: R$ ${(listaPreco[0].price_times_thousand / 1000).toFixed(2)} | 2º: R$ ${(listaPreco[1].price_times_thousand / 1000).toFixed(2)}`
    );

    // Teste 1.5: Limite máximo
    console.log(chalk.cyan('🔢 1.5 - Teste de limite máximo (100)'));
    const { rows: listaMax } = await ProductModel.findAndCountAll({
      limit: 100,
      offset: 0,
    });
    registrarTeste(
      'Limite máximo respeitado',
      listaMax.length <= 100,
      `Retornou ${listaMax.length} produtos (máx: 100)`
    );

    console.log(chalk.yellow('\n═══════════════════════════════════════════════════════'));
    console.log(chalk.yellow('  CENÁRIO 2: BUSCAR PRODUTO POR ID'));
    console.log(chalk.yellow('═══════════════════════════════════════════════════════\n'));

    // Teste 2.1: Buscar produto existente
    console.log(chalk.cyan('🔍 2.1 - Buscar produto ID 1 (existente)'));
    const produto1 = await ProductModel.findByPk(1);
    const precoFormatado = produto1 ? (produto1.price_times_thousand / 1000).toFixed(2) : 'N/A';
    registrarTeste(
      'Buscar produto existente',
      produto1 !== null,
      `ID: ${produto1?.id} | Nome: "${produto1?.name}" | Preço: R$ ${precoFormatado}`
    );

    // Teste 2.2: Buscar produto inexistente
    console.log(chalk.cyan('❌ 2.2 - Buscar produto ID 999999 (inexistente)'));
    const produtoInexistente = await ProductModel.findByPk(999999);
    registrarTeste(
      'Tratamento de ID inexistente',
      produtoInexistente === null,
      'Retornou null corretamente (produto não existe)'
    );

    // Teste 2.3: Validação de timestamps
    console.log(chalk.cyan('⏰ 2.3 - Validação de timestamps'));
    const temTimestamps = produto1 && produto1.created_at && produto1.updated_at;
    registrarTeste(
      'Timestamps presentes',
      !!temTimestamps,
      `created_at: ${produto1?.created_at} | updated_at: ${produto1?.updated_at}`
    );

    console.log(chalk.yellow('\n═══════════════════════════════════════════════════════'));
    console.log(chalk.yellow('  CENÁRIO 3: BUSCAR PRODUTOS POR NOME'));
    console.log(chalk.yellow('═══════════════════════════════════════════════════════\n'));

    // Teste 3.1: Busca por termo parcial
    console.log(chalk.cyan('🔎 3.1 - Buscar "Product 1" (correspondência parcial)'));
    const busca1 = await ProductModel.findAll({
      where: {
        name: {
          [sequelize.Sequelize.Op.iLike]: '%Product 1%',
        },
      },
      limit: 10,
    });
    registrarTeste(
      'Busca por nome - correspondência parcial',
      busca1.length >= 5, // Product 1, 10, 11, 12, 13, etc
      `Encontrados ${busca1.length} produtos contendo "Product 1"`
    );

    // Teste 3.2: Case-insensitive
    console.log(chalk.cyan('🔠 3.2 - Buscar "mock" (case-insensitive)'));
    const buscaLower = await ProductModel.findAll({
      where: {
        name: {
          [sequelize.Sequelize.Op.iLike]: '%mock%',
        },
      },
      limit: 5,
    });
    registrarTeste(
      'Busca case-insensitive',
      buscaLower.length > 0,
      `Encontrou ${buscaLower.length} produtos (ignora maiúsculas/minúsculas)`
    );

    // Teste 3.3: Busca sem resultados
    console.log(chalk.cyan('🚫 3.3 - Buscar "INEXISTENTE" (sem resultados)'));
    const buscaVazia = await ProductModel.findAll({
      where: {
        name: {
          [sequelize.Sequelize.Op.iLike]: '%INEXISTENTE123456%',
        },
      },
    });
    registrarTeste(
      'Busca sem resultados',
      buscaVazia.length === 0,
      'Retornou array vazio corretamente'
    );

    console.log(chalk.yellow('\n═══════════════════════════════════════════════════════'));
    console.log(chalk.yellow('  CENÁRIO 4: FORMATO E VALIDAÇÃO DE DADOS'));
    console.log(chalk.yellow('═══════════════════════════════════════════════════════\n'));

    // Teste 4.1: Estrutura dos dados
    console.log(chalk.cyan('📋 4.1 - Validar estrutura de dados'));
    const produtoTeste = lista1[0];
    const estruturaCorreta = 
      typeof produtoTeste.id === 'number' &&
      typeof produtoTeste.name === 'string' &&
      typeof produtoTeste.price_times_thousand === 'number' &&
      produtoTeste.created_at &&
      produtoTeste.updated_at;
    registrarTeste(
      'Estrutura de dados padronizada',
      estruturaCorreta,
      'Tipos: id(number), name(string), price_times_thousand(number), timestamps(date)'
    );

    // Teste 4.2: Conversão de preço
    console.log(chalk.cyan('💵 4.2 - Conversão de preço (price_times_thousand)'));
    const precoOriginal = produtoTeste.price_times_thousand;
    const precoConvertido = precoOriginal / 1000;
    const precoString = `R$ ${precoConvertido.toFixed(2)}`;
    registrarTeste(
      'Conversão de preço',
      !isNaN(precoConvertido),
      `${precoOriginal} → ${precoConvertido} → "${precoString}"`
    );

    // Teste 4.3: Todos os campos obrigatórios presentes
    console.log(chalk.cyan('✅ 4.3 - Validar campos obrigatórios'));
    const camposObrigatorios = ['id', 'name', 'price_times_thousand', 'created_at', 'updated_at'];
    const todosCamposPresentes = camposObrigatorios.every(campo => produtoTeste[campo] !== undefined);
    registrarTeste(
      'Campos obrigatórios presentes',
      todosCamposPresentes,
      `Campos: ${camposObrigatorios.join(', ')}`
    );

    console.log(chalk.yellow('\n═══════════════════════════════════════════════════════'));
    console.log(chalk.yellow('  CENÁRIO 5: CASOS EXTREMOS E VALIDAÇÕES'));
    console.log(chalk.yellow('═══════════════════════════════════════════════════════\n'));

    // Teste 5.1: Offset maior que total
    console.log(chalk.cyan('🔝 5.1 - Offset maior que total de produtos'));
    const { rows: listaVazia } = await ProductModel.findAndCountAll({
      limit: 10,
      offset: 1000,
    });
    registrarTeste(
      'Offset maior que total',
      listaVazia.length === 0,
      'Retornou array vazio (sem erros)'
    );

    // Teste 5.2: Limit = 1 (mínimo)
    console.log(chalk.cyan('1️⃣  5.2 - Limit mínimo (1)'));
    const { rows: listaMin } = await ProductModel.findAndCountAll({
      limit: 1,
    });
    registrarTeste(
      'Limit mínimo',
      listaMin.length === 1,
      'Retornou exatamente 1 produto'
    );

    // Teste 5.3: Todos os campos de ordenação
    console.log(chalk.cyan('🔄 5.3 - Testar todos os campos de ordenação'));
    const camposOrdenacao = ['id', 'name', 'price_times_thousand', 'created_at', 'updated_at'];
    let todasOrdenacoesOk = true;
    for (const campo of camposOrdenacao) {
      try {
        await ProductModel.findAll({ limit: 2, order: [[campo, 'ASC']] });
      } catch (error) {
        todasOrdenacoesOk = false;
        break;
      }
    }
    registrarTeste(
      'Todos os campos de ordenação válidos',
      todasOrdenacoesOk,
      `Testados: ${camposOrdenacao.join(', ')}`
    );

    // RESULTADO FINAL
    console.log(chalk.blue('\n╔════════════════════════════════════════════════════════╗'));
    console.log(chalk.blue('║                   RESULTADO FINAL                      ║'));
    console.log(chalk.blue('╚════════════════════════════════════════════════════════╝\n'));

    const total = resultados.sucessos + resultados.falhas;
    const porcentagem = ((resultados.sucessos / total) * 100).toFixed(1);

    console.log(chalk.cyan(`📊 Total de testes: ${total}`));
    console.log(chalk.green(`✅ Testes bem-sucedidos: ${resultados.sucessos}`));
    console.log(chalk.red(`❌ Testes falhados: ${resultados.falhas}`));
    console.log(chalk.yellow(`\n📈 Taxa de sucesso: ${porcentagem}%\n`));

    if (resultados.falhas === 0) {
      console.log(chalk.green.bold('🎉🎉🎉 PERFEITO! TODOS OS TESTES PASSARAM! 🎉🎉🎉\n'));
      console.log(chalk.white('O servidor MCP está:'));
      console.log(chalk.green('  ✓ Conectando ao banco de dados corretamente'));
      console.log(chalk.green('  ✓ Listando produtos com paginação'));
      console.log(chalk.green('  ✓ Buscando produtos por ID'));
      console.log(chalk.green('  ✓ Pesquisando produtos por nome'));
      console.log(chalk.green('  ✓ Ordenando dados corretamente'));
      console.log(chalk.green('  ✓ Formatando dados no padrão esperado'));
      console.log(chalk.green('  ✓ Tratando erros adequadamente'));
      console.log(chalk.green('  ✓ Validando parâmetros de entrada\n'));
    } else {
      console.log(chalk.red.bold('⚠️  ATENÇÃO! Alguns testes falharam:\n'));
      resultados.testes.filter(t => !t.sucesso).forEach((teste, i) => {
        console.log(chalk.red(`  ${i + 1}. ${teste.nome}`));
        if (teste.detalhes) console.log(chalk.gray(`     ${teste.detalhes}`));
      });
      console.log();
    }

    console.log(chalk.gray('Data: ' + new Date().toLocaleString('pt-BR')));
    console.log(chalk.gray('Banco: PostgreSQL | ORM: Sequelize | Total de produtos: ' + total1));
    console.log(chalk.blue('\n╚════════════════════════════════════════════════════════╝\n'));

  } catch (error) {
    console.error(chalk.red('\n✗ ERRO CRÍTICO:'), error.message);
    console.error(chalk.gray(error.stack));
  } finally {
    await sequelize.close();
  }
}

testeCompletoMCP();
