class FractalGenerator {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 900;
        this.height = 700;
        
        // 分形参数
        this.type = 'mandelbrot';
        this.maxIterations = 100;
        this.colorScheme = 'classic';
        
        // Julia 集参数
        this.juliaC = { real: -0.7, imag: 0.27 };
        
        // 视图参数
        this.centerX = -0.5;
        this.centerY = 0;
        this.zoom = 250;
        this.minZoom = 50;
        this.maxZoom = 1e15;
        
        // 动画参数
        this.animating = false;
        this.animationTime = 0;
        
        // 鼠标交互
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.lastCenterX = 0;
        this.lastCenterY = 0;
        
        this.setupCanvas();
        this.setupEventListeners();
        this.render();
    }

    setupCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.imageData = this.ctx.createImageData(this.width, this.height);
    }

    setupEventListeners() {
        // 分形类型
        document.getElementById('mandelbrot').addEventListener('click', () => {
            this.type = 'mandelbrot';
            document.getElementById('juliaControls').style.display = 'none';
            this.resetView();
        });

        document.getElementById('julia').addEventListener('click', () => {
            this.type = 'julia';
            document.getElementById('juliaControls').style.display = 'flex';
            this.resetView();
        });

        document.getElementById('burningShip').addEventListener('click', () => {
            this.type = 'burningShip';
            document.getElementById('juliaControls').style.display = 'none';
            this.resetView();
        });

        document.getElementById('tricorn').addEventListener('click', () => {
            this.type = 'tricorn';
            document.getElementById('juliaControls').style.display = 'none';
            this.resetView();
        });

        // 控制
        document.getElementById('iterations').addEventListener('input', (e) => {
            this.maxIterations = parseInt(e.target.value);
            document.getElementById('iterationsValue').textContent = this.maxIterations;
            this.render();
        });

        document.getElementById('colorScheme').addEventListener('change', (e) => {
            this.colorScheme = e.target.value;
            this.render();
        });

        document.getElementById('juliaReal').addEventListener('input', (e) => {
            this.juliaC.real = parseFloat(e.target.value);
            document.getElementById('juliaRealValue').textContent = this.juliaC.real.toFixed(2);
            if (this.type === 'julia') this.render();
        });

        document.getElementById('juliaImag').addEventListener('input', (e) => {
            this.juliaC.imag = parseFloat(e.target.value);
            document.getElementById('juliaImagValue').textContent = this.juliaC.imag.toFixed(2);
            if (this.type === 'julia') this.render();
        });

        document.getElementById('reset').addEventListener('click', () => this.resetView());
        document.getElementById('zoomIn').addEventListener('click', () => this.zoomAt(this.width / 2, this.height / 2, 2));
        document.getElementById('zoomOut').addEventListener('click', () => this.zoomAt(this.width / 2, this.height / 2, 0.5));
        
        document.getElementById('animate').addEventListener('click', (e) => {
            this.animating = !this.animating;
            e.target.style.background = this.animating ? '#e74c3c' : '#667eea';
            if (this.animating) this.animate();
        });

        // 画布交互
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.onMouseUp());
        this.canvas.addEventListener('mouseleave', () => this.onMouseUp());
        this.canvas.addEventListener('click', (e) => this.onClick(e));
        this.canvas.addEventListener('wheel', (e) => this.onWheel(e));
    }

    onMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.isDragging = true;
        this.dragStartX = e.clientX - rect.left;
        this.dragStartY = e.clientY - rect.top;
        this.lastCenterX = this.centerX;
        this.lastCenterY = this.centerY;
        this.canvas.style.cursor = 'grabbing';
    }

    onMouseMove(e) {
        if (!this.isDragging) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const dx = (x - this.dragStartX) / this.zoom;
        const dy = (y - this.dragStartY) / this.zoom;
        
        this.centerX = this.lastCenterX - dx;
        this.centerY = this.lastCenterY - dy;
        
        this.render();
    }

    onMouseUp() {
        this.isDragging = false;
        this.canvas.style.cursor = 'crosshair';
    }

    onClick(e) {
        if (this.isDragging) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const zoomFactor = e.shiftKey ? 0.5 : 2;
        this.zoomAt(x, y, zoomFactor);
    }

    onWheel(e) {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const zoomFactor = e.deltaY < 0 ? 1.2 : 0.8;
        this.zoomAt(x, y, zoomFactor);
    }

    zoomAt(screenX, screenY, factor) {
        // 将屏幕坐标转换为复平面坐标
        const x = (screenX - this.width / 2) / this.zoom + this.centerX;
        const y = (screenY - this.height / 2) / this.zoom + this.centerY;
        
        // 更新缩放
        this.zoom *= factor;
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom));
        
        // 调整中心点使缩放点保持不变
        this.centerX = x - (screenX - this.width / 2) / this.zoom;
        this.centerY = y - (screenY - this.height / 2) / this.zoom;
        
        this.render();
    }

    resetView() {
        if (this.type === 'mandelbrot') {
            this.centerX = -0.5;
            this.centerY = 0;
            this.zoom = 250;
        } else if (this.type === 'julia') {
            this.centerX = 0;
            this.centerY = 0;
            this.zoom = 200;
        } else if (this.type === 'burningShip') {
            this.centerX = -0.5;
            this.centerY = -0.5;
            this.zoom = 180;
        } else if (this.type === 'tricorn') {
            this.centerX = 0;
            this.centerY = 0;
            this.zoom = 200;
        }
        this.render();
    }

    mandelbrot(cx, cy) {
        let x = 0, y = 0;
        let iteration = 0;
        
        while (x * x + y * y <= 4 && iteration < this.maxIterations) {
            const xtemp = x * x - y * y + cx;
            y = 2 * x * y + cy;
            x = xtemp;
            iteration++;
        }
        
        return iteration;
    }

    julia(cx, cy) {
        let x = cx, y = cy;
        let iteration = 0;
        
        while (x * x + y * y <= 4 && iteration < this.maxIterations) {
            const xtemp = x * x - y * y + this.juliaC.real;
            y = 2 * x * y + this.juliaC.imag;
            x = xtemp;
            iteration++;
        }
        
        return iteration;
    }

    burningShip(cx, cy) {
        let x = 0, y = 0;
        let iteration = 0;
        
        while (x * x + y * y <= 4 && iteration < this.maxIterations) {
            const xtemp = x * x - y * y + cx;
            y = 2 * Math.abs(x * y) + cy;
            x = Math.abs(xtemp);
            iteration++;
        }
        
        return iteration;
    }

    tricorn(cx, cy) {
        let x = 0, y = 0;
        let iteration = 0;
        
        while (x * x + y * y <= 4 && iteration < this.maxIterations) {
            const xtemp = x * x - y * y + cx;
            y = -2 * x * y + cy; // 注意这里是负号
            x = xtemp;
            iteration++;
        }
        
        return iteration;
    }

    getColor(iteration) {
        if (iteration === this.maxIterations) {
            return [0, 0, 0];
        }

        const t = iteration / this.maxIterations;
        const smoothed = iteration + 1 - Math.log(Math.log(2)) / Math.log(2);
        const smooth_t = smoothed / this.maxIterations;

        switch (this.colorScheme) {
            case 'classic':
                return [
                    Math.floor(9 * (1 - t) * t * t * t * 255),
                    Math.floor(15 * (1 - t) * (1 - t) * t * t * 255),
                    Math.floor(8.5 * (1 - t) * (1 - t) * (1 - t) * t * 255)
                ];
            
            case 'fire':
                return [
                    Math.floor(smooth_t * 255),
                    Math.floor(Math.pow(smooth_t, 2) * 255),
                    Math.floor(Math.pow(smooth_t, 4) * 128)
                ];
            
            case 'ocean':
                return [
                    Math.floor(smooth_t * 100),
                    Math.floor(smooth_t * 180 + 75),
                    Math.floor(255 - smooth_t * 100)
                ];
            
            case 'rainbow':
                const hue = smooth_t * 360;
                return this.hslToRgb(hue, 100, 50);
            
            case 'psychedelic':
                return [
                    Math.floor(Math.sin(smooth_t * Math.PI * 6) * 127 + 128),
                    Math.floor(Math.sin(smooth_t * Math.PI * 8 + 2) * 127 + 128),
                    Math.floor(Math.sin(smooth_t * Math.PI * 10 + 4) * 127 + 128)
                ];
            
            case 'grayscale':
                const gray = Math.floor(smooth_t * 255);
                return [gray, gray, gray];
            
            default:
                return [0, 0, 0];
        }
    }

    hslToRgb(h, s, l) {
        s /= 100;
        l /= 100;
        const k = n => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return [
            Math.floor(f(0) * 255),
            Math.floor(f(8) * 255),
            Math.floor(f(4) * 255)
        ];
    }

    render() {
        const startTime = performance.now();
        const data = this.imageData.data;

        for (let py = 0; py < this.height; py++) {
            for (let px = 0; px < this.width; px++) {
                const x = (px - this.width / 2) / this.zoom + this.centerX;
                const y = (py - this.height / 2) / this.zoom + this.centerY;

                let iteration;
                switch (this.type) {
                    case 'mandelbrot':
                        iteration = this.mandelbrot(x, y);
                        break;
                    case 'julia':
                        iteration = this.julia(x, y);
                        break;
                    case 'burningShip':
                        iteration = this.burningShip(x, y);
                        break;
                    case 'tricorn':
                        iteration = this.tricorn(x, y);
                        break;
                }

                const [r, g, b] = this.getColor(iteration);
                const idx = (py * this.width + px) * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = 255;
            }
        }

        this.ctx.putImageData(this.imageData, 0, 0);

        const renderTime = (performance.now() - startTime).toFixed(2);
        document.getElementById('fractalInfo').textContent = 
            `渲染: ${renderTime}ms | 类型: ${this.type} | 缩放: ${this.zoom.toExponential(2)} | 中心: (${this.centerX.toFixed(6)}, ${this.centerY.toFixed(6)})`;
    }

    animate() {
        if (!this.animating) return;

        this.animationTime += 0.02;
        
        if (this.type === 'julia') {
            // Julia 集动画：C 在复平面上运动
            this.juliaC.real = 0.7885 * Math.cos(this.animationTime);
            this.juliaC.imag = 0.7885 * Math.sin(this.animationTime);
            
            document.getElementById('juliaReal').value = this.juliaC.real;
            document.getElementById('juliaImag').value = this.juliaC.imag;
            document.getElementById('juliaRealValue').textContent = this.juliaC.real.toFixed(2);
            document.getElementById('juliaImagValue').textContent = this.juliaC.imag.toFixed(2);
        } else {
            // 其他分形：缓慢放大
            this.zoom *= 1.01;
            if (this.zoom > this.maxZoom / 100) {
                this.resetView();
            }
        }

        this.render();
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化
const canvas = document.getElementById('fractalCanvas');
const fractal = new FractalGenerator(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('类型', fractal.type);
    perfPanel.setStat('迭代', fractal.maxIterations);
    perfPanel.setStat('缩放', fractal.zoom.toExponential(2));
    perfPanel.setStat('配色', fractal.colorScheme);
}, 1000);
