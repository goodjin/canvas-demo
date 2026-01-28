class Particle {
    constructor(x, y, canvas) {
        this.x = x;
        this.y = y;
        this.canvas = canvas;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.radius = Math.random() * 3 + 2;
        this.color = `hsl(${Math.random() * 360}, 70%, 60%)`;
        this.life = 1;
        this.decay = Math.random() * 0.001 + 0.001;
    }

    update(gravity, particles) {
        // 应用速度
        this.x += this.vx;
        this.y += this.vy;

        // 应用重力
        if (gravity) {
            this.vy += 0.1;
        }

        // 边界碰撞
        if (this.x + this.radius > this.canvas.width || this.x - this.radius < 0) {
            this.vx *= -0.8;
            this.x = Math.max(this.radius, Math.min(this.canvas.width - this.radius, this.x));
        }

        if (this.y + this.radius > this.canvas.height || this.y - this.radius < 0) {
            this.vy *= -0.8;
            this.y = Math.max(this.radius, Math.min(this.canvas.height - this.radius, this.y));
        }

        // 粒子间碰撞检测
        for (let particle of particles) {
            if (particle === this) continue;
            
            const dx = particle.x - this.x;
            const dy = particle.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < this.radius + particle.radius) {
                const angle = Math.atan2(dy, dx);
                const sin = Math.sin(angle);
                const cos = Math.cos(angle);

                // 简单弹性碰撞
                const vx1 = this.vx * cos + this.vy * sin;
                const vy1 = this.vy * cos - this.vx * sin;
                const vx2 = particle.vx * cos + particle.vy * sin;
                const vy2 = particle.vy * cos - particle.vx * sin;

                this.vx = vx2 * cos - vy1 * sin;
                this.vy = vy1 * cos + vx2 * sin;
                particle.vx = vx1 * cos - vy2 * sin;
                particle.vy = vy2 * cos + vx1 * sin;
            }
        }

        // 生命值衰减
        this.life -= this.decay;

        // 摩擦力
        this.vx *= 0.99;
        this.vy *= 0.99;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // 添加发光效果
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.fill();
        ctx.restore();
    }

    isDead() {
        return this.life <= 0;
    }
}

class ParticleSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.gravity = false;
        this.connectParticles = true;
        this.mouseX = 0;
        this.mouseY = 0;
        
        this.setupCanvas();
        this.setupEventListeners();
        this.addParticles(100);
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = Math.min(1200, window.innerWidth - 100);
        this.canvas.height = 600;
        
        window.addEventListener('resize', () => {
            this.canvas.width = Math.min(1200, window.innerWidth - 100);
        });
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            for (let i = 0; i < 10; i++) {
                this.particles.push(new Particle(x, y, this.canvas));
            }
        });

        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        document.getElementById('addParticles').addEventListener('click', () => {
            this.addParticles(50);
        });

        document.getElementById('clearParticles').addEventListener('click', () => {
            this.particles = [];
        });

        document.getElementById('toggleGravity').addEventListener('click', () => {
            this.gravity = !this.gravity;
        });

        document.getElementById('toggleConnect').addEventListener('click', () => {
            this.connectParticles = !this.connectParticles;
        });
    }

    addParticles(count) {
        for (let i = 0; i < count; i++) {
            const x = Math.random() * this.canvas.width;
            const y = Math.random() * this.canvas.height;
            this.particles.push(new Particle(x, y, this.canvas));
        }
    }

    drawConnections() {
        if (!this.connectParticles) return;

        const maxDistance = 100;
        
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const dx = this.particles[i].x - this.particles[j].x;
                const dy = this.particles[i].y - this.particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < maxDistance) {
                    this.ctx.save();
                    this.ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - distance / maxDistance) * 0.3})`;
                    this.ctx.lineWidth = 1;
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
                    this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
                    this.ctx.stroke();
                    this.ctx.restore();
                }
            }
        }
    }

    animate() {
        // 清空画布（使用半透明创建拖尾效果）
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制连线
        this.drawConnections();

        // 更新和绘制粒子
        this.particles = this.particles.filter(particle => {
            particle.update(this.gravity, this.particles);
            particle.draw(this.ctx);
            return !particle.isDead();
        });

        // 更新粒子计数
        document.getElementById('particleCount').textContent = this.particles.length;

        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('particleCanvas');
const particleSystem = new ParticleSystem(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('粒子', particleSystem.particles.length);
    perfPanel.setStat('重力', particleSystem.gravity ? '开' : '关');
    perfPanel.setStat('连线', particleSystem.connectParticles ? '开' : '关');
    perfPanel.setStat('画布', `${canvas.width}×${canvas.height}`);
}, 1000);
