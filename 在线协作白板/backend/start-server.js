const { spawn } = require('child_process');
const path = require('path');

let restartCount = 0;
const maxRestarts = 5;
const restartDelay = 3000;

function startServer() {
  console.log(`🚀 启动后端服务 (尝试 ${restartCount + 1}/${maxRestarts})...`);
  
  const server = spawn('node', [path.join(__dirname, 'dist', 'main.js')], {
    cwd: __dirname,
    stdio: 'inherit'
  });

  server.on('close', (code) => {
    console.log(`❌ 服务进程退出，退出码: ${code}`);
    
    if (code !== 0 && restartCount < maxRestarts) {
      restartCount++;
      console.log(`⏳ ${restartDelay / 1000}秒后自动重启...`);
      setTimeout(startServer, restartDelay);
    } else if (restartCount >= maxRestarts) {
      console.log('❌ 达到最大重启次数，停止尝试');
      process.exit(1);
    }
  });

  server.on('error', (err) => {
    console.error('❌ 启动服务失败:', err);
    if (restartCount < maxRestarts) {
      restartCount++;
      setTimeout(startServer, restartDelay);
    }
  });
}

process.on('SIGINT', () => {
  console.log('📤 收到终止信号，正在退出...');
  process.exit(0);
});

startServer();