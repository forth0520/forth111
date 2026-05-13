import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collaborationService } from '@/services/collaboration';

export const Home = () => {
  const navigate = useNavigate();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleNewRoom = async () => {
    try {
      collaborationService.disconnect();
      await collaborationService.init();
      collaborationService.clearStoredRoom();
      collaborationService.on('room-joined', (data) => {
        navigate(`/whiteboard?roomId=${data.roomId}&password=${data.password}`);
      });
      collaborationService.connect();
    } catch (err) {
      console.error('Failed to create new room:', err);
    }
  };

  const handleJoinRoom = async () => {
    if (!password || password.length !== 4) {
      setError('请输入4位数字密码');
      return;
    }

    try {
      await collaborationService.init();
      collaborationService.on('room-joined', (data) => {
        navigate(`/whiteboard?roomId=${data.roomId}&password=${data.password}`);
      });
      collaborationService.on('error', (data) => {
        setError(data.message || '加入房间失败');
      });
      collaborationService.connectByPassword(password);
    } catch (err) {
      setError('加入房间失败');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleJoinRoom();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="text-center px-4">
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-blue-600 rounded-full mb-6">
            <span className="text-4xl">🎨</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            在线协作白板
          </h1>
          <p className="text-lg text-gray-600 max-w-md mx-auto">
            实时多人协同的无限画布工作空间，让创意无限延伸
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleNewRoom}
            className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
          >
            创建新房间
          </button>
          <button
            onClick={() => setShowPasswordModal(true)}
            className="px-8 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors shadow-lg hover:shadow-xl"
          >
            加入房间
          </button>
          <button
            className="px-8 py-3 bg-white text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors border border-gray-200 shadow"
          >
            了解更多
          </button>
        </div>
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-2xl mx-auto">
          <div className="p-4 bg-white rounded-xl shadow-sm">
            <div className="text-2xl mb-2">✨</div>
            <h3 className="font-medium text-gray-800">无限画布</h3>
            <p className="text-xs text-gray-500">无限视口，创意无界</p>
          </div>
          <div className="p-4 bg-white rounded-xl shadow-sm">
            <div className="text-2xl mb-2">👥</div>
            <h3 className="font-medium text-gray-800">多人协作</h3>
            <p className="text-xs text-gray-500">实时同步，高效协作</p>
          </div>
          <div className="p-4 bg-white rounded-xl shadow-sm">
            <div className="text-2xl mb-2">🔑</div>
            <h3 className="font-medium text-gray-800">房间密码</h3>
            <p className="text-xs text-gray-500">四位数密码，安全便捷</p>
          </div>
          <div className="p-4 bg-white rounded-xl shadow-sm">
            <div className="text-2xl mb-2">🔒</div>
            <h3 className="font-medium text-gray-800">权限管理</h3>
            <p className="text-xs text-gray-500">精细权限控制</p>
          </div>
        </div>
      </div>

      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="text-xl font-bold text-gray-800 mb-4">加入房间</h2>
            <p className="text-gray-600 mb-4">请输入房间密码（4位数字）</p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value.replace(/\D/g, ''));
                setError('');
              }}
              onKeyPress={handleKeyPress}
              placeholder="输入密码"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-center text-2xl font-mono"
            />
            {error && (
              <p className="text-red-500 text-sm mt-2">{error}</p>
            )}
            <div className="flex gap-4 mt-6">
              <button
                onClick={() => setShowPasswordModal(false)}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleJoinRoom}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                加入
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};