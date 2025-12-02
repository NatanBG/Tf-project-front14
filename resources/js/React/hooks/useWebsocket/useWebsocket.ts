import { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, UseWebsocketReturn, Room } from './useWebsocket.types';

const WS_URL = 'ws://localhost:8081';

export const useWebsocket = (username: string): UseWebsocketReturn => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
    const wsRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        // Criar conexão WebSocket
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log('Conectado ao WebSocket');
            setIsConnected(true);
        };

        ws.onmessage = (event) => {
            try {
                const message: ChatMessage = JSON.parse(event.data);
                setMessages((prev) => [...prev, message]);
            } catch (error) {
                console.error('Erro ao processar mensagem:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('Erro no WebSocket:', error);
        };

        ws.onclose = () => {
            console.log('Desconectado do WebSocket');
            setIsConnected(false);
        };

        // Cleanup ao desmontar
        return () => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.close();
            }
        };
    }, []);

    const joinRoom = useCallback((room: Room) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            const payload = {
                type: 'join',
                user: username,
                room,
                timestamp: new Date().toISOString()
            };
            wsRef.current.send(JSON.stringify(payload));
            setCurrentRoom(room);
            setMessages([]); // Limpar mensagens ao trocar de sala
            console.log(`Entrando na sala: ${room}`);
        }
    }, [username]);

    const sendMessage = useCallback((message: string) => {
        if (wsRef.current?.readyState === WebSocket.OPEN && message.trim() && currentRoom) {
            const payload = {
                type: 'message',
                user: username,
                message: message.trim(),
                timestamp: new Date().toISOString()
            };
            wsRef.current.send(JSON.stringify(payload));
        }
    }, [username, currentRoom]);

    const sendReaction = useCallback((reaction: 'approved' | 'rejected') => {
        if (wsRef.current?.readyState === WebSocket.OPEN && currentRoom) {
            const payload = {
                type: 'reaction',
                user: username,
                reaction,
                timestamp: new Date().toISOString()
            };
            wsRef.current.send(JSON.stringify(payload));
        }
    }, [username, currentRoom]);

    return {
        messages,
        isConnected,
        currentRoom,
        sendMessage,
        sendReaction,
        joinRoom
    };
};
