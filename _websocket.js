import { WebSocketServer } from 'ws';
import chalk from 'chalk';
import { connectRabbitMQ, publishToRoom, subscribeToRoom, ROOMS } from './config/rabbitmq.js';

const WS_PORT = process.env.WS_PORT || 8081;

const wss = new WebSocketServer({ port: WS_PORT });

// Mapa de clientes por sala
const roomClients = {
    [ROOMS.AULA]: new Set(),
    [ROOMS.TRABALHO]: new Set()
};

// Inicializar RabbitMQ com retry
async function initRabbitMQWithRetry(retries = 10, delay = 3000) {
    for (let i = 0; i < retries; i++) {
        try {
            await connectRabbitMQ();
            
            // Assinar os exchanges de cada sala e repassar para clientes WebSocket
            await subscribeToRoom(ROOMS.AULA, (message) => {
                broadcastToRoom(ROOMS.AULA, message);
            });

            await subscribeToRoom(ROOMS.TRABALHO, (message) => {
                broadcastToRoom(ROOMS.TRABALHO, message);
            });
            
            console.log(chalk.green('✓ RabbitMQ inicializado com sucesso!'));
            return;
        } catch (error) {
            console.log(chalk.yellow(`Tentativa ${i + 1}/${retries} falhou, aguardando ${delay/1000}s...`));
            if (i === retries - 1) {
                console.error(chalk.red('Falha ao inicializar RabbitMQ após todas as tentativas:'), error);
                process.exit(1);
            }
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

initRabbitMQWithRetry();

wss.on('connection', (ws) => {
    console.log(chalk.blue('Cliente conectado ao WebSocket (aguardando escolha de sala)'));
    
    let clientRoom = null;

    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data.toString());
            
            // Adicionar timestamp se não existir
            if (!message.timestamp) {
                message.timestamp = new Date().toISOString();
            }

            // Se é um evento de "join", registrar o cliente na sala
            if (message.type === 'join') {
                const room = message.room;
                
                if (room !== ROOMS.AULA && room !== ROOMS.TRABALHO) {
                    console.log(chalk.red(`Sala inválida: ${room}`));
                    return;
                }

                // Remover de sala anterior se existir
                if (clientRoom) {
                    roomClients[clientRoom].delete(ws);
                }

                // Adicionar à nova sala
                clientRoom = room;
                roomClients[room].add(ws);
                ws.room = room;

                console.log(chalk.green(`Cliente entrou na sala "${room}"`));

                // Publicar mensagem de sistema no RabbitMQ
                publishToRoom(room, {
                    type: 'system',
                    message: `${message.user} entrou na sala`,
                    timestamp: new Date().toISOString(),
                    room
                });
                
                return;
            }

            // Para outras mensagens, publicar no exchange da sala do cliente
            if (clientRoom) {
                console.log(chalk.yellow(`Mensagem recebida na sala "${clientRoom}":`, message.type));
                
                // Adicionar a sala na mensagem
                message.room = clientRoom;
                
                // Publicar no RabbitMQ
                publishToRoom(clientRoom, message);
            } else {
                console.log(chalk.red('Cliente tentou enviar mensagem sem estar em uma sala'));
            }
        } catch (error) {
            console.error(chalk.red('Erro ao processar mensagem:'), error);
        }
    });

    ws.on('close', () => {
        if (clientRoom) {
            roomClients[clientRoom].delete(ws);
            console.log(chalk.blue(`Cliente desconectado da sala "${clientRoom}"`));
            
            // Publicar mensagem de sistema
            publishToRoom(clientRoom, {
                type: 'system',
                message: 'Um usuário saiu da sala',
                timestamp: new Date().toISOString(),
                room: clientRoom
            });
        } else {
            console.log(chalk.blue('Cliente desconectado (não estava em sala)'));
        }
    });

    ws.on('error', (error) => {
        console.error(chalk.red('Erro no WebSocket:'), error);
    });
});

function broadcastToRoom(room, messageStr) {
    const clients = roomClients[room];
    if (!clients || clients.size === 0) return;

    clients.forEach((client) => {
        if (client.readyState === 1) { // OPEN
            client.send(messageStr);
        }
    });
}

console.log(chalk.green(`WebSocket Server rodando na porta ${WS_PORT}`));
console.log(chalk.cyan(`Salas disponíveis: ${ROOMS.AULA}, ${ROOMS.TRABALHO}`));

export default wss;
