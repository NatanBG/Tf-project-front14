import amqp from 'amqplib';
import chalk from 'chalk';

let connection = null;
let channel = null;

// Salas disponíveis com seus exchanges
export const ROOMS = {
    AULA: 'sala_aula',
    TRABALHO: 'sala_trabalho'
};

export async function connectRabbitMQ() {
    try {
        const rabbitUrl = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
        
        connection = await amqp.connect(rabbitUrl);
        channel = await connection.createChannel();

        console.log(chalk.green('✓ Conectado ao RabbitMQ'));

        // Criar os exchanges fanout para cada sala
        await channel.assertExchange(ROOMS.AULA, 'fanout', { durable: false });
        await channel.assertExchange(ROOMS.TRABALHO, 'fanout', { durable: false });

        console.log(chalk.green(`✓ Exchange "${ROOMS.AULA}" criado`));
        console.log(chalk.green(`✓ Exchange "${ROOMS.TRABALHO}" criado`));

        // Handler para reconexão
        connection.on('error', (err) => {
            console.error(chalk.red('Erro na conexão RabbitMQ:'), err);
        });

        connection.on('close', () => {
            console.log(chalk.yellow('Conexão RabbitMQ fechada'));
        });

        return { connection, channel };
    } catch (error) {
        console.error(chalk.red('Erro ao conectar no RabbitMQ:'), error);
        throw error;
    }
}

export function getChannel() {
    if (!channel) {
        throw new Error('Canal RabbitMQ não está conectado');
    }
    return channel;
}

export function getConnection() {
    if (!connection) {
        throw new Error('Conexão RabbitMQ não está estabelecida');
    }
    return connection;
}

export async function publishToRoom(room, message) {
    try {
        const channel = getChannel();
        const payload = JSON.stringify(message);
        channel.publish(room, '', Buffer.from(payload));
        console.log(chalk.blue(`Mensagem publicada na sala "${room}"`));
    } catch (error) {
        console.error(chalk.red('Erro ao publicar mensagem:'), error);
    }
}

export async function subscribeToRoom(room, callback) {
    try {
        const channel = getChannel();
        
        // Criar fila exclusiva e temporária para este consumidor
        const { queue } = await channel.assertQueue('', { exclusive: true });
        
        // Fazer bind da fila ao exchange da sala
        await channel.bindQueue(queue, room, '');
        
        console.log(chalk.cyan(`Cliente inscrito na sala "${room}"`));
        
        // Consumir mensagens
        await channel.consume(queue, (msg) => {
            if (msg) {
                const content = msg.content.toString();
                callback(content);
            }
        }, { noAck: true });

        return queue;
    } catch (error) {
        console.error(chalk.red('Erro ao se inscrever na sala:'), error);
        throw error;
    }
}
