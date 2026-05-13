export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Transform {
  position: Point;
  rotation: number;
  scale: number;
}

export type ElementType = 'rectangle' | 'circle' | 'triangle' | 'line' | 'arrow' | 'text' | 'sticky' | 'path';

export interface CanvasElement {
  id: string;
  type: ElementType;
  transform: Transform;
  style: ElementStyle;
  properties: Record<string, unknown>;
}

export interface ElementStyle {
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
}

export interface StickyElement extends CanvasElement {
  type: 'sticky';
  properties: {
    content: string;
  };
}

export interface TextElement extends CanvasElement {
  type: 'text';
  properties: {
    content: string;
  };
}

export interface PathElement extends CanvasElement {
  type: 'path';
  properties: {
    points: Point[];
  };
}

export interface LineElement extends CanvasElement {
  type: 'line' | 'arrow';
  properties: {
    start: Point;
    end: Point;
  };
}

export type ToolType = 'select' | 'rectangle' | 'circle' | 'triangle' | 'line' | 'arrow' | 'text' | 'sticky' | 'path' | 'eraser';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'w' | 'e' | 'sw' | 's' | 'se';

export interface Viewport {
  offset: Point;
  scale: number;
}

export interface HistoryAction {
  type: 'add' | 'update' | 'delete';
  elementId: string;
  prevState?: CanvasElement;
  newState?: CanvasElement;
}

export interface CanvasState {
  elements: CanvasElement[];
  selectedElementIds: string[];
  activeTool: ToolType;
  viewport: Viewport;
  history: HistoryAction[];
  historyIndex: number;
}

export interface ToolState {
  color: string;
  strokeWidth: number;
  fontSize: number;
}

export interface User {
  id: string;
  name: string;
  color: string;
  avatar?: string;
}

export interface RemoteUser {
  userId: string;
  userName: string;
  userColor: string;
  cursor?: { x: number; y: number };
  selection?: string[];
}

export interface CollaborationState {
  isConnected: boolean;
  roomId: string | null;
  currentUser: User | null;
  remoteUsers: RemoteUser[];
  password: string;
}
