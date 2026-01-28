// SVG 动画 Logo - 展示路径动画、形状变形、滤镜效果

class SVGLogoAnimator {
    constructor() {
        this.isPaused = false;
        this.animationSpeed = 1;
        this.hueRotation = 0;
        this.init();
    }

    init() {
        this.createStrokeLogo();
        this.createMorphLogo();
        this.createFilterLogo();
        this.createInteractiveLogo();
        this.setupControls();
        this.updateStats();
        this.startAnimations();
        this.setupPerformance();
    }

    // 1. 路径描边动画 Logo
    createStrokeLogo() {
        const svg = document.getElementById('strokeLogo');
        
        // 创建一个复杂的 Logo 路径
        const logoPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        logoPath.setAttribute('d', `
            M 100 30
            L 170 100
            L 140 170
            L 60 170
            L 30 100
            Z
            M 100 70
            L 130 100
            L 100 130
            L 70 100
            Z
        `);
        logoPath.setAttribute('fill', 'none');
        logoPath.setAttribute('stroke', '#667eea');
        logoPath.setAttribute('stroke-width', '4');
        logoPath.setAttribute('stroke-linecap', 'round');
        logoPath.setAttribute('stroke-linejoin', 'round');
        
        // 计算路径总长度
        svg.appendChild(logoPath);
        const length = logoPath.getTotalLength();
        
        // 设置描边动画
        logoPath.style.strokeDasharray = length;
        logoPath.style.strokeDashoffset = length;
        
        // 使用 CSS 动画
        const style = document.createElement('style');
        style.textContent = `
            @keyframes drawPath {
                to {
                    stroke-dashoffset: 0;
                }
            }
            #strokeLogo path {
                animation: drawPath 3s ease-in-out infinite;
            }
        `;
        document.head.appendChild(style);

        // 添加填充动画
        const fillPath = logoPath.cloneNode(true);
        fillPath.setAttribute('fill', 'url(#gradient1)');
        fillPath.setAttribute('stroke', 'none');
        fillPath.style.opacity = '0';
        fillPath.style.animation = 'fadeIn 3s ease-in-out 2s infinite';
        
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.id = 'gradient1';
        gradient.innerHTML = `
            <stop offset="0%" stop-color="#667eea"/>
            <stop offset="100%" stop-color="#764ba2"/>
        `;
        defs.appendChild(gradient);
        svg.appendChild(defs);
        svg.appendChild(fillPath);

        const fadeStyle = document.createElement('style');
        fadeStyle.textContent = `
            @keyframes fadeIn {
                0%, 50% { opacity: 0; }
                100% { opacity: 0.6; }
            }
        `;
        document.head.appendChild(fadeStyle);
    }

    // 2. 形状变形动画 Logo
    createMorphLogo() {
        const svg = document.getElementById('morphLogo');
        
        // 创建可变形的形状
        const morphPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        morphPath.setAttribute('fill', '#764ba2');
        morphPath.setAttribute('stroke', '#667eea');
        morphPath.setAttribute('stroke-width', '2');
        
        svg.appendChild(morphPath);

        // 定义多个形状状态
        const shapes = [
            'M 100 30 L 170 100 L 100 170 L 30 100 Z', // 菱形
            'M 100 30 L 170 80 L 170 150 L 100 170 L 30 150 L 30 80 Z', // 六边形
            'M 50 100 A 50 50 0 1 1 150 100 A 50 50 0 1 1 50 100', // 圆形
            'M 50 50 L 150 50 L 150 150 L 50 150 Z', // 正方形
        ];

        let currentShape = 0;
        
        const morphAnimation = () => {
            if (this.isPaused) return;
            
            const nextShape = (currentShape + 1) % shapes.length;
            
            // 使用 SMIL 动画
            const animate = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
            animate.setAttribute('attributeName', 'd');
            animate.setAttribute('from', shapes[currentShape]);
            animate.setAttribute('to', shapes[nextShape]);
            animate.setAttribute('dur', `${2 / this.animationSpeed}s`);
            animate.setAttribute('fill', 'freeze');
            
            morphPath.appendChild(animate);
            animate.beginElement();
            
            setTimeout(() => {
                morphPath.setAttribute('d', shapes[nextShape]);
                morphPath.removeChild(animate);
                currentShape = nextShape;
                morphAnimation();
            }, (2000 / this.animationSpeed));
        };

        morphPath.setAttribute('d', shapes[0]);
        setTimeout(morphAnimation, 1000);
    }

    // 3. 滤镜效果动画 Logo
    createFilterLogo() {
        const svg = document.getElementById('filterLogo');
        
        // 创建多个图层
        const layers = [
            { path: 'M 100 40 L 150 100 L 100 160 L 50 100 Z', color: '#667eea', filter: 'url(#glow)' },
            { path: 'M 100 60 L 130 100 L 100 140 L 70 100 Z', color: '#764ba2', filter: 'url(#shadow)' },
            { path: 'M 90 90 L 110 90 L 110 110 L 90 110 Z', color: '#ffffff', filter: 'url(#glow)' }
        ];

        layers.forEach((layer, index) => {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', layer.path);
            path.setAttribute('fill', layer.color);
            path.setAttribute('filter', layer.filter);
            path.style.transformOrigin = '100px 100px';
            path.style.animation = `rotate360 ${4 + index}s linear infinite`;
            svg.appendChild(path);
        });

        // 添加旋转动画
        const style = document.createElement('style');
        style.textContent = `
            @keyframes rotate360 {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);

        // 添加脉动效果
        const pulseCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        pulseCircle.setAttribute('cx', '100');
        pulseCircle.setAttribute('cy', '100');
        pulseCircle.setAttribute('r', '5');
        pulseCircle.setAttribute('fill', '#ffffff');
        pulseCircle.style.animation = 'pulse 2s ease-in-out infinite';
        svg.appendChild(pulseCircle);

        const pulseStyle = document.createElement('style');
        pulseStyle.textContent = `
            @keyframes pulse {
                0%, 100% { r: 5; opacity: 1; }
                50% { r: 15; opacity: 0; }
            }
        `;
        document.head.appendChild(pulseStyle);
    }

    // 4. 交互式 Logo
    createInteractiveLogo() {
        const svg = document.getElementById('interactiveLogo');
        
        // 创建多个可交互的元素
        const elements = [];
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const x = 100 + Math.cos(angle) * 60;
            const y = 100 + Math.sin(angle) * 60;
            
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.setAttribute('r', '15');
            circle.setAttribute('fill', `hsl(${i * 45}, 70%, 60%)`);
            circle.style.cursor = 'pointer';
            circle.style.transition = 'all 0.3s';
            
            // 添加交互事件
            circle.addEventListener('mouseenter', (e) => {
                e.target.setAttribute('r', '20');
                e.target.style.filter = 'drop-shadow(0 0 10px currentColor)';
            });
            
            circle.addEventListener('mouseleave', (e) => {
                e.target.setAttribute('r', '15');
                e.target.style.filter = 'none';
            });
            
            circle.addEventListener('click', (e) => {
                // 创建涟漪效果
                const ripple = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                ripple.setAttribute('cx', x);
                ripple.setAttribute('cy', y);
                ripple.setAttribute('r', '15');
                ripple.setAttribute('fill', 'none');
                ripple.setAttribute('stroke', e.target.getAttribute('fill'));
                ripple.setAttribute('stroke-width', '2');
                
                const animate = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
                animate.setAttribute('attributeName', 'r');
                animate.setAttribute('from', '15');
                animate.setAttribute('to', '80');
                animate.setAttribute('dur', '0.8s');
                
                const animateOpacity = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
                animateOpacity.setAttribute('attributeName', 'opacity');
                animateOpacity.setAttribute('from', '1');
                animateOpacity.setAttribute('to', '0');
                animateOpacity.setAttribute('dur', '0.8s');
                
                ripple.appendChild(animate);
                ripple.appendChild(animateOpacity);
                svg.appendChild(ripple);
                
                setTimeout(() => svg.removeChild(ripple), 800);
            });
            
            svg.appendChild(circle);
            elements.push(circle);
        }

        // 中心标志
        const centerLogo = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        centerLogo.setAttribute('x', '100');
        centerLogo.setAttribute('y', '110');
        centerLogo.setAttribute('text-anchor', 'middle');
        centerLogo.setAttribute('font-size', '40');
        centerLogo.setAttribute('font-weight', 'bold');
        centerLogo.setAttribute('fill', '#667eea');
        centerLogo.textContent = 'SVG';
        centerLogo.style.pointerEvents = 'none';
        svg.appendChild(centerLogo);
    }

    // 设置控制面板
    setupControls() {
        const speedControl = document.getElementById('speedControl');
        const speedValue = document.getElementById('speedValue');
        const hueControl = document.getElementById('hueControl');
        const hueValue = document.getElementById('hueValue');

        speedControl.addEventListener('input', (e) => {
            this.animationSpeed = parseFloat(e.target.value);
            speedValue.textContent = this.animationSpeed.toFixed(1) + 'x';
            this.updateAnimationSpeed();
        });

        hueControl.addEventListener('input', (e) => {
            this.hueRotation = parseInt(e.target.value);
            hueValue.textContent = this.hueRotation + '°';
            this.applyHueRotation();
        });
    }

    updateAnimationSpeed() {
        document.querySelectorAll('svg').forEach(svg => {
            svg.style.animationDuration = `${3 / this.animationSpeed}s`;
        });
    }

    applyHueRotation() {
        document.querySelectorAll('svg').forEach(svg => {
            svg.style.filter = `hue-rotate(${this.hueRotation}deg)`;
        });
    }

    startAnimations() {
        // 动画已在创建时启动
        this.updateStats();
        setInterval(() => this.updateStats(), 1000);
    }

    updateStats() {
        // 计算路径总长度
        let totalLength = 0;
        document.querySelectorAll('path').forEach(path => {
            if (path.getTotalLength) {
                totalLength += path.getTotalLength();
            }
        });
        document.getElementById('pathLength').textContent = Math.round(totalLength);

        // 计算 SVG 元素总数
        const elementsCount = document.querySelectorAll('svg *').length;
        document.getElementById('elementsCount').textContent = elementsCount;

        // 计算活动动画数
        const animationsCount = document.querySelectorAll('animate, animateTransform').length;
        document.getElementById('animationsCount').textContent = animationsCount;
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        setInterval(() => {
            perfPanel.setStat('路径', document.querySelectorAll('path').length);
            perfPanel.setStat('动画', document.querySelectorAll('animate, animateTransform').length);
        }, 1000);
    }
}

// 全局函数
function resetAll() {
    location.reload();
}

let animator;
function pauseAll() {
    if (!animator) return;
    
    animator.isPaused = !animator.isPaused;
    
    document.querySelectorAll('svg').forEach(svg => {
        if (animator.isPaused) {
            svg.style.animationPlayState = 'paused';
        } else {
            svg.style.animationPlayState = 'running';
        }
    });
}

function exportSVG() {
    const svg = document.getElementById('strokeLogo');
    const svgData = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'animated-logo.svg';
    a.click();
    
    URL.revokeObjectURL(url);
}

// 初始化
window.addEventListener('DOMContentLoaded', () => {
    animator = new SVGLogoAnimator();
});
