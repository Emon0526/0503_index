const STORAGE_KEY = 'lotteryWinners';
const DIGIT_COUNT = 11;
const DIGIT_HEIGHT_DESKTOP = 200;
const DIGIT_HEIGHT_MOBILE = 140;
const ROLLER_ITEM_COUNT = 15;
const FINAL_DIGIT_INDEX = 7;

class LotterySystem {
    constructor() {
        this.poolStart = 20260503001;
        this.poolEnd = 20260503200;
        this.poolSize = this.poolEnd - this.poolStart + 1;
        this.isRunning = false;
        this.currentNumber = this.poolStart;
        this.currentWinner = null;
        this.speed = 50;
        this.animationId = null;
        this.lastTime = 0;
        this.digitColumns = [];
        this.stopSequence = [];
        this.isResultModalOpen = false;
        this.modalTimer = null;
        this.usedNumbers = new Set();

        this.numberContainer = document.getElementById('numberContainer');
        this.poolSizeDisplay = document.getElementById('poolSize');
        this.recordList = document.getElementById('recordList');
        this.statusText = document.getElementById('statusText');
        this.toggleButton = document.getElementById('toggleButton');
        this.resetButton = document.getElementById('resetButton');
        this.resultModal = document.getElementById('resultModal');
        this.confirmButton = document.getElementById('confirmButton');

        this.init();
    }

    init() {
        this.createDigitColumns();
        this.updateDisplay(this.formatNumber(this.currentNumber));
        this.loadWinners();
        this.updatePoolInfo();
        this.updateActionState();

        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        this.recordList.addEventListener('click', (e) => this.handleRecordClick(e));
        this.toggleButton.addEventListener('click', () => this.toggleLottery());
        this.resetButton.addEventListener('click', () => this.resetRecords());
        this.confirmButton.addEventListener('click', () => confirmWinner());
    }

    createDigitColumns() {
        this.numberContainer.innerHTML = '';
        this.digitColumns = [];

        for (let i = 0; i < DIGIT_COUNT; i += 1) {
            const column = document.createElement('div');
            column.className = 'digit-column';
            column.innerHTML = '<div class="digit-roller"></div>';
            this.numberContainer.appendChild(column);
            this.digitColumns.push(column);
        }
    }

    formatNumber(value) {
        return String(value).padStart(DIGIT_COUNT, '0');
    }

    getDigitHeight() {
        return window.innerWidth <= 720 ? DIGIT_HEIGHT_MOBILE : DIGIT_HEIGHT_DESKTOP;
    }

    getFinalOffset() {
        return FINAL_DIGIT_INDEX * this.getDigitHeight();
    }

    getRollerCycleHeight() {
        return (ROLLER_ITEM_COUNT - 1) * this.getDigitHeight();
    }

    buildDigitsMarkup(targetDigit, position) {
        let html = '';

        for (let i = 0; i < ROLLER_ITEM_COUNT; i += 1) {
            const digit = i >= 6 && i <= 8 ? targetDigit : this.getRandomDigitForPosition(position);
            html += `<div class="digit">${digit}</div>`;
        }

        return html;
    }

    updateDisplay(numberStr) {
        this.digitColumns.forEach((column, index) => {
            const roller = column.querySelector('.digit-roller');
            roller.innerHTML = this.buildDigitsMarkup(numberStr[index], index);
            roller.style.transform = `translateY(-${this.getFinalOffset()}px)`;
        });
    }

    handleKeyPress(e) {
        if (e.code !== 'Space') {
            return;
        }

        if (this.isResultModalOpen) {
            e.preventDefault();
            confirmWinner();
            return;
        }

        const isTyping = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(document.activeElement?.tagName);
        if (isTyping && document.activeElement !== this.toggleButton) {
            return;
        }

        e.preventDefault();
        this.toggleLottery();
    }

    toggleLottery() {
        if (this.isResultModalOpen || this.getRemainingCount() === 0) {
            return;
        }

        if (this.isRunning) {
            this.stop();
            return;
        }

        this.start();
    }

    start() {
        if (this.getRemainingCount() === 0) {
            this.updateStatus('号码已全部抽完，请先清空记录后重新开始。');
            this.updateActionState();
            return;
        }

        this.isRunning = true;
        this.currentWinner = null;
        this.lastTime = 0;
        this.stopSequence = this.shuffle([...Array(DIGIT_COUNT).keys()]);

        this.digitColumns.forEach((column) => {
            column.classList.add('rolling');
            column.querySelector('.digit-roller').classList.remove('stopped');
        });

        this.updateStatus(`抽奖进行中，剩余 ${this.getRemainingCount()} 个号码待抽取`);
        this.updateActionState();
        this.animate();
    }

    stop() {
        this.isRunning = false;
        this.cancelAnimationLoop();
        this.currentWinner = this.generateWinner();

        if (this.currentWinner === null) {
            this.updateStatus('号码已全部抽完，请先清空记录后重新开始。');
            this.updateActionState();
            return;
        }

        const finalNumber = this.formatNumber(this.currentWinner);
        this.stopColumnsSequentially(finalNumber);

        window.clearTimeout(this.modalTimer);
        this.modalTimer = window.setTimeout(() => {
            this.showWinner(finalNumber);
        }, DIGIT_COUNT * 200 + 500);

        this.updateActionState();
    }

    cancelAnimationLoop() {
        if (this.animationId !== null) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    generateWinner() {
        const availableNumbers = [];

        for (let number = this.poolStart; number <= this.poolEnd; number += 1) {
            const formatted = this.formatNumber(number);
            if (!this.usedNumbers.has(formatted)) {
                availableNumbers.push(number);
            }
        }

        if (availableNumbers.length === 0) {
            return null;
        }

        const randomIndex = Math.floor(Math.random() * availableNumbers.length);
        return availableNumbers[randomIndex];
    }

    stopColumnsSequentially(finalNumber) {
        this.stopSequence.forEach((colIndex, seqIndex) => {
            window.setTimeout(() => {
                const column = this.digitColumns[colIndex];
                const roller = column.querySelector('.digit-roller');
                column.classList.remove('rolling');
                roller.classList.add('stopped');
                roller.innerHTML = this.buildDigitsMarkup(finalNumber[colIndex], colIndex);
                roller.style.transform = `translateY(-${this.getFinalOffset()}px)`;
            }, seqIndex * 200);
        });
    }

    animate() {
        if (!this.isRunning) {
            return;
        }

        const now = Date.now();
        if (now - this.lastTime > this.speed) {
            this.digitColumns.forEach((column, index) => {
                if (!column.classList.contains('rolling')) {
                    return;
                }

                const roller = column.querySelector('.digit-roller');
                const currentValue = Number.parseFloat(
                    roller.style.transform.replace('translateY(-', '').replace('px)', '')
                ) || 0;
                const nextOffset = (currentValue + this.getDigitHeight()) % this.getRollerCycleHeight();
                roller.style.transform = `translateY(-${nextOffset}px)`;

                roller.querySelectorAll('.digit').forEach((digitNode) => {
                    if (Math.random() > 0.5) {
                        digitNode.textContent = this.getRandomDigitForPosition(index);
                    }
                });
            });

            this.lastTime = now;
        }

        this.animationId = requestAnimationFrame(() => this.animate());
    }

    getRandomDigitForPosition(position) {
        const fixedDigits = [2, 0, 2, 6, 0, 5, 0, 3];

        if (position < 8) {
            return fixedDigits[position];
        }

        if (position === 8) {
            return Math.floor(Math.random() * 3);
        }

        return Math.floor(Math.random() * 10);
    }

    updatePoolInfo() {
        this.poolSizeDisplay.textContent = `${this.poolStart} - ${this.poolEnd}`;
        this.updateStatus(`剩余抽奖号码 ${this.getRemainingCount()} 个`);
    }

    getRemainingCount() {
        return this.poolSize - this.usedNumbers.size;
    }

    updateStatus(message) {
        this.statusText.textContent = message;
    }

    updateActionState() {
        const remainingCount = this.getRemainingCount();
        this.toggleButton.textContent = this.isRunning ? '停止抽奖' : '开始抽奖';
        this.toggleButton.disabled = !this.isRunning && remainingCount === 0;
        this.resetButton.disabled = this.isRunning || this.usedNumbers.size === 0;
    }

    showWinner(winnerNumber) {
        document.getElementById('winnerNumber').textContent = winnerNumber;
        this.resultModal.style.display = 'block';
        this.resultModal.setAttribute('aria-hidden', 'false');
        this.isResultModalOpen = true;
        this.confirmButton.focus();
        this.updateStatus(`本次中奖号码：${winnerNumber}`);
        this.updateActionState();
    }

    buildRecordEntry(winnerNumber) {
        return {
            id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
            number: winnerNumber,
            time: new Date().toLocaleString('zh-CN')
        };
    }

    getStoredWinners() {
        const winners = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return winners.map((record, index) => ({
            id: record.id || `${record.number}-${record.time || 'legacy'}-${index}`,
            number: String(record.number),
            time: record.time || '历史记录'
        }));
    }

    saveWinner(winnerNumber) {
        const winners = this.getStoredWinners();
        winners.unshift(this.buildRecordEntry(winnerNumber));

        localStorage.setItem(STORAGE_KEY, JSON.stringify(winners.slice(0, 20)));
        this.loadWinners();
    }

    loadWinners() {
        const winners = this.getStoredWinners();
        this.usedNumbers = new Set(winners.map((record) => record.number));

        if (winners.length === 0) {
            this.recordList.innerHTML = '<p class="no-record">暂无中奖记录</p>';
            this.updatePoolInfo();
            this.updateActionState();
            return;
        }

        this.recordList.innerHTML = '';

        winners.forEach((record) => {
            const div = document.createElement('div');
            div.className = 'record-item';
            div.innerHTML = `
                <button class="delete-record-btn" type="button" data-id="${record.id}" aria-label="删除中奖记录 ${record.number}">删除</button>
                <div class="record-main">
                    <span class="number">${record.number}</span>
                    <span class="time">${record.time}</span>
                </div>
            `;
            this.recordList.appendChild(div);
        });

        this.updatePoolInfo();
        this.updateActionState();
    }

    handleRecordClick(e) {
        const deleteBtn = e.target.closest('.delete-record-btn');
        if (!deleteBtn) {
            return;
        }

        const recordId = deleteBtn.dataset.id;
        if (!recordId) {
            return;
        }

        const winners = this.getStoredWinners();
        const nextWinners = winners.filter((record) => record.id !== recordId);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextWinners));
        this.loadWinners();
    }

    resetRecords() {
        if (this.isRunning) {
            return;
        }

        localStorage.removeItem(STORAGE_KEY);
        this.currentWinner = null;
        this.loadWinners();
    }

    shuffle(items) {
        const next = [...items];

        for (let i = next.length - 1; i > 0; i -= 1) {
            const randomIndex = Math.floor(Math.random() * (i + 1));
            [next[i], next[randomIndex]] = [next[randomIndex], next[i]];
        }

        return next;
    }
}

function confirmWinner() {
    if (lottery.currentWinner) {
        const winnerNumber = lottery.formatNumber(lottery.currentWinner);
        const isAlreadySaved = lottery.getStoredWinners().some((record) => record.number === winnerNumber);

        if (!isAlreadySaved) {
            lottery.saveWinner(winnerNumber);
        }
    }
    closeModal();
}

function closeModal() {
    document.getElementById('resultModal').style.display = 'none';
    document.getElementById('resultModal').setAttribute('aria-hidden', 'true');
    lottery.isResultModalOpen = false;
    lottery.currentWinner = null;
    lottery.updatePoolInfo();
    lottery.updateActionState();
}

const lottery = new LotterySystem();
