import { useState } from 'react';
import { Chat as ChatComponent } from '../../components/Chat/Chat';
import { Room } from '../../hooks/useWebsocket/useWebsocket.types';

export default function Chat() {
    const [username, setUsername] = useState('');
    const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
    const [isJoined, setIsJoined] = useState(false);

    const handleJoin = (e: React.FormEvent) => {
        e.preventDefault();
        if (username.trim() && selectedRoom) {
            setIsJoined(true);
        }
    };

    if (!isJoined) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '100vh',
                background: '#f8f9fa'
            }}>
                <div style={{
                    background: 'white',
                    padding: '40px',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                    maxWidth: '450px',
                    width: '100%'
                }}>
                    <h1 style={{ marginBottom: '24px', textAlign: 'center' }}>
                        Chat em Tempo Real
                    </h1>
                    <form onSubmit={handleJoin}>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{
                                display: 'block',
                                marginBottom: '8px',
                                fontWeight: '500'
                            }}>
                                Digite seu nome:
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Seu nome..."
                                style={{
                                    width: '100%',
                                    padding: '10px 16px',
                                    border: '1px solid #ced4da',
                                    borderRadius: '6px',
                                    fontSize: '1rem'
                                }}
                                required
                                autoFocus
                            />
                        </div>
                        
                        <div style={{ marginBottom: '24px' }}>
                            <label style={{
                                display: 'block',
                                marginBottom: '12px',
                                fontWeight: '500'
                            }}>
                                Escolha a sala:
                            </label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setSelectedRoom('sala_aula')}
                                    style={{
                                        padding: '16px',
                                        border: selectedRoom === 'sala_aula' ? '3px solid #0d6efd' : '2px solid #dee2e6',
                                        borderRadius: '8px',
                                        background: selectedRoom === 'sala_aula' ? '#e7f1ff' : 'white',
                                        cursor: 'pointer',
                                        fontSize: '1.1rem',
                                        fontWeight: '500',
                                        transition: 'all 0.2s',
                                        textAlign: 'left'
                                    }}
                                >
                                    📚 Sala de Aula
                                    <div style={{ fontSize: '0.85rem', color: '#6c757d', marginTop: '4px' }}>
                                        Discussões sobre as aulas
                                    </div>
                                </button>
                                
                                <button
                                    type="button"
                                    onClick={() => setSelectedRoom('sala_trabalho')}
                                    style={{
                                        padding: '16px',
                                        border: selectedRoom === 'sala_trabalho' ? '3px solid #0d6efd' : '2px solid #dee2e6',
                                        borderRadius: '8px',
                                        background: selectedRoom === 'sala_trabalho' ? '#e7f1ff' : 'white',
                                        cursor: 'pointer',
                                        fontSize: '1.1rem',
                                        fontWeight: '500',
                                        transition: 'all 0.2s',
                                        textAlign: 'left'
                                    }}
                                >
                                    💼 Sala de Trabalho
                                    <div style={{ fontSize: '0.85rem', color: '#6c757d', marginTop: '4px' }}>
                                        Discussões sobre projetos e trabalhos
                                    </div>
                                </button>
                            </div>
                        </div>
                        
                        <button
                            type="submit"
                            disabled={!username.trim() || !selectedRoom}
                            style={{
                                width: '100%',
                                padding: '12px',
                                background: (!username.trim() || !selectedRoom) ? '#6c757d' : '#0d6efd',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '1rem',
                                fontWeight: '500',
                                cursor: (!username.trim() || !selectedRoom) ? 'not-allowed' : 'pointer',
                                opacity: (!username.trim() || !selectedRoom) ? 0.6 : 1
                            }}
                        >
                            Entrar no Chat
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return <ChatComponent username={username} initialRoom={selectedRoom!} />;
}
