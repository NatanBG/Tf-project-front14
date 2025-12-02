export type MessageType = 'message' | 'system' | 'reaction' | 'join';
export type Room = 'sala_aula' | 'sala_trabalho';

export interface BaseMessage {
    type: MessageType;
    timestamp: string;
    room?: Room;
}

export interface TextMessage extends BaseMessage {
    type: 'message';
    user: string;
    message: string;
}

export interface SystemMessage extends BaseMessage {
    type: 'system';
    message: string;
}

export interface ReactionMessage extends BaseMessage {
    type: 'reaction';
    user: string;
    reaction: 'approved' | 'rejected';
}

export interface JoinMessage extends BaseMessage {
    type: 'join';
    user: string;
    room: Room;
}

export type ChatMessage = TextMessage | SystemMessage | ReactionMessage | JoinMessage;

export interface UseWebsocketReturn {
    messages: ChatMessage[];
    isConnected: boolean;
    currentRoom: Room | null;
    sendMessage: (message: string) => void;
    sendReaction: (reaction: 'approved' | 'rejected') => void;
    joinRoom: (room: Room) => void;
}
