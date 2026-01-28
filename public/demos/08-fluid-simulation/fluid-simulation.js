class FluidSimulation {
    constructor(canvas, resolution = 128) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resolution = resolution;
        this.displayMode = 'color';
        
        // 流体参数
        this.viscosity = 0.0001;
        this.diffusion = 0.0001;
        this.dt = 0.1;
        this.iterations = 4;
        this.force = 5000;

        // 流体场
        this.density = new Float32Array(resolution * resolution);
        this.densityPrev = new Float32Array(resolution * resolution);
        this.vx = new Float32Array(resolution * resolution);
        this.vy = new Float32Array(resolution * resolution);
        this.vxPrev = new Float32Array(resolution * resolution);
        this.vyPrev = new Float32Array(resolution * resolution);
        
        // 颜色场（RGB三通道）
        this.r = new Float32Array(resolution * resolution);
        this.g = new Float32Array(resolution * resolution);
        this.b = new Float32Array(resolution * resolution);
        this.rPrev = new Float32Array(resolution * resolution);
        this.gPrev = new Float32Array(resolution * resolution);
        this.bPrev = new Float32Array(resolution * resolution);

        // 鼠标状态
        this.mouseX = 0;
        this.mouseY = 0;
        this.prevMouseX = 0;
        this.prevMouseY = 0;
        this.isMouseDown = false;

        this.setupCanvas();
        this.setupEventListeners();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = 800;
        this.canvas.height = 800;
        this.cellSize = this.canvas.width / this.resolution;

        this.imageData = this.ctx.createImageData(this.canvas.width, this.canvas.height);
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => {
            this.isMouseDown = true;
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            this.prevMouseX = this.mouseX;
            this.prevMouseY = this.mouseY;
        });

        this.canvas.addEventListener('mousemove', (e) => {
            if (!this.isMouseDown) return;
            
            const rect = this.canvas.getBoundingClientRect();
            this.prevMouseX = this.mouseX;
            this.prevMouseY = this.mouseY;
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            
            this.addInput();
        });

        this.canvas.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.isMouseDown = false;
        });

        document.getElementById('colorMode').addEventListener('click', () => {
            this.displayMode = 'color';
        });

        document.getElementById('velocityMode').addEventListener('click', () => {
            this.displayMode = 'velocity';
        });

        document.getElementById('pressureMode').addEventListener('click', () => {
            this.displayMode = 'pressure';
        });

        document.getElementById('viscosity').addEventListener('input', (e) => {
            this.viscosity = parseFloat(e.target.value);
            document.getElementById('viscosityValue').textContent = this.viscosity.toFixed(5);
        });

        document.getElementById('diffusion').addEventListener('input', (e) => {
            this.diffusion = parseFloat(e.target.value);
            document.getElementById('diffusionValue').textContent = this.diffusion.toFixed(5);
        });

        document.getElementById('force').addEventListener('input', (e) => {
            this.force = parseInt(e.target.value);
            document.getElementById('forceValue').textContent = this.force;
        });

        document.getElementById('clear').addEventListener('click', () => {
            this.clear();
        });

        document.getElementById('randomize').addEventListener('click', () => {
            this.randomize();
        });
    }

    IX(x, y) {
        return x + y * this.resolution;
    }

    addInput() {
        const x = Math.floor((this.mouseX / this.canvas.width) * this.resolution);
        const y = Math.floor((this.mouseY / this.canvas.height) * this.resolution);
        
        if (x < 1 || x >= this.resolution - 1 || y < 1 || y >= this.resolution - 1) return;

        // 添加密度和颜色
        const radius = 3;
        const hue = (Date.now() * 0.1) % 360;
        const color = this.hslToRgb(hue / 360, 1, 0.5);
        
        for (let i = -radius; i <= radius; i++) {
            for (let j = -radius; j <= radius; j++) {
                if (i * i + j * j <= radius * radius) {
                    const idx = this.IX(x + i, y + j);
                    this.density[idx] += 100;
                    this.r[idx] += color.r * 100;
                    this.g[idx] += color.g * 100;
                    this.b[idx] += color.b * 100;
                }
            }
        }

        // 添加速度
        const dx = this.mouseX - this.prevMouseX;
        const dy = this.mouseY - this.prevMouseY;
        const idx = this.IX(x, y);
        this.vx[idx] += dx * this.force;
        this.vy[idx] += dy * this.force;
    }

    hslToRgb(h, s, l) {
        let r, g, b;

        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };

            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }

        return { r: r * 255, g: g * 255, b: b * 255 };
    }

    diffuse(b, x, x0, diff) {
        const a = this.dt * diff * (this.resolution - 2) * (this.resolution - 2);
        this.linearSolve(b, x, x0, a, 1 + 6 * a);
    }

    linearSolve(b, x, x0, a, c) {
        const cRecip = 1.0 / c;
        
        for (let k = 0; k < this.iterations; k++) {
            for (let j = 1; j < this.resolution - 1; j++) {
                for (let i = 1; i < this.resolution - 1; i++) {
                    x[this.IX(i, j)] = (x0[this.IX(i, j)] +
                        a * (x[this.IX(i + 1, j)] +
                             x[this.IX(i - 1, j)] +
                             x[this.IX(i, j + 1)] +
                             x[this.IX(i, j - 1)])) * cRecip;
                }
            }
            this.setBounds(b, x);
        }
    }

    project(velocX, velocY, p, div) {
        for (let j = 1; j < this.resolution - 1; j++) {
            for (let i = 1; i < this.resolution - 1; i++) {
                div[this.IX(i, j)] = -0.5 * (
                    velocX[this.IX(i + 1, j)] -
                    velocX[this.IX(i - 1, j)] +
                    velocY[this.IX(i, j + 1)] -
                    velocY[this.IX(i, j - 1)]
                ) / this.resolution;
                p[this.IX(i, j)] = 0;
            }
        }
        
        this.setBounds(0, div);
        this.setBounds(0, p);
        this.linearSolve(0, p, div, 1, 6);

        for (let j = 1; j < this.resolution - 1; j++) {
            for (let i = 1; i < this.resolution - 1; i++) {
                velocX[this.IX(i, j)] -= 0.5 * (p[this.IX(i + 1, j)] - p[this.IX(i - 1, j)]) * this.resolution;
                velocY[this.IX(i, j)] -= 0.5 * (p[this.IX(i, j + 1)] - p[this.IX(i, j - 1)]) * this.resolution;
            }
        }
        
        this.setBounds(1, velocX);
        this.setBounds(2, velocY);
    }

    advect(b, d, d0, velocX, velocY) {
        const dtx = this.dt * (this.resolution - 2);
        const dty = this.dt * (this.resolution - 2);

        for (let j = 1; j < this.resolution - 1; j++) {
            for (let i = 1; i < this.resolution - 1; i++) {
                let x = i - dtx * velocX[this.IX(i, j)];
                let y = j - dty * velocY[this.IX(i, j)];

                if (x < 0.5) x = 0.5;
                if (x > this.resolution - 1.5) x = this.resolution - 1.5;
                const i0 = Math.floor(x);
                const i1 = i0 + 1;

                if (y < 0.5) y = 0.5;
                if (y > this.resolution - 1.5) y = this.resolution - 1.5;
                const j0 = Math.floor(y);
                const j1 = j0 + 1;

                const s1 = x - i0;
                const s0 = 1 - s1;
                const t1 = y - j0;
                const t0 = 1 - t1;

                d[this.IX(i, j)] =
                    s0 * (t0 * d0[this.IX(i0, j0)] + t1 * d0[this.IX(i0, j1)]) +
                    s1 * (t0 * d0[this.IX(i1, j0)] + t1 * d0[this.IX(i1, j1)]);
            }
        }
        
        this.setBounds(b, d);
    }

    setBounds(b, x) {
        for (let i = 1; i < this.resolution - 1; i++) {
            x[this.IX(i, 0)] = b === 2 ? -x[this.IX(i, 1)] : x[this.IX(i, 1)];
            x[this.IX(i, this.resolution - 1)] = b === 2 ? -x[this.IX(i, this.resolution - 2)] : x[this.IX(i, this.resolution - 2)];
        }
        
        for (let j = 1; j < this.resolution - 1; j++) {
            x[this.IX(0, j)] = b === 1 ? -x[this.IX(1, j)] : x[this.IX(1, j)];
            x[this.IX(this.resolution - 1, j)] = b === 1 ? -x[this.IX(this.resolution - 2, j)] : x[this.IX(this.resolution - 2, j)];
        }

        x[this.IX(0, 0)] = 0.5 * (x[this.IX(1, 0)] + x[this.IX(0, 1)]);
        x[this.IX(0, this.resolution - 1)] = 0.5 * (x[this.IX(1, this.resolution - 1)] + x[this.IX(0, this.resolution - 2)]);
        x[this.IX(this.resolution - 1, 0)] = 0.5 * (x[this.IX(this.resolution - 2, 0)] + x[this.IX(this.resolution - 1, 1)]);
        x[this.IX(this.resolution - 1, this.resolution - 1)] = 0.5 * (x[this.IX(this.resolution - 2, this.resolution - 1)] + x[this.IX(this.resolution - 1, this.resolution - 2)]);
    }

    step() {
        // 速度扩散
        this.diffuse(1, this.vxPrev, this.vx, this.viscosity);
        this.diffuse(2, this.vyPrev, this.vy, this.viscosity);

        // 压力投影
        this.project(this.vxPrev, this.vyPrev, this.vx, this.vy);

        // 速度平流
        this.advect(1, this.vx, this.vxPrev, this.vxPrev, this.vyPrev);
        this.advect(2, this.vy, this.vyPrev, this.vxPrev, this.vyPrev);

        // 再次投影
        this.project(this.vx, this.vy, this.vxPrev, this.vyPrev);

        // 密度扩散和平流
        this.diffuse(0, this.densityPrev, this.density, this.diffusion);
        this.advect(0, this.density, this.densityPrev, this.vx, this.vy);

        // 颜色扩散和平流
        this.diffuse(0, this.rPrev, this.r, this.diffusion);
        this.advect(0, this.r, this.rPrev, this.vx, this.vy);
        this.diffuse(0, this.gPrev, this.g, this.diffusion);
        this.advect(0, this.g, this.gPrev, this.vx, this.vy);
        this.diffuse(0, this.bPrev, this.b, this.diffusion);
        this.advect(0, this.b, this.bPrev, this.vx, this.vy);

        // 衰减
        for (let i = 0; i < this.density.length; i++) {
            this.density[i] *= 0.995;
            this.r[i] *= 0.995;
            this.g[i] *= 0.995;
            this.b[i] *= 0.995;
        }
    }

    render() {
        const data = this.imageData.data;
        const scale = this.canvas.width / this.resolution;

        for (let j = 0; j < this.resolution; j++) {
            for (let i = 0; i < this.resolution; i++) {
                const idx = this.IX(i, j);
                let r, g, b;

                if (this.displayMode === 'color') {
                    const d = Math.min(this.density[idx], 255);
                    r = Math.min(this.r[idx], 255);
                    g = Math.min(this.g[idx], 255);
                    b = Math.min(this.b[idx], 255);
                } else if (this.displayMode === 'velocity') {
                    const speed = Math.sqrt(this.vx[idx] ** 2 + this.vy[idx] ** 2) * 0.1;
                    const hue = (Math.atan2(this.vy[idx], this.vx[idx]) / Math.PI + 1) * 180;
                    const color = this.hslToRgb(hue / 360, 1, Math.min(speed, 1) * 0.5);
                    r = color.r;
                    g = color.g;
                    b = color.b;
                } else { // pressure
                    const div = this.calculateDivergence(i, j);
                    const val = Math.abs(div) * 1000;
                    r = g = b = Math.min(val, 255);
                }

                // 填充像素块
                for (let py = 0; py < scale; py++) {
                    for (let px = 0; px < scale; px++) {
                        const pixelIdx = ((j * scale + py) * this.canvas.width + (i * scale + px)) * 4;
                        data[pixelIdx] = r;
                        data[pixelIdx + 1] = g;
                        data[pixelIdx + 2] = b;
                        data[pixelIdx + 3] = 255;
                    }
                }
            }
        }

        this.ctx.putImageData(this.imageData, 0, 0);
    }

    calculateDivergence(i, j) {
        if (i < 1 || i >= this.resolution - 1 || j < 1 || j >= this.resolution - 1) return 0;
        return (this.vx[this.IX(i + 1, j)] - this.vx[this.IX(i - 1, j)] +
                this.vy[this.IX(i, j + 1)] - this.vy[this.IX(i, j - 1)]) * 0.5;
    }

    clear() {
        this.density.fill(0);
        this.r.fill(0);
        this.g.fill(0);
        this.b.fill(0);
        this.vx.fill(0);
        this.vy.fill(0);
    }

    randomize() {
        for (let i = 0; i < 10; i++) {
            const x = Math.floor(Math.random() * (this.resolution - 2)) + 1;
            const y = Math.floor(Math.random() * (this.resolution - 2)) + 1;
            const idx = this.IX(x, y);
            
            this.vx[idx] = (Math.random() - 0.5) * 10000;
            this.vy[idx] = (Math.random() - 0.5) * 10000;
            this.density[idx] = 100;
            
            const hue = Math.random();
            const color = this.hslToRgb(hue, 1, 0.5);
            this.r[idx] = color.r * 100;
            this.g[idx] = color.g * 100;
            this.b[idx] = color.b * 100;
        }
    }

    animate() {
        this.step();
        this.render();
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('fluidCanvas');
const simulation = new FluidSimulation(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('模式', simulation.displayMode);
    perfPanel.setStat('分辨率', `${simulation.resolution}×${simulation.resolution}`);
    perfPanel.setStat('粘度', simulation.viscosity.toFixed(5));
    perfPanel.setStat('扩散', simulation.diffusion.toFixed(5));
    perfPanel.setStat('输入', simulation.force);
}, 1000);
