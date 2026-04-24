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
        this.isMovingToTarget = false;
        this.currentPath = [];
        this.currentPathIndex = 0;
        this.moveInterval = null;
        this.difficulty = 'normal';
        this.addKeyboardListener();
        this.addMouseClickListener();
        this.addSettingsListeners();
    }

    addKeyboardListener() {
        document.addEventListener('keydown', (event) => {
            if (event.key === ' ') {
                event.preventDefault();
                this.toggleSettings();
            } else if (!this.isPaused && !this.isSettingsOpen) {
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
        if (this.moveInterval) {
            clearInterval(this.moveInterval);
            this.moveInterval = null;
        }
        
        const path = this.findPath(this.heroPosition.row, this.heroPosition.col, targetRow, targetCol);
        
        if (path.length === 0) {
            return;
        }
        
        this.isMovingToTarget = true;
        this.currentPath = path;
        this.currentPathIndex = 0;
        
        this.moveInterval = setInterval(() => {
            if (this.isPaused || this.isSettingsOpen) {
                return;
            }
            
            if (!this.isMovingToTarget || this.currentPathIndex >= this.currentPath.length) {
                this.stopMoving();
                return;
            }
            
            this.stepAlongPath();
        }, 80);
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
        
        const queue = [{ row: startRow, col: startCol, path: [] }];
        const visited = new Set();
        visited.add(`${startRow},${startCol}`);
        
        const directions = [
            { row: -1, col: 0 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
            { row: 0, col: 1 },
            { row: -1, col: -1 },
            { row: -1, col: 1 },
            { row: 1, col: -1 },
            { row: 1, col: 1 }
        ];
        
        while (queue.length > 0) {
            const current = queue.shift();
            
            if (current.row === targetRow && current.col === targetCol) {
                return current.path;
            }
            
            for (const dir of directions) {
                const newRow = current.row + dir.row;
                const newCol = current.col + dir.col;
                const key = `${newRow},${newCol}`;
                
                if (isInBounds(newRow, newCol) && !visited.has(key) && !isWall(newRow, newCol)) {
                    visited.add(key);
                    const newPath = [...current.path, { row: newRow, col: newCol }];
                    queue.push({ row: newRow, col: newCol, path: newPath });
                }
            }
        }
        
        return [];
    }

    stepAlongPath() {
        if (this.currentPathIndex >= this.currentPath.length) {
            this.stopMoving();
            return;
        }
        
        const nextPos = this.currentPath[this.currentPathIndex];
        this.moveHeroToPosition(nextPos.row, nextPos.col);
        this.currentPathIndex++;
        
        if (this.currentPathIndex >= this.currentPath.length) {
            this.stopMoving();
        }
    }

    stopMoving() {
        this.isMovingToTarget = false;
        this.currentPath = [];
        this.currentPathIndex = 0;
        if (this.moveInterval) {
            clearInterval(this.moveInterval);
            this.moveInterval = null;
        }
    }

    moveHeroToPosition(newRow, newCol) {
        const pixels = document.querySelectorAll('.pixel');
        const hero = document.getElementById('hero');
        
        const newIndex = newRow * this.size + newCol;
        const newPixel = pixels[newIndex];
        
        if (newPixel.classList.contains('wall')) {
            return;
        }
        
        const oldRow = this.heroPosition.row;
        const oldCol = this.heroPosition.col;
        
        this.heroPosition = { row: newRow, col: newCol };
        
        const villain = newPixel.querySelector('.villain');
        const pointsDiv = document.getElementById('total-points');
        const livesDiv = document.getElementById('total-lives');
        
        if (newPixel.classList.contains('treasure')) {
            this.points++;
            pointsDiv.innerText = this.points;
            this.gameBoard.placeVillains(1);
            newPixel.classList.remove('treasure');
            if (this.points === 10) {
                alert('You won the game!');
                this.resetGame();
                return;
            }
        } else if (villain) {
            this.lives--;
            livesDiv.innerText = this.lives;
            this.gameBoard.placeVillains(1);
            if (this.lives <= 0) {
                alert('Game Over :(');
                this.resetGame();
                return;
            }
        }
        
        const oldIndex = oldRow * this.size + oldCol;
        const oldPixel = pixels[oldIndex];
        oldPixel.innerHTML = '';
        newPixel.appendChild(hero);
    }

    moveHero(direction) {
        if (this.isMovingToTarget) {
            this.stopMoving();
        }
        
        const pixels = document.querySelectorAll('.pixel');
        const hero = document.getElementById('hero');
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

        const villain = newPixel.querySelector('.villain');
        const pointsDiv = document.getElementById('total-points');
        const livesDiv = document.getElementById('total-lives');

        if (newPixel.classList.contains('wall')) {
            console.log('You hit a wall!');
            return;
        } else {
            const oldRow = this.heroPosition.row;
            const oldCol = this.heroPosition.col;
            this.heroPosition = { row: newRow, col: newCol };
            
            if (newPixel.classList.contains('treasure')) {
                this.points++;
                pointsDiv.innerText = this.points;
                this.gameBoard.placeVillains(1);
                newPixel.classList.remove('treasure');
                if (this.points === 10) {
                    alert('You won the game!');
                    this.resetGame();
                    return;
                }
            } else if (villain) {
                this.lives--;
                livesDiv.innerText = this.lives;
                this.gameBoard.placeVillains(1);
                if (this.lives <= 0) {
                    alert('Game Over :(');
                    this.resetGame();
                    return;
                }
            }
            
            const oldIndex = oldRow * this.size + oldCol;
            const oldPixel = pixels[oldIndex];
            oldPixel.innerHTML = '';
            newPixel.appendChild(hero);
        }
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
            if (!this.mouseMoveEnabled && this.isMovingToTarget) {
                this.stopMoving();
            }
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
        this.stopMoving();
        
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
