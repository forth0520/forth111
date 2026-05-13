import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../auth/auth.service';

export interface Room {
  id: string;
  name: string;
  createdAt: Date;
  userIds: string[];
  creatorId: string;
  password: string;
  elements: any[];
}

@Injectable()
export class RoomService {
  private rooms = new Map<string, Room>();
  private userRoomMap = new Map<string, string>();

  private generatePassword(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  createRoom(creatorId: string, name?: string, roomId?: string): Room {
    this.leaveRoom(creatorId);
    
    const id = roomId || uuidv4();
    const password = this.generatePassword();
    const room: Room = {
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

  updateRoomElements(roomId: string, elements: any[]): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.elements = elements || [];
      console.log(`💾 [RoomService] Updated room ${roomId} elements: ${room.elements.length} items`);
    }
  }

  joinRoom(roomId: string, userId: string): Room | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    if (!room.userIds.includes(userId)) {
      room.userIds.push(userId);
    }
    this.userRoomMap.set(userId, roomId);
    return room;
  }

  joinRoomByPassword(password: string, userId: string): Room | null {
    for (const room of this.rooms.values()) {
      if (room.password === password) {
        return this.joinRoom(room.id, userId);
      }
    }
    return null;
  }

  getRoomByPassword(password: string): Room | undefined {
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

  leaveRoom(userId: string): void {
    const roomId = this.userRoomMap.get(userId);
    if (roomId) {
      const room = this.rooms.get(roomId);
      if (room) {
        room.userIds = room.userIds.filter(id => id !== userId);
      }
      this.userRoomMap.delete(userId);
    }
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getUserRoom(userId: string): Room | undefined {
    const roomId = this.userRoomMap.get(userId);
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  getRoomUsers(roomId: string): string[] {
    const room = this.rooms.get(roomId);
    return room ? [...room.userIds] : [];
  }
}
