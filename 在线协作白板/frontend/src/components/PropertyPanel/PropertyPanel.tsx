import { useCanvasStore } from '@/store/canvasStore';

const colors = [
  '#ffffff', '#fff8dc', '#ffe4e1', '#e0ffff', '#e6e6fa',
  '#fffacd', '#f0e68c', '#dda0dd', '#98fb98', '#afeeee',
];

export const PropertyPanel = () => {
  const {
    elements,
    selectedElementIds,
    updateElement,
    deleteElement,
  } = useCanvasStore();

  const selectedElement = elements.find((el) => el.id === selectedElementIds[0]);

  if (!selectedElement || selectedElementIds.length !== 1) {
    return (
      <div className="w-64 p-4 bg-white border-l border-gray-200">
        <h3 className="text-sm font-medium text-gray-700 mb-2">属性面板</h3>
        <p className="text-xs text-gray-400">选择一个元素以编辑属性</p>
      </div>
    );
  }

  return (
    <div className="w-64 p-4 bg-white border-l border-gray-200">
      <h3 className="text-sm font-medium text-gray-700 mb-3">属性面板</h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">填充颜色</label>
          <div className="flex flex-wrap gap-1">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() =>
                  updateElement(selectedElement.id, {
                    style: { ...selectedElement.style, fillColor: color },
                  })
                }
                className={`w-6 h-6 rounded border-2 transition-transform hover:scale-110 ${
                  selectedElement.style.fillColor === color
                    ? 'border-blue-500'
                    : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">边框颜色</label>
          <input
            type="color"
            value={selectedElement.style.strokeColor}
            onChange={(e) =>
              updateElement(selectedElement.id, {
                style: { ...selectedElement.style, strokeColor: e.target.value },
              })
            }
            className="w-full h-8 rounded cursor-pointer"
          />
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">边框宽度</label>
          <input
            type="range"
            min="1"
            max="10"
            value={selectedElement.style.strokeWidth}
            onChange={(e) =>
              updateElement(selectedElement.id, {
                style: { ...selectedElement.style, strokeWidth: Number(e.target.value) },
              })
            }
            className="w-full"
          />
          <span className="text-xs text-gray-400">
            {selectedElement.style.strokeWidth}px
          </span>
        </div>

        {selectedElement.type === 'text' && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">文字内容</label>
            <textarea
              value={(selectedElement.properties as { content: string }).content}
              onChange={(e) =>
                updateElement(selectedElement.id, {
                  properties: { content: e.target.value },
                })
              }
              className="w-full h-20 p-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:border-blue-500"
              placeholder="输入文字..."
            />
          </div>
        )}

        {selectedElement.type === 'sticky' && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">便签内容</label>
            <textarea
              value={(selectedElement.properties as { content: string }).content}
              onChange={(e) =>
                updateElement(selectedElement.id, {
                  properties: { content: e.target.value },
                })
              }
              className="w-full h-24 p-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:border-blue-500 bg-yellow-50"
              placeholder="输入便签内容..."
            />
          </div>
        )}

        <div>
          <label className="block text-xs text-gray-500 mb-1">位置</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-xs text-gray-400">X</span>
              <input
                type="number"
                value={Math.round(selectedElement.transform.position.x)}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    transform: {
                      ...selectedElement.transform,
                      position: {
                        ...selectedElement.transform.position,
                        x: Number(e.target.value),
                      },
                    },
                  })
                }
                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <span className="text-xs text-gray-400">Y</span>
              <input
                type="number"
                value={Math.round(selectedElement.transform.position.y)}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    transform: {
                      ...selectedElement.transform,
                      position: {
                        ...selectedElement.transform.position,
                        y: Number(e.target.value),
                      },
                    },
                  })
                }
                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">旋转</label>
          <input
            type="range"
            min="0"
            max="360"
            value={selectedElement.transform.rotation}
            onChange={(e) =>
              updateElement(selectedElement.id, {
                transform: {
                  ...selectedElement.transform,
                  rotation: Number(e.target.value),
                },
              })
            }
            className="w-full"
          />
          <span className="text-xs text-gray-400">
            {selectedElement.transform.rotation}°
          </span>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">缩放</label>
          <input
            type="range"
            min="50"
            max="200"
            value={selectedElement.transform.scale * 100}
            onChange={(e) =>
              updateElement(selectedElement.id, {
                transform: {
                  ...selectedElement.transform,
                  scale: Number(e.target.value) / 100,
                },
              })
            }
            className="w-full"
          />
          <span className="text-xs text-gray-400">
            {Math.round(selectedElement.transform.scale * 100)}%
          </span>
        </div>

        <button
          onClick={() => deleteElement(selectedElement.id)}
          className="w-full px-3 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
        >
          删除元素
        </button>
      </div>
    </div>
  );
};
