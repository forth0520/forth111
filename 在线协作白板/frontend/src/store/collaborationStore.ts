import { create } from 'zustand';
import { RemoteUser, CollaborationState, CanvasElement } from '@/types';
import { collaborationService } from '@/services/collaboration';
import { useCanvasStore } from './canvasStore';

interface CollaborationStore extends CollaborationState {
  initCollaboration: () => Promise<void>;
  joinRoom: (roomId?: string) => void;
  leaveRoom: () => void;
  updateCursor: (x: number, y: number) => void;
  updateSelection: (elementIds: string[]) => void;
  broadcastAddElement: (element: CanvasElement) => void;
  broadcastUpdateElement: (elementId: string, updates: Partial<CanvasElement>) => void;
  broadcastDeleteElement: (elementId: string) => void;
  syncElements: (elements: CanvasElement[]) => void;
  setRemoteUsers: (users: RemoteUser[]) => void;
  setIsConnected: (connected: boolean) => void;
}

export const useCollaborationStore = create<CollaborationStore>((set) => ({
  isConnected: false,
  roomId: null,
  currentUser: null,
  remoteUsers: [],
  password: '',

  initCollaboration: async (roomId?: string) => {
    try {
      await collaborationService.init();
      
      collaborationService.on('connected', () => {
        set({ isConnected: true });
      });

      collaborationService.on('disconnected', () => {
        set({ isConnected: false });
      });

      collaborationService.on('room-joined', (data) => {
        console.log('🏠 Room joined:', data);
        set({ 
          roomId: data.roomId, 
          currentUser: collaborationService.getCurrentUser(),
          remoteUsers: data.users || [],
          password: data.password || '',
        });
        
        if (data.elements && data.elements.length > 0) {
          console.log('📦 Loading elements from room:', data.elements.length);
          const canvasStore = useCanvasStore.getState();
          canvasStore.setElements(data.elements);
          canvasStore.saveToLocalStorage(data.roomId);
        } else {
          console.log('📦 No elements in room, loading from localStorage');
          const canvasStore = useCanvasStore.getState();
          canvasStore.loadFromLocalStorage(data.roomId);
        }
      });

      collaborationService.on('user-joined', (data) => {
        set((state) => ({
          remoteUsers: [...state.remoteUsers, data.user]
        }));
      });

      collaborationService.on('user-left', (data) => {
        set((state) => ({
          remoteUsers: state.remoteUsers.filter(u => u.userId !== data.userId)
        }));
      });

      collaborationService.on('cursor-updated', (data) => {
        set((state) => ({
          remoteUsers: state.remoteUsers.map(u => 
            u.userId === data.userId 
              ? { ...u, cursor: { x: data.x, y: data.y } }
              : u
          )
        }));
      });

      collaborationService.on('selection-updated', (data) => {
        set((state) => ({
          remoteUsers: state.remoteUsers.map(u => 
            u.userId === data.userId 
              ? { ...u, selection: data.elementIds }
              : u
          )
        }));
      });

      collaborationService.on('presence-update', (data) => {
        set({ remoteUsers: data.users });
      });

      collaborationService.on('element-added', (data) => {
        const canvasStore = useCanvasStore.getState();
        const existing = canvasStore.elements.find(el => el.id === data.element.id);
        if (!existing) {
          canvasStore.addElement(data.element);
        }
      });

      collaborationService.on('element-updated', (data) => {
        const canvasStore = useCanvasStore.getState();
        canvasStore.updateElement(data.elementId, data.updates);
      });

      collaborationService.on('element-deleted', (data) => {
        const canvasStore = useCanvasStore.getState();
        canvasStore.deleteElement(data.elementId);
      });

      collaborationService.connect(roomId);
    } catch (error) {
      console.error('Failed to initialize collaboration:', error);
    }
  },

  joinRoom: (roomId?: string) => {
    collaborationService.connect(roomId);
  },

  leaveRoom: () => {
    collaborationService.disconnect();
    set({ roomId: null, remoteUsers: [] });
  },

  updateCursor: (x: number, y: number) => {
    collaborationService.updateCursor(x, y);
  },

  updateSelection: (elementIds: string[]) => {
    collaborationService.updateSelection(elementIds);
  },

  broadcastAddElement: (element: CanvasElement) => {
    collaborationService.addElement(element);
  },

  broadcastUpdateElement: (elementId: string, updates: Partial<CanvasElement>) => {
    collaborationService.updateElement(elementId, updates);
  },

  broadcastDeleteElement: (elementId: string) => {
    collaborationService.deleteElement(elementId);
  },

  syncElements: (elements: CanvasElement[]) => {
    collaborationService.syncElements(elements);
  },

  setRemoteUsers: (users: RemoteUser[]) => {
    set({ remoteUsers: users });
  },

  setIsConnected: (connected: boolean) => {
    set({ isConnected: connected });
  },
}));
