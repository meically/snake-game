import React, { useEffect, useRef, useReducer, useCallback } from 'react';
import './SnakeGame.css';

const COLS = 20;
const ROWS = 20;
const CELL_SIZE = 24;
const INITIAL_SPEED = 150;

const DIRS = {
  UP:    { x:  0, y: -1 },
  DOWN:  { x:  0, y:  1 },
  LEFT:  { x: -1, y:  0 },
  RIGHT: { x:  1, y:  0 },
};

const OPPOSITE = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };

function randomFood(snake) {
  const snakeSet = new Set(snake.map(s => `${s.x},${s.y}`));
  let x, y;
  do {
    x = Math.floor(Math.random() * COLS);
    y = Math.floor(Math.random() * ROWS);
  } while (snakeSet.has(`${x},${y}`));
  return { x, y };
}

function makeInitialGame() {
  const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  return { snake, food: randomFood(snake), dirName: 'RIGHT', score: 0, gameOver: false, started: false };
}

export default function SnakeGame() {
  // 所有游戏状态存 ref，用 forceUpdate 触发重渲染
  // 避免 React 18 Strict Mode 下 setState 回调被调用两次导致 ref 被提前清空的 bug
  const gameRef = useRef(makeInitialGame());
  const pendingDir = useRef(null);
  const [, forceUpdate] = useReducer(n => n + 1, 0);

  const tick = useCallback(() => {
    const g = gameRef.current;
    if (g.gameOver || !g.started) return;

    // 读取并应用待定方向（直接在 tick 里操作 ref，不在 setState 回调里）
    let dirName = g.dirName;
    if (pendingDir.current && OPPOSITE[pendingDir.current] !== dirName) {
      dirName = pendingDir.current;
    }
    pendingDir.current = null;

    const dir = DIRS[dirName];
    const head = g.snake[0];
    const newHead = { x: head.x + dir.x, y: head.y + dir.y };

    // 撞墙或撞自身
    if (
      newHead.x < 0 || newHead.x >= COLS ||
      newHead.y < 0 || newHead.y >= ROWS ||
      g.snake.some(s => s.x === newHead.x && s.y === newHead.y)
    ) {
      gameRef.current = { ...g, gameOver: true };
      forceUpdate();
      return;
    }

    const ateFood = newHead.x === g.food.x && newHead.y === g.food.y;
    const newSnake = [newHead, ...g.snake];
    if (!ateFood) newSnake.pop();

    gameRef.current = {
      ...g,
      dirName,
      snake: newSnake,
      food: ateFood ? randomFood(newSnake) : g.food,
      score: ateFood ? g.score + 10 : g.score,
    };
    forceUpdate();
  }, []);

  const { score, gameOver, started } = gameRef.current;

  useEffect(() => {
    const speed = Math.max(60, INITIAL_SPEED - Math.floor(score / 50) * 10);
    const id = setInterval(tick, speed);
    return () => clearInterval(id);
  }, [tick, score, started, gameOver]);

  useEffect(() => {
    const handleKey = (e) => {
      const map = {
        ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
        w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT',
      };
      const newDir = map[e.key];
      if (!newDir) return;
      e.preventDefault();
      if (!gameRef.current.started) {
        gameRef.current = { ...gameRef.current, started: true };
        forceUpdate();
      }
      pendingDir.current = newDir;
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const restart = () => {
    pendingDir.current = null;
    gameRef.current = makeInitialGame();
    forceUpdate();
  };

  const { snake, food } = gameRef.current;
  const snakeSet = new Set(snake.map(s => `${s.x},${s.y}`));

  const cells = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const key = `${x},${y}`;
      const isHead = snake[0].x === x && snake[0].y === y;
      const isSnake = snakeSet.has(key);
      const isFood = food.x === x && food.y === y;
      let cls = 'cell';
      if (isHead) cls += ' head';
      else if (isSnake) cls += ' snake';
      if (isFood) cls += ' food';
      cells.push(<div key={key} className={cls} />);
    }
  }

  return (
    <div className="game-container">
      <h1 className="title">贪吃蛇</h1>
      <div className="score-board">
        <span>分数: <strong>{score}</strong></span>
      </div>
      <div
        className="board"
        style={{
          width: COLS * CELL_SIZE,
          height: ROWS * CELL_SIZE,
          gridTemplateColumns: `repeat(${COLS}, ${CELL_SIZE}px)`,
        }}
      >
        {cells}
        {!started && !gameOver && (
          <div className="overlay">
            <p>按方向键 / WASD 开始</p>
          </div>
        )}
        {gameOver && (
          <div className="overlay">
            <h2>游戏结束</h2>
            <p>得分: {score}</p>
            <button className="restart-btn" onClick={restart}>重新开始</button>
          </div>
        )}
      </div>
      <p className="hint">方向键 或 WASD 控制移动</p>
    </div>
  );
}
