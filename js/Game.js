"use strict";

import { GameBoard } from "./GameBoard.js";

class Game {
    constructor(size) {
        this.size = size;
        this.gameBoard = new GameBoard(size);
        this.heroPosition = { row: Math.floor(size / 2), col: Math.floor(size / 2) };
        this.points = 0;
        this.lives = 5;
        this.isPaused = false;
        this.isSettingsOpen = false;
        this.mouseMoveEnabled = true;
        this.isMoving = false;
        this.addKeyboardListener();
        this.addMouseClickListener();
        this.addSettingsListeners();
    }

    addKeyboardListener() {
        document.addEventListener('keydown', (event) => {
            if (event.key === ' ') {
                event.preventDefault();
                this.toggleSettings();
            } else if (!this.isPaused && !this.isSettingsOpen && !this.isMoving) {
                this.moveHero(event.key);
            }
        });
    }

    addMouseClickListener() {
        const board = document.getElementById('board');
        board.addEventListener('click', (event) => {
            if (this.mouseMoveEnabled && !this.isPaused && !this.isSettingsOpen) {
                this.handleBoardClick(event);
            }
        });
    }

    handleBoardClick(event) {
        const board = document.getElementById('board');
        const rect = board.getBoundingClientRect();
        const pixels = document.querySelectorAll('.pixel');
        
        if (pixels.length === 0) return;
        
        const cellWidth = rect.width / this.size;
        const cellHeight = rect.height / this.size;
        
        const clickX = event.clientX - rect.left;
        const clickY = event.clientY - rect.top;
        
        const targetCol = Math.floor(clickX / cellWidth);
        const targetRow = Math.floor(clickY / cellHeight);
        
        if (targetRow === this.heroPosition.row && targetCol === this.heroPosition.col) {
            return;
        }
        
        this.startMovingToTarget(targetRow, targetCol);
    }

    startMovingToTarget(targetRow, targetCol) {
        if (this.isMoving) {
            return;
        }
        
        const path = this.findPath(this.heroPosition.row, this.heroPosition.col, targetRow, targetCol);
        
        if (path.length === 0) {
            return;
        }
        
        this.isMoving = true;
        this.moveAlongPath(path, 0);
    }

    findPath(startRow, startCol, targetRow, targetCol) {
        const pixels = document.querySelectorAll('.pixel');
        
        const isWall = (row, col) => {
            const index = row * this.size + col;
            return pixels[index] && pixels[index].classList.contains('wall');
        };
        
        const isInBounds = (row, col) => {
            return row >= 0 && row < this.size && col >= 0 && col < this.size;
        };
        
        const heuristic = (row, col) => {
            const dx = Math.abs(col - targetCol);
            const dy = Math.abs(row - targetRow);
            return Math.max(dx, dy) + 0.001 * (dx + dy);
        };
        
        const openSet = [];
        const closedSet = new Set();
        const cameFrom = new Map();
        const gScore = new Map();
        const fScore = new Map();
        
        const startKey = `${startRow},${startCol}`;
        gScore.set(startKey, 0);
        fScore.set(startKey, heuristic(startRow, startCol));
        openSet.push({ row: startRow, col: startCol, f: fScore.get(startKey) });
        
        const directions = [
            { row: -1, col: -1, cost: 1.4 },
            { row: -1, col: 1, cost: 1.4 },
            { row: 1, col: -1, cost: 1.4 },
            { row: 1, col: 1, cost: 1.4 },
            { row: -1, col: 0, cost: 1 },
            { row: 1, col: 0, cost: 1 },
            { row: 0, col: -1, cost: 1 },
            { row: 0, col: 1, cost: 1 }
        ];
        
        while (openSet.length > 0) {
            openSet.sort((a, b) => a.f - b.f);
            const current = openSet.shift();
            const currentKey = `${current.row},${current.col}`;
            
            if (current.row === targetRow && current.col === targetCol) {
                const path = [];
                let key = currentKey;
                while (cameFrom.has(key)) {
                    const [row, col] = key.split(',').map(Number);
                    path.unshift({ row, col });
                    const prev = cameFrom.get(key);
                    key = `${prev.row},${prev.col}`;
                }
                return path;
            }
            
            closedSet.add(currentKey);
            
            for (const dir of directions) {
                const newRow = current.row + dir.row;
                const newCol = current.col + dir.col;
                const newKey = `${newRow},${newCol}`;
                
                if (!isInBounds(newRow, newCol) || isWall(newRow, newCol) || closedSet.has(newKey)) {
                    continue;
                }
                
                const tentativeG = (gScore.get(currentKey) || 0) + dir.cost;
                
                const inOpenSet = openSet.some(n => n.row === newRow && n.col === newCol);
                
                if (!inOpenSet || tentativeG < (gScore.get(newKey) || Infinity)) {
                    cameFrom.set(newKey, { row: current.row, col: current.col });
                    gScore.set(newKey, tentativeG);
                    fScore.set(newKey, tentativeG + heuristic(newRow, newCol));
                    
                    if (!inOpenSet) {
                        openSet.push({ row: newRow, col: newCol, f: fScore.get(newKey) });
                    }
                }
            }
        }
        
        return [];
    }

    moveAlongPath(path, index) {
        if (index >= path.length) {
            this.isMoving = false;
            return;
        }
        
        if (this.isPaused || this.isSettingsOpen) {
            setTimeout(() => this.moveAlongPath(path, index), 100);
            return;
        }
        
        const nextPos = path[index];
        const shouldStop = this.moveHeroToPosition(nextPos.row, nextPos.col);
        
        if (shouldStop) {
            this.isMoving = false;
            return;
        }
        
        setTimeout(() => this.moveAlongPath(path, index + 1), 100);
    }

    moveHeroToPosition(newRow, newCol) {
        const pixels = document.querySelectorAll('.pixel');
        const hero = document.getElementById('hero');
        
        if (!hero) {
            return true;
        }
        
        const newIndex = newRow * this.size + newCol;
        const newPixel = pixels[newIndex];
        
        if (!newPixel || newPixel.classList.contains('wall')) {
            return true;
        }
        
        const oldRow = this.heroPosition.row;
        const oldCol = this.heroPosition.col;
        
        const villain = newPixel.querySelector('.villain');
        const pointsDiv = document.getElementById('total-points');
        const livesDiv = document.getElementById('total-lives');
        let shouldReset = false;
        
        if (newPixel.classList.contains('treasure')) {
            this.points++;
            pointsDiv.innerText = this.points;
            this.gameBoard.placeVillains(1);
            newPixel.classList.remove('treasure');
            newPixel.innerHTML = '';
            if (this.points === 10) {
                alert('You won the game!');
                shouldReset = true;
            }
        } else if (villain) {
            this.lives--;
            livesDiv.innerText = this.lives;
            this.gameBoard.placeVillains(1);
            if (this.lives <= 0) {
                alert('Game Over :(');
                shouldReset = true;
            }
        }
        
        if (shouldReset) {
            this.resetGame();
            return true;
        }
        
        this.heroPosition = { row: newRow, col: newCol };
        
        const oldIndex = oldRow * this.size + oldCol;
        const oldPixel = pixels[oldIndex];
        
        if (oldPixel) {
            const hasVillain = oldPixel.querySelector('.villain');
            if (!hasVillain) {
                oldPixel.innerHTML = '';
            } else {
                const villainEl = oldPixel.querySelector('.villain');
                oldPixel.innerHTML = '';
                oldPixel.appendChild(villainEl);
            }
        }
        
        newPixel.appendChild(hero);
        
        return false;
    }

    moveHero(direction) {
        const pixels = document.querySelectorAll('.pixel');
        const hero = document.getElementById('hero');
        
        if (!hero) {
            return;
        }
        
        let newRow = this.heroPosition.row;
        let newCol = this.heroPosition.col;

        switch (direction) {
            case 'ArrowUp':
                if (newRow > 0) newRow--;
                break;
            case 'ArrowDown':
                if (newRow < this.size - 1) newRow++;
                break;
            case 'ArrowLeft':
                if (newCol > 0) newCol--;
                break;
            case 'ArrowRight':
                if (newCol < this.size - 1) newCol++;
                break;
            default:
                return;
        }

        const newIndex = newRow * this.size + newCol;
        const newPixel = pixels[newIndex];

        if (newPixel.classList.contains('wall')) {
            console.log('You hit a wall!');
            return;
        }
        
        const oldRow = this.heroPosition.row;
        const oldCol = this.heroPosition.col;
        
        const villain = newPixel.querySelector('.villain');
        const pointsDiv = document.getElementById('total-points');
        const livesDiv = document.getElementById('total-lives');
        let shouldReset = false;
            
        if (newPixel.classList.contains('treasure')) {
            this.points++;
            pointsDiv.innerText = this.points;
            this.gameBoard.placeVillains(1);
            newPixel.classList.remove('treasure');
            newPixel.innerHTML = '';
            if (this.points === 10) {
                alert('You won the game!');
                shouldReset = true;
            }
        } else if (villain) {
            this.lives--;
            livesDiv.innerText = this.lives;
            this.gameBoard.placeVillains(1);
            if (this.lives <= 0) {
                alert('Game Over :(');
                shouldReset = true;
            }
        }
        
        if (shouldReset) {
            this.resetGame();
            return;
        }
        
        this.heroPosition = { row: newRow, col: newCol };
        
        const oldIndex = oldRow * this.size + oldCol;
        const oldPixel = pixels[oldIndex];
        
        if (oldPixel) {
            const hasVillain = oldPixel.querySelector('.villain');
            if (!hasVillain) {
                oldPixel.innerHTML = '';
            } else {
                const villainEl = oldPixel.querySelector('.villain');
                oldPixel.innerHTML = '';
                oldPixel.appendChild(villainEl);
            }
        }
        
        newPixel.appendChild(hero);
    }

    toggleSettings() {
        const modal = document.getElementById('settings-modal');
        this.isSettingsOpen = !this.isSettingsOpen;
        
        if (this.isSettingsOpen) {
            modal.classList.add('show');
            this.pauseGame();
        } else {
            modal.classList.remove('show');
            this.resumeGame();
        }
    }

    pauseGame() {
        this.isPaused = true;
        this.gameBoard.pause();
        this.updatePauseButton();
    }

    resumeGame() {
        this.isPaused = false;
        this.gameBoard.resume();
        this.updatePauseButton();
    }

    updatePauseButton() {
        const btn = document.getElementById('pause-resume-btn');
        if (this.isPaused) {
            btn.innerText = '继续游戏';
            btn.classList.remove('primary');
            btn.classList.add('success');
        } else {
            btn.innerText = '暂停游戏';
            btn.classList.remove('success');
            btn.classList.add('primary');
        }
    }

    addSettingsListeners() {
        const pauseResumeBtn = document.getElementById('pause-resume-btn');
        const restartBtn = document.getElementById('restart-btn');
        const difficultySelect = document.getElementById('difficulty-select');
        const mouseMoveToggle = document.getElementById('mouse-move-toggle');
        const closeBtn = document.getElementById('close-settings');
        const modal = document.getElementById('settings-modal');

        pauseResumeBtn.addEventListener('click', () => {
            if (this.isPaused) {
                this.resumeGame();
            } else {
                this.pauseGame();
            }
        });

        restartBtn.addEventListener('click', () => {
            this.resetGame();
        });

        difficultySelect.addEventListener('change', (event) => {
            this.setDifficulty(event.target.value);
        });

        mouseMoveToggle.addEventListener('change', (event) => {
            this.mouseMoveEnabled = event.target.checked;
        });

        closeBtn.addEventListener('click', () => {
            this.toggleSettings();
        });

        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                this.toggleSettings();
            }
        });
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.gameBoard.setDifficulty(difficulty);
    }

    resetGame() {
        this.lives = 5;
        this.points = 0;
        this.isPaused = false;
        this.isMoving = false;
        
        const pointsDiv = document.getElementById('total-points');
        const livesDiv = document.getElementById('total-lives');
        pointsDiv.innerText = this.points;
        livesDiv.innerText = this.lives;
        
        this.heroPosition = { row: Math.floor(this.size / 2), col: Math.floor(this.size / 2) };
        this.gameBoard.heroPosition = { row: Math.floor(this.size / 2), col: Math.floor(this.size / 2) };
        
        this.gameBoard.populate(this.size);
        this.gameBoard.placeHero();
        this.gameBoard.placeStars(10);
        this.gameBoard.placeWalls(7);
        
        const difficultySettings = {
            easy: 2,
            normal: 4,
            hard: 7
        };
        this.gameBoard.placeVillains(difficultySettings[this.difficulty]);
        
        this.updatePauseButton();
        
        if (this.isSettingsOpen) {
            this.toggleSettings();
        }
    }
}

const game = new Game(20);
