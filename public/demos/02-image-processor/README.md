# 图像处理工具

## 技术概述

基于 Canvas 2D API 的实时图像处理工具，展示了像素级操作、滤镜算法和图像变换技术。

## 技术原理

### 1. 图像数据获取
```javascript
const imageData = ctx.getImageData(0, 0, width, height);
const pixels = imageData.data; // Uint8ClampedArray [R, G, B, A, ...]
```

### 2. 像素格式
每个像素占 4 个字节：
- `pixels[i]` - Red (0-255)
- `pixels[i+1]` - Green (0-255)
- `pixels[i+2]` - Blue (0-255)
- `pixels[i+3]` - Alpha (0-255)

### 3. 颜色空间转换

#### RGB ↔ 灰度
```javascript
// 加权平均（符合人眼感知）
gray = 0.299 × R + 0.587 × G + 0.114 × B
```

#### RGB ↔ HSL
```javascript
// Hue (色相), Saturation (饱和度), Lightness (亮度)
H = atan2(√3 × (G - B), 2 × R - G - B)
S = (max - min) / (max + min)
L = (max + min) / 2
```

## 核心滤镜算法

### 1. 卷积滤镜
使用卷积核对图像进行卷积操作：

```javascript
// 锐化核
kernel = [
     0, -1,  0,
    -1,  5, -1,
     0, -1,  0
]

// 高斯模糊核（3×3）
kernel = [
    1/16, 2/16, 1/16,
    2/16, 4/16, 2/16,
    1/16, 2/16, 1/16
]
```

### 2. 边缘检测

#### Sobel 算子
```javascript
// 水平边缘
Gx = [
    -1, 0, 1,
    -2, 0, 2,
    -1, 0, 1
]

// 垂直边缘
Gy = [
    -1, -2, -1,
     0,  0,  0,
     1,  2,  1
]

// 边缘强度
G = √(Gx² + Gy²)
```

### 3. 阈值化
```javascript
// 二值化
newPixel = (gray > threshold) ? 255 : 0;

// 自适应阈值
threshold = calculateLocalMean(x, y, radius);
```

### 4. 色彩调整

#### 亮度/对比度
```javascript
// 亮度：线性偏移
pixel = pixel + brightness;

// 对比度：围绕中点缩放
pixel = (pixel - 128) × contrast + 128;
```

#### 色相旋转
```javascript
// 在 HSL 空间旋转色相
H = (H + hueShift) % 360;
```

## 高级滤镜

### 1. 双边滤波
保边去噪算法：
```javascript
weight = spatialWeight(distance) × colorWeight(colorDiff);
```

### 2. 非锐化掩蔽（USM）
```javascript
sharpened = original + (original - blurred) × amount;
```

### 3. Gamma 校正
```javascript
corrected = 255 × (pixel / 255) ^ (1 / gamma);
```

## 图像变换

### 1. 几何变换
- **缩放**：双线性插值
- **旋转**：仿射变换矩阵
- **透视**：透视变换矩阵

### 2. 形态学操作
- **腐蚀**：最小值滤波
- **膨胀**：最大值滤波
- **开运算**：先腐蚀后膨胀
- **闭运算**：先膨胀后腐蚀

## 实现的滤镜列表

### 基础滤镜
- ✅ 灰度化
- ✅ 反色
- ✅ 二值化
- ✅ 棕褐色调
- ✅ 亮度调整
- ✅ 对比度调整
- ✅ 饱和度调整

### 艺术滤镜
- ✅ 浮雕效果
- ✅ 素描效果
- ✅ 油画效果
- ✅ 马赛克
- ✅ 像素化

### 模糊/锐化
- ✅ 高斯模糊
- ✅ 运动模糊
- ✅ 径向模糊
- ✅ 锐化
- ✅ 高反差保留

### 边缘检测
- ✅ Sobel 边缘检测
- ✅ Canny 边缘检测
- ✅ Laplacian 边缘检测

## 性能优化

### 1. 离屏 Canvas
```javascript
const offscreen = new OffscreenCanvas(width, height);
// 在后台处理，不阻塞主线程
```

### 2. Web Workers
```javascript
// 将图像处理移到 Worker 线程
worker.postMessage({ imageData, filter });
```

### 3. WebGL 加速
使用片段着色器并行处理像素：
```glsl
uniform sampler2D u_image;
void main() {
    vec4 color = texture2D(u_image, v_texCoord);
    gl_FragColor = applyFilter(color);
}
```

### 4. 分块处理
将大图像分成多个块，逐块处理，减少内存占用。

## 应用场景

- 📷 照片编辑器
- 🎨 图像美化工具
- 🔍 图像分析
- 🎯 目标检测预处理
- 📊 数据可视化
- 🎬 视频特效

## 技术栈

- **Canvas 2D API**
- **ImageData 操作**
- **Typed Arrays (Uint8ClampedArray)**
- **色彩空间数学**
- **卷积算法**

## 扩展方向

1. **机器学习滤镜**：风格迁移、超分辨率
2. **HDR 处理**：tone mapping、曝光融合
3. **RAW 处理**：demosaicing、色彩校正
4. **批量处理**：支持多文件操作
5. **历史记录**：撤销/重做功能
