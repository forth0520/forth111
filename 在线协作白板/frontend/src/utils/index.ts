import { Point, CanvasElement, ElementType, Transform, ElementStyle } from '@/types';

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11);
};

export const createDefaultStyle = (): ElementStyle => ({
  fillColor: '#ffffff',
  strokeColor: '#1a1a1a',
  strokeWidth: 2,
  fontSize: 14,
  fontFamily: 'Inter, sans-serif',
  fontWeight: 'normal',
});

export const createDefaultTransform = (position: Point): Transform => ({
  position,
  rotation: 0,
  scale: 1,
});

export const createElement = (
  type: ElementType,
  position: Point,
  style?: Partial<ElementStyle>
): CanvasElement => {
  const defaultStyle = createDefaultStyle();
  const defaultTransform = createDefaultTransform(position);

  const baseElement: CanvasElement = {
    id: generateId(),
    type,
    transform: defaultTransform,
    style: { ...defaultStyle, ...style },
    properties: {},
  };

  switch (type) {
    case 'sticky':
      return {
        ...baseElement,
        transform: {
          ...defaultTransform,
          position,
        },
        properties: { content: '' },
      };
    case 'text':
      return {
        ...baseElement,
        properties: { content: '' },
      };
    case 'path':
      return {
        ...baseElement,
        properties: { points: [position] },
      };
    case 'line':
    case 'arrow':
      return {
        ...baseElement,
        properties: { start: position, end: position },
      };
    case 'rectangle':
    case 'circle':
    case 'triangle':
    default:
      return baseElement;
  }
};

export const distance = (p1: Point, p2: Point): number => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

export const normalizeAngle = (angle: number): number => {
  while (angle < 0) angle += 360;
  while (angle >= 360) angle -= 360;
  return angle;
};

export const radToDeg = (rad: number): number => {
  return rad * (180 / Math.PI);
};

export const degToRad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

export const getElementBounds = (element: CanvasElement): { x: number; y: number; width: number; height: number } => {
  const defaultSize = { width: 100, height: 100 };
  
  if (element.type === 'line' || element.type === 'arrow') {
    const props = element.properties as { start: Point; end: Point };
    const minX = Math.min(props.start.x, props.end.x);
    const minY = Math.min(props.start.y, props.end.y);
    const maxX = Math.max(props.start.x, props.end.x);
    const maxY = Math.max(props.start.y, props.end.y);
    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  if (element.type === 'path') {
    const props = element.properties as { points: Point[] };
    if (props.points.length === 0) return { x: element.transform.position.x, y: element.transform.position.y, ...defaultSize };
    const minX = Math.min(...props.points.map(p => p.x));
    const minY = Math.min(...props.points.map(p => p.y));
    const maxX = Math.max(...props.points.map(p => p.x));
    const maxY = Math.max(...props.points.map(p => p.y));
    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  if (element.type === 'sticky') {
    const width = 200;
    const height = 150;
    return {
      x: element.transform.position.x - width / 2,
      y: element.transform.position.y - height / 2,
      width,
      height,
    };
  }

  if (element.type === 'text') {
    const width = 200;
    const height = 40;
    return {
      x: element.transform.position.x,
      y: element.transform.position.y,
      width,
      height,
    };
  }

  const width = (element.properties as { width?: number }).width || defaultSize.width;
  const height = (element.properties as { height?: number }).height || defaultSize.height;
  
  return {
    x: element.transform.position.x - width / 2,
    y: element.transform.position.y - height / 2,
    width,
    height,
  };
};

export const isPointInElement = (point: Point, element: CanvasElement): boolean => {
  const bounds = getElementBounds(element);
  const padding = 5;
  return (
    point.x >= bounds.x - padding &&
    point.x <= bounds.x + bounds.width + padding &&
    point.y >= bounds.y - padding &&
    point.y <= bounds.y + bounds.height + padding
  );
};

export const serializeCanvas = (elements: CanvasElement[]): string => {
  return JSON.stringify(elements);
};

export const deserializeCanvas = (data: string): CanvasElement[] => {
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
};

export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

export const pointToLineDistance = (p: Point, p1: Point, p2: Point): number => {
  const A = p.x - p1.x;
  const B = p.y - p1.y;
  const C = p2.x - p1.x;
  const D = p2.y - p1.y;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = p1.x;
    yy = p1.y;
  } else if (param > 1) {
    xx = p2.x;
    yy = p2.y;
  } else {
    xx = p1.x + param * C;
    yy = p1.y + param * D;
  }

  const dx = p.x - xx;
  const dy = p.y - yy;

  return Math.sqrt(dx * dx + dy * dy);
};

export const isPointNearPath = (point: Point, pathPoints: Point[], threshold: number): boolean => {
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const dist = pointToLineDistance(point, pathPoints[i], pathPoints[i + 1]);
    if (dist <= threshold) {
      return true;
    }
  }
  return false;
};
