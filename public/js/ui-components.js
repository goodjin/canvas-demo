/**
 * 统一 UI 组件库 JavaScript
 * 提供可复用的 UI 组件类
 */

// ============================================
// 性能监控面板
// ============================================
class PerformancePanel {
    constructor(options = {}) {
        this.container = options.container || document.body;
        this.position = options.position || 'top-right';
        this.collapsed = false;
        this.fps = 60;
        this.frameTime = 0;
        this.memory = 0;
        this.customStats = {};
        
        this.lastTime = performance.now();
        this.frames = 0;
        this.fpsHistory = [];
        
        this.init();
    }

    init() {
        // 创建面板 HTML
        this.panel = document.createElement('div');
        this.panel.className = 'performance-panel';
        this.panel.innerHTML = `
            <div class="performance-panel-header">
                <span class="performance-panel-title">Performance</span>
                <button class="performance-panel-toggle">−</button>
            </div>
            <div class="performance-panel-content">
                <div class="performance-stat">
                    <span class="performance-stat-label">FPS:</span>
                    <span class="performance-stat-value" id="perf-fps">60</span>
                </div>
                <div class="performance-stat">
                    <span class="performance-stat-label">Frame:</span>
                    <span class="performance-stat-value" id="perf-frame">0 ms</span>
                </div>
                <div class="performance-stat" id="perf-memory-stat" style="display: none;">
                    <span class="performance-stat-label">Memory:</span>
                    <span class="performance-stat-value" id="perf-memory">0 MB</span>
                </div>
                <div id="perf-custom-stats"></div>
                <div class="performance-chart">
                    <canvas id="perf-chart" width="200" height="40"></canvas>
                </div>
            </div>
        `;
        
        this.container.appendChild(this.panel);
        
        // 获取元素引用
        this.fpsElement = this.panel.querySelector('#perf-fps');
        this.frameElement = this.panel.querySelector('#perf-frame');
        this.memoryElement = this.panel.querySelector('#perf-memory');
        this.memoryStat = this.panel.querySelector('#perf-memory-stat');
        this.customStatsContainer = this.panel.querySelector('#perf-custom-stats');
        this.chart = this.panel.querySelector('#perf-chart');
        this.chartCtx = this.chart.getContext('2d');
        
        // 切换按钮事件
        this.panel.querySelector('.performance-panel-toggle').addEventListener('click', () => {
            this.toggle();
        });
        
        // 检测内存 API
        if (performance.memory) {
            this.memoryStat.style.display = 'flex';
        }
        
        // 开始更新
        this.startUpdate();
    }

    startUpdate() {
        const update = () => {
            this.update();
            requestAnimationFrame(update);
        };
        update();
    }

    update() {
        const currentTime = performance.now();
        this.frameTime = currentTime - this.lastTime;
        this.frames++;
        
        // 每秒更新一次 FPS
        if (currentTime >= this.lastTime + 1000) {
            this.fps = Math.round((this.frames * 1000) / (currentTime - this.lastTime));
            this.frames = 0;
            this.lastTime = currentTime;
            
            // 更新显示
            this.fpsElement.textContent = this.fps;
            this.fpsElement.className = 'performance-stat-value';
            if (this.fps < 30) {
                this.fpsElement.className += ' critical';
            } else if (this.fps < 50) {
                this.fpsElement.className += ' warning';
            }
            
            // 更新内存
            if (performance.memory) {
                this.memory = Math.round(performance.memory.usedJSHeapSize / 1048576);
                this.memoryElement.textContent = this.memory + ' MB';
            }
            
            // 更新 FPS 历史
            this.fpsHistory.push(this.fps);
            if (this.fpsHistory.length > 60) {
                this.fpsHistory.shift();
            }
            
            // 绘制图表
            this.drawChart();
        }
        
        // 更新帧时间
        this.frameElement.textContent = this.frameTime.toFixed(1) + ' ms';
    }

    drawChart() {
        const ctx = this.chartCtx;
        const width = this.chart.width;
        const height = this.chart.height;
        
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
        ctx.fillRect(0, 0, width, height);
        
        // 绘制 60 FPS 基准线
        ctx.strokeStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
        
        // 绘制 FPS 曲线
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        const step = width / 60;
        this.fpsHistory.forEach((fps, i) => {
            const x = i * step;
            const y = height - (fps / 60) * height;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();
    }

    setStat(name, value) {
        this.customStats[name] = value;
        this.updateCustomStats();
    }

    updateCustomStats() {
        this.customStatsContainer.innerHTML = '';
        for (const [name, value] of Object.entries(this.customStats)) {
            const stat = document.createElement('div');
            stat.className = 'performance-stat';
            stat.innerHTML = `
                <span class="performance-stat-label">${name}:</span>
                <span class="performance-stat-value">${value}</span>
            `;
            this.customStatsContainer.appendChild(stat);
        }
    }

    toggle() {
        this.collapsed = !this.collapsed;
        this.panel.classList.toggle('collapsed');
        this.panel.querySelector('.performance-panel-toggle').textContent = this.collapsed ? '+' : '−';
    }

    destroy() {
        this.panel.remove();
    }
}

// ============================================
// 控制面板
// ============================================
class ControlPanel {
    constructor(options = {}) {
        this.container = options.container || document.body;
        this.title = options.title || 'Controls';
        this.controls = options.controls || [];
        this.collapsed = false;
        
        this.init();
    }

    init() {
        this.panel = document.createElement('div');
        this.panel.className = 'control-panel';
        this.panel.innerHTML = `
            <div class="control-panel-header">
                <span class="control-panel-title">${this.title}</span>
                <button class="control-panel-toggle">−</button>
            </div>
            <div class="control-panel-content"></div>
        `;
        
        this.container.appendChild(this.panel);
        this.content = this.panel.querySelector('.control-panel-content');
        
        // 切换按钮
        this.panel.querySelector('.control-panel-toggle').addEventListener('click', () => {
            this.toggle();
        });
        
        // 添加控件
        this.controls.forEach(control => this.addControl(control));
    }

    addControl(config) {
        const group = document.createElement('div');
        group.className = 'ui-control-group';
        
        if (config.type === 'slider') {
            group.innerHTML = `
                <div class="ui-control-label">
                    <span>${config.label}</span>
                    <span class="ui-control-value" id="${config.id}-value">${config.value}</span>
                </div>
                <input type="range" class="ui-slider" 
                       id="${config.id}"
                       min="${config.min}" 
                       max="${config.max}" 
                       step="${config.step || 1}" 
                       value="${config.value}">
            `;
            
            const slider = group.querySelector('input');
            const valueDisplay = group.querySelector('.ui-control-value');
            
            slider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                valueDisplay.textContent = config.format ? config.format(value) : value;
                if (config.onChange) config.onChange(value);
            });
            
        } else if (config.type === 'button') {
            const button = document.createElement('button');
            button.className = `ui-button ${config.style || ''}`;
            button.textContent = config.label;
            button.addEventListener('click', config.onClick);
            group.appendChild(button);
            
        } else if (config.type === 'button-group') {
            const buttonGroup = document.createElement('div');
            buttonGroup.className = 'ui-button-group';
            
            config.buttons.forEach(btn => {
                const button = document.createElement('button');
                button.className = `ui-button ${btn.style || ''}`;
                button.textContent = btn.label;
                button.addEventListener('click', btn.onClick);
                buttonGroup.appendChild(button);
            });
            
            group.appendChild(buttonGroup);
        }
        
        this.content.appendChild(group);
    }

    toggle() {
        this.collapsed = !this.collapsed;
        this.panel.classList.toggle('collapsed');
        this.panel.querySelector('.control-panel-toggle').textContent = this.collapsed ? '+' : '−';
    }

    destroy() {
        this.panel.remove();
    }
}

// ============================================
// 统计卡片网格
// ============================================
class StatsGrid {
    constructor(container) {
        this.container = container;
        this.stats = {};
        
        this.grid = document.createElement('div');
        this.grid.className = 'stats-grid';
        this.container.appendChild(this.grid);
    }

    addStat(id, label, value = 0) {
        const card = document.createElement('div');
        card.className = 'stat-card';
        card.innerHTML = `
            <div class="stat-card-value" id="stat-${id}">${value}</div>
            <div class="stat-card-label">${label}</div>
        `;
        
        this.grid.appendChild(card);
        this.stats[id] = card.querySelector('.stat-card-value');
    }

    updateStat(id, value) {
        if (this.stats[id]) {
            this.stats[id].textContent = value;
        }
    }
}

// ============================================
// 帮助系统
// ============================================
class HelpSystem {
    constructor(options = {}) {
        this.shortcuts = options.shortcuts || [];
        this.tips = options.tips || [];
        
        this.init();
    }

    init() {
        // 创建帮助按钮
        this.button = document.createElement('button');
        this.button.className = 'help-button';
        this.button.innerHTML = '?';
        this.button.addEventListener('click', () => this.show());
        
        document.body.appendChild(this.button);
        
        // 创建帮助面板
        this.createHelpPanel();
    }

    createHelpPanel() {
        this.overlay = document.createElement('div');
        this.overlay.className = 'ui-overlay';
        this.overlay.addEventListener('click', () => this.hide());
        
        this.panel = document.createElement('div');
        this.panel.className = 'code-viewer';
        this.panel.innerHTML = `
            <div class="code-viewer-header">
                <span class="code-viewer-title">帮助 & 快捷键</span>
                <button class="code-viewer-close">×</button>
            </div>
            <div class="code-viewer-content">
                <h3>快捷键</h3>
                <div id="help-shortcuts"></div>
                <h3 style="margin-top: 20px;">提示</h3>
                <div id="help-tips"></div>
            </div>
        `;
        
        document.body.appendChild(this.overlay);
        document.body.appendChild(this.panel);
        
        // 关闭按钮
        this.panel.querySelector('.code-viewer-close').addEventListener('click', () => this.hide());
        
        // 填充内容
        const shortcutsContainer = this.panel.querySelector('#help-shortcuts');
        this.shortcuts.forEach(shortcut => {
            const item = document.createElement('div');
            item.style.cssText = 'padding: 8px 0; border-bottom: 1px solid #eee;';
            item.innerHTML = `<strong>${shortcut.key}</strong> - ${shortcut.description}`;
            shortcutsContainer.appendChild(item);
        });
        
        const tipsContainer = this.panel.querySelector('#help-tips');
        this.tips.forEach(tip => {
            const item = document.createElement('div');
            item.style.cssText = 'padding: 8px 0; border-bottom: 1px solid #eee;';
            item.innerHTML = `• ${tip}`;
            tipsContainer.appendChild(item);
        });
    }

    show() {
        this.overlay.classList.add('show');
        this.panel.classList.add('show');
    }

    hide() {
        this.overlay.classList.remove('show');
        this.panel.classList.remove('show');
    }
}

// ============================================
// 代码查看器
// ============================================
class CodeViewer {
    constructor() {
        this.init();
    }

    init() {
        this.overlay = document.createElement('div');
        this.overlay.className = 'ui-overlay';
        this.overlay.addEventListener('click', () => this.hide());
        
        this.viewer = document.createElement('div');
        this.viewer.className = 'code-viewer';
        this.viewer.innerHTML = `
            <div class="code-viewer-header">
                <span class="code-viewer-title">源代码</span>
                <button class="code-viewer-close">×</button>
            </div>
            <div class="code-viewer-content">
                <pre><code id="code-content"></code></pre>
            </div>
            <div class="code-viewer-actions">
                <button class="ui-button" id="copy-code">复制代码</button>
                <button class="ui-button secondary" id="close-viewer">关闭</button>
            </div>
        `;
        
        document.body.appendChild(this.overlay);
        document.body.appendChild(this.viewer);
        
        // 事件绑定
        this.viewer.querySelector('.code-viewer-close').addEventListener('click', () => this.hide());
        this.viewer.querySelector('#close-viewer').addEventListener('click', () => this.hide());
        this.viewer.querySelector('#copy-code').addEventListener('click', () => this.copyCode());
        
        this.codeContent = this.viewer.querySelector('#code-content');
    }

    show(code, title = '源代码') {
        this.codeContent.textContent = code;
        this.viewer.querySelector('.code-viewer-title').textContent = title;
        this.overlay.classList.add('show');
        this.viewer.classList.add('show');
    }

    hide() {
        this.overlay.classList.remove('show');
        this.viewer.classList.remove('show');
    }

    copyCode() {
        const code = this.codeContent.textContent;
        navigator.clipboard.writeText(code).then(() => {
            const btn = this.viewer.querySelector('#copy-code');
            const originalText = btn.textContent;
            btn.textContent = '✓ 已复制';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        });
    }
}

// ============================================
// 移动端支持
// ============================================
class MobileSupport {
    static isMobile() {
        const ua = navigator.userAgent || '';
        const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        const isSmallScreen = window.innerWidth <= 900;
        return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || isTouch || isSmallScreen;
    }

    static prefersReducedMotion() {
        return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    static init(options = {}) {
        if (!document.body) return;
        const isMobile = MobileSupport.isMobile();
        const reduceMotion = MobileSupport.prefersReducedMotion();

        document.body.classList.toggle('is-mobile', isMobile);
        document.body.classList.toggle('reduce-motion', reduceMotion);

        const enableHint = options.enableHint !== false;
        const hasDemoContainer = document.querySelector('.demo-container');
        if (isMobile && enableHint && hasDemoContainer) {
            MobileSupport.showHint(options.message);
        }
    }

    static showHint(message) {
        if (document.querySelector('.mobile-hint')) return;
        const hint = document.createElement('div');
        hint.className = 'mobile-hint fade-in';
        hint.innerHTML = `
            <span>${message || '已启用移动端触控优化，部分效果会根据性能自动调整。'}</span>
            <button type="button" aria-label="关闭">×</button>
        `;

        const close = hint.querySelector('button');
        close.addEventListener('click', () => hint.remove());
        document.body.appendChild(hint);
    }
}

// ============================================
// 工具函数
// ============================================
const UIComponents = {
    PerformancePanel,
    ControlPanel,
    StatsGrid,
    HelpSystem,
    CodeViewer,
    MobileSupport,
    
    // 创建 Tooltip
    createTooltip(text) {
        const tooltip = document.createElement('div');
        tooltip.className = 'ui-tooltip';
        tooltip.textContent = text;
        document.body.appendChild(tooltip);
        
        return {
            show(x, y) {
                tooltip.style.left = x + 'px';
                tooltip.style.top = (y - 40) + 'px';
                tooltip.classList.add('show');
            },
            hide() {
                tooltip.classList.remove('show');
            },
            destroy() {
                tooltip.remove();
            }
        };
    }
};

if (typeof window !== 'undefined') {
    const initMobileSupport = () => UIComponents.MobileSupport.init();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMobileSupport, { once: true });
    } else {
        initMobileSupport();
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIComponents;
}
