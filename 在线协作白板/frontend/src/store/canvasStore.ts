import { create } from 'zustand';
import { CanvasElement, ToolType, Viewport, HistoryAction, Point, ElementType } from '@/types';
import { createElement, serializeCanvas, deserializeCanvas } from '@/utils';
interface CanvasStore {
 elements: CanvasElement[];
 selectedElementIds: string[];
 activeTool: ToolType;
 viewport: Viewport;
 history: HistoryAction[];
 historyIndex: number;
 toolColor: string;
  toolStrokeWidth: number;
  toolFontSize: number;
  eraserSize: number;
 setElements: (elements: CanvasElement[]) => void;
 addElement: (element: CanvasElement) => void;
 updateElement: (id: string, updates: Partial<CanvasElement>) => void;
 deleteElement: (id: string) => void;
 selectElement: (id: string, multi?: boolean) => void;
 clearSelection: () => void;
 setActiveTool: (tool: ToolType) => void;
 setViewport: (viewport: Viewport) => void;
 panViewport: (delta: Point) => void;
 zoomViewport: (factor: number, center?: Point) => void;
 undo: () => void;
 redo: () => void;
 pushHistory: (action: Omit<HistoryAction, 'elementId'> & {
 elementId: string;
 }) => void;
 saveToLocalStorage: (roomId?: string) => void;
  loadFromLocalStorage: (roomId?: string) => void;
  setToolColor: (color: string) => void;
  setToolStrokeWidth: (width: number) => void;
  setToolFontSize: (size: number) => void;
  setEraserSize: (size: number) => void;
  createElementAtPoint: (type: ElementType, point: Point) => void;
  clearCanvas: () => void;
}

const getStorageKey = (roomId?: string): string => {
  if (roomId) {
    return `whiteboard-canvas-data-${roomId}`;
  }
  return 'whiteboard-canvas-data';
};
const createCanvasStore = create<CanvasStore>((set, get) => ({
 elements: [],
 selectedElementIds: [],
 activeTool: 'select',
 viewport: { offset: { x: 0, y: 0 }, scale: 1 },
 history: [],
 historyIndex: -1,
 toolColor: '#1a1a1a',
  toolStrokeWidth: 2,
  toolFontSize: 14,
  eraserSize: 20,
 setElements: (elements) => set({ elements }),
 addElement: (element) => {
 const { pushHistory, elements } = get();
 pushHistory({
 type: 'add',
 elementId: element.id,
 newState: element,
 });
 set({ elements: [...elements, element] });
 },
 updateElement: (id, updates) => {
 const { pushHistory, elements } = get();
 const existingElement = elements.find((el) => el.id === id);
 if (!existingElement)
 return;
 const updatedElement = { ...existingElement, ...updates };
 pushHistory({
 type: 'update',
 elementId: id,
 prevState: existingElement,
 newState: updatedElement,
 });
 set({
 elements: elements.map((el) => (el.id === id ? updatedElement : el)),
 });
 },
 deleteElement: (id) => {
 const { pushHistory, elements, selectedElementIds } = get();
 const element = elements.find((el) => el.id === id);
 if (!element)
 return;
 pushHistory({
 type: 'delete',
 elementId: id,
 prevState: element,
 });
 set({
 elements: elements.filter((el) => el.id !== id),
 selectedElementIds: selectedElementIds.filter((sid) => sid !== id),
 });
 },
 selectElement: (id, multi = false) => {
 const { selectedElementIds } = get();
 if (multi) {
 if (selectedElementIds.includes(id)) {
 set({
 selectedElementIds: selectedElementIds.filter((sid) => sid !== id),
 });
 }
 else {
 set({ selectedElementIds: [...selectedElementIds, id] });
 }
 }
 else {
 set({ selectedElementIds: [id] });
 }
 },
 clearSelection: () => set({ selectedElementIds: [] }),
 setActiveTool: (tool) => set({ activeTool: tool }),
 setViewport: (viewport) => set({ viewport }),
 panViewport: (delta) => {
 const { viewport } = get();
 set({
 viewport: {
 ...viewport,
 offset: {
 x: viewport.offset.x + delta.x,
 y: viewport.offset.y + delta.y,
 },
 },
 });
 },
 zoomViewport: (factor, center) => {
 const { viewport } = get();
 const newScale = Math.max(0.1, Math.min(10, viewport.scale * factor));
 if (center && viewport.scale !== newScale) {
 const ratio = newScale / viewport.scale;
 set({
 viewport: {
 offset: {
 x: center.x - (center.x - viewport.offset.x) * ratio,
 y: center.y - (center.y - viewport.offset.y) * ratio,
 },
 scale: newScale,
 },
 });
 }
 else {
 set({ viewport: { ...viewport, scale: newScale } });
 }
 },
 undo: () => {
 const { history, historyIndex, elements } = get();
 if (historyIndex < 0)
 return;
 const action = history[historyIndex];
 let newElements = [...elements];
 switch (action.type) {
 case 'add':
 newElements = newElements.filter((el) => el.id !== action.elementId);
 break;
 case 'update':
 if (action.prevState) {
 newElements = newElements.map((el) => (el.id === action.elementId ? action.prevState! : el));
 }
 break;
 case 'delete':
 if (action.prevState) {
 newElements = [...newElements, action.prevState];
 }
 break;
 }
 set({
 elements: newElements,
 historyIndex: historyIndex - 1,
 });
 },
 redo: () => {
 const { history, historyIndex, elements } = get();
 if (historyIndex >= history.length - 1)
 return;
 const newIndex = historyIndex + 1;
 const action = history[newIndex];
 let newElements = [...elements];
 switch (action.type) {
 case 'add':
 if (action.newState) {
 newElements = [...newElements, action.newState];
 }
 break;
 case 'update':
 if (action.newState) {
 newElements = newElements.map((el) => (el.id === action.elementId ? action.newState! : el));
 }
 break;
 case 'delete':
 newElements = newElements.filter((el) => el.id !== action.elementId);
 break;
 }
 set({
 elements: newElements,
 historyIndex: newIndex,
 });
 },
 pushHistory: (action) => {
 const { history, historyIndex } = get();
 const newHistory = history.slice(0, historyIndex + 1);
 newHistory.push(action);
 if (newHistory.length > 50) {
 newHistory.shift();
 }
 set({
 history: newHistory,
 historyIndex: newHistory.length - 1,
 });
 },
 saveToLocalStorage: (roomId?: string) => {
 const { elements } = get();
 try {
 const key = getStorageKey(roomId);
 localStorage.setItem(key, serializeCanvas(elements));
 }
 catch (e) {
 console.error('Failed to save to localStorage:', e);
 }
 },
 loadFromLocalStorage: (roomId?: string) => {
 try {
 const key = getStorageKey(roomId);
 const data = localStorage.getItem(key);
 if (data) {
 const elements = deserializeCanvas(data);
 set({ elements });
 } else {
 set({ elements: [] });
 }
 }
 catch (e) {
 console.error('Failed to load from localStorage:', e);
 }
 },
 setToolColor: (color) => set({ toolColor: color }),
  setToolStrokeWidth: (width) => set({ toolStrokeWidth: width }),
  setToolFontSize: (size) => set({ toolFontSize: size }),
  setEraserSize: (size) => set({ eraserSize: size }),
 createElementAtPoint: (type, point) => {
    const { toolColor, toolStrokeWidth, toolFontSize, addElement } = get();
    const element = createElement(type, point, {
      strokeColor: toolColor,
      strokeWidth: toolStrokeWidth,
      fontSize: toolFontSize,
    });
    addElement(element);
  },
  clearCanvas: () => {
    set({ 
      elements: [], 
      selectedElementIds: [],
      history: [],
      historyIndex: -1 
    });
    localStorage.removeItem(STORAGE_KEY);
  },
}));
export const useCanvasStore = createCanvasStore;
