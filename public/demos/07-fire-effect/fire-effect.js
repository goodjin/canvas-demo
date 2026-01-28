class FireParticle {
    constructor(x, y, config) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * config.spread;
        this.vy = -Math.random() * config.rise - 1;
        this.life = config.lifetime;
        this.maxLife = config.lifetime;
        this.size = Math.random() * config.maxSize + config.minSize;
        this.color = config.colorFunc(0);
        this.alpha = 1;
    }

    update(wind, config) {
        this.vx += wind;
        this.x += this.vx;
        this.y += this.vy;
        this.vy += config.gravity;
        this.life--;

        // 更新颜色和透明度
        const lifeRatio = this.life / this.maxLife;
        this.alpha = lifeRatio;
        this.color = config.colorFunc(1 - lifeRatio);
        
        // 尺寸变化
        if (config.shrink) {
            this.size *= 0.98;
        } else {
            this.size *= 1.02;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        
        // 径向渐变
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(0.5, this.color.replace('rgb', 'rgba').replace(')', ', 0.5)'));
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    isDead() {
        return this.life <= 0 || this.size < 0.5;
    }
}

class FireworksParticle {
    constructor(x, y, hue) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 8 + 2;
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * velocity;
        this.vy = Math.sin(angle) * velocity;
        this.life = 80;
        this.maxLife = 80;
        this.hue = hue;
        this.brightness = 100;
        this.size = Math.random() * 3 + 2;
        this.trail = [];
        this.trailLength = 10;
    }

    update() {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.trailLength) {
            this.trail.shift();
        }

        this.vx *= 0.98;
        this.vy *= 0.98;
        this.vy += 0.15; // 重力
        
        this.x += this.vx;
        this.y += this.vy;
        this.life--;

        this.brightness = (this.life / this.maxLife) * 100;
    }

    draw(ctx) {
        // 绘制拖尾
        ctx.strokeStyle = `hsla(${this.hue}, 100%, ${this.brightness}%, ${this.life / this.maxLife})`;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        
        if (this.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
        }

        // 绘制粒子
        ctx.fillStyle = `hsl(${this.hue}, 100%, ${this.brightness}%)`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = `hsl(${this.hue}, 100%, 50%)`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    isDead() {
        return this.life <= 0;
    }
}

class FireEffect {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.mode = 'fire';
        this.emissionRate = 10;
        this.lifetime = 100;
        this.wind = 0;
        this.interactive = true;
        this.mouseX = this.canvas.width / 2;
        this.mouseY = this.canvas.height - 100;
        this.sources = [];

        this.setupCanvas();
        this.setupEventListeners();
        this.initFireMode();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = Math.min(1400, window.innerWidth - 100);
        this.canvas.height = 800;

        window.addEventListener('resize', () => {
            this.canvas.width = Math.min(1400, window.innerWidth - 100);
        });
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        this.canvas.addEventListener('click', (e) => {
            if (this.mode === 'fireworks') {
                const rect = this.canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                this.createFirework(x, y);
            }
        });

        document.getElementById('fire').addEventListener('click', () => {
            this.mode = 'fire';
            this.particles = [];
            this.initFireMode();
        });

        document.getElementById('smoke').addEventListener('click', () => {
            this.mode = 'smoke';
            this.particles = [];
            this.initSmokeMode();
        });

        document.getElementById('plasma').addEventListener('click', () => {
            this.mode = 'plasma';
            this.particles = [];
            this.initPlasmaMode();
        });

        document.getElementById('fireworks').addEventListener('click', () => {
            this.mode = 'fireworks';
            this.particles = [];
        });

        document.getElementById('emission').addEventListener('input', (e) => {
            this.emissionRate = parseInt(e.target.value);
            document.getElementById('emissionValue').textContent = this.emissionRate;
        });

        document.getElementById('lifetime').addEventListener('input', (e) => {
            this.lifetime = parseInt(e.target.value);
            document.getElementById('lifetimeValue').textContent = this.lifetime;
        });

        document.getElementById('wind').addEventListener('input', (e) => {
            this.wind = parseFloat(e.target.value);
            document.getElementById('windValue').textContent = this.wind.toFixed(1);
        });

        document.getElementById('interactive').addEventListener('change', (e) => {
            this.interactive = e.target.checked;
        });
    }

    initFireMode() {
        this.config = {
            spread: 2,
            rise: 3,
            lifetime: this.lifetime,
            maxSize: 25,
            minSize: 10,
            gravity: -0.05,
            shrink: false,
            colorFunc: (t) => {
                // 火焰颜色：黄色 -> 橙色 -> 红色 -> 深红
                if (t < 0.3) {
                    return `rgb(255, 255, ${Math.floor(200 * (1 - t / 0.3))})`;
                } else if (t < 0.6) {
                    return `rgb(255, ${Math.floor(200 * (1 - (t - 0.3) / 0.3))}, 0)`;
                } else {
                    return `rgb(${Math.floor(255 * (1 - (t - 0.6) / 0.4))}, 0, 0)`;
                }
            }
        };

        // 创建火源
        this.sources = [];
        const numSources = 5;
        for (let i = 0; i < numSources; i++) {
            this.sources.push({
                x: (this.canvas.width / (numSources + 1)) * (i + 1),
                y: this.canvas.height - 50
            });
        }
    }

    initSmokeMode() {
        this.config = {
            spread: 3,
            rise: 2,
            lifetime: this.lifetime * 1.5,
            maxSize: 40,
            minSize: 20,
            gravity: -0.02,
            shrink: false,
            colorFunc: (t) => {
                const gray = Math.floor(150 * (1 - t));
                return `rgb(${gray}, ${gray}, ${gray})`;
            }
        };

        this.sources = [{ x: this.canvas.width / 2, y: this.canvas.height - 50 }];
    }

    initPlasmaMode() {
        this.config = {
            spread: 4,
            rise: 2,
            lifetime: this.lifetime,
            maxSize: 30,
            minSize: 15,
            gravity: 0,
            shrink: true,
            colorFunc: (t) => {
                const hue = (t * 360 + Date.now() * 0.1) % 360;
                return `hsl(${hue}, 100%, 60%)`;
            }
        };

        this.sources = [];
        const numSources = 8;
        for (let i = 0; i < numSources; i++) {
            const angle = (i / numSources) * Math.PI * 2;
            const radius = 200;
            this.sources.push({
                x: this.canvas.width / 2 + Math.cos(angle) * radius,
                y: this.canvas.height / 2 + Math.sin(angle) * radius
            });
        }
    }

    createFirework(x, y) {
        const hue = Math.random() * 360;
        const particleCount = 100;
        
        for (let i = 0; i < particleCount; i++) {
            this.particles.push(new FireworksParticle(x, y, hue));
        }
    }

    update() {
        // 更新配置
        if (this.mode !== 'fireworks') {
            this.config.lifetime = this.lifetime;
        }

        // 发射粒子
        if (this.mode !== 'fireworks') {
            const sources = this.interactive ? 
                [{ x: this.mouseX, y: this.mouseY }] : 
                this.sources;

            for (let source of sources) {
                for (let i = 0; i < this.emissionRate; i++) {
                    this.particles.push(new FireParticle(source.x, source.y, this.config));
                }
            }
        }

        // 更新粒子
        for (let particle of this.particles) {
            if (this.mode === 'fireworks') {
                particle.update();
            } else {
                particle.update(this.wind * 0.01, this.config);
            }
        }

        // 移除死亡粒子
        this.particles = this.particles.filter(p => !p.isDead());
    }

    draw() {
        // 清空画布（使用半透明创建拖尾效果）
        if (this.mode === 'fireworks') {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        } else {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        }
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制粒子
        for (let particle of this.particles) {
            particle.draw(this.ctx);
        }

        // 绘制信息
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.font = '14px monospace';
        this.ctx.fillText(`模式: ${this.mode}`, 20, 30);
        this.ctx.fillText(`粒子数: ${this.particles.length}`, 20, 50);
        
        if (this.mode === 'fireworks') {
            this.ctx.fillText('点击画布发射烟花', 20, 70);
        } else if (this.interactive) {
            this.ctx.fillText('移动鼠标改变发射源', 20, 70);
        }
    }

    animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('fireCanvas');
const effect = new FireEffect(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('模式', effect.mode);
    perfPanel.setStat('粒子', effect.particles.length);
    perfPanel.setStat('发射率', effect.emissionRate);
    perfPanel.setStat('寿命', effect.lifetime);
}, 1000);
