import { RoomService, Room } from './room.service';
export declare class RoomController {
    private readonly roomService;
    constructor(roomService: RoomService);
    createRoom(userId: string, name?: string): {
        room: Room;
    };
    joinRoom(roomId: string, userId: string): {
        room?: Room;
    };
    getRoom(id: string): {
        room?: Room;
    };
    getRoomUsers(id: string): {
        userIds: string[];
    };
}
