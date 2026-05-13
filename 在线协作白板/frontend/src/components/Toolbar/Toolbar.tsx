import { useCanvasStore } from '@/store/canvasStore';
import { useCollaborationStore } from '@/store/collaborationStore';
import { ToolType } from '@/types';

const getPasswordFromUrl = (): string => {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('password') || '';
};

const tools: { type: ToolType; icon: string; label: string }[] = [
  { type: 'select', icon: '✓', label: '选择' },
  { type: 'rectangle', icon: '▢', label: '矩形' },
  { type: 'circle', icon: '○', label: '圆形' },
  { type: 'triangle', icon: '△', label: '三角形' },
  { type: 'line', icon: '↔', label: '线条' },
  { type: 'arrow', icon: '→', label: '箭头' },
  { type: 'text', icon: 'T', label: '文字' },
  { type: 'sticky', icon: '📝', label: '便签' },
  { type: 'path', icon: '✏️', label: '画笔' },
  { type: 'eraser', icon: '🧽', label: '橡皮擦' },
];

const strokeWidths = [1, 2, 3, 4, 5];
const fontSizes = [12, 14, 16, 18, 24];
const colors = [
  '#1a1a1a', '#333333', '#666666', '#999999',
  '#e53935', '#f4511e', '#ff9800', '#ffc107',
  '#43a047', '#00acc1', '#1e88e5', '#5e35b1',
  '#8e24aa', '#d81b60', '#ffffff', '#000000',
];

export const Toolbar = () => {
  const {
    activeTool,
    setActiveTool,
    toolColor,
    setToolColor,
    toolStrokeWidth,
    setToolStrokeWidth,
    toolFontSize,
    setToolFontSize,
    eraserSize,
    setEraserSize,
    undo,
    redo,
    deleteElement,
    selectedElementIds,
    clearCanvas,
  } = useCanvasStore();

  const { isConnected } = useCollaborationStore();
  const password = getPasswordFromUrl();

  return (
    <div className="flex flex-col gap-2 p-2 bg-white border-b border-gray-200 shadow-sm">
      <div className="flex items-center gap-1">
        <button
          onClick={undo}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          title="撤销 (Ctrl+Z)"
        >
          ↩️
        </button>
        <button
          onClick={redo}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          title="重做 (Ctrl+Y)"
        >
          ↪️
        </button>
        <button
          onClick={() => selectedElementIds.forEach(deleteElement)}
          disabled={selectedElementIds.length === 0}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title="删除选中 (Delete)"
        >
          🗑️
        </button>
        <button
          onClick={() => { if (confirm('确定要清空画布吗？')) clearCanvas(); }}
          className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors"
          title="清空画布"
        >
          🧹
        </button>
        <div className="w-px h-6 bg-gray-300 mx-1" />
        {tools.map((tool) => (
          <button
            key={tool.type}
            onClick={() => setActiveTool(tool.type)}
            className={`p-2 rounded-lg transition-colors ${
              activeTool === tool.type
                ? 'bg-blue-500 text-white'
                : 'hover:bg-gray-100'
            }`}
            title={tool.label}
          >
            <span className="text-lg">{tool.icon}</span>
          </button>
        ))}
        {password && (
          <>
            <div className="w-px h-6 bg-gray-300 mx-1" />
            <div className="flex items-center gap-2 px-3 py-1 bg-green-50 rounded-full">
              <span className="text-green-600">🟢</span>
              <span className="text-sm text-gray-700">房间密码:</span>
              <span className="text-sm font-mono font-bold text-blue-600 bg-white px-2 py-0.5 rounded border border-blue-200">{password}</span>
            </div>
          </>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-500">颜色:</span>
          <div className="flex gap-1">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => setToolColor(color)}
                className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                  toolColor === color ? 'border-blue-500' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>
        <div className="w-px h-4 bg-gray-300" />
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-500">粗细:</span>
          <div className="flex gap-1">
            {strokeWidths.map((width) => (
              <button
                key={width}
                onClick={() => setToolStrokeWidth(width)}
                className={`w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-colors ${
                  toolStrokeWidth === width ? 'bg-blue-100' : ''
                }`}
              >
                <span
                  className="inline-block rounded-full bg-gray-800"
                  style={{ width: width * 2, height: width * 2 }}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="w-px h-4 bg-gray-300" />
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-500">字号:</span>
          <select
            value={toolFontSize}
            onChange={(e) => setToolFontSize(Number(e.target.value))}
            className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
          >
            {fontSizes.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>
        {activeTool === 'eraser' && (
          <>
            <div className="w-px h-4 bg-gray-300" />
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-500">大小:</span>
              <input
                type="range"
                min="5"
                max="50"
                value={eraserSize}
                onChange={(e) => setEraserSize(Number(e.target.value))}
                className="w-20"
              />
              <span className="text-xs text-gray-600 w-6">{eraserSize}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
