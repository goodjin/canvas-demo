# 3D 旋转立方体

## 技术概述

使用 Canvas 2D API 实现的伪 3D 立方体渲染，展示了 3D 投影、矩阵变换和光照计算技术。

## 技术原理

### 1. 3D 坐标系统

#### 顶点定义
```javascript
const vertices = [
    [-1, -1, -1], // 0: 左下后
    [ 1, -1, -1], // 1: 右下后
    [ 1,  1, -1], // 2: 右上后
    [-1,  1, -1], // 3: 左上后
    [-1, -1,  1], // 4: 左下前
    [ 1, -1,  1], // 5: 右下前
    [ 1,  1,  1], // 6: 右上前
    [-1,  1,  1]  // 7: 左上前
];
```

#### 面定义
```javascript
const faces = [
    [0, 1, 2, 3], // 后面
    [4, 5, 6, 7], // 前面
    [0, 4, 7, 3], // 左面
    [1, 5, 6, 2], // 右面
    [0, 1, 5, 4], // 底面
    [3, 2, 6, 7]  // 顶面
];
```

### 2. 3D 变换

#### 旋转矩阵

**绕 X 轴旋转**
```javascript
[
  [1,    0,         0     ],
  [0,    cos(θ),   -sin(θ)],
  [0,    sin(θ),    cos(θ)]
]
```

**绕 Y 轴旋转**
```javascript
[
  [ cos(θ),  0,  sin(θ)],
  [ 0,       1,  0     ],
  [-sin(θ),  0,  cos(θ)]
]
```

**绕 Z 轴旋转**
```javascript
[
  [cos(θ), -sin(θ), 0],
  [sin(θ),  cos(θ), 0],
  [0,       0,      1]
]
```

#### 组合旋转
```javascript
function rotatePoint(point, angleX, angleY, angleZ) {
    // 绕 X 轴
    let y = point.y * Math.cos(angleX) - point.z * Math.sin(angleX);
    let z = point.y * Math.sin(angleX) + point.z * Math.cos(angleX);
    point.y = y;
    point.z = z;
    
    // 绕 Y 轴
    let x = point.x * Math.cos(angleY) + point.z * Math.sin(angleY);
    z = -point.x * Math.sin(angleY) + point.z * Math.cos(angleY);
    point.x = x;
    point.z = z;
    
    // 绕 Z 轴
    x = point.x * Math.cos(angleZ) - point.y * Math.sin(angleZ);
    y = point.x * Math.sin(angleZ) + point.y * Math.cos(angleZ);
    point.x = x;
    point.y = y;
    
    return point;
}
```

### 3. 投影变换

#### 透视投影
```javascript
function perspective(point, fov, distance) {
    const factor = fov / (fov + point.z + distance);
    return {
        x: point.x * factor,
        y: point.y * factor
    };
}
```

#### 正交投影（简化版）
```javascript
function orthographic(point) {
    return {
        x: point.x,
        y: point.y
        // 忽略 z 坐标
    };
}
```

#### 屏幕空间转换
```javascript
function toScreenSpace(point, width, height) {
    return {
        x: point.x + width / 2,
        y: point.y + height / 2
    };
}
```

### 4. 背面剔除（Backface Culling）

#### 法线计算
```javascript
function calculateNormal(p1, p2, p3) {
    // 两条边向量
    const v1 = { x: p2.x - p1.x, y: p2.y - p1.y, z: p2.z - p1.z };
    const v2 = { x: p3.x - p1.x, y: p3.y - p1.y, z: p3.z - p1.z };
    
    // 叉积得到法线
    return {
        x: v1.y * v2.z - v1.z * v2.y,
        y: v1.z * v2.x - v1.x * v2.z,
        z: v1.x * v2.y - v1.y * v2.x
    };
}
```

#### 可见性判断
```javascript
function isFrontFacing(normal, viewDirection) {
    // 点积 < 0 表示面向相机
    return dot(normal, viewDirection) < 0;
}
```

### 5. 深度排序（Painter's Algorithm）

```javascript
// 计算面中心的 Z 坐标
faces.forEach(face => {
    const avgZ = face.vertices.reduce((sum, v) => sum + v.z, 0) / face.vertices.length;
    face.depth = avgZ;
});

// 从远到近排序（先绘制远处的）
faces.sort((a, b) => a.depth - b.depth);

// 绘制
faces.forEach(face => drawFace(face));
```

## 光照计算

### 1. 漫反射（Lambert）
```javascript
function calculateLambertian(normal, lightDir) {
    // cos(θ) = N · L
    const cosAngle = Math.max(0, dot(normalize(normal), normalize(lightDir)));
    return cosAngle;
}
```

### 2. 环境光 + 漫反射
```javascript
const ambient = 0.3;
const diffuse = calculateLambertian(normal, lightDir) * 0.7;
const brightness = ambient + diffuse;

const color = {
    r: baseColor.r * brightness,
    g: baseColor.g * brightness,
    b: baseColor.b * brightness
};
```

### 3. Phong 光照模型
```javascript
function phongShading(normal, lightDir, viewDir, material) {
    // 环境光
    const ambient = material.ambient;
    
    // 漫反射
    const diffuse = Math.max(0, dot(normal, lightDir)) * material.diffuse;
    
    // 镜面反射
    const reflectDir = reflect(lightDir, normal);
    const specular = Math.pow(
        Math.max(0, dot(reflectDir, viewDir)),
        material.shininess
    ) * material.specular;
    
    return ambient + diffuse + specular;
}
```

## 渲染管线

### 1. 模型变换
```javascript
// 局部空间 → 世界空间
const worldVertex = modelMatrix × localVertex;
```

### 2. 视图变换
```javascript
// 世界空间 → 相机空间
const viewVertex = viewMatrix × worldVertex;
```

### 3. 投影变换
```javascript
// 相机空间 → 裁剪空间
const clipVertex = projectionMatrix × viewVertex;
```

### 4. 透视除法
```javascript
// 裁剪空间 → NDC（归一化设备坐标）
const ndcVertex = {
    x: clipVertex.x / clipVertex.w,
    y: clipVertex.y / clipVertex.w,
    z: clipVertex.z / clipVertex.w
};
```

### 5. 视口变换
```javascript
// NDC → 屏幕坐标
const screenVertex = {
    x: (ndcVertex.x + 1) * 0.5 * width,
    y: (1 - ndcVertex.y) * 0.5 * height
};
```

## 高级特性

### 1. 纹理映射
```javascript
function drawTexturedFace(face, texture) {
    const uvCoords = [
        [0, 0], [1, 0], [1, 1], [0, 1]
    ];
    
    // 仿射纹理映射（简化版）
    ctx.save();
    ctx.beginPath();
    // ... 绘制路径
    ctx.clip();
    
    // 变换纹理到面
    const transform = calculateTextureTransform(face, uvCoords);
    ctx.setTransform(transform);
    ctx.drawImage(texture, 0, 0);
    ctx.restore();
}
```

### 2. 边缘高光
```javascript
ctx.strokeStyle = '#fff';
ctx.lineWidth = 2;
ctx.stroke(); // 绘制线框
```

### 3. 阴影渲染
```javascript
// 简单投影阴影
function projectShadow(vertex, lightPos, groundY) {
    const t = (groundY - lightPos.y) / (vertex.y - lightPos.y);
    return {
        x: lightPos.x + t * (vertex.x - lightPos.x),
        y: groundY,
        z: lightPos.z + t * (vertex.z - lightPos.z)
    };
}
```

### 4. 抗锯齿
使用更大的离屏 Canvas 然后缩放：
```javascript
const scale = 2;
offscreenCanvas.width = width * scale;
offscreenCanvas.height = height * scale;
// ... 绘制
ctx.drawImage(offscreenCanvas, 0, 0, width, height);
```

## 性能优化

### 1. 预计算
```javascript
// 预计算三角函数
const sinX = Math.sin(angleX);
const cosX = Math.cos(angleX);
// 重复使用
```

### 2. 对象池
```javascript
// 重用顶点对象
const vertexPool = [];
function getVertex() {
    return vertexPool.pop() || { x: 0, y: 0, z: 0 };
}
```

### 3. 矩阵缓存
```javascript
// 只在角度改变时重新计算
if (angleChanged) {
    rotationMatrix = calculateRotationMatrix(angleX, angleY, angleZ);
}
```

## 交互功能

### 1. 鼠标旋转
```javascript
canvas.addEventListener('mousemove', (e) => {
    if (isDragging) {
        angleY += (e.clientX - lastX) * 0.01;
        angleX += (e.clientY - lastY) * 0.01;
        lastX = e.clientX;
        lastY = e.clientY;
    }
});
```

### 2. 滚轮缩放
```javascript
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    distance += e.deltaY * 0.01;
    distance = Math.max(2, Math.min(10, distance));
});
```

## 应用场景

- 📦 3D 模型查看器
- 🎮 游戏 UI（物品预览）
- 📊 3D 数据可视化
- 🎨 Logo 动画
- 🔬 科学可视化
- 🏗️ 建筑预览

## 技术栈

- **Canvas 2D API**
- **线性代数（向量、矩阵）**
- **三角函数**
- **3D 图形学基础**

## 扩展方向

1. **复杂模型**：加载 OBJ/STL 文件
2. **WebGL**：硬件加速渲染
3. **着色器**：自定义材质
4. **物理效果**：碰撞、重力
5. **VR/AR**：WebXR API 集成
