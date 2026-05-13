import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthService, User } from '../auth/auth.service';
import { RoomService } from '../room/room.service';
import { CollaborationService, UserPresence } from './collaboration.service';

interface ClientData {
  userId: string;
  roomId: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  path: '/socket.io',
})
export class CollaborationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private clients = new Map<string, ClientData>();

  constructor(
    private readonly authService: AuthService,
    private readonly roomService: RoomService,
    private readonly collaborationService: CollaborationService,
  ) {}

  async handleConnection(socket: Socket) {
    console.log(`🔌 Client connected: ${socket.id}`);
  }

  handleDisconnect(socket: Socket) {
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

  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { userId: string; roomId?: string },
  ) {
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
    } else {
      this.roomService.joinRoom(targetRoomId!, userId);
      password = roomObj.password;
      console.log(`🏠 加入现有房间 - roomId: ${targetRoomId}, password: '${password}'`);
    }

    socket.join(targetRoomId!);
    this.clients.set(socket.id, { userId, roomId: targetRoomId! });

    
    this.collaborationService.updateUserPresence(targetRoomId!, user);

    const currentRoom = this.roomService.getRoom(targetRoomId!);
    socket.emit('room-joined', {
      roomId: targetRoomId,
      userId,
      password,
      users: this.collaborationService.getRoomPresence(targetRoomId!),
      elements: currentRoom?.elements || [],
    });

    this.server.to(targetRoomId!).emit('user-joined', {
      user: {
        userId: user.id,
        userName: user.name,
        userColor: user.color,
      },
    });

    this.broadcastPresence(targetRoomId!);
  }

  @SubscribeMessage('join-room-by-password')
  async handleJoinRoomByPassword(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { userId: string; password: string },
  ) {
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

  @SubscribeMessage('update-cursor')
  handleUpdateCursor(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { x: number; y: number },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

    const user = this.authService.getUserById(clientData.userId);
    if (!user) return;

    this.collaborationService.updateUserPresence(
      clientData.roomId,
      user,
      { x: data.x, y: data.y },
    );

    this.server.to(clientData.roomId).emit('cursor-updated', {
      userId: clientData.userId,
      x: data.x,
      y: data.y,
    });
  }

  @SubscribeMessage('update-selection')
  handleUpdateSelection(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { elementIds: string[] },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

    const user = this.authService.getUserById(clientData.userId);
    if (!user) return;

    this.collaborationService.updateUserPresence(
      clientData.roomId,
      user,
      undefined,
      data.elementIds,
    );

    this.server.to(clientData.roomId).emit('selection-updated', {
      userId: clientData.userId,
      elementIds: data.elementIds,
    });
  }

  @SubscribeMessage('sync-doc')
  handleSyncDoc(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { docState: Uint8Array },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

    socket.broadcast.to(clientData.roomId).emit('doc-synced', {
      userId: clientData.userId,
      docState: data.docState,
    });
  }

  @SubscribeMessage('update-element')
  handleUpdateElement(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { elementId: string; updates: any },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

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

  @SubscribeMessage('add-element')
  handleAddElement(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { element: any },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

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

  @SubscribeMessage('delete-element')
  handleDeleteElement(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { elementId: string },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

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

  @SubscribeMessage('sync-elements')
  handleSyncElements(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { elements: any[] },
  ) {
    const clientData = this.clients.get(socket.id);
    if (!clientData) return;

    console.log(`🔄 [Sync] User ${clientData.userId} synced elements:`, data.elements?.length || 0);
    this.roomService.updateRoomElements(clientData.roomId, data.elements || []);
  }

  private broadcastPresence(roomId: string) {
    const presence = this.collaborationService.getRoomPresence(roomId);
    this.server.to(roomId).emit('presence-update', {
      users: presence,
    });
  }
}
