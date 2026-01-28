// SVG 交互式图表 - 展示 SVG 在数据可视化中的应用

class SVGChartManager {
    constructor() {
        this.data = this.generateData();
        this.colors = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b', '#fa709a'];
        this.init();
    }

    generateData() {
        return {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            values: Array(6).fill(0).map(() => Math.random() * 100)
        };
    }

    init() {
        this.createBarChart();
        this.createLineChart();
        this.createPieChart();
        this.createRadarChart();
        this.setupPerformance();
    }

    // 1. 柱状图
    createBarChart() {
        const svg = document.getElementById('barChart');
        svg.innerHTML = '';
        
        const width = svg.clientWidth || 500;
        const height = 300;
        const padding = 50;
        const barWidth = (width - padding * 2) / this.data.labels.length - 10;
        
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        // 绘制坐标轴
        const axisGroup = this.createSVGElement('g', { class: 'axis' });
        
        // Y轴
        const yAxis = this.createSVGElement('line', {
            x1: padding, y1: padding,
            x2: padding, y2: height - padding,
            stroke: '#333', 'stroke-width': 2
        });
        axisGroup.appendChild(yAxis);
        
        // X轴
        const xAxis = this.createSVGElement('line', {
            x1: padding, y1: height - padding,
            x2: width - padding, y2: height - padding,
            stroke: '#333', 'stroke-width': 2
        });
        axisGroup.appendChild(xAxis);
        svg.appendChild(axisGroup);

        // 绘制柱子
        const maxValue = Math.max(...this.data.values);
        this.data.values.forEach((value, i) => {
            const barHeight = (value / maxValue) * (height - padding * 2);
            const x = padding + i * (barWidth + 10) + 10;
            const y = height - padding - barHeight;

            // 柱子
            const bar = this.createSVGElement('rect', {
                x, y: height - padding,
                width: barWidth,
                height: 0,
                fill: this.colors[i % this.colors.length],
                rx: 5
            });
            
            // 动画
            const animate = this.createSVGElement('animate', {
                attributeName: 'height',
                from: 0,
                to: barHeight,
                dur: '0.5s',
                begin: `${i * 0.1}s`,
                fill: 'freeze'
            });
            bar.appendChild(animate);
            
            const animateY = this.createSVGElement('animate', {
                attributeName: 'y',
                from: height - padding,
                to: y,
                dur: '0.5s',
                begin: `${i * 0.1}s`,
                fill: 'freeze'
            });
            bar.appendChild(animateY);

            // 交互
            this.addBarInteraction(bar, this.data.labels[i], value);
            svg.appendChild(bar);

            // 标签
            const label = this.createSVGElement('text', {
                x: x + barWidth / 2,
                y: height - padding + 20,
                'text-anchor': 'middle',
                'font-size': 12,
                fill: '#666'
            });
            label.textContent = this.data.labels[i];
            svg.appendChild(label);

            // 数值
            const valueText = this.createSVGElement('text', {
                x: x + barWidth / 2,
                y: y - 5,
                'text-anchor': 'middle',
                'font-size': 12,
                'font-weight': 'bold',
                fill: '#333'
            });
            valueText.textContent = Math.round(value);
            valueText.style.opacity = 0;
            
            const fadeIn = this.createSVGElement('animate', {
                attributeName: 'opacity',
                from: 0,
                to: 1,
                dur: '0.3s',
                begin: `${i * 0.1 + 0.5}s`,
                fill: 'freeze'
            });
            valueText.appendChild(fadeIn);
            svg.appendChild(valueText);
        });
    }

    // 2. 折线图
    createLineChart() {
        const svg = document.getElementById('lineChart');
        svg.innerHTML = '';
        
        const width = svg.clientWidth || 500;
        const height = 300;
        const padding = 50;
        
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        // 生成两条线的数据
        const dataset1 = Array(6).fill(0).map(() => Math.random() * 100);
        const dataset2 = Array(6).fill(0).map(() => Math.random() * 100);
        
        const maxValue = Math.max(...dataset1, ...dataset2);
        const stepX = (width - padding * 2) / (this.data.labels.length - 1);

        // 绘制网格
        for (let i = 0; i <= 5; i++) {
            const y = padding + i * (height - padding * 2) / 5;
            const gridLine = this.createSVGElement('line', {
                x1: padding, y1: y,
                x2: width - padding, y2: y,
                stroke: '#e0e0e0', 'stroke-width': 1,
                'stroke-dasharray': '5,5'
            });
            svg.appendChild(gridLine);
        }

        // 绘制坐标轴
        const yAxis = this.createSVGElement('line', {
            x1: padding, y1: padding,
            x2: padding, y2: height - padding,
            stroke: '#333', 'stroke-width': 2
        });
        svg.appendChild(yAxis);
        
        const xAxis = this.createSVGElement('line', {
            x1: padding, y1: height - padding,
            x2: width - padding, y2: height - padding,
            stroke: '#333', 'stroke-width': 2
        });
        svg.appendChild(xAxis);

        // 绘制两条折线
        [dataset1, dataset2].forEach((dataset, lineIndex) => {
            const points = dataset.map((value, i) => {
                const x = padding + i * stepX;
                const y = height - padding - (value / maxValue) * (height - padding * 2);
                return `${x},${y}`;
            }).join(' ');

            // 面积
            const areaPoints = `${padding},${height - padding} ${points} ${padding + stepX * (dataset.length - 1)},${height - padding}`;
            const area = this.createSVGElement('polygon', {
                points: areaPoints,
                fill: this.colors[lineIndex * 2],
                opacity: 0.2
            });
            svg.appendChild(area);

            // 线条
            const line = this.createSVGElement('polyline', {
                points,
                fill: 'none',
                stroke: this.colors[lineIndex * 2],
                'stroke-width': 3,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round'
            });
            
            // 计算路径长度用于动画
            const length = this.calculatePolylineLength(points);
            line.style.strokeDasharray = length;
            line.style.strokeDashoffset = length;
            
            const animate = this.createSVGElement('animate', {
                attributeName: 'stroke-dashoffset',
                from: length,
                to: 0,
                dur: '2s',
                fill: 'freeze'
            });
            line.appendChild(animate);
            svg.appendChild(line);

            // 数据点
            dataset.forEach((value, i) => {
                const x = padding + i * stepX;
                const y = height - padding - (value / maxValue) * (height - padding * 2);

                const circle = this.createSVGElement('circle', {
                    cx: x, cy: y, r: 5,
                    fill: 'white',
                    stroke: this.colors[lineIndex * 2],
                    'stroke-width': 3
                });
                
                circle.style.cursor = 'pointer';
                circle.addEventListener('mouseenter', (e) => {
                    e.target.setAttribute('r', 8);
                    this.showTooltip(e, `${this.data.labels[i]}: ${Math.round(value)}`);
                });
                circle.addEventListener('mouseleave', (e) => {
                    e.target.setAttribute('r', 5);
                    this.hideTooltip();
                });
                
                svg.appendChild(circle);
            });
        });

        // X轴标签
        this.data.labels.forEach((label, i) => {
            const x = padding + i * stepX;
            const text = this.createSVGElement('text', {
                x, y: height - padding + 20,
                'text-anchor': 'middle',
                'font-size': 12,
                fill: '#666'
            });
            text.textContent = label;
            svg.appendChild(text);
        });
    }

    // 3. 饼图
    createPieChart() {
        const svg = document.getElementById('pieChart');
        svg.innerHTML = '';
        
        const width = svg.clientWidth || 500;
        const height = 300;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2 - 40;
        
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        const total = this.data.values.reduce((sum, val) => sum + val, 0);
        let currentAngle = -90; // 从顶部开始

        this.data.values.forEach((value, i) => {
            const percentage = value / total;
            const angle = percentage * 360;
            const endAngle = currentAngle + angle;

            // 计算路径
            const startRad = (currentAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;
            
            const x1 = centerX + radius * Math.cos(startRad);
            const y1 = centerY + radius * Math.sin(startRad);
            const x2 = centerX + radius * Math.cos(endRad);
            const y2 = centerY + radius * Math.sin(endRad);
            
            const largeArc = angle > 180 ? 1 : 0;
            
            const pathData = [
                `M ${centerX} ${centerY}`,
                `L ${x1} ${y1}`,
                `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
                'Z'
            ].join(' ');

            const slice = this.createSVGElement('path', {
                d: pathData,
                fill: this.colors[i % this.colors.length],
                stroke: 'white',
                'stroke-width': 2
            });

            slice.style.cursor = 'pointer';
            slice.style.transformOrigin = `${centerX}px ${centerY}px`;
            slice.style.transition = 'transform 0.3s';

            // 交互
            slice.addEventListener('mouseenter', (e) => {
                e.target.style.transform = 'scale(1.1)';
                this.showTooltip(e, `${this.data.labels[i]}: ${Math.round(percentage * 100)}%`);
            });
            slice.addEventListener('mouseleave', (e) => {
                e.target.style.transform = 'scale(1)';
                this.hideTooltip();
            });

            svg.appendChild(slice);

            // 标签
            const labelAngle = (currentAngle + angle / 2) * Math.PI / 180;
            const labelRadius = radius * 0.7;
            const labelX = centerX + labelRadius * Math.cos(labelAngle);
            const labelY = centerY + labelRadius * Math.sin(labelAngle);

            const label = this.createSVGElement('text', {
                x: labelX,
                y: labelY,
                'text-anchor': 'middle',
                'dominant-baseline': 'middle',
                'font-size': 14,
                'font-weight': 'bold',
                fill: 'white'
            });
            label.textContent = `${Math.round(percentage * 100)}%`;
            svg.appendChild(label);

            currentAngle = endAngle;
        });

        // 添加图例
        const legendGroup = this.createSVGElement('g', { class: 'legend' });
        this.data.labels.forEach((label, i) => {
            const legendY = 20 + i * 25;
            
            const rect = this.createSVGElement('rect', {
                x: width - 100,
                y: legendY,
                width: 15,
                height: 15,
                fill: this.colors[i % this.colors.length],
                rx: 3
            });
            legendGroup.appendChild(rect);
            
            const text = this.createSVGElement('text', {
                x: width - 80,
                y: legendY + 12,
                'font-size': 12,
                fill: '#333'
            });
            text.textContent = label;
            legendGroup.appendChild(text);
        });
        svg.appendChild(legendGroup);
    }

    // 4. 雷达图
    createRadarChart() {
        const svg = document.getElementById('radarChart');
        svg.innerHTML = '';
        
        const width = svg.clientWidth || 500;
        const height = 300;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2 - 50;
        
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        const numPoints = this.data.labels.length;
        const angleStep = (2 * Math.PI) / numPoints;

        // 绘制背景网格
        for (let level = 1; level <= 5; level++) {
            const r = (radius * level) / 5;
            const points = [];
            
            for (let i = 0; i < numPoints; i++) {
                const angle = i * angleStep - Math.PI / 2;
                const x = centerX + r * Math.cos(angle);
                const y = centerY + r * Math.sin(angle);
                points.push(`${x},${y}`);
            }
            
            const polygon = this.createSVGElement('polygon', {
                points: points.join(' '),
                fill: 'none',
                stroke: '#e0e0e0',
                'stroke-width': 1
            });
            svg.appendChild(polygon);
        }

        // 绘制轴线
        for (let i = 0; i < numPoints; i++) {
            const angle = i * angleStep - Math.PI / 2;
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            
            const line = this.createSVGElement('line', {
                x1: centerX, y1: centerY,
                x2: x, y2: y,
                stroke: '#ddd',
                'stroke-width': 1
            });
            svg.appendChild(line);

            // 标签
            const labelDistance = radius + 20;
            const labelX = centerX + labelDistance * Math.cos(angle);
            const labelY = centerY + labelDistance * Math.sin(angle);
            
            const label = this.createSVGElement('text', {
                x: labelX,
                y: labelY,
                'text-anchor': 'middle',
                'dominant-baseline': 'middle',
                'font-size': 12,
                'font-weight': 'bold',
                fill: '#333'
            });
            label.textContent = this.data.labels[i];
            svg.appendChild(label);
        }

        // 绘制数据区域
        const maxValue = Math.max(...this.data.values);
        const dataPoints = this.data.values.map((value, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const r = (value / maxValue) * radius;
            const x = centerX + r * Math.cos(angle);
            const y = centerY + r * Math.sin(angle);
            return `${x},${y}`;
        });

        const dataArea = this.createSVGElement('polygon', {
            points: dataPoints.join(' '),
            fill: this.colors[0],
            opacity: 0.5,
            stroke: this.colors[0],
            'stroke-width': 3
        });
        svg.appendChild(dataArea);

        // 数据点
        this.data.values.forEach((value, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const r = (value / maxValue) * radius;
            const x = centerX + r * Math.cos(angle);
            const y = centerY + r * Math.sin(angle);

            const circle = this.createSVGElement('circle', {
                cx: x, cy: y, r: 6,
                fill: 'white',
                stroke: this.colors[0],
                'stroke-width': 3
            });
            
            circle.style.cursor = 'pointer';
            circle.addEventListener('mouseenter', (e) => {
                e.target.setAttribute('r', 10);
                this.showTooltip(e, `${this.data.labels[i]}: ${Math.round(value)}`);
            });
            circle.addEventListener('mouseleave', (e) => {
                e.target.setAttribute('r', 6);
                this.hideTooltip();
            });
            
            svg.appendChild(circle);
        });
    }

    // 辅助方法
    createSVGElement(tag, attrs) {
        const elem = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (let key in attrs) {
            elem.setAttribute(key, attrs[key]);
        }
        return elem;
    }

    addBarInteraction(bar, label, value) {
        bar.style.cursor = 'pointer';
        bar.style.transition = 'opacity 0.2s';
        
        bar.addEventListener('mouseenter', (e) => {
            e.target.style.opacity = '0.8';
            this.showTooltip(e, `${label}: ${Math.round(value)}`);
        });
        
        bar.addEventListener('mouseleave', (e) => {
            e.target.style.opacity = '1';
            this.hideTooltip();
        });
    }

    showTooltip(e, text) {
        const tooltip = document.getElementById('tooltip');
        tooltip.textContent = text;
        tooltip.style.opacity = '1';
        tooltip.style.left = e.pageX + 10 + 'px';
        tooltip.style.top = e.pageY - 30 + 'px';
    }

    hideTooltip() {
        const tooltip = document.getElementById('tooltip');
        tooltip.style.opacity = '0';
    }

    calculatePolylineLength(points) {
        const coords = points.split(' ').map(p => p.split(',').map(Number));
        let length = 0;
        for (let i = 1; i < coords.length; i++) {
            const dx = coords[i][0] - coords[i-1][0];
            const dy = coords[i][1] - coords[i-1][1];
            length += Math.sqrt(dx * dx + dy * dy);
        }
        return length;
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        setInterval(() => {
            perfPanel.setStat('图表', 4);
            perfPanel.setStat('元素', document.querySelectorAll('svg *').length);
        }, 1000);
    }
}

// 全局函数
let chartManager;

function randomizeData() {
    chartManager.data.values = Array(chartManager.data.labels.length)
        .fill(0).map(() => Math.random() * 100);
    chartManager.init();
}

function addDataPoint() {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (chartManager.data.labels.length < 12) {
        chartManager.data.labels.push(months[chartManager.data.labels.length]);
        chartManager.data.values.push(Math.random() * 100);
        chartManager.init();
    }
}

function removeDataPoint() {
    if (chartManager.data.labels.length > 3) {
        chartManager.data.labels.pop();
        chartManager.data.values.pop();
        chartManager.init();
    }
}

function animateCharts() {
    chartManager.init();
}

function exportAllCharts() {
    const charts = ['barChart', 'lineChart', 'pieChart', 'radarChart'];
    charts.forEach(id => {
        const svg = document.getElementById(id);
        const svgData = new XMLSerializer().serializeToString(svg);
        const blob = new Blob([svgData], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `${id}.svg`;
        a.click();
        
        URL.revokeObjectURL(url);
    });
}

// 初始化
window.addEventListener('DOMContentLoaded', () => {
    chartManager = new SVGChartManager();
});
