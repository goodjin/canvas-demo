class Vector3 {
    constructor(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    rotateX(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const y = this.y * cos - this.z * sin;
        const z = this.y * sin + this.z * cos;
        return new Vector3(this.x, y, z);
    }

    rotateY(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const x = this.x * cos + this.z * sin;
        const z = -this.x * sin + this.z * cos;
        return new Vector3(x, this.y, z);
    }

    rotateZ(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const x = this.x * cos - this.y * sin;
        const y = this.x * sin + this.y * cos;
        return new Vector3(x, y, this.z);
    }

    subtract(v) {
        return new Vector3(this.x - v.x, this.y - v.y, this.z - v.z);
    }

    cross(v) {
        return new Vector3(
            this.y * v.z - this.z * v.y,
            this.z * v.x - this.x * v.z,
            this.x * v.y - this.y * v.x
        );
    }

    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    normalize() {
        const len = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
        if (len === 0) return new Vector3(0, 0, 0);
        return new Vector3(this.x / len, this.y / len, this.z / len);
    }
}

class Face {
    constructor(vertices, color) {
        this.vertices = vertices; // 顶点索引数组
        this.color = color;
    }

    getAverageZ(points) {
        let sum = 0;
        for (let i of this.vertices) {
            sum += points[i].z;
        }
        return sum / this.vertices.length;
    }

    getNormal(points) {
        const v1 = points[this.vertices[1]].subtract(points[this.vertices[0]]);
        const v2 = points[this.vertices[2]].subtract(points[this.vertices[0]]);
        return v1.cross(v2).normalize();
    }
}

class Engine3D {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.vertices = [];
        this.faces = [];
        this.rotX = 0;
        this.rotY = 0;
        this.rotZ = 0;
        this.rotSpeedX = 0.01;
        this.rotSpeedY = 0.02;
        this.rotSpeedZ = 0.015;
        this.wireframe = false;
        this.lighting = true;
        this.perspective = true;
        this.fov = 500;
        this.modelType = 'cube';

        this.setupCanvas();
        this.setupEventListeners();
        this.createCube();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = Math.min(1200, window.innerWidth - 100);
        this.canvas.height = 800;
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;

        window.addEventListener('resize', () => {
            this.canvas.width = Math.min(1200, window.innerWidth - 100);
            this.centerX = this.canvas.width / 2;
        });
    }

    setupEventListeners() {
        document.getElementById('cube').addEventListener('click', () => {
            this.modelType = 'cube';
            this.createCube();
        });

        document.getElementById('pyramid').addEventListener('click', () => {
            this.modelType = 'pyramid';
            this.createPyramid();
        });

        document.getElementById('sphere').addEventListener('click', () => {
            this.modelType = 'sphere';
            this.createSphere();
        });

        document.getElementById('torus').addEventListener('click', () => {
            this.modelType = 'torus';
            this.createTorus();
        });

        document.getElementById('rotX').addEventListener('input', (e) => {
            this.rotSpeedX = parseFloat(e.target.value);
            document.getElementById('rotXValue').textContent = this.rotSpeedX.toFixed(3);
        });

        document.getElementById('rotY').addEventListener('input', (e) => {
            this.rotSpeedY = parseFloat(e.target.value);
            document.getElementById('rotYValue').textContent = this.rotSpeedY.toFixed(3);
        });

        document.getElementById('rotZ').addEventListener('input', (e) => {
            this.rotSpeedZ = parseFloat(e.target.value);
            document.getElementById('rotZValue').textContent = this.rotSpeedZ.toFixed(3);
        });

        document.getElementById('wireframe').addEventListener('change', (e) => {
            this.wireframe = e.target.checked;
        });

        document.getElementById('lighting').addEventListener('change', (e) => {
            this.lighting = e.target.checked;
        });

        document.getElementById('perspective').addEventListener('change', (e) => {
            this.perspective = e.target.checked;
        });

        document.getElementById('reset').addEventListener('click', () => {
            this.rotX = 0;
            this.rotY = 0;
            this.rotZ = 0;
        });
    }

    createCube() {
        const size = 150;
        this.vertices = [
            new Vector3(-size, -size, -size),
            new Vector3(size, -size, -size),
            new Vector3(size, size, -size),
            new Vector3(-size, size, -size),
            new Vector3(-size, -size, size),
            new Vector3(size, -size, size),
            new Vector3(size, size, size),
            new Vector3(-size, size, size)
        ];

        this.faces = [
            new Face([0, 1, 2, 3], '#ff6b6b'), // 前
            new Face([5, 4, 7, 6], '#4ecdc4'), // 后
            new Face([4, 0, 3, 7], '#45b7d1'), // 左
            new Face([1, 5, 6, 2], '#f9ca24'), // 右
            new Face([3, 2, 6, 7], '#6c5ce7'), // 上
            new Face([4, 5, 1, 0], '#a29bfe')  // 下
        ];
    }

    createPyramid() {
        const size = 180;
        this.vertices = [
            new Vector3(0, -size, 0),           // 顶点
            new Vector3(-size, size, -size),    // 底部四个顶点
            new Vector3(size, size, -size),
            new Vector3(size, size, size),
            new Vector3(-size, size, size)
        ];

        this.faces = [
            new Face([0, 2, 1], '#ff6b6b'),
            new Face([0, 3, 2], '#4ecdc4'),
            new Face([0, 4, 3], '#45b7d1'),
            new Face([0, 1, 4], '#f9ca24'),
            new Face([1, 2, 3, 4], '#6c5ce7')
        ];
    }

    createSphere() {
        this.vertices = [];
        this.faces = [];
        
        const radius = 150;
        const latitudeBands = 20;
        const longitudeBands = 20;

        // 创建顶点
        for (let lat = 0; lat <= latitudeBands; lat++) {
            const theta = (lat * Math.PI) / latitudeBands;
            const sinTheta = Math.sin(theta);
            const cosTheta = Math.cos(theta);

            for (let lon = 0; lon <= longitudeBands; lon++) {
                const phi = (lon * 2 * Math.PI) / longitudeBands;
                const sinPhi = Math.sin(phi);
                const cosPhi = Math.cos(phi);

                const x = cosPhi * sinTheta;
                const y = cosTheta;
                const z = sinPhi * sinTheta;

                this.vertices.push(new Vector3(
                    radius * x,
                    radius * y,
                    radius * z
                ));
            }
        }

        // 创建面
        for (let lat = 0; lat < latitudeBands; lat++) {
            for (let lon = 0; lon < longitudeBands; lon++) {
                const first = lat * (longitudeBands + 1) + lon;
                const second = first + longitudeBands + 1;

                const hue = (lat / latitudeBands) * 360;
                const color = `hsl(${hue}, 70%, 60%)`;

                this.faces.push(new Face([first, second, first + 1], color));
                this.faces.push(new Face([second, second + 1, first + 1], color));
            }
        }
    }

    createTorus() {
        this.vertices = [];
        this.faces = [];

        const majorRadius = 120;
        const minorRadius = 50;
        const majorSegments = 30;
        const minorSegments = 20;

        // 创建顶点
        for (let i = 0; i <= majorSegments; i++) {
            const u = (i / majorSegments) * Math.PI * 2;
            const cosU = Math.cos(u);
            const sinU = Math.sin(u);

            for (let j = 0; j <= minorSegments; j++) {
                const v = (j / minorSegments) * Math.PI * 2;
                const cosV = Math.cos(v);
                const sinV = Math.sin(v);

                const x = (majorRadius + minorRadius * cosV) * cosU;
                const y = minorRadius * sinV;
                const z = (majorRadius + minorRadius * cosV) * sinU;

                this.vertices.push(new Vector3(x, y, z));
            }
        }

        // 创建面
        for (let i = 0; i < majorSegments; i++) {
            for (let j = 0; j < minorSegments; j++) {
                const a = i * (minorSegments + 1) + j;
                const b = a + minorSegments + 1;
                const c = a + 1;
                const d = b + 1;

                const hue = (i / majorSegments) * 360;
                const color = `hsl(${hue}, 70%, 60%)`;

                this.faces.push(new Face([a, b, c], color));
                this.faces.push(new Face([b, d, c], color));
            }
        }
    }

    project(point) {
        if (this.perspective) {
            // 透视投影
            const scale = this.fov / (this.fov + point.z);
            return {
                x: this.centerX + point.x * scale,
                y: this.centerY + point.y * scale,
                z: point.z
            };
        } else {
            // 正交投影
            return {
                x: this.centerX + point.x,
                y: this.centerY + point.y,
                z: point.z
            };
        }
    }

    drawFace(face, transformedVertices) {
        const projected = face.vertices.map(i => this.project(transformedVertices[i]));
        
        // 背面剔除
        const normal = face.getNormal(transformedVertices);
        const camera = new Vector3(0, 0, -1);
        if (normal.dot(camera) <= 0) return;

        this.ctx.beginPath();
        this.ctx.moveTo(projected[0].x, projected[0].y);
        for (let i = 1; i < projected.length; i++) {
            this.ctx.lineTo(projected[i].x, projected[i].y);
        }
        this.ctx.closePath();

        if (!this.wireframe) {
            // 计算光照
            let brightness = 1;
            if (this.lighting) {
                const light = new Vector3(0, 0, -1).normalize();
                const dot = Math.max(0, normal.dot(light));
                brightness = 0.3 + dot * 0.7;
            }

            // 解析颜色并应用亮度
            const color = face.color;
            const hslMatch = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
            if (hslMatch) {
                const h = parseInt(hslMatch[1]);
                const s = parseInt(hslMatch[2]);
                const l = parseInt(hslMatch[3]) * brightness;
                this.ctx.fillStyle = `hsl(${h}, ${s}%, ${l}%)`;
            } else {
                // 处理十六进制颜色
                const r = parseInt(color.substr(1, 2), 16);
                const g = parseInt(color.substr(3, 2), 16);
                const b = parseInt(color.substr(5, 2), 16);
                this.ctx.fillStyle = `rgb(${r * brightness}, ${g * brightness}, ${b * brightness})`;
            }
            
            this.ctx.fill();
        }

        // 绘制边框
        this.ctx.strokeStyle = this.wireframe ? '#fff' : 'rgba(0, 0, 0, 0.3)';
        this.ctx.lineWidth = this.wireframe ? 2 : 1;
        this.ctx.stroke();
    }

    update() {
        this.rotX += this.rotSpeedX;
        this.rotY += this.rotSpeedY;
        this.rotZ += this.rotSpeedZ;
    }

    draw() {
        // 清空画布
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#16213e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 变换所有顶点
        const transformedVertices = this.vertices.map(v => {
            return v.rotateX(this.rotX)
                   .rotateY(this.rotY)
                   .rotateZ(this.rotZ);
        });

        // 按Z值排序面（画家算法）
        const sortedFaces = this.faces.slice().sort((a, b) => {
            return b.getAverageZ(transformedVertices) - a.getAverageZ(transformedVertices);
        });

        // 绘制所有面
        for (let face of sortedFaces) {
            this.drawFace(face, transformedVertices);
        }

        // 绘制信息
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.font = '14px monospace';
        this.ctx.fillText(`模型: ${this.modelType}`, 20, 30);
        this.ctx.fillText(`顶点: ${this.vertices.length}`, 20, 50);
        this.ctx.fillText(`面: ${this.faces.length}`, 20, 70);
        this.ctx.fillText(`旋转: X=${this.rotX.toFixed(2)} Y=${this.rotY.toFixed(2)} Z=${this.rotZ.toFixed(2)}`, 20, 90);
    }

    animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('cubeCanvas');
const engine = new Engine3D(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('模型', engine.modelType);
    perfPanel.setStat('顶点', engine.vertices.length);
    perfPanel.setStat('面', engine.faces.length);
    perfPanel.setStat('光照', engine.lighting ? '开' : '关');
    perfPanel.setStat('线框', engine.wireframe ? '开' : '关');
}, 1000);
