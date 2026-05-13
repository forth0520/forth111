import { CanvasElement, Point, Viewport } from '@/types';
import { getElementBounds, degToRad } from '@/utils';

export class CanvasEngine {
  private ctx: CanvasRenderingContext2D;
  private viewport: Viewport;
  private isDrawing = false;
  private currentPath: Point[] = [];
  private currentLineStart: Point | null = null;
  private onPathComplete: ((points: Point[]) => void) | null = null;
  private onLineComplete: ((start: Point, end: Point) => void) | null = null;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.viewport = { offset: { x: 0, y: 0 }, scale: 1 };
  }

  setViewport(viewport: Viewport): void {
    this.viewport = viewport;
  }

  getViewport(): Viewport {
    return this.viewport;
  }

  screenToCanvas(screenX: number, screenY: number): Point {
    return {
      x: (screenX - this.viewport.offset.x) / this.viewport.scale,
      y: (screenY - this.viewport.offset.y) / this.viewport.scale,
    };
  }

  canvasToScreen(canvasX: number, canvasY: number): Point {
    return {
      x: canvasX * this.viewport.scale + this.viewport.offset.x,
      y: canvasY * this.viewport.scale + this.viewport.offset.y,
    };
  }

  clear(width: number, height: number): void {
    this.ctx.fillStyle = '#f5f5f5';
    this.ctx.fillRect(0, 0, width, height);
    this.drawGrid(width, height);
  }

  private drawGrid(width: number, height: number): void {
    const gridSize = 20 * this.viewport.scale;
    this.ctx.strokeStyle = '#e0e0e0';
    this.ctx.lineWidth = 1;

    const offsetX = this.viewport.offset.x % gridSize;
    const offsetY = this.viewport.offset.y % gridSize;

    for (let x = offsetX; x < width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    for (let y = offsetY; y < height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }
  }

  render(elements: CanvasElement[], selectedIds: string[]): void {
    const sortedElements = [...elements].sort((a, b) => {
      const aIndex = selectedIds.includes(a.id) ? 1 : 0;
      const bIndex = selectedIds.includes(b.id) ? 1 : 0;
      return bIndex - aIndex;
    });

    sortedElements.forEach((element) => {
      const isSelected = selectedIds.includes(element.id);
      this.drawElement(element, isSelected);
    });
  }

  private drawElement(element: CanvasElement, isSelected: boolean): void {
    this.ctx.save();

    const { position, rotation, scale } = element.transform;
    
    if (element.type === 'path') {
      const screenPos = this.canvasToScreen(position.x, position.y);
      this.ctx.translate(screenPos.x, screenPos.y);
      this.ctx.rotate(degToRad(rotation));
      this.ctx.scale(this.viewport.scale, this.viewport.scale);
    } else {
      const screenPos = this.canvasToScreen(position.x, position.y);
      this.ctx.translate(screenPos.x, screenPos.y);
      this.ctx.rotate(degToRad(rotation));
      this.ctx.scale(scale * this.viewport.scale, scale * this.viewport.scale);
    }

    this.ctx.fillStyle = element.style.fillColor;
    this.ctx.strokeStyle = element.style.strokeColor;
    this.ctx.lineWidth = element.type === 'path' 
      ? element.style.strokeWidth 
      : element.style.strokeWidth * this.viewport.scale;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    switch (element.type) {
      case 'rectangle':
        this.drawRectangle(element, isSelected);
        break;
      case 'circle':
        this.drawCircle(element, isSelected);
        break;
      case 'triangle':
        this.drawTriangle(element, isSelected);
        break;
      case 'line':
        this.drawLine(element);
        break;
      case 'arrow':
        this.drawArrow(element);
        break;
      case 'text':
        this.drawText(element);
        break;
      case 'sticky':
        this.drawSticky(element);
        break;
      case 'path':
        this.drawPath(element);
        break;
    }

    if (isSelected) {
      this.drawSelectionHandles(element);
    }

    this.ctx.restore();
  }

  private drawRectangle(element: CanvasElement, isSelected: boolean): void {
    const size = 100;
    const halfSize = size / 2;
    
    if (isSelected || element.style.fillColor !== 'transparent') {
      this.ctx.fillRect(-halfSize, -halfSize, size, size);
    }
    this.ctx.strokeRect(-halfSize, -halfSize, size, size);
  }

  private drawCircle(element: CanvasElement, isSelected: boolean): void {
    const radius = 50;
    
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
    if (isSelected || element.style.fillColor !== 'transparent') {
      this.ctx.fill();
    }
    this.ctx.stroke();
  }

  private drawTriangle(element: CanvasElement, isSelected: boolean): void {
    const size = 80;
    
    this.ctx.beginPath();
    this.ctx.moveTo(0, -size / 2);
    this.ctx.lineTo(-size / 2, size / 2);
    this.ctx.lineTo(size / 2, size / 2);
    this.ctx.closePath();
    if (isSelected || element.style.fillColor !== 'transparent') {
      this.ctx.fill();
    }
    this.ctx.stroke();
  }

  private drawLine(element: CanvasElement): void {
    const props = element.properties as { start: Point; end: Point };
    const relEnd = {
      x: (props.end.x - props.start.x) * this.viewport.scale,
      y: (props.end.y - props.start.y) * this.viewport.scale,
    };

    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(relEnd.x, relEnd.y);
    this.ctx.stroke();
  }

  private drawArrow(element: CanvasElement): void {
    const props = element.properties as { start: Point; end: Point };
    const relEnd = {
      x: (props.end.x - props.start.x) * this.viewport.scale,
      y: (props.end.y - props.start.y) * this.viewport.scale,
    };

    const dx = relEnd.x;
    const dy = relEnd.y;
    const angle = Math.atan2(dy, dx);
    const arrowSize = 12 * this.viewport.scale;

    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(relEnd.x, relEnd.y);
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(relEnd.x, relEnd.y);
    this.ctx.lineTo(
      relEnd.x - arrowSize * Math.cos(angle - Math.PI / 6),
      relEnd.y - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.moveTo(relEnd.x, relEnd.y);
    this.ctx.lineTo(
      relEnd.x - arrowSize * Math.cos(angle + Math.PI / 6),
      relEnd.y - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.stroke();
  }

  private drawText(element: CanvasElement): void {
    const props = element.properties as { content: string };
    const fontSize = (element.style.fontSize || 14) * this.viewport.scale;
    
    this.ctx.font = `${element.style.fontWeight || 'normal'} ${fontSize}px ${element.style.fontFamily || 'Inter, sans-serif'}`;
    this.ctx.fillStyle = element.style.strokeColor;
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    
    if (props.content) {
      const lines = props.content.split('\n');
      lines.forEach((line, i) => {
        this.ctx.fillText(line, 0, i * fontSize * 1.2);
      });
    }
  }

  private drawSticky(element: CanvasElement): void {
    const props = element.properties as { content: string };
    const width = 200;
    const height = 150;
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const borderRadius = 8;

    this.ctx.fillStyle = '#fff8dc';
    this.ctx.beginPath();
    this.roundRect(-halfWidth, -halfHeight, width, height, borderRadius);
    this.ctx.fill();

    this.ctx.strokeStyle = '#d4c896';
    this.ctx.lineWidth = 2 * this.viewport.scale;
    this.ctx.stroke();

    const fontSize = 14 * this.viewport.scale;
    this.ctx.font = `normal ${fontSize}px Inter, sans-serif`;
    this.ctx.fillStyle = '#333';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';

    if (props.content) {
      const padding = 12;
      const lines = props.content.split('\n');
      let y = -halfHeight + padding;
      const maxLines = Math.floor((height - padding * 2) / (fontSize * 1.2));
      
      lines.slice(0, maxLines).forEach((line) => {
        this.ctx.fillText(line, -halfWidth + padding, y);
        y += fontSize * 1.2;
      });
    }
  }

  private drawPath(element: CanvasElement): void {
    const props = element.properties as { points: Point[] };

    if (props.points.length < 2) return;

    const posX = element.transform.position.x;
    const posY = element.transform.position.y;

    this.ctx.beginPath();
    this.ctx.moveTo(
      props.points[0].x - posX,
      props.points[0].y - posY
    );

    for (let i = 1; i < props.points.length; i++) {
      const x = props.points[i].x - posX;
      const y = props.points[i].y - posY;
      this.ctx.lineTo(x, y);
    }

    this.ctx.stroke();
  }

  private drawSelectionHandles(element: CanvasElement): void {
    const bounds = getElementBounds(element);
    const handleSize = 6;
    const screenBounds = {
      x: bounds.x * this.viewport.scale + this.viewport.offset.x,
      y: bounds.y * this.viewport.scale + this.viewport.offset.y,
      width: bounds.width * this.viewport.scale,
      height: bounds.height * this.viewport.scale,
    };

    this.ctx.strokeStyle = '#1a73e8';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([4, 4]);
    this.ctx.strokeRect(screenBounds.x, screenBounds.y, screenBounds.width, screenBounds.height);
    this.ctx.setLineDash([]);

    const handles = [
      { x: screenBounds.x, y: screenBounds.y },
      { x: screenBounds.x + screenBounds.width, y: screenBounds.y },
      { x: screenBounds.x, y: screenBounds.y + screenBounds.height },
      { x: screenBounds.x + screenBounds.width, y: screenBounds.y + screenBounds.height },
    ];

    this.ctx.fillStyle = '#fff';
    this.ctx.strokeStyle = '#1a73e8';
    this.ctx.lineWidth = 2;

    handles.forEach((handle) => {
      this.ctx.beginPath();
      this.ctx.arc(handle.x, handle.y, handleSize, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
    });
  }

  private roundRect(x: number, y: number, width: number, height: number, radius: number): void {
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.quadraticCurveTo(x, y, x + radius, y);
    this.ctx.closePath();
  }

  startDrawing(pathCallback: (points: Point[]) => void): void {
    this.isDrawing = true;
    this.currentPath = [];
    this.onPathComplete = pathCallback;
  }

  addDrawingPoint(point: Point): void {
    if (this.isDrawing) {
      this.currentPath.push(point);
    }
  }

  endDrawing(): void {
    if (this.isDrawing && this.currentPath.length > 1 && this.onPathComplete) {
      this.onPathComplete([...this.currentPath]);
    }
    this.isDrawing = false;
    this.currentPath = [];
    this.onPathComplete = null;
  }

  startLine(lineCallback: (start: Point, end: Point) => void): void {
    this.currentLineStart = null;
    this.onLineComplete = lineCallback;
  }

  setLineStart(point: Point): void {
    this.currentLineStart = point;
  }

  setLineEnd(point: Point): void {
    if (this.currentLineStart && this.onLineComplete) {
      this.onLineComplete(this.currentLineStart, point);
    }
    this.currentLineStart = null;
    this.onLineComplete = null;
  }

  drawPreviewLine(start: Point, end: Point): void {
    const screenStart = this.canvasToScreen(start.x, start.y);
    const screenEnd = this.canvasToScreen(end.x, end.y);

    this.ctx.save();
    this.ctx.strokeStyle = '#1a73e8';
    this.ctx.lineWidth = 2 * this.viewport.scale;
    this.ctx.setLineDash([5, 5]);
    
    this.ctx.beginPath();
    this.ctx.moveTo(screenStart.x, screenStart.y);
    this.ctx.lineTo(screenEnd.x, screenEnd.y);
    this.ctx.stroke();
    
    this.ctx.setLineDash([]);
    this.ctx.restore();
  }

  drawPreviewPath(points: Point[]): void {
    if (points.length < 2) return;

    this.ctx.save();
    this.ctx.strokeStyle = '#1a73e8';
    this.ctx.lineWidth = 2 * this.viewport.scale;

    this.ctx.beginPath();
    this.ctx.moveTo(
      points[0].x * this.viewport.scale + this.viewport.offset.x,
      points[0].y * this.viewport.scale + this.viewport.offset.y
    );

    for (let i = 1; i < points.length; i++) {
      const x = points[i].x * this.viewport.scale + this.viewport.offset.x;
      const y = points[i].y * this.viewport.scale + this.viewport.offset.y;
      this.ctx.lineTo(x, y);
    }

    this.ctx.stroke();
    this.ctx.restore();
  }

  drawRemoteUser(_userId: string, userName: string, userColor: string, cursor?: Point, _selection?: string[]): void {
    if (!cursor) return;

    const screenPos = this.canvasToScreen(cursor.x, cursor.y);
    const cursorRadius = 8 * this.viewport.scale;
    const cursorLineLength = 20 * this.viewport.scale;

    // 绘制光标
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(screenPos.x, screenPos.y, cursorRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = userColor;
    this.ctx.fill();
    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // 绘制光标线
    this.ctx.beginPath();
    this.ctx.moveTo(screenPos.x, screenPos.y);
    this.ctx.lineTo(screenPos.x, screenPos.y + cursorLineLength);
    this.ctx.moveTo(screenPos.x, screenPos.y);
    this.ctx.lineTo(screenPos.x + cursorLineLength, screenPos.y);
    this.ctx.strokeStyle = userColor;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // 绘制用户名标签
    const labelWidth = 100;
    const labelHeight = 24;
    this.ctx.fillStyle = userColor;
    this.ctx.beginPath();
    this.ctx.moveTo(screenPos.x + cursorRadius + 8, screenPos.y - labelHeight / 2);
    this.ctx.lineTo(screenPos.x + cursorRadius + 8 + labelWidth, screenPos.y - labelHeight / 2);
    this.ctx.lineTo(screenPos.x + cursorRadius + 8 + labelWidth, screenPos.y + labelHeight / 2);
    this.ctx.lineTo(screenPos.x + cursorRadius + 8, screenPos.y + labelHeight / 2);
    this.ctx.closePath();
    this.ctx.fill();
    
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '12px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(
      userName,
      screenPos.x + cursorRadius + 16,
      screenPos.y
    );

    this.ctx.restore();
  }
}
