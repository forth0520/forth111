import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Toolbar } from '@/components/Toolbar/Toolbar';
import { PropertyPanel } from '@/components/PropertyPanel/PropertyPanel';
import { Canvas } from '@/components/Canvas/Canvas';
import { useCanvasStore } from '@/store/canvasStore';
import { useCollaborationStore } from '@/store/collaborationStore';

export const Whiteboard = () => {
  const { loadFromLocalStorage, saveToLocalStorage, elements } = useCanvasStore();
  const { initCollaboration, syncElements, isConnected } = useCollaborationStore();
  const [searchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const roomId = searchParams.get('roomId');
    loadFromLocalStorage(roomId || undefined);
  }, [loadFromLocalStorage, searchParams]);

  useEffect(() => {
    const roomId = searchParams.get('roomId');
    if (roomId) {
      initCollaboration().then(() => {
        setIsInitialized(true);
      });
    }
  }, [initCollaboration]);

  useEffect(() => {
    const roomId = searchParams.get('roomId');
    if (isInitialized && isConnected) {
      const timer = setInterval(() => {
        if (elements.length > 0) {
          saveToLocalStorage(roomId || undefined);
          syncElements(elements);
        }
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [saveToLocalStorage, elements, searchParams, syncElements, isInitialized, isConnected]);

  useEffect(() => {
    if (isInitialized && isConnected && elements.length > 0) {
      syncElements(elements);
    }
  }, [elements, searchParams, syncElements, isInitialized, isConnected]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        useCanvasStore.getState().undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        useCanvasStore.getState().redo();
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selectedIds = useCanvasStore.getState().selectedElementIds;
        if (selectedIds.length > 0) {
          e.preventDefault();
          const deleteElement = useCanvasStore.getState().deleteElement;
          selectedIds.forEach(deleteElement);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isInitialized) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="text-4xl mb-4">⏳</div>
          <div className="text-xl text-gray-600">正在连接房间...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <Toolbar />
      <div className="flex-1 flex overflow-hidden">
        <Canvas />
        <PropertyPanel />
      </div>
    </div>
  );
};
