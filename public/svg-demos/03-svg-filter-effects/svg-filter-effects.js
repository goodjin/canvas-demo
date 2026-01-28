// SVG 滤镜效果演示

class SVGFilterDemo {
    constructor() {
        this.init();
    }

    init() {
        this.createBlurEffect();
        this.createShadowEffect();
        this.createGlowEffect();
        this.createDisplaceEffect();
        this.createLightingEffect();
        this.createColorMatrixEffect();
        this.setupPerformance();
    }

    createSVGElement(tag, attrs = {}) {
        const elem = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.entries(attrs).forEach(([key, value]) => elem.setAttribute(key, value));
        return elem;
    }

    createBlurEffect() {
        const svg = document.getElementById('blur');
        svg.setAttribute('viewBox', '0 0 300 250');
        
        const defs = this.createSVGElement('defs');
        const filter = this.createSVGElement('filter', { id: 'blurFilter' });
        const blur = this.createSVGElement('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: '0' });
        
        filter.appendChild(blur);
        defs.appendChild(filter);
        svg.appendChild(defs);
        
        const text = this.createSVGElement('text', {
            x: '150', y: '125', 'text-anchor': 'middle',
            'font-size': '48', 'font-weight': 'bold', fill: '#f093fb',
            filter: 'url(#blurFilter)'
        });
        text.textContent = 'BLUR';
        svg.appendChild(text);

        // 动画
        const animate = this.createSVGElement('animate', {
            attributeName: 'stdDeviation',
            values: '0;10;0',
            dur: '3s',
            repeatCount: 'indefinite'
        });
        blur.appendChild(animate);
    }

    createShadowEffect() {
        const svg = document.getElementById('shadow');
        svg.setAttribute('viewBox', '0 0 300 250');
        
        const defs = this.createSVGElement('defs');
        const filter = this.createSVGElement('filter', { id: 'shadowFilter' });
        filter.innerHTML = '<feDropShadow dx="5" dy="5" stdDeviation="5" flood-color="#000" flood-opacity="0.5"/>';
        defs.appendChild(filter);
        svg.appendChild(defs);
        
        const circle = this.createSVGElement('circle', {
            cx: '150', cy: '125', r: '60',
            fill: '#f5576c', filter: 'url(#shadowFilter)'
        });
        svg.appendChild(circle);
    }

    createGlowEffect() {
        const svg = document.getElementById('glow');
        svg.setAttribute('viewBox', '0 0 300 250');
        
        const defs = this.createSVGElement('defs');
        const filter = this.createSVGElement('filter', { id: 'glowFilter' });
        filter.innerHTML = `
            <feGaussianBlur stdDeviation="4" result="blur"/>
            <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="blur"/>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
        `;
        defs.appendChild(filter);
        svg.appendChild(defs);
        
        const star = this.createSVGElement('path', {
            d: 'M150,50 L170,110 L230,110 L180,150 L200,210 L150,170 L100,210 L120,150 L70,110 L130,110 Z',
            fill: '#ffd700', filter: 'url(#glowFilter)'
        });
        svg.appendChild(star);
    }

    createDisplaceEffect() {
        const svg = document.getElementById('displace');
        svg.setAttribute('viewBox', '0 0 300 250');
        
        const defs = this.createSVGElement('defs');
        const filter = this.createSVGElement('filter', { id: 'displaceFilter' });
        filter.innerHTML = `
            <feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="2" result="turbulence"/>
            <feDisplacementMap in2="turbulence" in="SourceGraphic" scale="30" xChannelSelector="R" yChannelSelector="G"/>
        `;
        defs.appendChild(filter);
        svg.appendChild(defs);
        
        const rect = this.createSVGElement('rect', {
            x: '50', y: '50', width: '200', height: '150',
            fill: '#4facfe', filter: 'url(#displaceFilter)'
        });
        svg.appendChild(rect);
    }

    createLightingEffect() {
        const svg = document.getElementById('lighting');
        svg.setAttribute('viewBox', '0 0 300 250');
        
        const defs = this.createSVGElement('defs');
        const filter = this.createSVGElement('filter', { id: 'lightFilter' });
        filter.innerHTML = `
            <feSpecularLighting result="specOut" specularExponent="20" lighting-color="#ffffff">
                <fePointLight x="150" y="100" z="200"/>
            </feSpecularLighting>
            <feComposite in="SourceGraphic" in2="specOut" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>
        `;
        defs.appendChild(filter);
        svg.appendChild(defs);
        
        const circle = this.createSVGElement('circle', {
            cx: '150', cy: '125', r: '80',
            fill: '#43e97b', filter: 'url(#lightFilter)'
        });
        svg.appendChild(circle);
    }

    createColorMatrixEffect() {
        const svg = document.getElementById('colormatrix');
        svg.setAttribute('viewBox', '0 0 300 250');
        
        const defs = this.createSVGElement('defs');
        const filter = this.createSVGElement('filter', { id: 'colorFilter' });
        const matrix = this.createSVGElement('feColorMatrix', {
            type: 'matrix',
            values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'
        });
        filter.appendChild(matrix);
        defs.appendChild(filter);
        svg.appendChild(defs);
        
        const group = this.createSVGElement('g', { filter: 'url(#colorFilter)' });
        for (let i = 0; i < 5; i++) {
            const rect = this.createSVGElement('rect', {
                x: 50 + i * 40, y: 75, width: 30, height: 100,
                fill: ['#f093fb', '#f5576c', '#4facfe', '#00f2fe', '#43e97b'][i]
            });
            group.appendChild(rect);
        }
        svg.appendChild(group);

        // 动画色彩变换
        const animate = this.createSVGElement('animate', {
            attributeName: 'values',
            values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0;1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0;0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
            dur: '3s',
            repeatCount: 'indefinite'
        });
        matrix.appendChild(animate);
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        setInterval(() => {
            perfPanel.setStat('滤镜', 6);
            perfPanel.setStat('元素', document.querySelectorAll('svg *').length);
        }, 1000);
    }
}

function animateFilters() {
    location.reload();
}

function randomizeFilters() {
    document.querySelectorAll('circle, rect, path').forEach(elem => {
        elem.style.fill = `hsl(${Math.random() * 360}, 70%, 60%)`;
    });
}

function resetFilters() {
    location.reload();
}

window.addEventListener('DOMContentLoaded', () => {
    new SVGFilterDemo();
});
