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
        this.targetPosition = null;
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
        
        this.isMovingToTarget = true;
        this.targetPosition = { row: targetRow, col: targetCol };
        
        this.moveInterval = setInterval(() => {
            if (this.isPaused || this.isSettingsOpen) {
                return;
            }
            
            if (!this.isMovingToTarget || !this.targetPosition) {
                clearInterval(this.moveInterval);
                this.moveInterval = null;
                return;
            }
            
            if (this.heroPosition.row === this.targetPosition.row && 
                this.heroPosition.col === this.targetPosition.col) {
                this.isMovingToTarget = false;
                this.targetPosition = null;
                clearInterval(this.moveInterval);
                this.moveInterval = null;
                return;
            }
            
            this.stepTowardsTarget();
        }, 100);
    }

    stepTowardsTarget() {
        if (!this.targetPosition) return;
        
        const pixels = document.querySelectorAll('.pixel');
        const hero = document.getElementById('hero');
        
        let newRow = this.heroPosition.row;
        let newCol = this.heroPosition.col;
        
        const rowDiff = this.targetPosition.row - this.heroPosition.row;
        const colDiff = this.targetPosition.col - this.heroPosition.col;
        
        if (rowDiff > 0) {
            newRow++;
        } else if (rowDiff < 0) {
            newRow--;
        } else if (colDiff > 0) {
            newCol++;
        } else if (colDiff < 0) {
            newCol--;
        }
        
        const newIndex = newRow * this.size + newCol;
        const newPixel = pixels[newIndex];
        
        if (newPixel.classList.contains('wall')) {
            this.isMovingToTarget = false;
            this.targetPosition = null;
            if (this.moveInterval) {
                clearInterval(this.moveInterval);
                this.moveInterval = null;
            }
            return;
        }
        
        const villain = newPixel.querySelector('.villain');
        const pointsDiv = document.getElementById('total-points');
        const livesDiv = document.getElementById('total-lives');
        
        this.heroPosition = { row: newRow, col: newCol };
        
        if (newPixel.classList.contains('treasure')) {
            this.points++;
            pointsDiv.innerText = this.points;
            this.gameBoard.placeVillains(1);
            newPixel.classList.remove('treasure');
            if (this.points === 10) {
                alert('You won the game!');
                this.resetGame();
            }
        } else if (villain) {
            this.lives--;
            livesDiv.innerText = this.lives;
            this.gameBoard.placeVillains(1);
            if (this.lives <= 0) {
                alert('Game Over :(');
                this.resetGame();
            }
        }
        
        const oldIndex = newRow * this.size + newCol;
        const oldPixel = pixels[oldIndex];
        oldPixel.innerHTML = '';
        newPixel.appendChild(hero);
    }

    moveHero(direction) {
        if (this.isMovingToTarget) {
            this.isMovingToTarget = false;
            this.targetPosition = null;
            if (this.moveInterval) {
                clearInterval(this.moveInterval);
                this.moveInterval = null;
            }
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
            this.heroPosition = { row: newRow, col: newCol };
            if (newPixel.classList.contains('treasure')) {
                this.points++;
                pointsDiv.innerText = this.points;
                this.gameBoard.placeVillains(1);
                newPixel.classList.remove('treasure');
                if (this.points === 10) {
                    alert('You won the game!');
                    this.resetGame();
                }
            } else if (villain) {
                this.lives--;
                livesDiv.innerText = this.lives;
                this.gameBoard.placeVillains(1);
                if (this.lives <= 0) {
                    alert('Game Over :(');
                    this.resetGame();
                }
            }
        }

        const oldPixel = pixels[this.heroPosition.row * this.size + this.heroPosition.col];
        oldPixel.innerHTML = '';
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
            if (!this.mouseMoveEnabled && this.isMovingToTarget) {
                this.isMovingToTarget = false;
                this.targetPosition = null;
                if (this.moveInterval) {
                    clearInterval(this.moveInterval);
                    this.moveInterval = null;
                }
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
        this.isMovingToTarget = false;
        this.targetPosition = null;
        
        if (this.moveInterval) {
            clearInterval(this.moveInterval);
            this.moveInterval = null;
        }
        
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
