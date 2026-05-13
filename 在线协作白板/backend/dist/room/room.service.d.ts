export interface Room {
    id: string;
    name: string;
    createdAt: Date;
    userIds: string[];
    creatorId: string;
    password: string;
    elements: any[];
}
export declare class RoomService {
    private rooms;
    private userRoomMap;
    private generatePassword;
    createRoom(creatorId: string, name?: string, roomId?: string): Room;
    updateRoomElements(roomId: string, elements: any[]): void;
    joinRoom(roomId: string, userId: string): Room | null;
    joinRoomByPassword(password: string, userId: string): Room | null;
    getRoomByPassword(password: string): Room | undefined;
    leaveRoom(userId: string): void;
    getRoom(roomId: string): Room | undefined;
    getUserRoom(userId: string): Room | undefined;
    getRoomUsers(roomId: string): string[];
}
