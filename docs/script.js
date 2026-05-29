const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const menuScreen = document.getElementById('menu-screen');
const playButton = document.getElementById('play-button');
const settingsButton = document.getElementById('settings-button');
const highScoreLabel = document.getElementById('high-score');
const bestRunLabel = document.getElementById('best-run');

const state = {
  mode: 'menu',
  highScore: 0,
  lastRun: null,
  frames: 0,
  score: 0,
  lastTime: 0,
  gameOverTime: 0,
};

const game = {
  player: { x: 130, y: 0, w: 32, h: 32, vy: 0, onGround: false },
  cameraX: 0,
  floorY: 0,
  obstacles: [],
  speed: 240,
  baseSpeed: 240,
  maxSpeed: 520,
  acceleration: 24,
  jumpPower: -520,
  gravity: 1900,
  lives: 1,
};

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function loadProgress() {
  const stored = localStorage.getItem('gdash-highscore');
  state.highScore = stored ? Number(stored) : 0;
  highScoreLabel.textContent = state.highScore.toString();
  bestRunLabel.textContent = state.lastRun !== null ? state.lastRun : '—';
}

function saveHighScore(score) {
  if (score > state.highScore) {
    state.highScore = score;
    localStorage.setItem('gdash-highscore', score.toString());
    highScoreLabel.textContent = score.toString();
  }
}

function resetGame() {
  state.frames = 0;
  state.score = 0;
  state.lastTime = performance.now();
  game.cameraX = 0;
  game.speed = game.baseSpeed;
  game.obstacles = [];

  const height = canvas.height / (window.devicePixelRatio || 1);
  game.floorY = height * 0.72;
  game.player.y = game.floorY - game.player.h;
  game.player.vy = 0;
  game.player.onGround = true;

  const gapStart = 750;
  game.obstacles.push({ x: gapStart, y: game.floorY - 40, w: 40, h: 40 });
  game.obstacles.push({ x: gapStart + 260, y: game.floorY - 48, w: 48, h: 48 });
  game.obstacles.push({ x: gapStart + 580, y: game.floorY - 36, w: 36, h: 36 });
}

function showMenu() {
  state.mode = 'menu';
  menuScreen.style.display = 'grid';
  drawMenuBackground();
}

function startGame() {
  if (state.mode === 'playing') return;
  state.mode = 'playing';
  menuScreen.style.display = 'none';
  resetGame();
  requestAnimationFrame(gameLoop);
}

function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax;
  const v0y = cy - ay;
  const v1x = bx - ax;
  const v1y = by - ay;
  const v2x = px - ax;
  const v2y = py - ay;
  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;
  const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
  return u >= 0 && v >= 0 && u + v <= 1;
}

function segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
  const ua = (x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3);
  const ub = (x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3);
  const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
  if (denom === 0) return false;
  const uaNorm = ua / denom;
  const ubNorm = ub / denom;
  return uaNorm >= 0 && uaNorm <= 1 && ubNorm >= 0 && ubNorm <= 1;
}

function rectTriangleIntersect(rect, triangle) {
  const a = { x: triangle.x, y: triangle.y + triangle.h };
  const b = { x: triangle.x + triangle.w * 0.5, y: triangle.y };
  const c = { x: triangle.x + triangle.w, y: triangle.y + triangle.h };

  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x, y: rect.y + rect.h },
    { x: rect.x + rect.w, y: rect.y + rect.h },
  ];

  for (const corner of corners) {
    if (pointInTriangle(corner.x, corner.y, a.x, a.y, b.x, b.y, c.x, c.y)) {
      return true;
    }
  }

  const triPoints = [a, b, c];
  for (const point of triPoints) {
    if (
      point.x >= rect.x &&
      point.x <= rect.x + rect.w &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.h
    ) {
      return true;
    }
  }

  const rectEdges = [
    [rect.x, rect.y, rect.x + rect.w, rect.y],
    [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h],
    [rect.x, rect.y + rect.h, rect.x, rect.y],
  ];

  const triEdges = [
    [a.x, a.y, b.x, b.y],
    [b.x, b.y, c.x, c.y],
    [c.x, c.y, a.x, a.y],
  ];

  for (const rectEdge of rectEdges) {
    for (const triEdge of triEdges) {
      if (segmentsIntersect(...rectEdge, ...triEdge)) {
        return true;
      }
    }
  }

  return false;
}

function updateGame(dt) {
  if (game.player.onGround === false || game.player.vy !== 0) {
    game.player.vy += game.gravity * dt;
    game.player.y += game.player.vy * dt;
  }

  if (game.player.y + game.player.h >= game.floorY) {
    game.player.y = game.floorY - game.player.h;
    game.player.vy = 0;
    game.player.onGround = true;
  }

  game.speed = Math.min(game.maxSpeed, game.speed + game.acceleration * dt);
  game.cameraX += game.speed * dt;
  state.score = Math.max(state.score, Math.floor(game.cameraX / 10));

  const playerRect = {
    x: game.player.x,
    y: game.player.y,
    w: game.player.w,
    h: game.player.h,
  };

  for (const obstacle of game.obstacles) {
    const obstacleTriangle = {
      x: obstacle.x - game.cameraX + 120,
      y: obstacle.y,
      w: obstacle.w,
      h: obstacle.h,
    };

    if (rectTriangleIntersect(playerRect, obstacleTriangle)) {
      endRun();
      return;
    }
  }
}

function endRun() {
  if (state.mode !== 'playing') return;
  const score = state.score;
  saveHighScore(score);
  state.lastRun = `${score}m`;
  bestRunLabel.textContent = state.lastRun;
  state.mode = 'gameover';
  state.gameOverTime = performance.now();
}

function drawMenuBackground() {
  const width = canvas.width / (window.devicePixelRatio || 1);
  const height = canvas.height / (window.devicePixelRatio || 1);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let i = 0; i < 42; i += 1) {
    const size = 30 + (i % 3) * 10;
    const x = (i * 98) % width;
    const y = ((i * 62) + 40) % height;
    ctx.fillRect(x, y, size, size);
  }
}

function drawGameFrame() {
  const width = canvas.width / (window.devicePixelRatio || 1);
  const height = canvas.height / (window.devicePixelRatio || 1);

  ctx.fillStyle = '#071622';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#122843';
  ctx.fillRect(0, 0, game.floorY + 1000, height);

  ctx.fillStyle = '#152f57';
  for (let layer = 0; layer < 3; layer += 1) {
    const offset = ((game.cameraX * (0.08 + layer * 0.05)) % width) * -1;
    const y = height * (0.18 + layer * 0.12);
    ctx.fillRect(offset, y, width * 1.5, 18);
  }

  const groundY = game.floorY;
  ctx.fillStyle = '#1a264a';
  ctx.fillRect(0, groundY, width, height - groundY);

  ctx.fillStyle = '#4bc7ff';
  ctx.fillRect(game.player.x, game.player.y, game.player.w, game.player.h);

  for (const obstacle of game.obstacles) {
    const screenX = obstacle.x - game.cameraX + 120;
    if (screenX + obstacle.w < -100 || screenX > width + 100) continue;
    const baseY = obstacle.y + obstacle.h;
    ctx.fillStyle = '#ff6f5e';
    ctx.beginPath();
    ctx.moveTo(screenX, baseY);
    ctx.lineTo(screenX + obstacle.w * 0.5, obstacle.y);
    ctx.lineTo(screenX + obstacle.w, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(screenX + 6, baseY - 6);
    ctx.lineTo(screenX + obstacle.w * 0.5, obstacle.y + 12);
    ctx.lineTo(screenX + obstacle.w - 6, baseY - 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 16px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LIVES: ${game.lives}`, 22, 34);
  ctx.fillText(`SCORE: ${state.score}m`, 22, 58);

  ctx.textAlign = 'right';
  ctx.fillText(`BEST: ${state.highScore}m`, width - 22, 34);
  ctx.fillText(`SPEED: ${Math.round(game.speed)} px/s`, width - 22, 58);
  ctx.textAlign = 'left';

  const progressWidth = Math.min(width - 44, state.score * 1.8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(22, 66, width - 44, 10);
  ctx.fillStyle = '#66d7ff';
  ctx.fillRect(22, 66, progressWidth, 10);

  ctx.fillStyle = '#ffffff';
  ctx.font = '500 16px Inter, sans-serif';
  ctx.fillText('Tap/click or press Space to jump', 22, height - 24);

  if (state.mode === 'gameover') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 42px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', width / 2, height * 0.42);
    ctx.font = '600 24px Inter, sans-serif';
    ctx.fillText(`Distance: ${state.score}m`, width / 2, height * 0.52);
    ctx.font = '500 16px Inter, sans-serif';
    ctx.fillText('Returning to menu...', width / 2, height * 0.6);
    ctx.textAlign = 'left';
  }
}

function gameLoop(timestamp) {
  const dt = Math.min(1 / 30, (timestamp - state.lastTime) / 1000);
  state.lastTime = timestamp;
  state.frames += 1;

  if (state.mode === 'playing') {
    updateGame(dt);
  }

  drawGameFrame();

  if (state.mode === 'gameover') {
    if (timestamp - state.gameOverTime >= 700) {
      showMenu();
      return;
    }
  }

  requestAnimationFrame(gameLoop);
}

function handleJumpTrigger() {
  if (state.mode !== 'playing') return;
  if (game.player.onGround) {
    game.player.vy = game.jumpPower;
    game.player.onGround = false;
  }
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'Enter') {
    event.preventDefault();
    if (state.mode === 'menu') {
      startGame();
    } else {
      handleJumpTrigger();
    }
  }
});

window.addEventListener('pointerdown', (event) => {
  if (state.mode === 'playing') {
    handleJumpTrigger();
  }
});

playButton.addEventListener('click', startGame);
playButton.addEventListener('mousedown', (event) => {
  if (event.button === 0) {
    startGame();
  }
});
settingsButton.addEventListener('click', () => alert('Settings will be added in later phases.'));

resizeCanvas();
loadProgress();
showMenu();
