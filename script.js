// 抽奖系统核心逻辑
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
        this.stoppedCount = 0;
        this.isResultModalOpen = false;

        this.numberContainer = document.getElementById('numberContainer');
        this.poolSizeInput = document.getElementById('poolSize');
        this.recordList = document.getElementById('recordList');

        this.init();
    }

    init() {
        // 初始化数字滚轮
        this.createDigitColumns();
        this.updateDisplay(String(this.currentNumber).padStart(11, '0'));
        
        // 加载历史中奖记录
        this.loadWinners();

        // 绑定事件
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        this.poolSizeInput.addEventListener('change', () => this.updatePoolSize());
        this.recordList.addEventListener('click', (e) => this.handleRecordClick(e));
    }

    createDigitColumns() {
        this.numberContainer.innerHTML = '';
        this.digitColumns = [];

        for (let i = 0; i < 11; i++) {
            const column = document.createElement('div');
            column.className = 'digit-column';
            column.innerHTML = '<div class="digit-roller"></div>';
            this.numberContainer.appendChild(column);
            this.digitColumns.push(column);
        }
    }

    updateDisplay(numberStr) {
        // 更新每个数字列
        this.digitColumns.forEach((column, index) => {
            const digit = numberStr[index];
            const roller = column.querySelector('.digit-roller');
            
            // 创建多个数字用于滚动效果
            let html = '';
            for (let i = 0; i < 15; i++) {
                // 中间3行显示最终数字
                const randomDigit = (i >= 6 && i <= 8) ? digit : this.getRandomDigitForPosition(index);
                html += `<div class="digit">${randomDigit}</div>`;
            }
            roller.innerHTML = html;
            
            // 设置位置到中间数字
            roller.style.transform = `translateY(-${7 * 200}px)`;
        });
    }

    handleKeyPress(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            if (this.isResultModalOpen) {
                closeModal();
                return;
            }
            this.toggleLottery();
        }
    }

    toggleLottery() {
        if (this.isResultModalOpen) {
            return;
        }

        if (this.isRunning) {
            this.stop();
        } else {
            this.start();
        }
    }

    start() {
        this.isRunning = true;
        this.stoppedCount = 0;
        
        // 生成停止顺序（随机打乱）
        this.stopSequence = [...Array(11).keys()].sort(() => Math.random() - 0.5);
        
        // 开始所有列的滚动
        this.digitColumns.forEach(column => {
            column.classList.add('rolling');
            const roller = column.querySelector('.digit-roller');
            roller.classList.remove('stopped');
        });

        this.animate();
    }

    stop() {
        this.isRunning = false;
        
        // 生成最终中奖号码
        this.currentWinner = this.generateWinner();
        const finalNumber = String(this.currentWinner).padStart(11, '0');
        
        // 依次停止每列
        this.stopColumnsSequentially(finalNumber);
        
        // 延迟显示结果弹窗
        setTimeout(() => {
            this.showWinner(finalNumber);
        }, 11 * 200 + 500);
    }

    generateWinner() {
        const randomIndex = Math.floor(Math.random() * this.poolSize);
        return this.poolStart + randomIndex;
    }

    stopColumnsSequentially(finalNumber) {
        this.stopSequence.forEach((colIndex, seqIndex) => {
            setTimeout(() => {
                const column = this.digitColumns[colIndex];
                const roller = column.querySelector('.digit-roller');
                const digit = finalNumber[colIndex];
                
                // 停止滚动
                column.classList.remove('rolling');
                roller.classList.add('stopped');
                
                // 创建最终的数字序列，中间几行都显示最终数字
                let html = '';
                for (let i = 0; i < 15; i++) {
                    // 中间3行（第6、7、8行）显示最终数字，其他显示随机数字
                    const randomDigit = (i >= 6 && i <= 8) ? digit : this.getRandomDigitForPosition(colIndex);
                    html += `<div class="digit">${randomDigit}</div>`;
                }
                roller.innerHTML = html;
                
                // 动画到最终位置（停在中间）
                roller.style.transform = `translateY(-${7 * 200}px)`;
            }, seqIndex * 200);
        });
    }

    animate() {
        if (!this.isRunning) return;

        const now = Date.now();
        if (now - this.lastTime > this.speed) {
            // 更新每个滚动中的列
            this.digitColumns.forEach((column, index) => {
                if (column.classList.contains('rolling')) {
                    const roller = column.querySelector('.digit-roller');
                    const currentY = parseFloat(roller.style.transform.replace('translateY(-', '').replace('px)', '')) || 0;
                    roller.style.transform = `translateY(-${(currentY + 200) % 2800}px)`;
                    
                    // 根据位数生成符合范围的随机数字
                    const digits = roller.querySelectorAll('.digit');
                    digits.forEach((digit, i) => {
                        if (Math.random() > 0.5) {
                            digit.textContent = this.getRandomDigitForPosition(index);
                        }
                    });
                }
            });
            this.lastTime = now;
        }

        this.animationId = requestAnimationFrame(() => this.animate());
    }

    // 根据位数获取符合范围的随机数字
    getRandomDigitForPosition(position) {
        // 编号范围：20260503001-202620260503202605030503200
        // 第1-8位固定：20260503
        const fixedDigits = [2, 0, 2, 6, 0, 5, 0, 3];
        
        if (position < 8) {
            // 前8位完全固定
            return fixedDigits[position];
        } else if (position === 8) {
            // 第9位：0-2
            return Math.floor(Math.random() * 3);
        } else if (position === 9) {
            // 第10位：0-9
            return Math.floor(Math.random() * 10);20260503
        } else {
            // 第11位：0-9
            return Math.floor(Math.random() * 10);
        }
    }

    updatePoolSize() {
        // 编号范围固定为 20260503001-20260503200，不可修改
        this.poolSizeInput.value = `20260503001-20260503200`;
        this.poolSizeInput.disabled = true;
    }

    showWinner(winnerNumber) {
        const winnerNumberDiv = document.getElementById('winnerNumber');
        winnerNumberDiv.textContent = winnerNumber;

        // 显示弹窗
        document.getElementById('resultModal').style.display = 'block';
        this.isResultModalOpen = true;
    }

    saveWinner(winnerNumber) {
        // 从 localStorage 获取已有的中奖记录
        let winners = JSON.parse(localStorage.getItem('lotteryWinners') || '[]');
        
        // 添加新的中奖记录（带时间戳）
        winners.unshift({
            number: winnerNumber,
            time: new Date().toLocaleString('zh-CN')
        });
        
        // 只保留最近20条记录
        if (winners.length > 20) {
            winners = winners.slice(0, 20);
        }
        
        // 保存到 localStorage
        localStorage.setItem('lotteryWinners', JSON.stringify(winners));
        
        // 更新页面显示
        this.loadWinners();
    }

    loadWinners() {
        const winners = JSON.parse(localStorage.getItem('lotteryWinners') || '[]');
        
        if (winners.length === 0) {
            this.recordList.innerHTML = '<p class="no-record">暂无中奖记录</p>';
            return;
        }
        
        // 清空列表
        this.recordList.innerHTML = '';
        
        // 显示中奖记录
        winners.forEach(record => {
            const div = document.createElement('div');
            div.className = 'record-item';
            div.innerHTML = `
                <button class="delete-record-btn" type="button" data-number="${record.number}" aria-label="删除中奖记录 ${record.number}">删除</button>
                <div class="record-main">
                    <span class="number">${record.number}</span>
                    <span class="time">${record.time}</span>
                </div>
            `;
            this.recordList.appendChild(div);
        });
    }

    handleRecordClick(e) {
        const deleteBtn = e.target.closest('.delete-record-btn');
        if (!deleteBtn) return;

        const number = deleteBtn.dataset.number;
        if (!number) return;

        const winners = JSON.parse(localStorage.getItem('lotteryWinners') || '[]');
        const nextWinners = winners.filter(record => record.number !== number);

        localStorage.setItem('lotteryWinners', JSON.stringify(nextWinners));
        this.loadWinners();
    }
}

// 确认中奖并关闭弹窗
function confirmWinner() {
    if (lottery.currentWinner) {
        // 保存中奖记录
        lottery.saveWinner(String(lottery.currentWinner).padStart(11, '0'));
    }
    closeModal();
}

// 关闭弹窗
function closeModal() {
    document.getElementById('resultModal').style.display = 'none';
    lottery.isResultModalOpen = false;
}

// 初始化系统
const lottery = new LotterySystem();
