# Canvas 技术详解

## 什么是 Canvas？

Canvas 是 HTML5 提供的一个图形绘制 API，允许通过 JavaScript 在网页上动态绘制 2D 图形。它采用**立即模式（Immediate Mode）**渲染，与 HTML/CSS 的**保留模式（Retained Mode）**有本质区别。

## Canvas vs HTML/CSS

### 渲染模式对比

| 特性 | Canvas（立即模式） | HTML/CSS（保留模式） |
|------|-------------------|---------------------|
| **元素存储** | 不保留，绘制即忘记 | DOM 树持久保存 |
| **修改方式** | 重新绘制整个画布 | 直接修改 DOM 属性 |
| **内存占用** | 固定（画布大小） | 随元素数量增长 |
| **性能** | 元素多时极快 | 元素多时变慢 |
| **交互实现** | 手动计算坐标 | 浏览器自动处理 |
| **适用场景** | 大量图形、游戏、数据可视化 | 文档、表单、少量元素 |

### 性能对比示例

**绘制 10,000 个圆形：**

```javascript
// HTML/CSS 方式（慢）
for (let i = 0; i < 10000; i++) {
    const div = document.createElement('div');
    div.style.width = '10px';
    div.style.height = '10px';
    div.style.borderRadius = '50%';
    div.style.position = 'absolute';
    div.style.left = Math.random() * 800 + 'px';
    div.style.top = Math.random() * 600 + 'px';
    document.body.appendChild(div);
}
// 结果：页面卡顿，内存占用 50-100MB

// Canvas 方式（快）
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');
for (let i = 0; i < 10000; i++) {
    ctx.beginPath();
    ctx.arc(
        Math.random() * 800,
        Math.random() * 600,
        5, 0, Math.PI * 2
    );
    ctx.fill();
}
// 结果：瞬间完成，内存占用 < 10MB
```

## Canvas 基础用法

### 1. 创建 Canvas

```html
<canvas id="myCanvas" width="800" height="600"></canvas>
```

```javascript
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d'); // 获取 2D 上下文
```

### 2. 基本绘图 API

```javascript
// 绘制矩形
ctx.fillStyle = '#4CAF50';
ctx.fillRect(50, 50, 200, 100); // x, y, width, height

ctx.strokeStyle = '#F44336';
ctx.lineWidth = 3;
ctx.strokeRect(300, 50, 200, 100);

// 绘制路径
ctx.beginPath();
ctx.moveTo(100, 200);
ctx.lineTo(200, 300);
ctx.lineTo(50, 300);
ctx.closePath();
ctx.fill();

// 绘制圆形
ctx.beginPath();
ctx.arc(400, 250, 50, 0, Math.PI * 2);
ctx.stroke();

// 绘制文本
ctx.font = 'bold 30px Arial';
ctx.fillStyle = '#333';
ctx.fillText('Hello Canvas', 50, 400);

// 绘制图片
const img = new Image();
img.onload = () => {
    ctx.drawImage(img, 0, 0, 200, 150);
};
img.src = 'image.jpg';
```

### 3. 高级特性

```javascript
// 渐变
const gradient = ctx.createLinearGradient(0, 0, 200, 0);
gradient.addColorStop(0, 'red');
gradient.addColorStop(0.5, 'yellow');
gradient.addColorStop(1, 'blue');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 200, 100);

// 阴影
ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
ctx.shadowBlur = 10;
ctx.shadowOffsetX = 5;
ctx.shadowOffsetY = 5;
ctx.fillRect(50, 150, 100, 100);

// 变换
ctx.save(); // 保存状态
ctx.translate(400, 300); // 平移
ctx.rotate(Math.PI / 4); // 旋转 45 度
ctx.scale(1.5, 1.5); // 缩放
ctx.fillRect(-25, -25, 50, 50);
ctx.restore(); // 恢复状态

// 裁剪
ctx.beginPath();
ctx.arc(300, 300, 50, 0, Math.PI * 2);
ctx.clip(); // 设置裁剪区域
ctx.drawImage(img, 250, 250, 100, 100); // 只显示圆形区域
```

## Canvas 照片级渲染能力

Canvas 理论上**可以绘制任何像素组合**，包括照片级真实效果。

### 真实应用案例

1. **Photopea**（在线 Photoshop）
   - 完全基于 Canvas 实现
   - 支持图层、滤镜、蒙版、调色
   - 网址：https://www.photopea.com

2. **Figma**（设计工具）
   - 使用 Canvas + WebGL 渲染
   - 支持百万级矢量节点
   - 实时协作编辑

3. **BMW 汽车展示**
   - 3D 几何模型（从 CAD 导出）
   - 真实照片纹理（车漆、内饰扫描）
   - 物理渲染算法（PBR）
   - HDRI 环境光照（全景照片提供反射）

### PBR 渲染示例（简化版）

```javascript
// 物理渲染需要考虑的因素
class Material {
    constructor() {
        this.baseColor = [1, 0, 0];      // 基础颜色
        this.metallic = 0.8;              // 金属度
        this.roughness = 0.2;             // 粗糙度
        this.albedoTexture = null;        // 反照率纹理（真实照片）
        this.normalMap = null;            // 法线贴图（细节）
        this.environmentMap = null;       // 环境贴图（HDRI 照片）
    }
    
    // 计算光照（Physically Based Rendering）
    calculateLighting(viewDir, lightDir, normal) {
        // 菲涅尔反射
        const fresnel = this.fresnelSchlick(viewDir, normal);
        
        // 漫反射（Lambert）
        const diffuse = Math.max(0, dot(normal, lightDir));
        
        // 镜面反射（Cook-Torrance）
        const specular = this.cookTorrance(viewDir, lightDir, normal);
        
        return diffuse * (1 - this.metallic) + specular * fresnel;
    }
}
```

## Canvas 性能优化

### 1. 离屏 Canvas

```javascript
// 创建离屏画布缓存复杂图形
const offscreenCanvas = document.createElement('canvas');
const offscreenCtx = offscreenCanvas.getContext('2d');

// 预绘制复杂图形
offscreenCtx.fillStyle = 'red';
offscreenCtx.fillRect(0, 0, 100, 100);
// ... 复杂的绘制操作

// 主画布直接使用缓存
function render() {
    ctx.drawImage(offscreenCanvas, x, y);
}
```

### 2. 局部重绘

```javascript
// 只重绘变化的区域
function redrawRegion(x, y, width, height) {
    ctx.clearRect(x, y, width, height);
    // 只绘制该区域的内容
    drawObjectsInRegion(x, y, width, height);
}
```

### 3. 批量绘制

```javascript
// 一次性绘制多个相同形状
ctx.beginPath();
for (let i = 0; i < particles.length; i++) {
    ctx.arc(particles[i].x, particles[i].y, 2, 0, Math.PI * 2);
}
ctx.fill(); // 只调用一次 fill
```

### 4. 使用 requestAnimationFrame

```javascript
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 更新和绘制
    updateObjects();
    drawObjects();
    
    requestAnimationFrame(animate); // 自动匹配屏幕刷新率
}
animate();
```

## Canvas 实际应用场景

### 1. 电子表格（Univer、Google Sheets）

```javascript
// 绘制单元格网格
function drawSpreadsheet(data) {
    const cellWidth = 100;
    const cellHeight = 30;
    
    for (let row = 0; row < data.length; row++) {
        for (let col = 0; col < data[row].length; col++) {
            const x = col * cellWidth;
            const y = row * cellHeight;
            
            // 绘制边框
            ctx.strokeRect(x, y, cellWidth, cellHeight);
            
            // 绘制文本
            ctx.fillText(data[row][col], x + 5, y + 20);
        }
    }
}
```

### 2. 数据可视化

```javascript
// 绘制柱状图
function drawBarChart(data) {
    const barWidth = 50;
    const maxHeight = 300;
    const maxValue = Math.max(...data.map(d => d.value));
    
    data.forEach((item, i) => {
        const x = i * (barWidth + 20) + 50;
        const height = (item.value / maxValue) * maxHeight;
        const y = 400 - height;
        
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(x, y, barWidth, height);
        
        ctx.fillStyle = '#333';
        ctx.fillText(item.label, x, 420);
    });
}
```

### 3. 图片处理

```javascript
// 应用灰度滤镜
function applyGrayscale() {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
        data[i] = data[i+1] = data[i+2] = gray;
    }
    
    ctx.putImageData(imageData, 0, 0);
}
```

### 4. 游戏开发

```javascript
// 简单的碰撞检测游戏
class Game {
    constructor() {
        this.player = { x: 100, y: 100, width: 50, height: 50 };
        this.enemies = [];
    }
    
    update() {
        // 更新敌人位置
        this.enemies.forEach(enemy => {
            enemy.x += enemy.vx;
            enemy.y += enemy.vy;
        });
        
        // 碰撞检测
        this.checkCollisions();
    }
    
    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 绘制玩家
        ctx.fillStyle = 'blue';
        ctx.fillRect(this.player.x, this.player.y, 
                     this.player.width, this.player.height);
        
        // 绘制敌人
        ctx.fillStyle = 'red';
        this.enemies.forEach(enemy => {
            ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        });
    }
}
```

## Canvas 的局限性

1. **无障碍访问困难**：屏幕阅读器无法读取 Canvas 内容
2. **SEO 不友好**：搜索引擎无法索引 Canvas 图形
3. **交互需要手动实现**：需要自己计算鼠标点击位置
4. **文本渲染质量**：复杂排版不如 HTML/CSS
5. **响应式设计**：需要手动处理高 DPI 屏幕

### 高 DPI 屏幕适配

```javascript
function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    // 设置实际像素尺寸
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    // 缩放上下文
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    
    // CSS 尺寸保持不变
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    
    return ctx;
}
```

## 总结

Canvas 是 Web 图形渲染的核心技术，具有以下特点：

- ✅ **高性能**：适合大量元素渲染
- ✅ **灵活性**：可绘制任意图形
- ✅ **照片级渲染**：结合算法可实现真实效果
- ✅ **广泛应用**：电子表格、游戏、数据可视化、图片编辑

- ⚠️ **手动管理**：需要自己处理交互和对象管理
- ⚠️ **无障碍性**：需要额外工作支持屏幕阅读器
- ⚠️ **不适合文档**：HTML/CSS 更适合文本密集型内容

**选择建议**：
- 元素 < 1000 且需要复杂交互 → HTML/CSS
- 元素 > 1000 或需要高性能动画 → Canvas
- 需要 3D 或高级特效 → WebGL（Canvas 的 3D 上下文）
