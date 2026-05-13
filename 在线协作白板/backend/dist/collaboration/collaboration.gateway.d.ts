import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { RoomService } from '../room/room.service';
import { CollaborationService } from './collaboration.service';
export declare class CollaborationGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly authService;
    private readonly roomService;
    private readonly collaborationService;
    server: Server;
    private clients;
    constructor(authService: AuthService, roomService: RoomService, collaborationService: CollaborationService);
    handleConnection(socket: Socket): Promise<void>;
    handleDisconnect(socket: Socket): void;
    handleJoinRoom(socket: Socket, data: {
        userId: string;
        roomId?: string;
    }): Promise<void>;
    handleJoinRoomByPassword(socket: Socket, data: {
        userId: string;
        password: string;
    }): Promise<void>;
    handleUpdateCursor(socket: Socket, data: {
        x: number;
        y: number;
    }): void;
    handleUpdateSelection(socket: Socket, data: {
        elementIds: string[];
    }): void;
    handleSyncDoc(socket: Socket, data: {
        docState: Uint8Array;
    }): void;
    handleUpdateElement(socket: Socket, data: {
        elementId: string;
        updates: any;
    }): void;
    handleAddElement(socket: Socket, data: {
        element: any;
    }): void;
    handleDeleteElement(socket: Socket, data: {
        elementId: string;
    }): void;
    handleSyncElements(socket: Socket, data: {
        elements: any[];
    }): void;
    private broadcastPresence;
}
