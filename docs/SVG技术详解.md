# SVG 技术详解

## 什么是 SVG？

SVG（Scalable Vector Graphics，可缩放矢量图形）是一种基于 **XML** 的矢量图形格式，采用**保留模式（Retained Mode）**渲染。与 Canvas 的位图不同，SVG 描述的是图形的**几何形状**而非像素。

## SVG 核心特性

### 1. 矢量图形（无损缩放）

```xml
<!-- SVG 文件本质是 XML 文本 -->
<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
    <circle cx="100" cy="100" r="50" fill="red" />
</svg>
```

- ✅ 无限放大不失真
- ✅ 文件体积小（文本描述）
- ✅ 适合图标、LOGO、图表

### 2. DOM 元素（可直接操作）

```javascript
// SVG 元素就是 DOM 节点
const circle = document.querySelector('circle');
circle.setAttribute('fill', 'blue');
circle.style.opacity = '0.5';

// 可以添加事件监听
circle.addEventListener('click', () => {
    alert('Circle clicked!');
});
```

### 3. CSS 样式控制

```css
circle {
    fill: red;
    stroke: black;
    stroke-width: 2;
    transition: fill 0.3s;
}

circle:hover {
    fill: orange;
    cursor: pointer;
}
```

## SVG 基础用法

### 1. 三种使用方式

```html
<!-- 方式 1：内联 SVG -->
<svg width="100" height="100">
    <rect x="10" y="10" width="80" height="80" fill="blue" />
</svg>

<!-- 方式 2：<img> 标签 -->
<img src="icon.svg" alt="Icon" />

<!-- 方式 3：CSS 背景 -->
<div style="background-image: url(icon.svg);"></div>
```

### 2. 基本形状

```xml
<svg width="500" height="400">
    <!-- 矩形 -->
    <rect x="10" y="10" width="100" height="50" 
          fill="#4CAF50" stroke="#333" stroke-width="2" />
    
    <!-- 圆形 -->
    <circle cx="200" cy="35" r="25" fill="#2196F3" />
    
    <!-- 椭圆 -->
    <ellipse cx="300" cy="35" rx="40" ry="25" fill="#FF9800" />
    
    <!-- 线条 -->
    <line x1="10" y1="100" x2="200" y2="100" 
          stroke="black" stroke-width="2" />
    
    <!-- 折线 -->
    <polyline points="10,150 50,120 100,140 150,110" 
              fill="none" stroke="red" stroke-width="2" />
    
    <!-- 多边形 -->
    <polygon points="250,150 280,120 310,150 310,180 250,180" 
             fill="#9C27B0" />
    
    <!-- 路径（最灵活） -->
    <path d="M 10 200 L 100 200 L 100 250 Z" 
          fill="yellow" stroke="black" />
</svg>
```

### 3. 高级路径（Path）

```xml
<svg width="300" height="300">
    <!-- M = MoveTo, L = LineTo, C = CurveTo, Z = ClosePath -->
    <path d="M 50 50 L 150 50 L 100 150 Z" fill="red" />
    
    <!-- 贝塞尔曲线 -->
    <path d="M 10 80 Q 95 10 180 80" 
          fill="none" stroke="blue" stroke-width="2" />
    
    <!-- 弧线（绘制圆弧） -->
    <path d="M 10 150 A 50 50 0 0 1 110 150" 
          fill="none" stroke="green" stroke-width="2" />
</svg>
```

### 4. 分组和变换

```xml
<svg width="300" height="300">
    <!-- 分组 -->
    <g id="house" transform="translate(50, 50)">
        <rect width="100" height="80" fill="brown" />
        <polygon points="0,0 50,-40 100,0" fill="red" />
        <rect x="70" y="50" width="20" height="30" fill="blue" />
    </g>
    
    <!-- 重用元素 -->
    <use href="#house" x="150" y="0" transform="scale(0.5)" />
</svg>
```

### 5. 文本

```xml
<svg width="400" height="200">
    <!-- 基础文本 -->
    <text x="20" y="50" font-size="24" fill="black">
        Hello SVG
    </text>
    
    <!-- 沿路径排列文本 -->
    <defs>
        <path id="curve" d="M 50 100 Q 150 50 250 100" />
    </defs>
    <text font-size="16">
        <textPath href="#curve">
            Text along a curve!
        </textPath>
    </text>
</svg>
```

## SVG 动画

### 1. SMIL 动画（SVG 原生）

```xml
<svg width="300" height="200">
    <circle cx="50" cy="100" r="20" fill="red">
        <!-- 位置动画 -->
        <animate attributeName="cx" 
                 from="50" to="250" 
                 dur="2s" 
                 repeatCount="indefinite" />
        
        <!-- 颜色动画 -->
        <animate attributeName="fill" 
                 values="red;blue;green;red" 
                 dur="3s" 
                 repeatCount="indefinite" />
    </circle>
</svg>
```

### 2. CSS 动画

```css
@keyframes move {
    from { transform: translateX(0); }
    to { transform: translateX(200px); }
}

circle {
    animation: move 2s infinite alternate;
}
```

### 3. JavaScript 动画

```javascript
const circle = document.querySelector('circle');
let x = 50;
let direction = 1;

function animate() {
    x += direction * 2;
    if (x > 250 || x < 50) direction *= -1;
    
    circle.setAttribute('cx', x);
    requestAnimationFrame(animate);
}
animate();
```

## SVG 高级特性

### 1. 渐变和图案

```xml
<svg width="300" height="200">
    <defs>
        <!-- 线性渐变 -->
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style="stop-color:rgb(255,255,0);stop-opacity:1" />
            <stop offset="100%" style="stop-color:rgb(255,0,0);stop-opacity:1" />
        </linearGradient>
        
        <!-- 径向渐变 -->
        <radialGradient id="grad2">
            <stop offset="0%" style="stop-color:white" />
            <stop offset="100%" style="stop-color:blue" />
        </radialGradient>
        
        <!-- 图案填充 -->
        <pattern id="pattern1" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="5" fill="red" />
        </pattern>
    </defs>
    
    <rect x="10" y="10" width="100" height="80" fill="url(#grad1)" />
    <circle cx="200" cy="50" r="40" fill="url(#grad2)" />
    <rect x="10" y="120" width="280" height="60" fill="url(#pattern1)" />
</svg>
```

### 2. 滤镜效果

```xml
<svg width="300" height="300">
    <defs>
        <!-- 模糊滤镜 -->
        <filter id="blur">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
        </filter>
        
        <!-- 阴影滤镜 -->
        <filter id="shadow">
            <feDropShadow dx="5" dy="5" stdDeviation="3" flood-color="black" />
        </filter>
        
        <!-- 发光效果 -->
        <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
        </filter>
    </defs>
    
    <circle cx="70" cy="70" r="40" fill="blue" filter="url(#blur)" />
    <rect x="150" y="30" width="80" height="80" fill="green" filter="url(#shadow)" />
    <text x="50" y="200" font-size="40" fill="yellow" filter="url(#glow)">GLOW</text>
</svg>
```

### 3. 裁剪和蒙版

```xml
<svg width="300" height="200">
    <defs>
        <!-- 裁剪路径 -->
        <clipPath id="clip1">
            <circle cx="100" cy="100" r="50" />
        </clipPath>
        
        <!-- 蒙版 -->
        <mask id="mask1">
            <rect width="200" height="200" fill="white" />
            <circle cx="100" cy="100" r="40" fill="black" />
        </mask>
    </defs>
    
    <!-- 使用裁剪（只显示圆形区域） -->
    <image href="photo.jpg" width="200" height="200" clip-path="url(#clip1)" />
    
    <!-- 使用蒙版（中间有洞） -->
    <rect x="210" y="0" width="200" height="200" fill="red" mask="url(#mask1)" />
</svg>
```

## SVG vs Canvas 对比

| 特性 | SVG | Canvas |
|------|-----|--------|
| **渲染模式** | 保留模式（DOM 树） | 立即模式（位图） |
| **图形类型** | 矢量（无损缩放） | 位图（像素） |
| **性能** | 元素少时快（<1000） | 元素多时快（>10000） |
| **交互** | 自动（DOM 事件） | 手动（坐标计算） |
| **修改** | 直接修改属性 | 重新绘制 |
| **文件大小** | 复杂时大 | 固定（分辨率决定） |
| **SEO** | 可索引 | 不可索引 |
| **动画** | CSS/SMIL | JavaScript |
| **适用场景** | 图标、LOGO、图表 | 游戏、照片编辑 |

## SVG 实际应用场景

### 1. 图标库（Font Awesome）

```html
<!-- 可复用的 SVG 图标 -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
</svg>

<style>
    svg {
        width: 24px;
        height: 24px;
        fill: currentColor; /* 继承文字颜色 */
    }
</style>
```

### 2. 数据可视化（D3.js）

```javascript
// 使用 D3.js 绘制柱状图
const data = [30, 86, 168, 281, 303, 365];

const svg = d3.select('svg')
    .attr('width', 500)
    .attr('height', 300);

svg.selectAll('rect')
    .data(data)
    .enter()
    .append('rect')
    .attr('x', (d, i) => i * 70)
    .attr('y', d => 300 - d)
    .attr('width', 60)
    .attr('height', d => d)
    .attr('fill', 'steelblue');
```

### 3. 地图（Mapbox、Google Maps）

```xml
<!-- SVG 绘制地图路径 -->
<svg viewBox="0 0 1000 600">
    <path d="M 100 200 L 300 150 L 400 300 Z" 
          class="country" 
          data-name="China" 
          fill="#ccc" 
          stroke="white" />
</svg>

<script>
document.querySelectorAll('.country').forEach(el => {
    el.addEventListener('mouseover', e => {
        e.target.style.fill = '#f00';
        showTooltip(e.target.dataset.name);
    });
});
</script>
```

### 4. Logo 和插图

```xml
<!-- GitHub Logo -->
<svg height="32" viewBox="0 0 16 16" width="32">
    <path fill-rule="evenodd" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
</svg>
```

### 5. 交互式图表

```javascript
// 可点击的饼图
function createPieChart(data) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', 300);
    svg.setAttribute('height', 300);
    
    let startAngle = 0;
    const total = data.reduce((sum, d) => sum + d.value, 0);
    
    data.forEach(item => {
        const angle = (item.value / total) * 2 * Math.PI;
        const endAngle = startAngle + angle;
        
        const x1 = 150 + 100 * Math.cos(startAngle);
        const y1 = 150 + 100 * Math.sin(startAngle);
        const x2 = 150 + 100 * Math.cos(endAngle);
        const y2 = 150 + 100 * Math.sin(endAngle);
        
        const largeArc = angle > Math.PI ? 1 : 0;
        
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M 150 150 L ${x1} ${y1} A 100 100 0 ${largeArc} 1 ${x2} ${y2} Z`);
        path.setAttribute('fill', item.color);
        path.addEventListener('click', () => alert(item.label));
        
        svg.appendChild(path);
        startAngle = endAngle;
    });
    
    document.body.appendChild(svg);
}
```

## SVG 性能优化

### 1. 减少 DOM 节点

```javascript
// 不好：创建 10000 个独立元素
for (let i = 0; i < 10000; i++) {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    // ...
}

// 好：使用路径合并
let pathData = '';
for (let i = 0; i < 10000; i++) {
    pathData += `M ${x} ${y} m -5,0 a 5,5 0 1,0 10,0 a 5,5 0 1,0 -10,0 `;
}
const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
path.setAttribute('d', pathData);
```

### 2. 使用 `<use>` 复用元素

```xml
<svg>
    <defs>
        <g id="star">
            <polygon points="50,0 61,35 98,35 68,57 79,91 50,70 21,91 32,57 2,35 39,35" />
        </g>
    </defs>
    
    <!-- 复用 100 次，只定义一次 -->
    <use href="#star" x="0" y="0" />
    <use href="#star" x="100" y="0" />
    <use href="#star" x="200" y="0" />
    <!-- ... -->
</svg>
```

### 3. 避免过度使用滤镜

```xml
<!-- 滤镜很消耗性能，适度使用 -->
<circle r="50" filter="url(#complexFilter)" /> <!-- 慢 -->
<circle r="50" fill="url(#gradient)" /> <!-- 快 -->
```

## SVG 的局限性

1. **复杂场景性能差**：元素超过 10,000 时明显变慢
2. **不适合照片处理**：位图编辑用 Canvas 更好
3. **浏览器渲染差异**：不同浏览器可能有细微差别
4. **动画性能**：复杂动画不如 Canvas
5. **学习曲线**：路径语法、滤镜配置较复杂

## 浏览器支持

| 特性 | Chrome | Firefox | Safari | Edge |
|------|--------|---------|--------|------|
| **基础 SVG** | ✅ 全部 | ✅ 全部 | ✅ 全部 | ✅ 全部 |
| **SMIL 动画** | ✅ | ✅ | ✅ | ✅ |
| **滤镜** | ✅ | ✅ | ✅ | ✅ |
| **CSS 动画** | ✅ | ✅ | ✅ | ✅ |
| **支持率** | 98% | 98% | 98% | 98% |

## 总结

SVG 是 Web 矢量图形的标准技术，具有以下特点：

- ✅ **无损缩放**：完美适配各种屏幕尺寸
- ✅ **DOM 集成**：可用 CSS/JavaScript 直接操作
- ✅ **文本友好**：可索引、可复制
- ✅ **小文件体积**：简单图形文件很小
- ✅ **交互简单**：自动事件处理

- ⚠️ **性能限制**：大量元素时变慢
- ⚠️ **不适合位图**：照片编辑用 Canvas
- ⚠️ **复杂度**：高级特性学习成本高

**选择建议**：
- 图标、LOGO、简单插图 → SVG
- 少量交互式图表（< 5000 元素） → SVG
- 需要无损缩放 → SVG
- 大量元素或像素操作 → Canvas
- 3D 或高性能游戏 → WebGL
