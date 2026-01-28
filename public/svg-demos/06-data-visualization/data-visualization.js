/**
 * SVG 数据可视化
 * 柱状图 / 多折线 / 环形图 / 雷达图
 */

class SVGDataViz {
    constructor() {
        this.svg = document.getElementById('vizSvg');
        this.legend = document.getElementById('legend');
        this.tooltip = UIComponents.createTooltip('');
        this.currentChart = 'bar';
        this.colors = ['#667eea', '#f093fb', '#4facfe', '#ff6b6b', '#38b2ac'];
        this.data = this.generateData();

        this.bindEvents();
        this.render();
        this.setupPerformance();
    }

    generateData() {
        return {
            bar: [
                { name: '研发', value: 78 },
                { name: '产品', value: 62 },
                { name: '设计', value: 55 },
                { name: '市场', value: 68 },
                { name: '运营', value: 72 },
                { name: '销售', value: 60 }
            ],
            line: [
                { name: '移动端', values: [12, 18, 24, 30, 38, 45, 52] },
                { name: 'Web端', values: [20, 28, 26, 40, 48, 60, 72] },
                { name: '小程序', values: [8, 12, 20, 28, 34, 40, 46] }
            ],
            donut: [
                { name: 'Canvas', value: 35 },
                { name: 'SVG', value: 25 },
                { name: 'WebGL', value: 30 },
                { name: 'Other', value: 10 }
            ],
            radar: [
                { name: '性能', value: 85 },
                { name: '交互', value: 78 },
                { name: '易用性', value: 68 },
                { name: '可扩展', value: 82 },
                { name: '跨平台', value: 74 }
            ]
        };
    }

    bindEvents() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentChart = btn.dataset.chart;
                this.render();
            });
        });

        this.svg.addEventListener('mousemove', (e) => {
            this.tooltip.show(e.pageX + 10, e.pageY - 10);
        });

        this.svg.addEventListener('mouseleave', () => {
            this.tooltip.hide();
        });
    }

    clear() {
        while (this.svg.firstChild) this.svg.removeChild(this.svg.firstChild);
        this.legend.innerHTML = '';
    }

    render() {
        this.clear();
        switch (this.currentChart) {
            case 'bar':
                this.renderBar();
                break;
            case 'line':
                this.renderLine();
                break;
            case 'donut':
                this.renderDonut();
                break;
            case 'radar':
                this.renderRadar();
                break;
            default:
                this.renderBar();
        }
    }

    renderBar() {
        const data = this.data.bar;
        const chart = { x: 80, y: 60, width: 840, height: 380 };
        const max = Math.max(...data.map(d => d.value));
        const barWidth = chart.width / data.length - 20;

        this.drawAxis(chart);

        data.forEach((d, i) => {
            const barHeight = (d.value / max) * chart.height;
            const x = chart.x + i * (barWidth + 20) + 10;
            const y = chart.y + chart.height - barHeight;

            const rect = this.createRect(x, y, barWidth, barHeight, this.colors[i % this.colors.length]);
            rect.style.transition = 'transform 0.2s ease';

            rect.addEventListener('mouseenter', () => {
                rect.setAttribute('transform', `translate(${x}, ${y}) scale(1.03)`);
                this.tooltip.textContent = `${d.name}: ${d.value}`;
            });
            rect.addEventListener('mouseleave', () => {
                rect.removeAttribute('transform');
            });

            const label = this.createText(d.name, x + barWidth / 2, chart.y + chart.height + 20, '#666', 12);
            label.setAttribute('text-anchor', 'middle');
        });

        this.buildLegend(data.map(d => ({ name: d.name })), this.colors);
    }

    renderLine() {
        const series = this.data.line;
        const chart = { x: 80, y: 60, width: 840, height: 380 };
        const max = Math.max(...series.flatMap(s => s.values));
        const min = 0;
        const stepX = chart.width / (series[0].values.length - 1);

        this.drawAxis(chart);

        series.forEach((s, idx) => {
            const points = s.values.map((v, i) => {
                const x = chart.x + i * stepX;
                const y = chart.y + chart.height - ((v - min) / (max - min)) * chart.height;
                return { x, y, v };
            });

            const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
            this.createPath(path, this.colors[idx % this.colors.length], 3);

            points.forEach(p => {
                const dot = this.createCircle(p.x, p.y, 4, this.colors[idx % this.colors.length]);
                dot.addEventListener('mouseenter', () => {
                    this.tooltip.textContent = `${s.name}: ${p.v}`;
                });
            });
        });

        this.buildLegend(series.map(s => ({ name: s.name })), this.colors);
    }

    renderDonut() {
        const data = this.data.donut;
        const cx = 500;
        const cy = 260;
        const outerR = 160;
        const innerR = 90;
        const total = data.reduce((sum, d) => sum + d.value, 0);
        let startAngle = -90;

        data.forEach((d, i) => {
            const angle = (d.value / total) * 360;
            const endAngle = startAngle + angle;
            const path = this.describeArc(cx, cy, outerR, innerR, startAngle, endAngle);
            const arc = this.createPath(path, this.colors[i % this.colors.length], 0, this.colors[i % this.colors.length]);
            arc.addEventListener('mouseenter', () => {
                this.tooltip.textContent = `${d.name}: ${d.value}%`;
            });
            startAngle = endAngle;
        });

        this.buildLegend(data, this.colors);
    }

    renderRadar() {
        const data = this.data.radar;
        const cx = 500;
        const cy = 260;
        const radius = 170;
        const levels = 5;

        for (let i = 1; i <= levels; i++) {
            const r = (radius / levels) * i;
            this.createPolygon(this.getRadarPoints(data.length, cx, cy, r), 'rgba(102,126,234,0.1)', '#ddd');
        }

        const points = data.map((d, i) => {
            const angle = (Math.PI * 2 / data.length) * i - Math.PI / 2;
            const r = (d.value / 100) * radius;
            return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, name: d.name, value: d.value };
        });

        const polygon = this.createPolygon(points, 'rgba(240,147,251,0.35)', '#f093fb');
        polygon.setAttribute('stroke-width', '2');

        data.forEach((d, i) => {
            const angle = (Math.PI * 2 / data.length) * i - Math.PI / 2;
            const labelX = cx + Math.cos(angle) * (radius + 24);
            const labelY = cy + Math.sin(angle) * (radius + 24);
            const label = this.createText(d.name, labelX, labelY, '#666', 12);
            label.setAttribute('text-anchor', 'middle');

            const p = points[i];
            const dot = this.createCircle(p.x, p.y, 4, '#f093fb');
            dot.addEventListener('mouseenter', () => {
                this.tooltip.textContent = `${p.name}: ${p.value}`;
            });
        });

        this.buildLegend(data, ['#f093fb']);
    }

    drawAxis(chart) {
        this.createLine(chart.x, chart.y, chart.x, chart.y + chart.height, '#ddd');
        this.createLine(chart.x, chart.y + chart.height, chart.x + chart.width, chart.y + chart.height, '#ddd');
    }

    buildLegend(items, colors) {
        items.forEach((item, i) => {
            const div = document.createElement('div');
            div.className = 'legend-item';
            div.innerHTML = `<span class="legend-color" style="background:${colors[i % colors.length]}"></span>${item.name}`;
            this.legend.appendChild(div);
        });
    }

    createRect(x, y, width, height, fill) {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', x);
        rect.setAttribute('y', y);
        rect.setAttribute('width', width);
        rect.setAttribute('height', height);
        rect.setAttribute('rx', 6);
        rect.setAttribute('fill', fill);
        this.svg.appendChild(rect);
        return rect;
    }

    createLine(x1, y1, x2, y2, stroke) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('stroke', stroke);
        this.svg.appendChild(line);
        return line;
    }

    createCircle(cx, cy, r, fill) {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', cx);
        circle.setAttribute('cy', cy);
        circle.setAttribute('r', r);
        circle.setAttribute('fill', fill);
        this.svg.appendChild(circle);
        return circle;
    }

    createText(text, x, y, fill = '#333', size = 12) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.textContent = text;
        t.setAttribute('x', x);
        t.setAttribute('y', y);
        t.setAttribute('fill', fill);
        t.setAttribute('font-size', size);
        this.svg.appendChild(t);
        return t;
    }

    createPath(d, stroke, strokeWidth = 2, fill = 'none') {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        path.setAttribute('stroke', stroke);
        path.setAttribute('stroke-width', strokeWidth);
        path.setAttribute('fill', fill);
        this.svg.appendChild(path);
        return path;
    }

    createPolygon(points, fill, stroke) {
        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        const pts = points.map(p => `${p.x},${p.y}`).join(' ');
        polygon.setAttribute('points', pts);
        polygon.setAttribute('fill', fill);
        polygon.setAttribute('stroke', stroke);
        this.svg.appendChild(polygon);
        return polygon;
    }

    getRadarPoints(count, cx, cy, r) {
        return Array.from({ length: count }).map((_, i) => {
            const angle = (Math.PI * 2 / count) * i - Math.PI / 2;
            return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
        });
    }

    polarToCartesian(cx, cy, r, angle) {
        const rad = (angle - 90) * Math.PI / 180;
        return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    }

    describeArc(cx, cy, outerR, innerR, startAngle, endAngle) {
        const startOuter = this.polarToCartesian(cx, cy, outerR, endAngle);
        const endOuter = this.polarToCartesian(cx, cy, outerR, startAngle);
        const startInner = this.polarToCartesian(cx, cy, innerR, startAngle);
        const endInner = this.polarToCartesian(cx, cy, innerR, endAngle);
        const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

        return [
            'M', startOuter.x, startOuter.y,
            'A', outerR, outerR, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
            'L', startInner.x, startInner.y,
            'A', innerR, innerR, 0, largeArcFlag, 1, endInner.x, endInner.y,
            'Z'
        ].join(' ');
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        perfPanel.setStat('图表', '4种');
    }
}

document.addEventListener('DOMContentLoaded', () => new SVGDataViz());
