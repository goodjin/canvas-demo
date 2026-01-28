# 动态时钟

## 技术概述

使用 Canvas 2D API 实现的实时模拟时钟，展示了图形绘制、坐标变换和动画技术。

## 技术原理

### 1. 时钟结构

#### 基本元素
- **表盘**：圆形背景
- **刻度**：12 个小时刻度 + 60 个分钟刻度
- **指针**：时针、分针、秒针
- **中心点**：装饰性圆点

### 2. 角度计算

#### 秒针
```javascript
const seconds = now.getSeconds();
const secondAngle = (seconds / 60) × 2π - π/2; // -90° 起始（12点方向）
```

#### 分针
```javascript
const minutes = now.getMinutes();
const minuteAngle = ((minutes + seconds/60) / 60) × 2π - π/2;
```

#### 时针
```javascript
const hours = now.getHours() % 12;
const hourAngle = ((hours + minutes/60) / 12) × 2π - π/2;
```

### 3. 坐标变换

#### 平移到中心
```javascript
ctx.save();
ctx.translate(centerX, centerY);
// 绘制操作
ctx.restore();
```

#### 旋转绘制
```javascript
ctx.rotate(angle);
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(length, 0);
ctx.stroke();
```

## 绘制流程

### 1. 清空画布
```javascript
ctx.clearRect(0, 0, canvas.width, canvas.height);
```

### 2. 绘制表盘
```javascript
// 外圈
ctx.beginPath();
ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
ctx.fillStyle = '#fff';
ctx.fill();
ctx.strokeStyle = '#333';
ctx.lineWidth = 4;
ctx.stroke();
```

### 3. 绘制刻度

#### 小时刻度
```javascript
for (let i = 0; i < 12; i++) {
    const angle = (i / 12) × 2π;
    const x1 = centerX + Math.cos(angle) × (radius - 20);
    const y1 = centerY + Math.sin(angle) × (radius - 20);
    const x2 = centerX + Math.cos(angle) × (radius - 5);
    const y2 = centerY + Math.sin(angle) × (radius - 5);
    
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = 3;
    ctx.stroke();
}
```

#### 分钟刻度
```javascript
for (let i = 0; i < 60; i++) {
    if (i % 5 !== 0) { // 跳过小时刻度位置
        const angle = (i / 60) × 2π;
        // 绘制细刻度
    }
}
```

### 4. 绘制数字
```javascript
for (let i = 1; i <= 12; i++) {
    const angle = (i / 12) × 2π - π/2;
    const x = centerX + Math.cos(angle) × (radius - 40);
    const y = centerY + Math.sin(angle) × (radius - 40);
    
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(i.toString(), x, y);
}
```

### 5. 绘制指针

#### 时针
```javascript
ctx.save();
ctx.translate(centerX, centerY);
ctx.rotate(hourAngle);
ctx.beginPath();
ctx.moveTo(-10, 0);
ctx.lineTo(radius * 0.5, 0);
ctx.lineWidth = 6;
ctx.lineCap = 'round';
ctx.strokeStyle = '#333';
ctx.stroke();
ctx.restore();
```

#### 分针
```javascript
// 类似时针，但更长更细
length = radius * 0.7;
lineWidth = 4;
```

#### 秒针
```javascript
// 红色，细长
length = radius * 0.8;
lineWidth = 2;
strokeStyle = '#f00';
```

## 高级特性

### 1. 平滑运动
```javascript
// 使用毫秒级精度
const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
const secondAngle = (seconds / 60) × 2π;
```

### 2. 阴影效果
```javascript
ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
ctx.shadowBlur = 10;
ctx.shadowOffsetX = 5;
ctx.shadowOffsetY = 5;
```

### 3. 渐变填充
```javascript
const gradient = ctx.createRadialGradient(
    centerX, centerY, 0,
    centerX, centerY, radius
);
gradient.addColorStop(0, '#fff');
gradient.addColorStop(1, '#f0f0f0');
ctx.fillStyle = gradient;
```

### 4. 多时区显示
```javascript
// UTC 时间
const utcTime = new Date(now.getTime() + now.getTimezoneOffset() * 60000);

// 特定时区
const nyTime = new Date(utcTime.getTime() + (-5 * 3600000));
```

## 样式变体

### 1. 极简风格
- 无刻度数字
- 细线条
- 单色调

### 2. 复古风格
- 罗马数字
- 装饰性花纹
- 做旧效果

### 3. 数字时钟
- 7段数码管模拟
- LED 发光效果

### 4. 天文时钟
- 月相显示
- 星座指示
- 日出日落时间

## 动画优化

### 1. 帧率控制
```javascript
let lastUpdate = 0;
function animate(timestamp) {
    if (timestamp - lastUpdate > 1000) { // 每秒更新
        draw();
        lastUpdate = timestamp;
    }
    requestAnimationFrame(animate);
}
```

### 2. 脏区域优化
```javascript
// 只重绘秒针区域
const dirtyRect = calculateSecondHandBounds();
ctx.clearRect(dirtyRect.x, dirtyRect.y, dirtyRect.w, dirtyRect.h);
```

### 3. 离屏渲染
```javascript
// 表盘和刻度只绘制一次
const clockFace = document.createElement('canvas');
drawClockFace(clockFace.getContext('2d'));

// 每帧只更新指针
ctx.drawImage(clockFace, 0, 0);
drawHands();
```

## 交互功能

### 1. 手动调时
```javascript
canvas.addEventListener('mousedown', (e) => {
    const angle = Math.atan2(e.y - centerY, e.x - centerX);
    // 根据角度调整时间
});
```

### 2. 秒表模式
```javascript
let startTime = null;
let elapsed = 0;

function startStopwatch() {
    startTime = Date.now() - elapsed;
    animate();
}
```

### 3. 倒计时
```javascript
let targetTime = new Date();
targetTime.setMinutes(targetTime.getMinutes() + 10);

function drawCountdown() {
    const remaining = targetTime - Date.now();
    // 绘制剩余时间
}
```

## 应用场景

- ⏰ 网站时钟组件
- ⏱️ 秒表/计时器
- ⏳ 倒计时器
- 🌍 世界时钟
- 📊 数据可视化（时间轮）
- 🎮 游戏 UI 元素

## 技术栈

- **Canvas 2D API**
- **Date 对象**
- **三角函数（sin/cos）**
- **坐标变换（translate/rotate）**
- **requestAnimationFrame**

## 扩展方向

1. **3D 时钟**：使用 CSS 3D Transform 或 WebGL
2. **物理效果**：指针摆动、弹簧效果
3. **主题系统**：可自定义颜色、字体
4. **声音**：整点报时、秒针滴答声
5. **动画过渡**：指针移动缓动效果
