import { io, Socket } from 'socket.io-client';
import { User, CanvasElement } from '@/types';

const SERVER_URL = 'http://localhost:3001';

const STORAGE_KEY_ROOM_ID = 'whiteboard-room-id';
const STORAGE_KEY_PASSWORD = 'whiteboard-room-password';

export class CollaborationService {
  private socket: Socket | null = null;
  private currentRoomId: string | null = null;
  private currentUser: User | null = null;
  private listeners = new Map<string, Set<(data: any) => void>>();
  private storedRoomId: string | null = null;
  private storedPassword: string | null = null;

  async init(): Promise<void> {
    try {
      const response = await fetch(`${SERVER_URL}/auth/guest`, {
        method: 'POST',
      });
      const data = await response.json();
      this.currentUser = data.user;
      this.loadRoomFromStorage();
      return data.user;
    } catch (error) {
      console.error('Failed to create guest user:', error);
      throw error;
    }
  }

  private loadRoomFromStorage(): void {
    this.storedRoomId = localStorage.getItem(STORAGE_KEY_ROOM_ID) || null;
    this.storedPassword = localStorage.getItem(STORAGE_KEY_PASSWORD) || null;
  }

  private saveRoomToStorage(roomId: string, password: string): void {
    localStorage.setItem(STORAGE_KEY_ROOM_ID, roomId);
    localStorage.setItem(STORAGE_KEY_PASSWORD, password);
    this.storedRoomId = roomId;
    this.storedPassword = password;
  }

  private clearRoomFromStorage(): void {
    localStorage.removeItem(STORAGE_KEY_ROOM_ID);
    localStorage.removeItem(STORAGE_KEY_PASSWORD);
    this.storedRoomId = null;
    this.storedPassword = null;
  }

  getStoredRoomId(): string | null {
    return this.storedRoomId;
  }

  getStoredPassword(): string | null {
    return this.storedPassword;
  }

  clearStoredRoom(): void {
    localStorage.removeItem(STORAGE_KEY_ROOM_ID);
    localStorage.removeItem(STORAGE_KEY_PASSWORD);
    this.storedRoomId = null;
    this.storedPassword = null;
  }

  connect(roomId?: string): void {
    if (this.socket && this.socket.connected) {
      return;
    }

    if (this.socket) {
      this.socket.disconnect();
    }

    this.socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('✅ Connected to collaboration server');
      this.emitToListeners('connected', {});
      
      if (this.currentUser) {
        this.socket!.emit('join-room', {
          userId: this.currentUser.id,
          roomId,
        });
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      this.emitToListeners('error', { message: 'Failed to connect to server' });
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from collaboration server');
      this.emitToListeners('disconnected', {});
    });

    this.socket.on('room-joined', (data) => {
      this.currentRoomId = data.roomId;
      if (data.password && data.roomId) {
        this.saveRoomToStorage(data.roomId, data.password);
      }
      this.emitToListeners('room-joined', data);
    });

    this.socket.on('error', (data) => {
      console.error('Collaboration error:', data);
      this.emitToListeners('error', data);
    });

    this.socket.on('user-joined', (data) => {
      this.emitToListeners('user-joined', data);
    });

    this.socket.on('user-left', (data) => {
      this.emitToListeners('user-left', data);
    });

    this.socket.on('cursor-updated', (data) => {
      this.emitToListeners('cursor-updated', data);
    });

    this.socket.on('selection-updated', (data) => {
      this.emitToListeners('selection-updated', data);
    });

    this.socket.on('presence-update', (data) => {
      this.emitToListeners('presence-update', data);
    });

    this.socket.on('element-added', (data) => {
      this.emitToListeners('element-added', data);
    });

    this.socket.on('element-updated', (data) => {
      this.emitToListeners('element-updated', data);
    });

    this.socket.on('element-deleted', (data) => {
      this.emitToListeners('element-deleted', data);
    });
  }

  connectByPassword(password: string): void {
    if (this.socket) {
      this.socket.disconnect();
    }

    this.socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('✅ Connected to collaboration server');
      this.emitToListeners('connected', {});
      
      if (this.currentUser) {
        this.socket!.emit('join-room-by-password', {
          userId: this.currentUser.id,
          password,
        });
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      this.emitToListeners('error', { message: 'Failed to connect to server' });
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from collaboration server');
      this.emitToListeners('disconnected', {});
    });

    this.socket.on('room-joined', (data) => {
      this.currentRoomId = data.roomId;
      if (data.password && data.roomId) {
        this.saveRoomToStorage(data.roomId, data.password);
      }
      this.emitToListeners('room-joined', data);
    });

    this.socket.on('error', (data) => {
      console.error('Collaboration error:', data);
      this.emitToListeners('error', data);
    });

    this.socket.on('user-joined', (data) => {
      this.emitToListeners('user-joined', data);
    });

    this.socket.on('user-left', (data) => {
      this.emitToListeners('user-left', data);
    });

    this.socket.on('cursor-updated', (data) => {
      this.emitToListeners('cursor-updated', data);
    });

    this.socket.on('selection-updated', (data) => {
      this.emitToListeners('selection-updated', data);
    });

    this.socket.on('presence-update', (data) => {
      this.emitToListeners('presence-update', data);
    });

    this.socket.on('element-added', (data) => {
      this.emitToListeners('element-added', data);
    });

    this.socket.on('element-updated', (data) => {
      this.emitToListeners('element-updated', data);
    });

    this.socket.on('element-deleted', (data) => {
      this.emitToListeners('element-deleted', data);
    });

    this.socket.on('error', (data) => {
      console.error('Collaboration error:', data);
      this.emitToListeners('error', data);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  updateCursor(x: number, y: number): void {
    if (this.socket?.connected) {
      this.socket.emit('update-cursor', { x, y });
    }
  }

  updateSelection(elementIds: string[]): void {
    if (this.socket?.connected) {
      this.socket.emit('update-selection', { elementIds });
    }
  }

  addElement(element: CanvasElement): void {
    if (this.socket?.connected) {
      this.socket.emit('add-element', { element });
    }
  }

  updateElement(elementId: string, updates: Partial<CanvasElement>): void {
    if (this.socket?.connected) {
      this.socket.emit('update-element', { elementId, updates });
    }
  }

  deleteElement(elementId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('delete-element', { elementId });
    }
  }

  syncElements(elements: CanvasElement[]): void {
    if (this.socket?.connected) {
      this.socket.emit('sync-elements', { elements });
    }
  }

  on(event: string, callback: (data: any) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => {
      this.listeners.get(event)!.delete(callback);
    };
  }

  private emitToListeners(event: string, data: any): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  getRoomId(): string | null {
    return this.currentRoomId;
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const collaborationService = new CollaborationService();
