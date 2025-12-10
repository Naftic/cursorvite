import './style.css'

// Константы игры
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = [
  '#000000', // пусто
  '#FF0000', // I - красный
  '#00FF00', // O - зеленый
  '#0000FF', // T - синий
  '#FFFF00', // S - желтый
  '#FF00FF', // Z - пурпурный
  '#00FFFF', // J - голубой
  '#FFA500', // L - оранжевый
];

// Фигуры Тетрис (тетромино)
const SHAPES = [
  [], // пусто
  [[1,1,1,1]], // I
  [[1,1],[1,1]], // O
  [[0,1,0],[1,1,1]], // T
  [[0,1,1],[1,1,0]], // S
  [[1,1,0],[0,1,1]], // Z
  [[1,0,0],[1,1,1]], // J
  [[0,0,1],[1,1,1]], // L
];

class Tetris {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.nextCanvas = document.getElementById('nextCanvas');
    this.nextCtx = this.nextCanvas.getContext('2d');
    
    this.board = [];
    this.currentPiece = null;
    this.nextPiece = null;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.dropTime = 0;
    this.dropInterval = 1000;
    this.gameOver = false;
    this.paused = false;
    
    this.init();
  }
  
  init() {
    // Инициализация игрового поля
    for (let r = 0; r < ROWS; r++) {
      this.board[r] = [];
      for (let c = 0; c < COLS; c++) {
        this.board[r][c] = 0;
      }
    }
    
    // Создание первой фигуры
    this.currentPiece = this.createPiece();
    this.nextPiece = this.createPiece();
    
    // Обработка клавиатуры
    document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    
    // Запуск игрового цикла
    this.update();
  }
  
  createPiece() {
    const type = Math.floor(Math.random() * 7) + 1;
    return {
      shape: SHAPES[type],
      color: COLORS[type],
      x: Math.floor(COLS / 2) - 1,
      y: 0,
      type: type
    };
  }
  
  drawBoard() {
    // Очистка canvas
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Рисование сетки
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 1;
    for (let r = 0; r <= ROWS; r++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, r * BLOCK_SIZE);
      this.ctx.lineTo(COLS * BLOCK_SIZE, r * BLOCK_SIZE);
      this.ctx.stroke();
    }
    for (let c = 0; c <= COLS; c++) {
      this.ctx.beginPath();
      this.ctx.moveTo(c * BLOCK_SIZE, 0);
      this.ctx.lineTo(c * BLOCK_SIZE, ROWS * BLOCK_SIZE);
      this.ctx.stroke();
    }
    
    // Рисование закрепленных блоков
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.board[r][c]) {
          this.drawBlock(c, r, COLORS[this.board[r][c]]);
        }
      }
    }
  }
  
  drawPiece(piece, offsetX = 0, offsetY = 0) {
    piece.shape.forEach((row, r) => {
      row.forEach((value, c) => {
        if (value) {
          this.drawBlock(
            piece.x + c + offsetX,
            piece.y + r + offsetY,
            piece.color
          );
        }
      });
    });
  }
  
  drawBlock(x, y, color) {
    const px = x * BLOCK_SIZE;
    const py = y * BLOCK_SIZE;
    
    // Основной блок
    this.ctx.fillStyle = color;
    this.ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
    
    // Подсветка
    this.ctx.fillStyle = this.lightenColor(color, 20);
    this.ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, 4);
    this.ctx.fillRect(px + 1, py + 1, 4, BLOCK_SIZE - 2);
    
    // Тень
    this.ctx.fillStyle = this.darkenColor(color, 20);
    this.ctx.fillRect(px + BLOCK_SIZE - 5, py + 1, 4, BLOCK_SIZE - 2);
    this.ctx.fillRect(px + 1, py + BLOCK_SIZE - 5, BLOCK_SIZE - 2, 4);
  }
  
  lightenColor(color, percent) {
    const num = parseInt(color.replace("#",""), 16);
    const r = Math.min(255, (num >> 16) + percent);
    const g = Math.min(255, ((num >> 8) & 0x00FF) + percent);
    const b = Math.min(255, (num & 0x0000FF) + percent);
    return `rgb(${r},${g},${b})`;
  }
  
  darkenColor(color, percent) {
    const num = parseInt(color.replace("#",""), 16);
    const r = Math.max(0, (num >> 16) - percent);
    const g = Math.max(0, ((num >> 8) & 0x00FF) - percent);
    const b = Math.max(0, (num & 0x0000FF) - percent);
    return `rgb(${r},${g},${b})`;
  }
  
  drawNextPiece() {
    this.nextCtx.fillStyle = '#000';
    this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
    
    if (this.nextPiece) {
      const offsetX = (4 - this.nextPiece.shape[0].length) / 2;
      const offsetY = (4 - this.nextPiece.shape.length) / 2;
      
      this.nextPiece.shape.forEach((row, r) => {
        row.forEach((value, c) => {
          if (value) {
            const px = (offsetX + c) * BLOCK_SIZE;
            const py = (offsetY + r) * BLOCK_SIZE;
            this.nextCtx.fillStyle = this.nextPiece.color;
            this.nextCtx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
          }
        });
      });
    }
  }
  
  isValidMove(piece, dx = 0, dy = 0, rotatedShape = null) {
    const shape = rotatedShape || piece.shape;
    const newX = piece.x + dx;
    const newY = piece.y + dy;
    
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const boardX = newX + c;
          const boardY = newY + r;
          
          if (boardX < 0 || boardX >= COLS || boardY >= ROWS) {
            return false;
          }
          
          if (boardY >= 0 && this.board[boardY][boardX]) {
            return false;
          }
        }
      }
    }
    
    return true;
  }
  
  rotatePiece(piece) {
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    const rotated = [];
    
    for (let c = 0; c < cols; c++) {
      rotated[c] = [];
      for (let r = rows - 1; r >= 0; r--) {
        rotated[c][rows - 1 - r] = piece.shape[r][c];
      }
    }
    
    return rotated;
  }
  
  placePiece() {
    this.currentPiece.shape.forEach((row, r) => {
      row.forEach((value, c) => {
        if (value) {
          const boardY = this.currentPiece.y + r;
          const boardX = this.currentPiece.x + c;
          if (boardY >= 0) {
            this.board[boardY][boardX] = this.currentPiece.type;
          }
        }
      });
    });
    
    // Проверка заполненных линий
    this.clearLines();
    
    // Новая фигура
    this.currentPiece = this.nextPiece;
    this.nextPiece = this.createPiece();
    
    // Проверка на проигрыш
    if (!this.isValidMove(this.currentPiece)) {
      this.gameOver = true;
    }
  }
  
  clearLines() {
    let linesCleared = 0;
    
    for (let r = ROWS - 1; r >= 0; r--) {
      if (this.board[r].every(cell => cell !== 0)) {
        this.board.splice(r, 1);
        this.board.unshift(new Array(COLS).fill(0));
        linesCleared++;
        r++; // Проверяем ту же строку снова
      }
    }
    
    if (linesCleared > 0) {
      this.lines += linesCleared;
      this.score += linesCleared * 100 * this.level;
      this.level = Math.floor(this.lines / 10) + 1;
      this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
    }
  }
  
  handleKeyPress(e) {
    if (this.gameOver || this.paused) {
      if (e.key === ' ') {
        this.restart();
      }
      return;
    }
    
    switch(e.key) {
      case 'ArrowLeft':
        if (this.isValidMove(this.currentPiece, -1, 0)) {
          this.currentPiece.x--;
        }
        break;
      case 'ArrowRight':
        if (this.isValidMove(this.currentPiece, 1, 0)) {
          this.currentPiece.x++;
        }
        break;
      case 'ArrowDown':
        if (this.isValidMove(this.currentPiece, 0, 1)) {
          this.currentPiece.y++;
          this.dropTime = 0;
        }
        break;
      case 'ArrowUp':
        const rotated = this.rotatePiece(this.currentPiece);
        if (this.isValidMove(this.currentPiece, 0, 0, rotated)) {
          this.currentPiece.shape = rotated;
        }
        break;
      case ' ':
        // Жесткое падение
        while (this.isValidMove(this.currentPiece, 0, 1)) {
          this.currentPiece.y++;
        }
        this.placePiece();
        break;
      case 'p':
      case 'P':
        this.paused = !this.paused;
        break;
    }
  }
  
  update(time = 0) {
    if (!this.paused && !this.gameOver) {
      const deltaTime = time - this.dropTime;
      
      if (deltaTime > this.dropInterval) {
        if (this.isValidMove(this.currentPiece, 0, 1)) {
          this.currentPiece.y++;
        } else {
          this.placePiece();
        }
        this.dropTime = time;
      }
    }
    
    this.draw();
    requestAnimationFrame((t) => this.update(t));
  }
  
  draw() {
    this.drawBoard();
    
    if (!this.gameOver && !this.paused) {
      this.drawPiece(this.currentPiece);
    }
    
    this.drawNextPiece();
    
    // Обновление информации
    document.getElementById('score').textContent = this.score;
    document.getElementById('lines').textContent = this.lines;
    document.getElementById('level').textContent = this.level;
    
    // Сообщения
    const messageEl = document.getElementById('message');
    if (this.gameOver) {
      messageEl.textContent = 'ИГРА ОКОНЧЕНА! Нажмите ПРОБЕЛ для перезапуска';
      messageEl.style.display = 'block';
    } else if (this.paused) {
      messageEl.textContent = 'ПАУЗА (P)';
      messageEl.style.display = 'block';
    } else {
      messageEl.style.display = 'none';
    }
  }
  
  restart() {
    this.board = [];
    for (let r = 0; r < ROWS; r++) {
      this.board[r] = [];
      for (let c = 0; c < COLS; c++) {
        this.board[r][c] = 0;
      }
    }
    this.currentPiece = this.createPiece();
    this.nextPiece = this.createPiece();
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.dropInterval = 1000;
    this.gameOver = false;
    this.paused = false;
  }
}

// Запуск игры после загрузки страницы
document.addEventListener('DOMContentLoaded', () => {
  new Tetris();
});
