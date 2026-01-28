/**
 * SVG 形状变形动画
 * 展示路径插值和平滑过渡
 */

class MorphingShapes {
    constructor() {
        this.svg = document.getElementById('morphingSvg');
        this.currentShape = 'circle';
        this.animating = false;
        
        // 形状路径定义（标准化为相同点数）
        this.shapes = {
            circle: this.generateCirclePath(200, 300, 150),
            square: this.generateSquarePath(300, 300, 300),
            triangle: this.generateTrianglePath(300, 300, 300),
            star: this.generateStarPath(300, 300, 150, 5),
            heart: this.generateHeartPath(300, 300, 150),
            flower: this.generateFlowerPath(300, 300, 150, 6)
        };
        
        this.init();
        this.setupPerformance();
    }

    init() {
        // 创建渐变定义
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <linearGradient id="shapeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#f093fb;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#f5576c;stop-opacity:1" />
            </linearGradient>
            <filter id="glow">
                <feGaussianBlur stdDeviation="5" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
        `;
        this.svg.appendChild(defs);

        // 创建主形状
        this.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        this.path.setAttribute('d', this.shapes.circle);
        this.path.setAttribute('fill', 'url(#shapeGradient)');
        this.path.setAttribute('stroke', '#fff');
        this.path.setAttribute('stroke-width', '3');
        this.path.setAttribute('filter', 'url(#glow)');
        this.svg.appendChild(this.path);

        // 创建辅助粒子效果
        this.createParticles();

        // 绑定按钮事件
        document.querySelectorAll('.shape-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!this.animating) {
                    this.morphToShape(btn.dataset.shape);
                    document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                }
            });
        });

        // 自动循环播放
        this.startAutoPlay();
    }

    generateCirclePath(cx, cy, r, points = 60) {
        const path = [];
        for (let i = 0; i <= points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
        }
        return path.join(' ') + ' Z';
    }

    generateSquarePath(cx, cy, size, points = 60) {
        const half = size / 2;
        const perimeter = size * 4;
        const path = [];
        
        for (let i = 0; i <= points; i++) {
            const t = (i / points) * perimeter;
            let x, y;
            
            if (t < size) {
                x = cx - half + t;
                y = cy - half;
            } else if (t < size * 2) {
                x = cx + half;
                y = cy - half + (t - size);
            } else if (t < size * 3) {
                x = cx + half - (t - size * 2);
                y = cy + half;
            } else {
                x = cx - half;
                y = cy + half - (t - size * 3);
            }
            
            path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
        }
        return path.join(' ') + ' Z';
    }

    generateTrianglePath(cx, cy, size, points = 60) {
        const path = [];
        const angles = [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6];
        const r = size / Math.sqrt(3);
        
        for (let i = 0; i <= points; i++) {
            const segmentIdx = Math.floor((i / points) * 3);
            const nextSegmentIdx = (segmentIdx + 1) % 3;
            const t = ((i / points) * 3) % 1;
            
            const x1 = cx + Math.cos(angles[segmentIdx]) * r;
            const y1 = cy - Math.sin(angles[segmentIdx]) * r;
            const x2 = cx + Math.cos(angles[nextSegmentIdx]) * r;
            const y2 = cy - Math.sin(angles[nextSegmentIdx]) * r;
            
            const x = x1 + (x2 - x1) * t;
            const y = y1 + (y2 - y1) * t;
            
            path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
        }
        return path.join(' ') + ' Z';
    }

    generateStarPath(cx, cy, r, spikes, points = 60) {
        const path = [];
        const innerR = r * 0.5;
        
        for (let i = 0; i <= points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const spikeProgress = (i / points) * spikes * 2;
            const isOuter = Math.floor(spikeProgress) % 2 === 0;
            const radius = isOuter ? r : innerR;
            
            const x = cx + Math.cos(angle - Math.PI / 2) * radius;
            const y = cy + Math.sin(angle - Math.PI / 2) * radius;
            path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
        }
        return path.join(' ') + ' Z';
    }

    generateHeartPath(cx, cy, size, points = 60) {
        const path = [];
        for (let i = 0; i <= points; i++) {
            const t = (i / points) * Math.PI * 2;
            const x = cx + size * 16 * Math.pow(Math.sin(t), 3) / 16;
            const y = cy - size * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
            path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
        }
        return path.join(' ') + ' Z';
    }

    generateFlowerPath(cx, cy, r, petals, points = 60) {
        const path = [];
        for (let i = 0; i <= points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const petalEffect = Math.cos(petals * angle) * 0.5 + 0.5;
            const radius = r * (0.5 + petalEffect * 0.5);
            
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;
            path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
        }
        return path.join(' ') + ' Z';
    }

    morphToShape(targetShape) {
        if (targetShape === this.currentShape) return;
        
        this.animating = true;
        const startPath = this.parsePathData(this.shapes[this.currentShape]);
        const endPath = this.parsePathData(this.shapes[targetShape]);
        
        const duration = 1500;
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // 使用缓动函数
            const eased = this.easeInOutCubic(progress);
            
            // 插值路径
            const interpolated = this.interpolatePaths(startPath, endPath, eased);
            this.path.setAttribute('d', this.buildPathString(interpolated));
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.currentShape = targetShape;
                this.animating = false;
            }
        };
        
        requestAnimationFrame(animate);
    }

    parsePathData(pathStr) {
        const commands = pathStr.match(/[ML][\s-\d.]+/g) || [];
        return commands.map(cmd => {
            const parts = cmd.trim().split(/\s+/);
            return {
                type: parts[0],
                x: parseFloat(parts[1]),
                y: parseFloat(parts[2])
            };
        });
    }

    interpolatePaths(start, end, t) {
        return start.map((cmd, i) => ({
            type: cmd.type,
            x: cmd.x + (end[i].x - cmd.x) * t,
            y: cmd.y + (end[i].y - cmd.y) * t
        }));
    }

    buildPathString(points) {
        return points.map(p => `${p.type} ${p.x} ${p.y}`).join(' ') + ' Z';
    }

    easeInOutCubic(t) {
        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    createParticles() {
        for (let i = 0; i < 20; i++) {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('r', Math.random() * 3 + 1);
            circle.setAttribute('fill', 'rgba(255, 255, 255, 0.6)');
            circle.setAttribute('cx', Math.random() * 800);
            circle.setAttribute('cy', Math.random() * 600);
            
            const animate = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
            animate.setAttribute('attributeName', 'cy');
            animate.setAttribute('from', circle.getAttribute('cy'));
            animate.setAttribute('to', parseFloat(circle.getAttribute('cy')) + Math.random() * 100 - 50);
            animate.setAttribute('dur', (Math.random() * 3 + 2) + 's');
            animate.setAttribute('repeatCount', 'indefinite');
            animate.setAttribute('values', `${circle.getAttribute('cy')};${parseFloat(circle.getAttribute('cy')) + 50};${circle.getAttribute('cy')}`);
            
            circle.appendChild(animate);
            this.svg.insertBefore(circle, this.path);
        }
    }

    startAutoPlay() {
        const shapes = Object.keys(this.shapes);
        let index = 0;
        
        setInterval(() => {
            if (!this.animating) {
                index = (index + 1) % shapes.length;
                this.morphToShape(shapes[index]);
                
                // 更新按钮状态
                document.querySelectorAll('.shape-btn').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.shape === shapes[index]);
                });
            }
        }, 3000);
    }

    setupPerformance() {
        // 创建性能监控面板
        const perfPanel = new UIComponents.PerformancePanel();
        perfPanel.setStat('形状', this.currentShape);
        perfPanel.setStat('点数', '60');
        
        // 更新统计
        setInterval(() => {
            perfPanel.setStat('形状', this.currentShape);
            perfPanel.setStat('动画', this.animating ? '进行中' : '空闲');
        }, 1000);
    }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    new MorphingShapes();
});
