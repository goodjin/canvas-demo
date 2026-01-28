# 物理引擎模拟

## 技术概述

一个基于 Canvas 的 2D 物理引擎，实现了布料模拟、弹簧系统和约束求解等高级物理特性。

## 技术原理

### 1. 质点弹簧系统（Mass-Spring System）

#### 质点（Particle）
```javascript
class Particle {
    constructor(x, y, mass) {
        this.position = { x, y };
        this.velocity = { x: 0, y: 0 };
        this.force = { x: 0, y: 0 };
        this.mass = mass;
        this.pinned = false; // 是否固定
    }
}
```

#### 弹簧（Spring）
```javascript
class Spring {
    constructor(p1, p2, restLength, stiffness, damping) {
        this.p1 = p1;
        this.p2 = p2;
        this.restLength = restLength || distance(p1, p2);
        this.stiffness = stiffness; // 弹性系数 k
        this.damping = damping;     // 阻尼系数 c
    }
}
```

### 2. 力学计算

#### 胡克定律（Hooke's Law）
```javascript
// F = -k × Δx
const delta = p2.position - p1.position;
const currentLength = length(delta);
const extension = currentLength - restLength;
const force = normalize(delta) × stiffness × extension;
```

#### 阻尼力（Damping）
```javascript
// F_damping = -c × v
const relativeVelocity = p2.velocity - p1.velocity;
const dampingForce = damping × relativeVelocity;
```

#### 组合弹簧力
```javascript
const springForce = hookesForce + dampingForce;
p1.force += springForce;
p2.force -= springForce; // 牛顿第三定律
```

### 3. 数值积分

#### Verlet 积分
```javascript
// 位置更新
newPosition = position + velocity × dt + 0.5 × acceleration × dt²;

// 速度更新（隐式）
newVelocity = (newPosition - oldPosition) / dt;
```

#### 半隐式欧拉（Semi-implicit Euler）
```javascript
// 先更新速度
velocity += acceleration × dt;

// 再更新位置
position += velocity × dt;

// 优点：更稳定，能量守恒更好
```

### 4. 约束求解

#### 距离约束
```javascript
function satisfyDistanceConstraint(p1, p2, targetDistance) {
    const delta = p2.position - p1.position;
    const currentDistance = length(delta);
    const diff = (currentDistance - targetDistance) / currentDistance;
    
    const correction = delta × diff × 0.5;
    
    if (!p1.pinned) p1.position += correction;
    if (!p2.pinned) p2.position -= correction;
}
```

#### 位置约束（Position Based Dynamics）
多次迭代满足约束：
```javascript
for (let iteration = 0; iteration < iterations; iteration++) {
    constraints.forEach(constraint => {
        constraint.solve();
    });
}
```

## 布料模拟

### 1. 网格结构
```javascript
// 创建粒子网格
for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
        particles[y][x] = new Particle(x * spacing, y * spacing);
    }
}

// 连接弹簧
// 结构弹簧（水平/垂直）
connectNeighbors(particles, spacing);

// 剪切弹簧（对角线）
connectDiagonals(particles, spacing * √2);

// 弯曲弹簧（隔一个连接）
connectBending(particles, spacing * 2);
```

### 2. 固定点
```javascript
// 顶部固定点（模拟悬挂）
particles[0][0].pinned = true;
particles[0][cols-1].pinned = true;
```

### 3. 风力模拟
```javascript
function applyWind(particles, windForce) {
    particles.forEach(p => {
        // 基础风力
        let force = windForce;
        
        // 添加噪声（Perlin Noise）
        force += noise(p.position.x, p.position.y, time) × windVariation;
        
        p.force.x += force;
    });
}
```

### 4. 撕裂效果
```javascript
function checkTear(spring) {
    const currentLength = distance(spring.p1, spring.p2);
    const maxStretch = spring.restLength × tearThreshold;
    
    if (currentLength > maxStretch) {
        springs.remove(spring); // 断裂
    }
}
```

## 碰撞检测

### 1. 粒子-地面碰撞
```javascript
if (particle.position.y > groundY) {
    particle.position.y = groundY;
    particle.velocity.y *= -restitution; // 反弹系数
    particle.velocity.x *= friction;     // 摩擦力
}
```

### 2. 粒子-球体碰撞
```javascript
const delta = particle.position - sphere.center;
const distance = length(delta);

if (distance < sphere.radius) {
    // 将粒子推出球体
    const penetration = sphere.radius - distance;
    particle.position += normalize(delta) × penetration;
    
    // 反弹
    const normal = normalize(delta);
    particle.velocity -= 2 × dot(particle.velocity, normal) × normal;
}
```

### 3. 自碰撞
使用空间哈希加速：
```javascript
class SpatialHash {
    constructor(cellSize) {
        this.cells = new Map();
        this.cellSize = cellSize;
    }
    
    insert(particle) {
        const cellX = Math.floor(particle.x / this.cellSize);
        const cellY = Math.floor(particle.y / this.cellSize);
        const key = `${cellX},${cellY}`;
        
        if (!this.cells.has(key)) {
            this.cells.set(key, []);
        }
        this.cells.get(key).push(particle);
    }
}
```

## 性能优化

### 1. 固定时间步长
```javascript
const fixedDeltaTime = 1/60; // 60 FPS
let accumulator = 0;

function update(deltaTime) {
    accumulator += deltaTime;
    
    while (accumulator >= fixedDeltaTime) {
        physicsStep(fixedDeltaTime);
        accumulator -= fixedDeltaTime;
    }
}
```

### 2. 空间分区
将粒子分组，只检测相邻粒子的碰撞。

### 3. 并行计算
使用 Web Workers：
```javascript
// 在 Worker 中计算物理
worker.postMessage({ particles, springs, deltaTime });
worker.onmessage = (e) => {
    particles = e.data.particles;
    render();
};
```

### 4. LOD（细节层次）
距离相机远的布料使用更少的粒子。

## 高级特性

### 1. 软体碰撞
粒子之间的排斥力：
```javascript
function applyPressure(p1, p2) {
    const delta = p2.position - p1.position;
    const dist = length(delta);
    
    if (dist < minDistance) {
        const force = (minDistance - dist) / dist × stiffness;
        const direction = normalize(delta);
        
        p1.force -= direction × force;
        p2.force += direction × force;
    }
}
```

### 2. 流体模拟（SPH）
平滑粒子流体动力学：
```javascript
// 密度计算
density = Σ mass_j × W(|r_i - r_j|, h)

// 压力计算
pressure = k × (density - density_0)

// 压力力
force_pressure = -∇pressure / density
```

### 3. 绳索模拟
```javascript
// 连续约束求解
for (let i = 0; i < rope.length - 1; i++) {
    const delta = rope[i+1].position - rope[i].position;
    const distance = length(delta);
    const diff = (distance - segmentLength) / distance;
    
    const correction = delta × diff × 0.5;
    rope[i].position += correction;
    rope[i+1].position -= correction;
}
```

## 渲染优化

### 1. 仅绘制可见部分
```javascript
function isVisible(particle, viewport) {
    return particle.x >= viewport.left &&
           particle.x <= viewport.right &&
           particle.y >= viewport.top &&
           particle.y <= viewport.bottom;
}
```

### 2. 批量绘制
```javascript
ctx.beginPath();
springs.forEach(spring => {
    ctx.moveTo(spring.p1.x, spring.p1.y);
    ctx.lineTo(spring.p2.x, spring.p2.y);
});
ctx.stroke(); // 一次性绘制
```

### 3. 使用 WebGL
对于大规模粒子系统，使用 WebGL 点精灵（Point Sprites）。

## 应用场景

- 🧵 布料动画
- 🎮 游戏物理引擎
- 🎨 艺术效果
- 📊 数据可视化
- 🏗️ 工程模拟
- 🌊 流体效果

## 技术栈

- **Canvas 2D API**
- **线性代数（向量运算）**
- **数值积分方法**
- **约束求解器**
- **空间数据结构**

## 扩展方向

1. **刚体物理**：旋转、角动量
2. **关节系统**：铰链、滑轨
3. **软体变形**：有限元方法
4. **多线程**：Web Workers 并行计算
5. **WebAssembly**：性能关键部分用 C++ 编写
