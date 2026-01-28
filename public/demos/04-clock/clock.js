class AnimatedClock {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.style = 'classic';
        this.showNumbers = true;
        this.showTicks = true;
        this.showSeconds = true;
        
        this.setupCanvas();
        this.setupEventListeners();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = 600;
        this.canvas.height = 600;
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;
        this.radius = Math.min(this.centerX, this.centerY) - 40;
    }

    setupEventListeners() {
        document.getElementById('classic').addEventListener('click', () => {
            this.style = 'classic';
        });

        document.getElementById('modern').addEventListener('click', () => {
            this.style = 'modern';
        });

        document.getElementById('minimal').addEventListener('click', () => {
            this.style = 'minimal';
        });

        document.getElementById('showNumbers').addEventListener('change', (e) => {
            this.showNumbers = e.target.checked;
        });

        document.getElementById('showTicks').addEventListener('change', (e) => {
            this.showTicks = e.target.checked;
        });

        document.getElementById('showSeconds').addEventListener('change', (e) => {
            this.showSeconds = e.target.checked;
        });
    }

    drawClassicClock(now) {
        const ctx = this.ctx;
        
        // 清空画布
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 背景渐变
        const gradient = ctx.createRadialGradient(
            this.centerX, this.centerY, 0,
            this.centerX, this.centerY, this.radius
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(1, '#f0f0f0');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // 外圈
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // 刻度
        if (this.showTicks) {
            for (let i = 0; i < 60; i++) {
                const angle = (i * 6 - 90) * Math.PI / 180;
                const isHour = i % 5 === 0;
                const startRadius = this.radius - (isHour ? 20 : 10);
                const endRadius = this.radius;
                
                ctx.strokeStyle = '#333';
                ctx.lineWidth = isHour ? 3 : 1;
                ctx.beginPath();
                ctx.moveTo(
                    this.centerX + Math.cos(angle) * startRadius,
                    this.centerY + Math.sin(angle) * startRadius
                );
                ctx.lineTo(
                    this.centerX + Math.cos(angle) * endRadius,
                    this.centerY + Math.sin(angle) * endRadius
                );
                ctx.stroke();
            }
        }
        
        // 数字
        if (this.showNumbers) {
            ctx.fillStyle = '#333';
            ctx.font = 'bold 32px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            for (let i = 1; i <= 12; i++) {
                const angle = (i * 30 - 90) * Math.PI / 180;
                const x = this.centerX + Math.cos(angle) * (this.radius - 50);
                const y = this.centerY + Math.sin(angle) * (this.radius - 50);
                ctx.fillText(i.toString(), x, y);
            }
        }
        
        // 时分秒
        const hours = now.getHours() % 12;
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const milliseconds = now.getMilliseconds();
        
        // 时针
        const hourAngle = ((hours + minutes / 60) * 30 - 90) * Math.PI / 180;
        this.drawHand(hourAngle, this.radius * 0.5, 8, '#333');
        
        // 分针
        const minuteAngle = ((minutes + seconds / 60) * 6 - 90) * Math.PI / 180;
        this.drawHand(minuteAngle, this.radius * 0.7, 6, '#555');
        
        // 秒针
        if (this.showSeconds) {
            const secondAngle = ((seconds + milliseconds / 1000) * 6 - 90) * Math.PI / 180;
            this.drawHand(secondAngle, this.radius * 0.85, 2, '#e74c3c');
        }
        
        // 中心点
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, 10, 0, Math.PI * 2);
        ctx.fill();
    }

    drawModernClock(now) {
        const ctx = this.ctx;
        
        // 清空画布
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 背景
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // 发光效果
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#3498db';
        
        // 刻度（现代风格）
        if (this.showTicks) {
            for (let i = 0; i < 12; i++) {
                const angle = (i * 30 - 90) * Math.PI / 180;
                const radius = this.radius - 30;
                
                ctx.fillStyle = '#3498db';
                ctx.beginPath();
                ctx.arc(
                    this.centerX + Math.cos(angle) * radius,
                    this.centerY + Math.sin(angle) * radius,
                    5,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        }
        
        ctx.shadowBlur = 0;
        
        // 数字（数字时钟显示）
        if (this.showNumbers) {
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            
            ctx.fillStyle = '#ecf0f1';
            ctx.font = 'bold 48px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${hours}:${minutes}:${seconds}`, this.centerX, this.centerY + 100);
        }
        
        // 时分秒
        const hours = now.getHours() % 12;
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const milliseconds = now.getMilliseconds();
        
        // 时针（粗圆形）
        const hourAngle = ((hours + minutes / 60) * 30 - 90) * Math.PI / 180;
        ctx.strokeStyle = '#ecf0f1';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ecf0f1';
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.centerY);
        ctx.lineTo(
            this.centerX + Math.cos(hourAngle) * (this.radius * 0.4),
            this.centerY + Math.sin(hourAngle) * (this.radius * 0.4)
        );
        ctx.stroke();
        
        // 分针
        const minuteAngle = ((minutes + seconds / 60) * 6 - 90) * Math.PI / 180;
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 8;
        ctx.shadowColor = '#3498db';
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.centerY);
        ctx.lineTo(
            this.centerX + Math.cos(minuteAngle) * (this.radius * 0.6),
            this.centerY + Math.sin(minuteAngle) * (this.radius * 0.6)
        );
        ctx.stroke();
        
        // 秒针
        if (this.showSeconds) {
            const secondAngle = ((seconds + milliseconds / 1000) * 6 - 90) * Math.PI / 180;
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#e74c3c';
            ctx.beginPath();
            ctx.moveTo(this.centerX, this.centerY);
            ctx.lineTo(
                this.centerX + Math.cos(secondAngle) * (this.radius * 0.75),
                this.centerY + Math.sin(secondAngle) * (this.radius * 0.75)
            );
            ctx.stroke();
        }
        
        ctx.shadowBlur = 0;
        
        // 中心点
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, 8, 0, Math.PI * 2);
        ctx.fill();
    }

    drawMinimalClock(now) {
        const ctx = this.ctx;
        
        // 清空画布
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 简单圆圈
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // 四个主要刻度
        if (this.showTicks) {
            ctx.fillStyle = '#333';
            for (let i of [0, 3, 6, 9]) {
                const angle = (i * 30 - 90) * Math.PI / 180;
                const x = this.centerX + Math.cos(angle) * (this.radius - 15);
                const y = this.centerY + Math.sin(angle) * (this.radius - 15);
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        
        // 时分秒
        const hours = now.getHours() % 12;
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const milliseconds = now.getMilliseconds();
        
        // 时针（极简细线）
        const hourAngle = ((hours + minutes / 60) * 30 - 90) * Math.PI / 180;
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.centerY);
        ctx.lineTo(
            this.centerX + Math.cos(hourAngle) * (this.radius * 0.4),
            this.centerY + Math.sin(hourAngle) * (this.radius * 0.4)
        );
        ctx.stroke();
        
        // 分针
        const minuteAngle = ((minutes + seconds / 60) * 6 - 90) * Math.PI / 180;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.centerY);
        ctx.lineTo(
            this.centerX + Math.cos(minuteAngle) * (this.radius * 0.7),
            this.centerY + Math.sin(minuteAngle) * (this.radius * 0.7)
        );
        ctx.stroke();
        
        // 秒针
        if (this.showSeconds) {
            const secondAngle = ((seconds + milliseconds / 1000) * 6 - 90) * Math.PI / 180;
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(this.centerX, this.centerY);
            ctx.lineTo(
                this.centerX + Math.cos(secondAngle) * (this.radius * 0.85),
                this.centerY + Math.sin(secondAngle) * (this.radius * 0.85)
            );
            ctx.stroke();
        }
        
        // 中心点
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    drawHand(angle, length, width, color) {
        const ctx = this.ctx;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.centerY);
        ctx.lineTo(
            this.centerX + Math.cos(angle) * length,
            this.centerY + Math.sin(angle) * length
        );
        ctx.stroke();
    }

    animate() {
        const now = new Date();
        
        switch (this.style) {
            case 'classic':
                this.drawClassicClock(now);
                break;
            case 'modern':
                this.drawModernClock(now);
                break;
            case 'minimal':
                this.drawMinimalClock(now);
                break;
        }
        
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('clockCanvas');
const clock = new AnimatedClock(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('样式', clock.style);
    perfPanel.setStat('数字', clock.showNumbers ? '显示' : '隐藏');
    perfPanel.setStat('刻度', clock.showTicks ? '显示' : '隐藏');
    perfPanel.setStat('秒针', clock.showSeconds ? '显示' : '隐藏');
}, 1000);
