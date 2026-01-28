/**
 * SVG 路径动画
 * 展示沿路径运动和路径描边动画
 */

class PathAnimation {
    constructor() {
        this.svg = document.getElementById('pathSvg');
        this.init();
        this.setupPerformance();
    }

    init() {
        // 创建复杂路径
        const pathData = `M 100,300 
                         C 200,100 300,100 400,300
                         S 600,500 700,300
                         Q 800,200 900,400`;
        
        // 主路径（带描边动画）
        this.mainPath = this.createPath(pathData, {
            stroke: '#667eea',
            strokeWidth: 4,
            fill: 'none',
            strokeDasharray: 1000,
            strokeDashoffset: 1000
        });
        
        // 创建多个运动对象
        this.createMovingObjects(pathData);
        
        // 启动描边动画
        this.animateStroke();
        
        // 创建装饰点
        this.createPathPoints(pathData);
    }

    createPath(d, attrs) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        Object.entries(attrs).forEach(([key, value]) => {
            path.setAttribute(this.camelToKebab(key), value);
        });
        this.svg.appendChild(path);
        return path;
    }

    createMovingObjects(pathData) {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f7b731', '#5f27cd'];
        const speeds = [3, 4, 5, 6, 7];
        
        colors.forEach((color, i) => {
            const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('r', 8);
            circle.setAttribute('fill', color);
            circle.setAttribute('filter', 'url(#glow)');
            
            const animateMotion = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
            animateMotion.setAttribute('dur', `${speeds[i]}s`);
            animateMotion.setAttribute('repeatCount', 'indefinite');
            animateMotion.setAttribute('path', pathData);
            
            g.appendChild(circle);
            g.appendChild(animateMotion);
            this.svg.appendChild(g);
        });
        
        // 添加滤镜定义
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
        `;
        this.svg.insertBefore(defs, this.svg.firstChild);
    }

    createPathPoints(pathData) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        document.body.appendChild(path);
        
        const length = path.getTotalLength();
        for (let i = 0; i <= 50; i++) {
            const point = path.getPointAtLength((i / 50) * length);
            const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dot.setAttribute('cx', point.x);
            dot.setAttribute('cy', point.y);
            dot.setAttribute('r', 2);
            dot.setAttribute('fill', 'rgba(102, 126, 234, 0.3)');
            this.svg.insertBefore(dot, this.mainPath);
        }
        
        path.remove();
    }

    animateStroke() {
        let offset = 1000;
        const animate = () => {
            offset -= 5;
            if (offset <= 0) offset = 1000;
            this.mainPath.setAttribute('stroke-dashoffset', offset);
            requestAnimationFrame(animate);
        };
        animate();
    }

    camelToKebab(str) {
        return str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        perfPanel.setStat('对象数', '5');
    }
}

document.addEventListener('DOMContentLoaded', () => new PathAnimation());
