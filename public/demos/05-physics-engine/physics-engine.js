class Point {
    constructor(x, y, pinned = false) {
        this.x = x;
        this.y = y;
        this.prevX = x;
        this.prevY = y;
        this.pinned = pinned;
        this.vx = 0;
        this.vy = 0;
    }

    update(gravity, damping = 0.99) {
        if (this.pinned) return;

        // Verlet积分
        const vx = (this.x - this.prevX) * damping;
        const vy = (this.y - this.prevY) * damping;

        this.prevX = this.x;
        this.prevY = this.y;

        this.x += vx;
        this.y += vy + gravity;
    }

    constrain(width, height) {
        if (this.pinned) return;

        const bounce = 0.7;
        
        if (this.x < 5) {
            this.x = 5;
            this.prevX = this.x + (this.x - this.prevX) * bounce;
        }
        if (this.x > width - 5) {
            this.x = width - 5;
            this.prevX = this.x + (this.x - this.prevX) * bounce;
        }
        if (this.y < 5) {
            this.y = 5;
            this.prevY = this.y + (this.y - this.prevY) * bounce;
        }
        if (this.y > height - 5) {
            this.y = height - 5;
            this.prevY = this.y + (this.y - this.prevY) * bounce;
        }
    }

    draw(ctx, radius = 3) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Constraint {
    constructor(p1, p2, stiffness = 0.8) {
        this.p1 = p1;
        this.p2 = p2;
        this.length = Math.sqrt(
            Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)
        );
        this.stiffness = stiffness;
        this.broken = false;
        this.tearThreshold = this.length * 3;
    }

    solve() {
        if (this.broken) return;

        const dx = this.p2.x - this.p1.x;
        const dy = this.p2.y - this.p1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 撕裂检测
        if (distance > this.tearThreshold) {
            this.broken = true;
            return;
        }

        const difference = (this.length - distance) / distance;
        const offsetX = dx * difference * this.stiffness * 0.5;
        const offsetY = dy * difference * this.stiffness * 0.5;

        if (!this.p1.pinned) {
            this.p1.x -= offsetX;
            this.p1.y -= offsetY;
        }
        if (!this.p2.pinned) {
            this.p2.x += offsetX;
            this.p2.y += offsetY;
        }
    }

    draw(ctx) {
        if (this.broken) return;

        const dx = this.p2.x - this.p1.x;
        const dy = this.p2.y - this.p1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const strain = Math.abs(distance - this.length) / this.length;

        // 根据拉伸程度改变颜色
        const hue = 200 - strain * 400;
        ctx.strokeStyle = `hsl(${Math.max(0, hue)}, 70%, 50%)`;
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(this.p1.x, this.p1.y);
        ctx.lineTo(this.p2.x, this.p2.y);
        ctx.stroke();
    }
}

class PhysicsEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.points = [];
        this.constraints = [];
        this.gravity = 0.5;
        this.stiffness = 0.8;
        this.showStructure = true;
        this.tearable = false;
        this.cutMode = false;
        this.mouseX = 0;
        this.mouseY = 0;
        this.isDragging = false;
        this.draggedPoint = null;
        this.mode = 'cloth';

        this.setupCanvas();
        this.setupEventListeners();
        this.createCloth();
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
        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.onMouseUp());

        // 控制按钮
        document.getElementById('cloth').addEventListener('click', () => {
            this.mode = 'cloth';
            this.createCloth();
        });

        document.getElementById('rope').addEventListener('click', () => {
            this.mode = 'rope';
            this.createRope();
        });

        document.getElementById('chain').addEventListener('click', () => {
            this.mode = 'chain';
            this.createChain();
        });

        document.getElementById('softBody').addEventListener('click', () => {
            this.mode = 'softBody';
            this.createSoftBody();
        });

        document.getElementById('reset').addEventListener('click', () => {
            if (this.mode === 'cloth') this.createCloth();
            else if (this.mode === 'rope') this.createRope();
            else if (this.mode === 'chain') this.createChain();
            else if (this.mode === 'softBody') this.createSoftBody();
        });

        document.getElementById('cut').addEventListener('click', (e) => {
            this.cutMode = !this.cutMode;
            e.target.style.background = this.cutMode ? '#e74c3c' : '#667eea';
            this.canvas.style.cursor = this.cutMode ? 'crosshair' : 'grab';
        });

        document.getElementById('gravity').addEventListener('input', (e) => {
            this.gravity = parseFloat(e.target.value);
            document.getElementById('gravityValue').textContent = this.gravity;
        });

        document.getElementById('stiffness').addEventListener('input', (e) => {
            this.stiffness = parseFloat(e.target.value);
            document.getElementById('stiffnessValue').textContent = this.stiffness;
            this.constraints.forEach(c => c.stiffness = this.stiffness);
        });

        document.getElementById('showStructure').addEventListener('change', (e) => {
            this.showStructure = e.target.checked;
        });

        document.getElementById('tear').addEventListener('change', (e) => {
            this.tearable = e.target.checked;
        });
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    onMouseDown(e) {
        const pos = this.getMousePos(e);
        this.mouseX = pos.x;
        this.mouseY = pos.y;

        if (this.cutMode) {
            this.cutConstraintsAt(pos.x, pos.y, 20);
            return;
        }

        // 查找最近的点
        let minDist = 30;
        this.draggedPoint = null;

        for (let point of this.points) {
            const dist = Math.sqrt(
                Math.pow(point.x - pos.x, 2) + Math.pow(point.y - pos.y, 2)
            );
            if (dist < minDist) {
                minDist = dist;
                this.draggedPoint = point;
            }
        }

        if (this.draggedPoint) {
            this.isDragging = true;
            this.canvas.style.cursor = 'grabbing';
        }
    }

    onMouseMove(e) {
        const pos = this.getMousePos(e);
        this.mouseX = pos.x;
        this.mouseY = pos.y;

        if (this.isDragging && this.draggedPoint) {
            this.draggedPoint.x = pos.x;
            this.draggedPoint.y = pos.y;
            this.draggedPoint.prevX = pos.x;
            this.draggedPoint.prevY = pos.y;
        }

        if (this.cutMode) {
            this.cutConstraintsAt(pos.x, pos.y, 15);
        }
    }

    onMouseUp() {
        this.isDragging = false;
        this.draggedPoint = null;
        if (!this.cutMode) {
            this.canvas.style.cursor = 'grab';
        }
    }

    cutConstraintsAt(x, y, radius) {
        for (let constraint of this.constraints) {
            if (constraint.broken) continue;

            // 检查约束是否与切割点相交
            const dist = this.distanceToLine(
                x, y,
                constraint.p1.x, constraint.p1.y,
                constraint.p2.x, constraint.p2.y
            );

            if (dist < radius && this.tearable) {
                constraint.broken = true;
            }
        }
    }

    distanceToLine(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        
        if (lenSq === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
        
        let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        
        return Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);
    }

    createCloth() {
        this.points = [];
        this.constraints = [];

        const cols = 30;
        const rows = 20;
        const spacing = 20;
        const startX = (this.canvas.width - cols * spacing) / 2;
        const startY = 50;

        // 创建点网格
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const pinned = y === 0 && x % 3 === 0;
                this.points.push(new Point(
                    startX + x * spacing,
                    startY + y * spacing,
                    pinned
                ));
            }
        }

        // 创建约束
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const i = y * cols + x;

                // 水平约束
                if (x < cols - 1) {
                    this.constraints.push(new Constraint(
                        this.points[i],
                        this.points[i + 1],
                        this.stiffness
                    ));
                }

                // 垂直约束
                if (y < rows - 1) {
                    this.constraints.push(new Constraint(
                        this.points[i],
                        this.points[i + cols],
                        this.stiffness
                    ));
                }

                // 对角约束（增加稳定性）
                if (x < cols - 1 && y < rows - 1) {
                    this.constraints.push(new Constraint(
                        this.points[i],
                        this.points[i + cols + 1],
                        this.stiffness * 0.5
                    ));
                    this.constraints.push(new Constraint(
                        this.points[i + 1],
                        this.points[i + cols],
                        this.stiffness * 0.5
                    ));
                }
            }
        }
    }

    createRope() {
        this.points = [];
        this.constraints = [];

        const segments = 40;
        const spacing = 15;
        const startX = this.canvas.width / 2;
        const startY = 50;

        for (let i = 0; i < segments; i++) {
            const pinned = i === 0;
            this.points.push(new Point(
                startX,
                startY + i * spacing,
                pinned
            ));
        }

        for (let i = 0; i < segments - 1; i++) {
            this.constraints.push(new Constraint(
                this.points[i],
                this.points[i + 1],
                this.stiffness
            ));
        }
    }

    createChain() {
        this.points = [];
        this.constraints = [];

        const segments = 25;
        const spacing = 25;
        const startX = this.canvas.width / 2 - (segments * spacing) / 2;
        const startY = 50;

        for (let i = 0; i < segments; i++) {
            const pinned = i === 0 || i === segments - 1;
            this.points.push(new Point(
                startX + i * spacing,
                startY,
                pinned
            ));
        }

        for (let i = 0; i < segments - 1; i++) {
            this.constraints.push(new Constraint(
                this.points[i],
                this.points[i + 1],
                this.stiffness
            ));
        }
    }

    createSoftBody() {
        this.points = [];
        this.constraints = [];

        const sides = 8;
        const radius = 150;
        const centerX = this.canvas.width / 2;
        const centerY = 300;

        // 外圈点
        for (let i = 0; i < sides; i++) {
            const angle = (i / sides) * Math.PI * 2;
            this.points.push(new Point(
                centerX + Math.cos(angle) * radius,
                centerY + Math.sin(angle) * radius
            ));
        }

        // 中心点
        const center = new Point(centerX, centerY);
        this.points.push(center);

        // 外圈约束
        for (let i = 0; i < sides; i++) {
            const next = (i + 1) % sides;
            this.constraints.push(new Constraint(
                this.points[i],
                this.points[next],
                this.stiffness
            ));
        }

        // 辐射约束
        for (let i = 0; i < sides; i++) {
            this.constraints.push(new Constraint(
                this.points[i],
                center,
                this.stiffness * 0.3
            ));
        }

        // 交叉约束
        for (let i = 0; i < sides; i++) {
            const opposite = (i + Math.floor(sides / 2)) % sides;
            this.constraints.push(new Constraint(
                this.points[i],
                this.points[opposite],
                this.stiffness * 0.2
            ));
        }
    }

    update() {
        // 更新点
        for (let point of this.points) {
            point.update(this.gravity);
            point.constrain(this.canvas.width, this.canvas.height);
        }

        // 多次迭代约束求解（提高稳定性）
        const iterations = 5;
        for (let i = 0; i < iterations; i++) {
            for (let constraint of this.constraints) {
                constraint.solve();
            }
        }
    }

    draw() {
        // 清空画布
        this.ctx.fillStyle = '#1a1a1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制约束
        if (this.showStructure) {
            for (let constraint of this.constraints) {
                constraint.draw(this.ctx);
            }
        } else {
            // 不显示结构时，绘制填充的面
            if (this.mode === 'cloth') {
                this.drawClothSurface();
            }
        }

        // 绘制点
        this.ctx.fillStyle = '#fff';
        for (let point of this.points) {
            if (point.pinned) {
                this.ctx.fillStyle = '#e74c3c';
                point.draw(this.ctx, 5);
                this.ctx.fillStyle = '#fff';
            } else {
                point.draw(this.ctx, 3);
            }
        }

        // 绘制拖拽指示
        if (this.isDragging && this.draggedPoint) {
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            this.ctx.arc(this.draggedPoint.x, this.draggedPoint.y, 15, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        // 绘制切割指示器
        if (this.cutMode) {
            this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.8)';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(this.mouseX, this.mouseY, 15, 0, Math.PI * 2);
            this.ctx.stroke();
            
            this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.5)';
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(this.mouseX - 20, this.mouseY);
            this.ctx.lineTo(this.mouseX + 20, this.mouseY);
            this.ctx.moveTo(this.mouseX, this.mouseY - 20);
            this.ctx.lineTo(this.mouseX, this.mouseY + 20);
            this.ctx.stroke();
        }
    }

    drawClothSurface() {
        const cols = 30;
        const rows = 20;

        this.ctx.fillStyle = 'rgba(102, 126, 234, 0.6)';
        
        for (let y = 0; y < rows - 1; y++) {
            for (let x = 0; x < cols - 1; x++) {
                const i1 = y * cols + x;
                const i2 = i1 + 1;
                const i3 = i1 + cols;
                const i4 = i3 + 1;

                this.ctx.beginPath();
                this.ctx.moveTo(this.points[i1].x, this.points[i1].y);
                this.ctx.lineTo(this.points[i2].x, this.points[i2].y);
                this.ctx.lineTo(this.points[i4].x, this.points[i4].y);
                this.ctx.lineTo(this.points[i3].x, this.points[i3].y);
                this.ctx.closePath();
                this.ctx.fill();
            }
        }
    }

    animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('physicsCanvas');
const engine = new PhysicsEngine(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('模式', engine.mode);
    perfPanel.setStat('点', engine.points.length);
    perfPanel.setStat('约束', engine.constraints.length);
    perfPanel.setStat('重力', engine.gravity);
}, 1000);
