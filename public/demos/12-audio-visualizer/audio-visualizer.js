class AudioVisualizer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 1200;
        this.height = 700;
        
        // Web Audio API
        this.audioContext = null;
        this.analyser = null;
        this.source = null;
        this.dataArray = null;
        this.bufferLength = 0;
        this.audioElement = null;
        this.microphone = null;
        
        // 可视化参数
        this.mode = 'bars';
        this.sensitivity = 1.5;
        this.smoothing = 0.8;
        this.reactToMusic = true;
        this.showFps = true;
        
        // 粒子系统
        this.particles = [];
        
        // FPS 计算
        this.lastTime = performance.now();
        this.fps = 60;
        this.frameCount = 0;
        this.fpsUpdateTime = 0;
        
        // 历史数据（用于波形）
        this.history = [];
        this.maxHistory = 200;
        
        this.setupCanvas();
        this.setupEventListeners();
        this.initParticles();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    setupEventListeners() {
        document.getElementById('audioFile').addEventListener('change', (e) => {
            this.loadAudioFile(e.target.files[0]);
        });

        document.getElementById('useMicrophone').addEventListener('click', () => {
            this.useMicrophone();
        });

        document.getElementById('play').addEventListener('click', () => {
            if (this.audioElement) this.audioElement.play();
        });

        document.getElementById('pause').addEventListener('click', () => {
            if (this.audioElement) this.audioElement.pause();
        });

        document.getElementById('stop').addEventListener('click', () => {
            if (this.audioElement) {
                this.audioElement.pause();
                this.audioElement.currentTime = 0;
            }
        });

        document.getElementById('volume').addEventListener('input', (e) => {
            const volume = parseInt(e.target.value) / 100;
            if (this.audioElement) this.audioElement.volume = volume;
            document.getElementById('volumeValue').textContent = e.target.value + '%';
        });

        document.getElementById('bars').addEventListener('click', () => {
            this.mode = 'bars';
        });

        document.getElementById('waveform').addEventListener('click', () => {
            this.mode = 'waveform';
        });

        document.getElementById('circular').addEventListener('click', () => {
            this.mode = 'circular';
        });

        document.getElementById('particles').addEventListener('click', () => {
            this.mode = 'particles';
        });

        document.getElementById('scope').addEventListener('click', () => {
            this.mode = 'scope';
        });

        document.getElementById('sensitivity').addEventListener('input', (e) => {
            this.sensitivity = parseFloat(e.target.value);
            document.getElementById('sensitivityValue').textContent = this.sensitivity.toFixed(1);
        });

        document.getElementById('smoothing').addEventListener('input', (e) => {
            this.smoothing = parseFloat(e.target.value);
            document.getElementById('smoothingValue').textContent = this.smoothing.toFixed(2);
            if (this.analyser) this.analyser.smoothingTimeConstant = this.smoothing;
        });

        document.getElementById('showFps').addEventListener('change', (e) => {
            this.showFps = e.target.checked;
        });

        document.getElementById('reactToMusic').addEventListener('change', (e) => {
            this.reactToMusic = e.target.checked;
        });
    }

    loadAudioFile(file) {
        if (!file) return;

        if (this.audioElement) {
            this.audioElement.pause();
        }

        this.audioElement = new Audio();
        this.audioElement.src = URL.createObjectURL(file);
        this.audioElement.volume = 0.5;

        this.setupAudioContext();
        document.getElementById('audioControls').style.display = 'flex';
        document.getElementById('audioInfo').textContent = `已加载: ${file.name}`;
    }

    async useMicrophone() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.microphone = stream;

            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }

            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;
            this.analyser.smoothingTimeConstant = this.smoothing;

            this.source = this.audioContext.createMediaStreamSource(stream);
            this.source.connect(this.analyser);

            this.bufferLength = this.analyser.frequencyBinCount;
            this.dataArray = new Uint8Array(this.bufferLength);

            document.getElementById('audioInfo').textContent = '麦克风已激活';
        } catch (error) {
            alert('无法访问麦克风: ' + error.message);
        }
    }

    setupAudioContext() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = this.smoothing;

        this.source = this.audioContext.createMediaElementSource(this.audioElement);
        this.source.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);

        this.bufferLength = this.analyser.frequencyBinCount;
        this.dataArray = new Uint8Array(this.bufferLength);
    }

    initParticles() {
        const numParticles = 200;
        for (let i = 0; i < numParticles; i++) {
            this.particles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                size: Math.random() * 3 + 1,
                hue: Math.random() * 360
            });
        }
    }

    getAverageVolume() {
        if (!this.dataArray) return 0;
        let sum = 0;
        for (let i = 0; i < this.bufferLength; i++) {
            sum += this.dataArray[i];
        }
        return sum / this.bufferLength / 255;
    }

    drawBars() {
        if (!this.analyser) return;

        this.analyser.getByteFrequencyData(this.dataArray);

        // 渐变背景
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#0a0a0a');
        gradient.addColorStop(1, '#1a1a2e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const barWidth = this.width / this.bufferLength * 2;
        let x = 0;

        for (let i = 0; i < this.bufferLength; i++) {
            const barHeight = (this.dataArray[i] / 255) * this.height * this.sensitivity;
            
            // 彩虹色渐变
            const hue = (i / this.bufferLength) * 360;
            const gradient = this.ctx.createLinearGradient(0, this.height - barHeight, 0, this.height);
            gradient.addColorStop(0, `hsl(${hue}, 100%, 60%)`);
            gradient.addColorStop(1, `hsl(${hue}, 100%, 30%)`);
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x, this.height - barHeight, barWidth, barHeight);

            // 发光效果
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
            this.ctx.fillRect(x, this.height - barHeight, barWidth, barHeight);
            this.ctx.shadowBlur = 0;

            x += barWidth + 1;
        }
    }

    drawWaveform() {
        if (!this.analyser) return;

        this.analyser.getByteTimeDomainData(this.dataArray);

        // 背景
        this.ctx.fillStyle = 'rgba(10, 10, 10, 0.3)';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // 波形
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = '#00ff88';
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#00ff88';

        this.ctx.beginPath();
        const sliceWidth = this.width / this.bufferLength;
        let x = 0;

        for (let i = 0; i < this.bufferLength; i++) {
            const v = this.dataArray[i] / 128.0;
            const y = v * this.height / 2;

            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        this.ctx.stroke();
        this.ctx.shadowBlur = 0;

        // 镜像波形
        this.ctx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
        this.ctx.beginPath();
        x = 0;
        for (let i = 0; i < this.bufferLength; i++) {
            const v = this.dataArray[i] / 128.0;
            const y = this.height - v * this.height / 2;
            
            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
            x += sliceWidth;
        }
        this.ctx.stroke();
    }

    drawCircular() {
        if (!this.analyser) return;

        this.analyser.getByteFrequencyData(this.dataArray);

        // 背景
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.width, this.height);

        const centerX = this.width / 2;
        const centerY = this.height / 2;
        const radius = Math.min(this.width, this.height) * 0.3;

        // 绘制频谱环
        for (let i = 0; i < this.bufferLength; i++) {
            const angle = (i / this.bufferLength) * Math.PI * 2;
            const amplitude = (this.dataArray[i] / 255) * radius * this.sensitivity;
            
            const x1 = centerX + Math.cos(angle) * radius;
            const y1 = centerY + Math.sin(angle) * radius;
            const x2 = centerX + Math.cos(angle) * (radius + amplitude);
            const y2 = centerY + Math.sin(angle) * (radius + amplitude);

            const hue = (i / this.bufferLength) * 360;
            this.ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
            this.ctx.lineWidth = 2;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;

            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.stroke();
        }

        this.ctx.shadowBlur = 0;

        // 中心圆
        const avgVolume = this.getAverageVolume();
        this.ctx.fillStyle = `rgba(255, 255, 255, ${avgVolume})`;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 20 + avgVolume * 30, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawParticles() {
        if (!this.analyser) return;

        this.analyser.getByteFrequencyData(this.dataArray);

        // 背景
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        this.ctx.fillRect(0, 0, this.width, this.height);

        const avgVolume = this.getAverageVolume();
        const bassLevel = this.dataArray.slice(0, 10).reduce((a, b) => a + b, 0) / 10 / 255;

        // 更新和绘制粒子
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            const freq = this.dataArray[Math.floor(i / this.particles.length * this.bufferLength)] / 255;

            if (this.reactToMusic) {
                p.vx += (Math.random() - 0.5) * freq * 2;
                p.vy += (Math.random() - 0.5) * freq * 2;
                p.size = 1 + freq * 5;
            }

            p.x += p.vx;
            p.y += p.vy;

            // 边界碰撞
            if (p.x < 0 || p.x > this.width) p.vx *= -1;
            if (p.y < 0 || p.y > this.height) p.vy *= -1;

            p.x = Math.max(0, Math.min(this.width, p.x));
            p.y = Math.max(0, Math.min(this.height, p.y));

            // 摩擦力
            p.vx *= 0.99;
            p.vy *= 0.99;

            // 绘制粒子
            this.ctx.fillStyle = `hsla(${p.hue + avgVolume * 360}, 100%, 60%, ${freq})`;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = `hsl(${p.hue}, 100%, 50%)`;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }

        this.ctx.shadowBlur = 0;

        // 连接近距离粒子
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const dx = this.particles[i].x - this.particles[j].x;
                const dy = this.particles[i].y - this.particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 100) {
                    this.ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - dist / 100) * 0.3 * avgVolume})`;
                    this.ctx.lineWidth = 1;
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
                    this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
                    this.ctx.stroke();
                }
            }
        }
    }

    drawScope() {
        if (!this.analyser) return;

        this.analyser.getByteTimeDomainData(this.dataArray);

        // 背景
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // 网格
        this.ctx.strokeStyle = 'rgba(0, 255, 136, 0.2)';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= 10; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.width / 10, 0);
            this.ctx.lineTo(i * this.width / 10, this.height);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.height / 10);
            this.ctx.lineTo(this.width, i * this.height / 10);
            this.ctx.stroke();
        }

        // XY 模式（李萨如图形）
        this.ctx.strokeStyle = '#00ff88';
        this.ctx.lineWidth = 2;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#00ff88';

        this.ctx.beginPath();
        for (let i = 0; i < this.bufferLength; i += 2) {
            const x = (this.dataArray[i] / 255) * this.width;
            const y = (this.dataArray[i + 1] / 255) * this.height;

            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }

    updateFps() {
        const now = performance.now();
        this.frameCount++;
        
        if (now - this.fpsUpdateTime > 1000) {
            this.fps = Math.round(this.frameCount * 1000 / (now - this.fpsUpdateTime));
            this.frameCount = 0;
            this.fpsUpdateTime = now;
        }
    }

    animate() {
        this.updateFps();

        switch (this.mode) {
            case 'bars':
                this.drawBars();
                break;
            case 'waveform':
                this.drawWaveform();
                break;
            case 'circular':
                this.drawCircular();
                break;
            case 'particles':
                this.drawParticles();
                break;
            case 'scope':
                this.drawScope();
                break;
        }

        // 显示 FPS
        if (this.showFps) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            this.ctx.font = '16px monospace';
            this.ctx.fillText(`FPS: ${this.fps}`, 20, 30);
        }

        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('audioCanvas');
const visualizer = new AudioVisualizer(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('模式', visualizer.mode);
    perfPanel.setStat('灵敏度', visualizer.sensitivity.toFixed(1));
    perfPanel.setStat('平滑度', visualizer.smoothing.toFixed(2));
    perfPanel.setStat('FPS', visualizer.fps);
}, 1000);
