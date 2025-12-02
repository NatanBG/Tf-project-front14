import { useState, useRef, useEffect } from 'react';
import { useWebsocket } from '../../hooks/useWebsocket/useWebsocket';
import { ChatProps } from './Chat.types';
import { ChatMessage } from '../../hooks/useWebsocket/useWebsocket.types';
import './Chat.css';

export const Chat = ({ username, initialRoom }: ChatProps) => {
    const [inputMessage, setInputMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    
    const { messages, isConnected, currentRoom, sendMessage, sendReaction, joinRoom } = useWebsocket(username);

    // Entrar na sala inicial quando conectar
    useEffect(() => {
        if (isConnected && initialRoom && !currentRoom) {
            joinRoom(initialRoom);
        }
    }, [isConnected, initialRoom, currentRoom, joinRoom]);

    // Auto-scroll para a última mensagem
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (inputMessage.trim()) {
            sendMessage(inputMessage);
            setInputMessage('');
        }
    };

    const handleReaction = (reaction: 'approved' | 'rejected') => {
        sendReaction(reaction);
    };

    const renderMessage = (msg: ChatMessage, index: number) => {
        const time = new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });

        switch (msg.type) {
            case 'message':
                return (
                    <div key={index} className="chat-message">
                        <span className="chat-message-time">{time}</span>
                        <span className="chat-message-user">{msg.user}:</span>
                        <span className="chat-message-text">{msg.message}</span>
                    </div>
                );

            case 'system':
                return (
                    <div key={index} className="chat-system">
                        <span className="chat-message-time">{time}</span>
                        <span className="chat-system-text">{msg.message}</span>
                    </div>
                );

            case 'reaction':
                const emoji = msg.reaction === 'approved' ? '✅' : '❌';
                const text = msg.reaction === 'approved' ? 'Aprovado' : 'Reprovado';
                return (
                    <div key={index} className="chat-reaction">
                        <span className="chat-message-time">{time}</span>
                        <span className="chat-reaction-emoji">{emoji}</span>
                        <span className="chat-reaction-text">
                            <strong>{msg.user}</strong> reagiu com: {text}
                        </span>
                    </div>
                );

            default:
                return null;
        }
    };

    const getRoomName = () => {
        if (currentRoom === 'sala_aula') return '📚 Sala de Aula';
        if (currentRoom === 'sala_trabalho') return '💼 Sala de Trabalho';
        return 'Nenhuma sala';
    };

    return (
        <div className="chat-container">
            <div className="chat-header">
                <div className="chat-header-main">
                    <h2>Chat em Tempo Real</h2>
                    <div className="chat-room-badge">
                        {getRoomName()}
                    </div>
                </div>
                <div className="chat-header-info">
                    <div className="chat-status">
                        <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}></span>
                        <span>{isConnected ? 'Conectado' : 'Desconectado'}</span>
                    </div>
                    <div className="chat-user">
                        Usuário: <strong>{username}</strong>
                    </div>
                </div>
            </div>

            <div className="chat-messages">
                {messages.map((msg, index) => renderMessage(msg, index))}
                <div ref={messagesEndRef} />
            </div>

            <div className="chat-actions">
                <div className="chat-reactions">
                    <button
                        type="button"
                        className="reaction-btn approved"
                        onClick={() => handleReaction('approved')}
                        disabled={!isConnected}
                        title="Enviar reação de aprovado"
                    >
                        ✅ Aprovado
                    </button>
                    <button
                        type="button"
                        className="reaction-btn rejected"
                        onClick={() => handleReaction('rejected')}
                        disabled={!isConnected}
                        title="Enviar reação de reprovado"
                    >
                        ❌ Reprovado
                    </button>
                </div>
            </div>

            <form onSubmit={handleSendMessage} className="chat-input-form">
                <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={currentRoom ? "Digite sua mensagem..." : "Escolha uma sala primeiro..."}
                    className="chat-input"
                    disabled={!isConnected || !currentRoom}
                />
                <button
                    type="submit"
                    className="chat-send-btn"
                    disabled={!isConnected || !currentRoom || !inputMessage.trim()}
                >
                    Enviar
                </button>
            </form>
        </div>
    );
};
