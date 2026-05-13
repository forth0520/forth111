import { useEffect, useRef, useCallback, useState } from 'react';
import { useCanvasStore } from '@/store/canvasStore';
import { useCollaborationStore } from '@/store/collaborationStore';
import { CanvasEngine } from '@/canvas/engine/CanvasEngine';
import { isPointInElement, isPointNearPath, getElementBounds } from '@/utils';
import { ElementType, Point, ResizeHandle, RemoteUser } from '@/types';

export const Canvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CanvasEngine | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<Point>({ x: 0, y: 0 });
  const drawPreviewRef = useRef<{ points?: Point[]; start?: Point; end?: Point }>({});
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editPosition, setEditPosition] = useState<Point>({ x: 0, y: 0 });
  const [eraserPreviewPosition, setEraserPreviewPosition] = useState<Point | null>(null);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);
  const longPressElementRef = useRef<string | null>(null);
  const [remoteUsers, setRemoteUsers] = useState<RemoteUser[]>([]);

  const {
    elements,
    selectedElementIds,
    activeTool,
    viewport,
    panViewport,
    zoomViewport,
    selectElement,
    clearSelection,
    addElement,
    updateElement,
    deleteElement,
    toolColor,
    toolStrokeWidth,
    eraserSize,
  } = useCanvasStore();

  const {
    updateCursor,
    updateSelection,
    broadcastAddElement,
    broadcastUpdateElement,
    broadcastDeleteElement,
  } = useCollaborationStore();

  const LONG_PRESS_DURATION = 300;
  const HANDLE_SIZE = 10;

  const getElementHandles = (elementId: string): { handle: ResizeHandle; x: number; y: number }[] => {
    const element = elements.find(el => el.id === elementId);
    if (!element) return [];

    const bounds = getElementBounds(element);
    const screenBounds = {
      x: bounds.x * viewport.scale + viewport.offset.x,
      y: bounds.y * viewport.scale + viewport.offset.y,
      width: bounds.width * viewport.scale,
      height: bounds.height * viewport.scale,
    };

    return [
      { handle: 'nw', x: screenBounds.x, y: screenBounds.y },
      { handle: 'ne', x: screenBounds.x + screenBounds.width, y: screenBounds.y },
      { handle: 'sw', x: screenBounds.x, y: screenBounds.y + screenBounds.height },
      { handle: 'se', x: screenBounds.x + screenBounds.width, y: screenBounds.y + screenBounds.height },
    ];
  };

  const getHandleAtPoint = (point: Point): ResizeHandle | null => {
    if (selectedElementIds.length !== 1) return null;

    const handles = getElementHandles(selectedElementIds[0]);
    for (const h of handles) {
      const dist = Math.sqrt(Math.pow(point.x - h.x, 2) + Math.pow(point.y - h.y, 2));
      if (dist <= HANDLE_SIZE) {
        return h.handle;
      }
    }
    return null;
  };

  const initEngine = useCallback(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    
    engineRef.current = new CanvasEngine(ctx);
    engineRef.current.setViewport(viewport);
  }, [viewport]);

  useEffect(() => {
    initEngine();
  }, [initEngine]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setViewport(viewport);
    }
  }, [viewport]);

  useEffect(() => {
    const unsubscribe = useCollaborationStore.subscribe(
      (state: { remoteUsers: RemoteUser[] }) => {
        setRemoteUsers(state.remoteUsers);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !engineRef.current) return;

    const render = () => {
      const { width, height } = canvas;
      engineRef.current!.clear(width, height);
      engineRef.current!.render(elements, selectedElementIds);
      
      if (drawPreviewRef.current.points) {
        engineRef.current!.drawPreviewPath(drawPreviewRef.current.points);
      } else if (drawPreviewRef.current.start && drawPreviewRef.current.end) {
        engineRef.current!.drawPreviewLine(drawPreviewRef.current.start, drawPreviewRef.current.end);
      }

      // 绘制远程用户
      remoteUsers.forEach(user => {
        engineRef.current!.drawRemoteUser(
          user.userId,
          user.userName,
          user.userColor,
          user.cursor,
          user.selection
        );
      });
    };

    render();
    const animationId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationId);
  }, [elements, selectedElementIds, viewport, remoteUsers]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    
    const resizeCanvas = () => {
      if (!container || !canvas) return;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engineRef.current) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    const screenX = e.clientX - (rect?.left || 0);
    const screenY = e.clientY - (rect?.top || 0);
    const canvasPos = engineRef.current.screenToCanvas(screenX, screenY);

    if (activeTool === 'select') {
      // 检查是否点击了控制点
      const handle = getHandleAtPoint({ x: screenX, y: screenY });
      if (handle) {
        setActiveHandle(handle);
        isDraggingRef.current = true;
        dragStartRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      const clickedElement = [...elements].reverse().find((el) =>
        isPointInElement(canvasPos, el)
      );

      if (clickedElement) {
        if (!selectedElementIds.includes(clickedElement.id)) {
          selectElement(clickedElement.id, e.shiftKey);
          // 更新选择状态到服务器
          updateSelection([clickedElement.id]);
        }
        // 开始长按计时器
        isLongPressRef.current = false;
        longPressElementRef.current = clickedElement.id;
        longPressTimerRef.current = setTimeout(() => {
          isLongPressRef.current = true;
          isDraggingRef.current = true;
          dragStartRef.current = { x: e.clientX, y: e.clientY };
        }, LONG_PRESS_DURATION);
      } else {
        clearSelection();
        updateSelection([]);
      }
    } else if (activeTool === 'eraser') {
      // 擦除元素
      const elementsToDelete: string[] = [];
      elements.forEach((element) => {
        if (element.type === 'path') {
          const props = element.properties as { points: Point[] };
          if (isPointNearPath(canvasPos, props.points, eraserSize)) {
            elementsToDelete.push(element.id);
          }
        } else if (element.type === 'line' || element.type === 'arrow') {
          const props = element.properties as { start: Point; end: Point };
          if (isPointNearPath(canvasPos, [props.start, props.end], eraserSize)) {
            elementsToDelete.push(element.id);
          }
        } else if (isPointInElement(canvasPos, element)) {
          elementsToDelete.push(element.id);
        }
      });
      elementsToDelete.forEach(id => {
        deleteElement(id);
        broadcastDeleteElement(id);
      });
      setEraserPreviewPosition(canvasPos);
    } else if (activeTool === 'path') {
      engineRef.current.startDrawing((points) => {
        const newElement = {
          id: Math.random().toString(36).substring(2, 11),
          type: 'path' as ElementType,
          transform: { position: points[0], rotation: 0, scale: 1 },
          style: {
            fillColor: 'transparent',
            strokeColor: toolColor,
            strokeWidth: toolStrokeWidth,
          },
          properties: { points },
        };
        addElement(newElement);
        broadcastAddElement(newElement);
      });
      engineRef.current.addDrawingPoint(canvasPos);
      drawPreviewRef.current = { points: [canvasPos] };
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      engineRef.current.startLine((start, end) => {
        const newElement = {
          id: Math.random().toString(36).substring(2, 11),
          type: activeTool as ElementType,
          transform: { position: start, rotation: 0, scale: 1 },
          style: {
            fillColor: 'transparent',
            strokeColor: toolColor,
            strokeWidth: toolStrokeWidth,
          },
          properties: { start, end },
        };
        addElement(newElement);
        broadcastAddElement(newElement);
      });
      engineRef.current.setLineStart(canvasPos);
      drawPreviewRef.current = { start: canvasPos, end: canvasPos };
    } else if (activeTool === 'text') {
      const newTextId = Math.random().toString(36).substring(2, 11);
      const newElement = {
        id: newTextId,
        type: 'text' as ElementType,
        transform: { position: canvasPos, rotation: 0, scale: 1 },
        style: {
          fillColor: 'transparent',
          strokeColor: toolColor,
          strokeWidth: 1,
          fontSize: 16,
        },
        properties: { content: '' },
      };
      addElement(newElement);
      broadcastAddElement(newElement);
      setEditingTextId(newTextId);
      setEditPosition({ x: e.clientX, y: e.clientY });
    } else {
      // 直接创建其他元素
      const newId = Math.random().toString(36).substring(2, 11);
      const newElement = {
        id: newId,
        type: activeTool as ElementType,
        transform: { position: canvasPos, rotation: 0, scale: 1 },
        style: {
          fillColor: activeTool === 'sticky' ? '#FFF9C4' : 'transparent',
          strokeColor: toolColor,
          strokeWidth: toolStrokeWidth,
        },
        properties: activeTool === 'sticky' ? { content: '' } : { width: 100, height: 100 },
      };
      addElement(newElement);
      broadcastAddElement(newElement);
    }
    
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engineRef.current) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    const screenX = e.clientX - (rect?.left || 0);
    const screenY = e.clientY - (rect?.top || 0);
    const canvasPos = engineRef.current.screenToCanvas(screenX, screenY);

    // 更新光标位置到服务器
    updateCursor(canvasPos.x, canvasPos.y);

    if (activeTool === 'eraser') {
      setEraserPreviewPosition(canvasPos);
      if (isDraggingRef.current) {
        const elementsToDelete: string[] = [];
        elements.forEach((element) => {
          if (element.type === 'path') {
            const props = element.properties as { points: Point[] };
            if (isPointNearPath(canvasPos, props.points, eraserSize)) {
              elementsToDelete.push(element.id);
            }
          } else if (element.type === 'line' || element.type === 'arrow') {
            const props = element.properties as { start: Point; end: Point };
            if (isPointNearPath(canvasPos, [props.start, props.end], eraserSize)) {
              elementsToDelete.push(element.id);
            }
          } else if (isPointInElement(canvasPos, element)) {
            elementsToDelete.push(element.id);
          }
        });
        elementsToDelete.forEach(deleteElement);
      }
    } else {
      setEraserPreviewPosition(null);
    }

    if (isDraggingRef.current) {
      const deltaX = e.clientX - dragStartRef.current.x;
      const deltaY = e.clientY - dragStartRef.current.y;

      if (activeHandle && selectedElementIds.length === 1) {
        // 调整大小
        const element = elements.find(el => el.id === selectedElementIds[0]);
        if (element) {
          const deltaCanvasX = deltaX / viewport.scale;
          const deltaCanvasY = deltaY / viewport.scale;
          const bounds = getElementBounds(element);
          let newBounds = { ...bounds };

          switch (activeHandle) {
            case 'nw':
              newBounds.x = bounds.x + deltaCanvasX;
              newBounds.y = bounds.y + deltaCanvasY;
              newBounds.width = bounds.width - deltaCanvasX;
              newBounds.height = bounds.height - deltaCanvasY;
              break;
            case 'n':
              newBounds.y = bounds.y + deltaCanvasY;
              newBounds.height = bounds.height - deltaCanvasY;
              break;
            case 'ne':
              newBounds.y = bounds.y + deltaCanvasY;
              newBounds.width = bounds.width + deltaCanvasX;
              newBounds.height = bounds.height - deltaCanvasY;
              break;
            case 'w':
              newBounds.x = bounds.x + deltaCanvasX;
              newBounds.width = bounds.width - deltaCanvasX;
              break;
            case 'e':
              newBounds.width = bounds.width + deltaCanvasX;
              break;
            case 'sw':
              newBounds.x = bounds.x + deltaCanvasX;
              newBounds.width = bounds.width - deltaCanvasX;
              newBounds.height = bounds.height + deltaCanvasY;
              break;
            case 's':
              newBounds.height = bounds.height + deltaCanvasY;
              break;
            case 'se':
              newBounds.width = bounds.width + deltaCanvasX;
              newBounds.height = bounds.height + deltaCanvasY;
              break;
          }

          if (newBounds.width > 10 && newBounds.height > 10) {
            const newPositionX = newBounds.x + newBounds.width / 2;
            const newPositionY = newBounds.y + newBounds.height / 2;
            const updates = {
              transform: { ...element.transform, position: { x: newPositionX, y: newPositionY } },
              properties: { ...element.properties, width: newBounds.width, height: newBounds.height },
            };
            updateElement(selectedElementIds[0], updates);
            broadcastUpdateElement(selectedElementIds[0], updates);
          }
        }
      } else if (activeTool === 'select') {
        // 长按拖拽移动元素
        if (isLongPressRef.current && longPressElementRef.current) {
          const element = elements.find(el => el.id === longPressElementRef.current);
          if (element && element.type !== 'path' && element.type !== 'line' && element.type !== 'arrow') {
            const updates = {
              transform: {
                ...element.transform,
                position: {
                  x: element.transform.position.x + deltaX / viewport.scale,
                  y: element.transform.position.y + deltaY / viewport.scale,
                },
              },
            };
            updateElement(longPressElementRef.current, updates);
            broadcastUpdateElement(longPressElementRef.current, updates);
          }
        } else {
          panViewport({ x: deltaX, y: deltaY });
        }
      } else if (activeTool === 'path') {
        engineRef.current.addDrawingPoint(canvasPos);
        if (drawPreviewRef.current.points) {
          drawPreviewRef.current.points = [...drawPreviewRef.current.points, canvasPos];
        }
      } else if (activeTool === 'line' || activeTool === 'arrow') {
        drawPreviewRef.current.end = canvasPos;
      }
      
      dragStartRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseUp = () => {
    if (engineRef.current) {
      engineRef.current.endDrawing();
    }
    isDraggingRef.current = false;
    isLongPressRef.current = false;
    longPressElementRef.current = null;
    setActiveHandle(null);
    drawPreviewRef.current = {};
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };
  const handleMouseLeave = () => {
    setEraserPreviewPosition(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    zoomViewport(zoomFactor, { x: e.clientX, y: e.clientY });
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engineRef.current) return;
    
    const canvasPos = engineRef.current.screenToCanvas(e.clientX, e.clientY);
    const clickedElement = elements.find((el) => 
      el.type === 'text' && isPointInElement(canvasPos, el)
    );
    
    if (clickedElement) {
      setEditingTextId(clickedElement.id);
      setEditPosition({ x: e.clientX, y: e.clientY });
    }
  };

  const handleTextBlur = (elementId: string, newContent: string) => {
    updateElement(elementId, { properties: { content: newContent } });
    setEditingTextId(null);
  };

  const editingElement = editingTextId 
    ? elements.find(el => el.id === editingTextId) 
    : null;

  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden bg-gray-100 relative">
      <canvas
        ref={canvasRef}
        className={`${activeTool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
      />
      {eraserPreviewPosition && activeTool === 'eraser' && (
        <div
          className="absolute pointer-events-none rounded-full border-2 border-red-400 bg-red-100/30"
          style={{
            left: eraserPreviewPosition.x * viewport.scale + viewport.offset.x - eraserSize * viewport.scale / 2,
            top: eraserPreviewPosition.y * viewport.scale + viewport.offset.y - eraserSize * viewport.scale / 2,
            width: eraserSize * viewport.scale,
            height: eraserSize * viewport.scale,
          }}
        />
      )}
      {editingElement && (
        <textarea
          className="absolute bg-white border-2 border-blue-500 outline-none resize-none p-1"
          style={{
            left: editPosition.x,
            top: editPosition.y,
            fontSize: editingElement.style.fontSize || 14,
            color: editingElement.style.strokeColor,
            fontFamily: editingElement.style.fontFamily || 'Inter, sans-serif',
            fontWeight: editingElement.style.fontWeight || 'normal',
            width: 200,
            height: 60,
          }}
          defaultValue={(editingElement.properties as { content: string }).content}
          autoFocus
          onBlur={(e) => handleTextBlur(editingElement.id, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setEditingTextId(null);
            }
          }}
        />
      )}
    </div>
  );
};
