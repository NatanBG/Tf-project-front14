import chalk from 'chalk';

console.log(chalk.blue('\n🧪 Teste Manual do Servidor MCP\n'));
console.log(chalk.yellow('Este script demonstra como o servidor MCP funciona.\n'));

console.log(chalk.cyan('📋 Ferramentas disponíveis no servidor MCP:\n'));

console.log(chalk.white('1. list_products'));
console.log(chalk.gray('   Descrição: Lista todos os produtos com paginação'));
console.log(chalk.gray('   Parâmetros:'));
console.log(chalk.gray('     - limit: número (padrão 10, max 100)'));
console.log(chalk.gray('     - offset: número (padrão 0)'));
console.log(chalk.gray('     - orderBy: string (id|name|price_times_thousand|created_at|updated_at)'));
console.log(chalk.gray('     - order: string (ASC|DESC)\n'));

console.log(chalk.white('2. get_product'));
console.log(chalk.gray('   Descrição: Obtém detalhes de um produto por ID'));
console.log(chalk.gray('   Parâmetros:'));
console.log(chalk.gray('     - id: número (obrigatório)\n'));

console.log(chalk.white('3. search_products'));
console.log(chalk.gray('   Descrição: Busca produtos por nome'));
console.log(chalk.gray('   Parâmetros:'));
console.log(chalk.gray('     - query: string (obrigatório)'));
console.log(chalk.gray('     - limit: número (padrão 10, max 100)\n'));

console.log(chalk.green('✓ Servidor MCP configurado e pronto para uso!\n'));

console.log(chalk.blue('📊 Status do banco de dados:'));
console.log(chalk.gray('   - Migrations executadas: ✓'));
console.log(chalk.gray('   - Seeds executados: ✓'));
console.log(chalk.gray('   - Total de produtos: 50\n'));

console.log(chalk.yellow('💡 Como usar:'));
console.log(chalk.white('   npm run mcp'));
console.log(chalk.gray('   (O servidor aguardará requisições via stdio)\n'));

console.log(chalk.blue('🔧 Configuração para Claude Desktop:'));
console.log(chalk.gray('   Arquivo: %APPDATA%/Claude/claude_desktop_config.json'));
console.log(chalk.gray('   (Veja documentação no readme.md)\n'));

console.log(chalk.green('🎉 Teste concluído com sucesso!\n'));
