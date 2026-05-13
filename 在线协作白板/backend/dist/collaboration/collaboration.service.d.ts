import { User } from '../auth/auth.service';
export interface UserPresence {
    userId: string;
    userName: string;
    userColor: string;
    cursor?: {
        x: number;
        y: number;
    };
    selection?: string[];
}
export declare class CollaborationService {
    private userPresence;
    updateUserPresence(roomId: string, user: User, cursor?: {
        x: number;
        y: number;
    }, selection?: string[]): void;
    removeUserPresence(roomId: string, userId: string): void;
    getRoomPresence(roomId: string): UserPresence[];
}
