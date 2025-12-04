#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import chalk from 'chalk';
import ProductModel from './app/Models/ProductModel.js';
import sequelize from './config/sequelize.js';
import './config/sequelize_relations.js';

// Inicializa conexão com o banco de dados
async function initDatabase() {
  try {
    await sequelize.authenticate();
    console.log(chalk.green('✓ Conexão com o banco de dados estabelecida com sucesso'));
    return true;
  } catch (error) {
    console.error(chalk.red('✗ Erro ao conectar ao banco de dados:'), error);
    return false;
  }
}

// Cria o servidor MCP
const server = new Server(
  {
    name: 'unifaat-products-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Lista as ferramentas disponíveis
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'list_products',
        description: 'Lista todos os produtos cadastrados no sistema com suporte a paginação e ordenação',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Número máximo de produtos a retornar (padrão: 10, máximo: 100)',
              default: 10,
              minimum: 1,
              maximum: 100,
            },
            offset: {
              type: 'number',
              description: 'Número de produtos a pular para paginação (padrão: 0)',
              default: 0,
              minimum: 0,
            },
            orderBy: {
              type: 'string',
              description: 'Campo para ordenação (id, name, price_times_thousand, created_at, updated_at)',
              enum: ['id', 'name', 'price_times_thousand', 'created_at', 'updated_at'],
              default: 'id',
            },
            order: {
              type: 'string',
              description: 'Direção da ordenação (ASC ou DESC)',
              enum: ['ASC', 'DESC'],
              default: 'ASC',
            },
          },
        },
      },
      {
        name: 'get_product',
        description: 'Obtém os detalhes de um produto específico pelo ID',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'number',
              description: 'ID do produto',
            },
          },
          required: ['id'],
        },
      },
      {
        name: 'search_products',
        description: 'Busca produtos por nome',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Termo de busca para o nome do produto',
            },
            limit: {
              type: 'number',
              description: 'Número máximo de produtos a retornar (padrão: 10)',
              default: 10,
              minimum: 1,
              maximum: 100,
            },
          },
          required: ['query'],
        },
      },
    ],
  };
});

// Manipula chamadas de ferramentas
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'list_products': {
        const limit = Math.min(args.limit || 10, 100);
        const offset = args.offset || 0;
        const orderBy = args.orderBy || 'id';
        const order = args.order || 'ASC';

        // Valida campo de ordenação
        const validFields = ['id', 'name', 'price_times_thousand', 'created_at', 'updated_at'];
        if (!validFields.includes(orderBy)) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: `Campo de ordenação inválido. Use: ${validFields.join(', ')}`,
                }, null, 2),
              },
            ],
          };
        }

        const { rows, count } = await ProductModel.findAndCountAll({
          limit,
          offset,
          order: [[orderBy, order]],
        });

        const hasNext = offset + limit < count;
        const nextOffset = hasNext ? offset + limit : null;

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                products: rows.map(product => ({
                  id: product.id,
                  name: product.name,
                  price: product.price_times_thousand / 1000,
                  price_formatted: `R$ ${(product.price_times_thousand / 1000).toFixed(2)}`,
                  created_at: product.created_at,
                  updated_at: product.updated_at,
                })),
                pagination: {
                  total: count,
                  limit,
                  offset,
                  has_next: hasNext,
                  next_offset: nextOffset,
                },
              }, null, 2),
            },
          ],
        };
      }

      case 'get_product': {
        const { id } = args;

        if (!id) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: 'ID do produto é obrigatório',
                }, null, 2),
              },
            ],
          };
        }

        const product = await ProductModel.findByPk(id);

        if (!product) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: `Produto com ID ${id} não encontrado`,
                }, null, 2),
              },
            ],
          };
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                product: {
                  id: product.id,
                  name: product.name,
                  price: product.price_times_thousand / 1000,
                  price_formatted: `R$ ${(product.price_times_thousand / 1000).toFixed(2)}`,
                  created_at: product.created_at,
                  updated_at: product.updated_at,
                },
              }, null, 2),
            },
          ],
        };
      }

      case 'search_products': {
        const { query, limit = 10 } = args;

        if (!query) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: 'Termo de busca é obrigatório',
                }, null, 2),
              },
            ],
          };
        }

        const products = await ProductModel.findAll({
          where: {
            name: {
              [sequelize.Sequelize.Op.iLike]: `%${query}%`,
            },
          },
          limit: Math.min(limit, 100),
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                query,
                results: products.length,
                products: products.map(product => ({
                  id: product.id,
                  name: product.name,
                  price: product.price_times_thousand / 1000,
                  price_formatted: `R$ ${(product.price_times_thousand / 1000).toFixed(2)}`,
                  created_at: product.created_at,
                  updated_at: product.updated_at,
                })),
              }, null, 2),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                error: `Ferramenta desconhecida: ${name}`,
              }, null, 2),
            },
          ],
        };
    }
  } catch (error) {
    console.error(chalk.red('Erro ao executar ferramenta:'), error);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: error.message,
            stack: error.stack,
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// Inicia o servidor
async function main() {
  console.log(chalk.blue('🚀 Iniciando servidor MCP para produtos...'));

  // Conecta ao banco de dados
  const dbConnected = await initDatabase();
  if (!dbConnected) {
    console.error(chalk.red('Falha ao conectar ao banco de dados. Encerrando...'));
    process.exit(1);
  }

  // Cria transporte stdio
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.log(chalk.green('✓ Servidor MCP iniciado e pronto para receber requisições'));
}

main().catch((error) => {
  console.error(chalk.red('Erro fatal ao iniciar servidor MCP:'), error);
  process.exit(1);
});
