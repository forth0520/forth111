"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollaborationGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const auth_service_1 = require("../auth/auth.service");
const room_service_1 = require("../room/room.service");
const collaboration_service_1 = require("./collaboration.service");
let CollaborationGateway = class CollaborationGateway {
    constructor(authService, roomService, collaborationService) {
        this.authService = authService;
        this.roomService = roomService;
        this.collaborationService = collaborationService;
        this.clients = new Map();
    }
    async handleConnection(socket) {
        console.log(`🔌 Client connected: ${socket.id}`);
    }
    handleDisconnect(socket) {
        const clientData = this.clients.get(socket.id);
        if (clientData) {
            console.log(`🔌 Client disconnected: ${socket.id}`);
            this.collaborationService.removeUserPresence(clientData.roomId, clientData.userId);
            this.roomService.leaveRoom(clientData.userId);
            this.server.to(clientData.roomId).emit('user-left', {
                userId: clientData.userId,
            });
            this.broadcastPresence(clientData.roomId);
            this.clients.delete(socket.id);
        }
    }
    async handleJoinRoom(socket, data) {
        const { userId, roomId } = data;
        const user = this.authService.getUserById(userId);
        if (!user) {
            socket.emit('error', { message: 'Invalid user' });
            return;
        }
        let targetRoomId = roomId;
        let roomObj = roomId ? this.roomService.getRoom(roomId) : null;
        let password = '';
        if (!roomObj) {
            if (roomId) {
                socket.emit('error', { message: 'Room not found' });
                return;
            }
            console.log(`🏠 创建新房间...`);
            const newRoom = this.roomService.createRoom(userId);
            targetRoomId = newRoom.id;
            password = newRoom.password;
            console.log(`🏠 新房间创建成功 - roomId: ${targetRoomId}, password: '${password}'`);
        }
        else {
            this.roomService.joinRoom(targetRoomId, userId);
            password = roomObj.password;
            console.log(`🏠 加入现有房间 - roomId: ${targetRoomId}, password: '${password}'`);
        }
        socket.join(targetRoomId);
        this.clients.set(socket.id, { userId, roomId: targetRoomId });
        this.collaborationService.updateUserPresence(targetRoomId, user);
        const currentRoom = this.roomService.getRoom(targetRoomId);
        socket.emit('room-joined', {
            roomId: targetRoomId,
            userId,
            password,
            users: this.collaborationService.getRoomPresence(targetRoomId),
            elements: currentRoom?.elements || [],
        });
        this.server.to(targetRoomId).emit('user-joined', {
            user: {
                userId: user.id,
                userName: user.name,
                userColor: user.color,
            },
        });
        this.broadcastPresence(targetRoomId);
    }
    async handleJoinRoomByPassword(socket, data) {
        console.log(`🔐 收到加入房间请求，数据:`, data);
        const { userId, password } = data;
        console.log(`🔐 解析后 - userId: ${userId}, password: '${password}', 密码类型: ${typeof password}`);
        const user = this.authService.getUserById(userId);
        if (!user) {
            console.log(`❌ 用户无效: ${userId}`);
            socket.emit('error', { message: 'Invalid user' });
            return;
        }
        console.log(`🔍 开始查找房间，密码: '${password}'`);
        const room = this.roomService.getRoomByPassword(password);
        console.log(`🔍 查找结果:`, room);
        if (!room) {
            console.log(`❌ 房间未找到，发送错误: Invalid password`);
            socket.emit('error', { message: 'Invalid password' });
            return;
        }
        this.roomService.joinRoom(room.id, userId);
        socket.join(room.id);
        this.clients.set(socket.id, { userId, roomId: room.id });
        this.collaborationService.updateUserPresence(room.id, user);
        socket.emit('room-joined', {
            roomId: room.id,
            userId,
            password,
            users: this.collaborationService.getRoomPresence(room.id),
            elements: room.elements || [],
        });
        this.server.to(room.id).emit('user-joined', {
            user: {
                userId: user.id,
                userName: user.name,
                userColor: user.color,
            },
        });
        this.broadcastPresence(room.id);
    }
    handleUpdateCursor(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        const user = this.authService.getUserById(clientData.userId);
        if (!user)
            return;
        this.collaborationService.updateUserPresence(clientData.roomId, user, { x: data.x, y: data.y });
        this.server.to(clientData.roomId).emit('cursor-updated', {
            userId: clientData.userId,
            x: data.x,
            y: data.y,
        });
    }
    handleUpdateSelection(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        const user = this.authService.getUserById(clientData.userId);
        if (!user)
            return;
        this.collaborationService.updateUserPresence(clientData.roomId, user, undefined, data.elementIds);
        this.server.to(clientData.roomId).emit('selection-updated', {
            userId: clientData.userId,
            elementIds: data.elementIds,
        });
    }
    handleSyncDoc(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        socket.broadcast.to(clientData.roomId).emit('doc-synced', {
            userId: clientData.userId,
            docState: data.docState,
        });
    }
    handleUpdateElement(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        const room = this.roomService.getRoom(clientData.roomId);
        if (room && data.elementId && data.updates) {
            room.elements = room.elements || [];
            const index = room.elements.findIndex(el => el.id === data.elementId);
            if (index !== -1) {
                room.elements[index] = { ...room.elements[index], ...data.updates };
                console.log(`🔄 [Gateway] Updated element ${data.elementId} in room ${clientData.roomId}`);
            }
        }
        socket.broadcast.to(clientData.roomId).emit('element-updated', {
            userId: clientData.userId,
            elementId: data.elementId,
            updates: data.updates,
        });
    }
    handleAddElement(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        const room = this.roomService.getRoom(clientData.roomId);
        if (room && data.element) {
            room.elements = room.elements || [];
            room.elements.push(data.element);
            console.log(`➕ [Gateway] Added element to room ${clientData.roomId}`);
        }
        socket.broadcast.to(clientData.roomId).emit('element-added', {
            userId: clientData.userId,
            element: data.element,
        });
    }
    handleDeleteElement(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        const room = this.roomService.getRoom(clientData.roomId);
        if (room && data.elementId) {
            room.elements = room.elements || [];
            room.elements = room.elements.filter(el => el.id !== data.elementId);
            console.log(`🗑️ [Gateway] Deleted element ${data.elementId} from room ${clientData.roomId}`);
        }
        socket.broadcast.to(clientData.roomId).emit('element-deleted', {
            userId: clientData.userId,
            elementId: data.elementId,
        });
    }
    handleSyncElements(socket, data) {
        const clientData = this.clients.get(socket.id);
        if (!clientData)
            return;
        console.log(`🔄 [Sync] User ${clientData.userId} synced elements:`, data.elements?.length || 0);
        this.roomService.updateRoomElements(clientData.roomId, data.elements || []);
    }
    broadcastPresence(roomId) {
        const presence = this.collaborationService.getRoomPresence(roomId);
        this.server.to(roomId).emit('presence-update', {
            users: presence,
        });
    }
};
exports.CollaborationGateway = CollaborationGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], CollaborationGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('join-room'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", Promise)
], CollaborationGateway.prototype, "handleJoinRoom", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('join-room-by-password'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", Promise)
], CollaborationGateway.prototype, "handleJoinRoomByPassword", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('update-cursor'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleUpdateCursor", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('update-selection'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleUpdateSelection", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('sync-doc'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleSyncDoc", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('update-element'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleUpdateElement", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('add-element'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleAddElement", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('delete-element'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleDeleteElement", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('sync-elements'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], CollaborationGateway.prototype, "handleSyncElements", null);
exports.CollaborationGateway = CollaborationGateway = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: '*',
        },
        path: '/socket.io',
    }),
    __metadata("design:paramtypes", [auth_service_1.AuthService,
        room_service_1.RoomService,
        collaboration_service_1.CollaborationService])
], CollaborationGateway);
//# sourceMappingURL=collaboration.gateway.js.map