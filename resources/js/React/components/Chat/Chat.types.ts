import { Room } from '../../hooks/useWebsocket/useWebsocket.types';

export interface ChatProps {
    username: string;
    initialRoom?: Room;
}
