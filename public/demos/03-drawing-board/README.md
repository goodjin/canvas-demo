# 绘图板应用

## 技术概述

一个功能完整的在线绘图板，实现了路径绘制、颜色选择、画笔控制和图层管理等专业绘图软件的核心功能。

## 技术原理

### 1. 路径绘制系统

#### 基础路径
```javascript
ctx.beginPath();
ctx.moveTo(startX, startY);
ctx.lineTo(endX, endY);
ctx.stroke();
```

#### 平滑曲线
使用二次/三次贝塞尔曲线：
```javascript
// 二次贝塞尔曲线
ctx.quadraticCurveTo(cpX, cpY, endX, endY);

// 三次贝塞尔曲线
ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, endX, endY);
```

### 2. 鼠标事件处理

#### 事件监听
```javascript
canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
```

#### 坐标转换
```javascript
function getMousePos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
    };
}
```

### 3. 画笔系统

#### 画笔属性
- **颜色**：RGB/HSL/HEX
- **粗细**：lineWidth
- **透明度**：globalAlpha
- **混合模式**：globalCompositeOperation
- **线帽样式**：lineCap (round/square/butt)
- **线段连接**：lineJoin (round/bevel/miter)

#### 压感模拟
```javascript
// 根据速度调整画笔粗细
const speed = calculateSpeed(lastPos, currentPos);
const width = baseWidth * (1 - speed / maxSpeed);
```

### 4. 绘图模式

#### 1. 自由画笔
连续绘制平滑曲线
```javascript
ctx.lineTo(x, y);
ctx.stroke();
```

#### 2. 直线工具
按住 Shift 可绘制水平/垂直线
```javascript
if (shiftPressed) {
    if (Math.abs(dx) > Math.abs(dy)) {
        y = startY; // 水平线
    } else {
        x = startX; // 垂直线
    }
}
```

#### 3. 几何图形
- **矩形**：`ctx.strokeRect(x, y, w, h)`
- **圆形**：`ctx.arc(x, y, r, 0, 2π)`
- **椭圆**：`ctx.ellipse(x, y, rx, ry, rotation, 0, 2π)`

#### 4. 橡皮擦
使用 `destination-out` 混合模式
```javascript
ctx.globalCompositeOperation = 'destination-out';
```

#### 5. 填充桶
洪水填充算法（Flood Fill）
```javascript
function floodFill(x, y, targetColor, fillColor) {
    const stack = [[x, y]];
    while (stack.length) {
        const [px, py] = stack.pop();
        if (getPixelColor(px, py) === targetColor) {
            setPixelColor(px, py, fillColor);
            stack.push([px+1, py], [px-1, py], [px, py+1], [px, py-1]);
        }
    }
}
```

## 高级功能

### 1. 图层系统
```javascript
const layers = [
    { canvas: offscreenCanvas1, visible: true, opacity: 1.0 },
    { canvas: offscreenCanvas2, visible: true, opacity: 0.8 }
];

function composeLayers() {
    layers.forEach(layer => {
        if (layer.visible) {
            ctx.globalAlpha = layer.opacity;
            ctx.drawImage(layer.canvas, 0, 0);
        }
    });
}
```

### 2. 历史记录（撤销/重做）

#### 快照方法
```javascript
const history = [];
function saveState() {
    history.push(ctx.getImageData(0, 0, width, height));
}
function undo() {
    if (history.length > 0) {
        ctx.putImageData(history.pop(), 0, 0);
    }
}
```

#### 命令模式
```javascript
class DrawCommand {
    execute() { /* 执行绘制 */ }
    undo() { /* 撤销绘制 */ }
}
```

### 3. 颜色选择器

#### HSL 色轮
```javascript
function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    // ... 转换逻辑
}
```

#### 取色器
```javascript
function pickColor(x, y) {
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    return `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`;
}
```

### 4. 笔刷系统

#### 自定义笔刷
```javascript
// 圆形笔刷
function drawCircleBrush(x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, size/2, 0, 2 * Math.PI);
    ctx.fill();
}

// 纹理笔刷
function drawTextureBrush(x, y, texture) {
    const pattern = ctx.createPattern(texture, 'repeat');
    ctx.fillStyle = pattern;
    ctx.fillRect(x - size/2, y - size/2, size, size);
}
```

#### 喷枪效果
```javascript
function drawSpray(x, y, density) {
    for (let i = 0; i < density; i++) {
        const angle = Math.random() * 2 * Math.PI;
        const radius = Math.random() * brushSize;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        ctx.fillRect(px, py, 1, 1);
    }
}
```

### 5. 变换工具

#### 选区移动
```javascript
// 保存选区
const selection = ctx.getImageData(x, y, w, h);

// 清除原位置
ctx.clearRect(x, y, w, h);

// 在新位置绘制
ctx.putImageData(selection, newX, newY);
```

#### 自由变换
```javascript
ctx.save();
ctx.translate(centerX, centerY);
ctx.rotate(angle);
ctx.scale(scaleX, scaleY);
ctx.drawImage(selection, -w/2, -h/2, w, h);
ctx.restore();
```

## 性能优化

### 1. 离屏渲染
```javascript
// 在离屏 Canvas 上绘制，最后一次性提交
const offscreen = document.createElement('canvas');
const offCtx = offscreen.getContext('2d');
// ... 绘制操作
ctx.drawImage(offscreen, 0, 0);
```

### 2. 路径简化
Douglas-Peucker 算法减少路径点数：
```javascript
function simplifyPath(points, tolerance) {
    // 保留关键点，去除冗余点
}
```

### 3. 脏矩形
只重绘变化的区域：
```javascript
function redraw(dirtyRect) {
    ctx.clearRect(dirtyRect.x, dirtyRect.y, dirtyRect.w, dirtyRect.h);
    // 只绘制相交的对象
}
```

## 实现的工具列表

### 绘图工具
- ✅ 画笔（自由绘制）
- ✅ 直线
- ✅ 矩形
- ✅ 圆形/椭圆
- ✅ 多边形
- ✅ 箭头
- ✅ 文字

### 编辑工具
- ✅ 橡皮擦
- ✅ 填充桶
- ✅ 取色器
- ✅ 选区工具
- ✅ 移动工具
- ✅ 变换工具

### 辅助功能
- ✅ 撤销/重做
- ✅ 清空画布
- ✅ 保存图片
- ✅ 网格显示
- ✅ 标尺
- ✅ 参考线

## 应用场景

- 🎨 在线绘画工具
- 📝 白板协作
- 🖼️ 图片标注
- 📊 图表绘制
- 🎓 教学演示
- 🎮 游戏关卡编辑器

## 技术栈

- **Canvas 2D API**
- **Path2D API**
- **鼠标/触摸事件**
- **文件 API（保存/加载）**
- **颜色数学**

## 扩展方向

1. **协作功能**：WebSocket 多人实时绘画
2. **矢量图形**：SVG 导出
3. **滤镜效果**：实时预览
4. **AI 辅助**：智能填色、线稿提取
5. **动画支持**：逐帧动画编辑器
