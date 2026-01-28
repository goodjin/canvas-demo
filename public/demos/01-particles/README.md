# 粒子动画系统

## 技术概述

一个基于 Canvas 2D API 的高性能粒子系统，展示了粒子物理、碰撞检测和动画循环的实现。

## 技术原理

### 1. 粒子系统架构
- **粒子类（Particle）**：封装单个粒子的属性和行为
- **系统管理器**：批量管理和更新粒子
- **渲染引擎**：高效绘制大量粒子

### 2. 物理模拟
```javascript
// 速度更新（欧拉积分）
velocity += acceleration × deltaTime
position += velocity × deltaTime

// 重力影响
acceleration.y += gravity
```

### 3. 碰撞检测
- **边界碰撞**：检测粒子是否超出画布边界
- **反弹系数**：模拟能量损失
```javascript
if (x < 0 || x > width) {
    velocity.x *= -restitution;
}
```

### 4. 渲染优化
- **requestAnimationFrame**：与浏览器刷新率同步
- **批量绘制**：减少状态切换
- **脏矩形优化**：仅重绘变化区域（可选）

## 核心算法

### 粒子生成
```javascript
function createParticle() {
    return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * maxSpeed,
        vy: (Math.random() - 0.5) * maxSpeed,
        radius: Math.random() * maxRadius,
        color: randomColor()
    };
}
```

### 更新循环
```javascript
function update(deltaTime) {
    particles.forEach(p => {
        // 应用物理
        p.vy += gravity;
        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;
        
        // 边界检测
        checkBounds(p);
        
        // 粒子间碰撞（可选）
        checkParticleCollisions(p);
    });
}
```

## 实现特性

### 基础功能
- ✅ 粒子生成与销毁
- ✅ 重力模拟
- ✅ 边界反弹
- ✅ 颜色渐变
- ✅ 尾迹效果

### 高级特性
- ✅ 粒子间碰撞检测
- ✅ 力场影响（鼠标交互）
- ✅ 生命周期管理
- ✅ Alpha 混合模式

## 性能优化

1. **对象池**：重用粒子对象，减少 GC
2. **空间分区**：使用四叉树加速碰撞检测
3. **LOD**：距离远的粒子降低更新频率
4. **Canvas 优化**：使用 `willReadFrequently: false`

## 应用场景

- 🎆 烟花特效
- ❄️ 雪花飘落
- 🔥 火焰效果
- 💧 水滴模拟
- ⭐ 星空背景
- 🎮 游戏特效

## 技术栈

- **HTML5 Canvas 2D API**
- **JavaScript ES6+**
- **requestAnimationFrame**
- **事件监听（鼠标/触摸）**

## 扩展方向

1. **WebGL 加速**：处理百万级粒子
2. **物理引擎集成**：更真实的物理交互
3. **纹理粒子**：使用图片替代几何形状
4. **GPU 粒子**：完全在着色器中计算
