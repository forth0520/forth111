"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
let RoomService = class RoomService {
    constructor() {
        this.rooms = new Map();
        this.userRoomMap = new Map();
    }
    generatePassword() {
        return Math.floor(1000 + Math.random() * 9000).toString();
    }
    createRoom(creatorId, name, roomId) {
        this.leaveRoom(creatorId);
        const id = roomId || (0, uuid_1.v4)();
        const password = this.generatePassword();
        const room = {
            id,
            name: name || `Room ${id.substring(0, 8)}`,
            createdAt: new Date(),
            userIds: [creatorId],
            creatorId,
            password,
            elements: [],
        };
        this.rooms.set(id, room);
        this.userRoomMap.set(creatorId, id);
        console.log(`Created new room:`, { id, password, totalRooms: this.rooms.size });
        return room;
    }
    updateRoomElements(roomId, elements) {
        const room = this.rooms.get(roomId);
        if (room) {
            room.elements = elements || [];
            console.log(`💾 [RoomService] Updated room ${roomId} elements: ${room.elements.length} items`);
        }
    }
    joinRoom(roomId, userId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return null;
        if (!room.userIds.includes(userId)) {
            room.userIds.push(userId);
        }
        this.userRoomMap.set(userId, roomId);
        return room;
    }
    joinRoomByPassword(password, userId) {
        for (const room of this.rooms.values()) {
            if (room.password === password) {
                return this.joinRoom(room.id, userId);
            }
        }
        return null;
    }
    getRoomByPassword(password) {
        console.log(`🔍 [RoomService] 查找房间 - 输入密码: '${password}', 类型: ${typeof password}`);
        const allRooms = Array.from(this.rooms.values());
        console.log(`🔍 [RoomService] 当前所有房间:`, allRooms.map(r => ({ id: r.id, password: r.password, passwordType: typeof r.password })));
        const room = allRooms.find(room => {
            const match = room.password === password;
            console.log(`🔍 [RoomService] 比较: 房间密码='${room.password}', 输入密码='${password}', 匹配=${match}`);
            return match;
        });
        console.log(`🔍 [RoomService] 查找结果:`, room ? `找到房间 ${room.id}` : '未找到房间');
        return room;
    }
    leaveRoom(userId) {
        const roomId = this.userRoomMap.get(userId);
        if (roomId) {
            const room = this.rooms.get(roomId);
            if (room) {
                room.userIds = room.userIds.filter(id => id !== userId);
            }
            this.userRoomMap.delete(userId);
        }
    }
    getRoom(roomId) {
        return this.rooms.get(roomId);
    }
    getUserRoom(userId) {
        const roomId = this.userRoomMap.get(userId);
        return roomId ? this.rooms.get(roomId) : undefined;
    }
    getRoomUsers(roomId) {
        const room = this.rooms.get(roomId);
        return room ? [...room.userIds] : [];
    }
};
exports.RoomService = RoomService;
exports.RoomService = RoomService = __decorate([
    (0, common_1.Injectable)()
], RoomService);
//# sourceMappingURL=room.service.js.map