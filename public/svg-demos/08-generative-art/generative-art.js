/**
 * SVG 生成艺术 - 流场与极光纹理
 */

class GenerativeArt {
    constructor() {
        this.svg = document.getElementById('artSvg');
        this.width = 1000;
        this.height = 600;
        this.seed = Math.random() * 1000;
        this.params = {
            density: 140,
            steps: 120,
            stepSize: 4,
            palette: 'aurora'
        };
        this.palettes = {
            aurora: ['#6dd5fa', '#00f2fe', '#a18cd1', '#fbc2eb'],
            sunset: ['#ff9a9e', '#fad0c4', '#fbc2eb', '#a6c1ee'],
            neon: ['#00f2fe', '#4facfe', '#43e97b', '#38f9d7'],
            magma: ['#ff6b6b', '#f7b731', '#fc5c65', '#fd9644']
        };

        this.render();
        this.setupControls();
        this.setupPerformance();
    }

    render() {
        while (this.svg.firstChild) this.svg.removeChild(this.svg.firstChild);
        this.drawBackground();

        const colors = this.palettes[this.params.palette];
        const paths = [];

        for (let i = 0; i < this.params.density; i++) {
            const startX = Math.random() * this.width;
            const startY = Math.random() * this.height;
            const color = colors[i % colors.length];
            const path = this.buildFlowPath(startX, startY, color, i * 0.1);
            if (path) paths.push(path);
        }

        paths.forEach(p => this.svg.appendChild(p));
    }

    drawBackground() {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', 0);
        rect.setAttribute('y', 0);
        rect.setAttribute('width', this.width);
        rect.setAttribute('height', this.height);
        rect.setAttribute('fill', 'rgba(10,15,25,0.7)');
        this.svg.appendChild(rect);
    }

    buildFlowPath(x, y, color, offset) {
        let d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        let currentX = x;
        let currentY = y;

        for (let i = 0; i < this.params.steps; i++) {
            const angle = this.noise(currentX * 0.003, currentY * 0.003, this.seed + offset) * Math.PI * 2;
            currentX += Math.cos(angle) * this.params.stepSize;
            currentY += Math.sin(angle) * this.params.stepSize;

            if (currentX < 0 || currentX > this.width || currentY < 0 || currentY > this.height) break;
            d += ` L ${currentX.toFixed(1)} ${currentY.toFixed(1)}`;
        }

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', 1.2);
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        path.setAttribute('opacity', '0.75');
        return path;
    }

    noise(x, y, seed) {
        return Math.abs(Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453) % 1;
    }

    setupControls() {
        new UIComponents.ControlPanel({
            title: '生成参数',
            controls: [
                {
                    type: 'slider',
                    id: 'density',
                    label: '密度',
                    min: 60,
                    max: 220,
                    step: 10,
                    value: this.params.density,
                    onChange: v => { this.params.density = v; this.render(); }
                },
                {
                    type: 'slider',
                    id: 'steps',
                    label: '长度',
                    min: 60,
                    max: 200,
                    step: 10,
                    value: this.params.steps,
                    onChange: v => { this.params.steps = v; this.render(); }
                },
                {
                    type: 'button-group',
                    buttons: [
                        { label: '极光', onClick: () => { this.params.palette = 'aurora'; this.render(); } },
                        { label: '落日', style: 'secondary', onClick: () => { this.params.palette = 'sunset'; this.render(); } },
                        { label: '霓虹', style: 'secondary', onClick: () => { this.params.palette = 'neon'; this.render(); } },
                        { label: '熔岩', style: 'secondary', onClick: () => { this.params.palette = 'magma'; this.render(); } }
                    ]
                },
                {
                    type: 'button-group',
                    buttons: [
                        { label: '重新生成', onClick: () => { this.seed = Math.random() * 1000; this.render(); } }
                    ]
                }
            ]
        });
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        setInterval(() => {
            perfPanel.setStat('线条', this.params.density);
            perfPanel.setStat('长度', this.params.steps);
        }, 500);
    }
}

document.addEventListener('DOMContentLoaded', () => new GenerativeArt());
