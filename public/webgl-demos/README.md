# WebGL Demos 目录

本目录包含 8 个展示 WebGL 技术特点的专业示例程序。

## 📚 Demo 列表

### 1. 3D 模型查看器 (01-3d-model-viewer)
**技术特点**：
- 3D 模型加载与渲染
- Phong 光照模型
- 交互式相机控制
- 多种几何体（立方体、球体、环面）

**核心技术**：
- 顶点着色器与片元着色器
- 顶点缓冲对象 (VBO)
- 索引缓冲对象 (IBO)
- 投影矩阵与模型视图矩阵
- 法线变换
- Phong 光照计算

### 2. 地形生成器 (02-terrain-generator)
**技术特点**：
- 程序化地形生成
- Perlin 噪声算法
- 高度图渲染
- 实时 LOD (Level of Detail)

**核心技术**：
- Perlin/Simplex 噪声
- 顶点位移
- 多层噪声叠加
- 法线计算
- 纹理映射

### 3. 粒子系统 (03-particle-system)
**技术特点**：
- GPU 粒子渲染
- 10000+ 粒子实时模拟
- 物理行为模拟
- 多种发射器类型

**核心技术**：
- 点精灵 (Point Sprites)
- 变换反馈 (Transform Feedback)
- 顶点纹理获取 (VTF)
- GPU 计算
- 加法混合

### 4. 着色器实验场 (04-shader-playground)
**技术特点**：
- 实时着色器编辑
- 多种特效预设
- GLSL 语法高亮
- 错误提示

**核心技术**：
- GLSL 着色器编译
- Uniform 变量传递
- 纹理采样
- 数学函数应用
- Shader Toy 风格

### 5. 水面模拟 (05-water-simulation)
**技术特点**：
- 实时水面波动
- 反射与折射
- Fresnel 效果
- 水下焦散

**核心技术**：
- 正弦波叠加
- 法线贴图
- 环境映射
- 菲涅尔方程
- 深度渲染

### 6. 后期处理 (06-post-processing)
**技术特点**：
- 屏幕空间效果
- 多通道渲染
- HDR、Bloom、SSAO
- 色调映射

**核心技术**：
- 帧缓冲对象 (FBO)
- 渲染到纹理
- 多渲染目标 (MRT)
- 卷积滤波
- 高斯模糊

### 7. 实例化渲染 (07-instancing-demo)
**技术特点**：
- GPU 实例化
- 10000+ 对象渲染
- 极致性能优化
- 批处理技术

**核心技术**：
- `gl.drawElementsInstanced()`
- 实例属性
- Uniform 缓冲对象 (UBO)
- 几何实例化
- 视锥剔除

### 8. PBR 材质 (08-pbr-material)
**技术特点**：
- 物理真实渲染
- 金属度/粗糙度工作流
- IBL (图像光照)
- 实时光照

**核心技术**：
- Cook-Torrance BRDF
- GGX 法线分布
- Schlick 菲涅尔近似
- Smith 几何遮蔽
- 环境贴图卷积

---

## 🔬 WebGL 核心技术总结

### 1. 渲染管线
```
顶点数据 → 顶点着色器 → 图元装配 → 光栅化 → 片元着色器 → 帧缓冲
```

### 2. 着色器 (GLSL)
**顶点着色器**：
- 处理顶点位置变换
- 计算顶点法线、纹理坐标
- 传递 varying 变量

**片元着色器**：
- 计算每个像素的颜色
- 纹理采样
- 光照计算
- 特效应用

### 3. 缓冲对象
- **VBO** (Vertex Buffer Object)：存储顶点数据
- **IBO/EBO** (Index Buffer Object)：存储索引
- **FBO** (Framebuffer Object)：离屏渲染
- **UBO** (Uniform Buffer Object)：共享 uniform

### 4. 纹理
- **2D 纹理**：常规贴图
- **立方体纹理**：环境映射
- **深度纹理**：阴影映射
- **浮点纹理**：HDR 渲染

### 5. 性能优化
- **批处理**：减少 draw call
- **实例化**：重复对象渲染
- **视锥剔除**：只渲染可见对象
- **LOD**：根据距离调整细节
- **纹理压缩**：减少内存占用

---

## 🎨 光照模型对比

| 模型 | 复杂度 | 真实度 | 性能 | 应用 |
|------|--------|--------|------|------|
| **Flat** | 低 | 低 | 极高 | 简单场景 |
| **Gouraud** | 低 | 中 | 高 | 实时渲染 |
| **Phong** | 中 | 中 | 中 | 传统游戏 |
| **Blinn-Phong** | 中 | 中 | 中 | 现代游戏 |
| **PBR** | 高 | 高 | 低 | 电影级渲染 |

---

## 📊 技术对比

| 特性 | WebGL 1.0 | WebGL 2.0 |
|------|-----------|-----------|
| **基于** | OpenGL ES 2.0 | OpenGL ES 3.0 |
| **3D 纹理** | ❌ | ✅ |
| **采样器对象** | ❌ | ✅ |
| **多重渲染目标** | 扩展 | ✅ |
| **变换反馈** | ❌ | ✅ |
| **实例化渲染** | 扩展 | ✅ |
| **整数纹理** | ❌ | ✅ |

---

## 🎯 学习路径

### 初级 (入门)
1. **WebGL 基础**：渲染管线、着色器、缓冲对象
2. **简单几何体**：三角形、立方体、球体
3. **基础光照**：Flat、Gouraud、Phong

### 中级 (进阶)
4. **纹理映射**：UV 坐标、采样器
5. **矩阵变换**：模型、视图、投影矩阵
6. **相机控制**：轨道、第一人称、第三人称

### 高级 (实战)
7. **高级光照**：阴影、反射、折射
8. **后期处理**：Bloom、DOF、SSAO
9. **PBR 渲染**：物理材质、IBL

### 专家级 (优化)
10. **性能优化**：实例化、批处理、LOD
11. **高级技术**：延迟渲染、体积渲染
12. **GPU 计算**：GPGPU、计算着色器

---

## 🔧 常用库与工具

### WebGL 库
- **Three.js**：最流行的 3D 库
- **Babylon.js**：游戏引擎
- **PlayCanvas**：在线游戏引擎
- **A-Frame**：VR/AR 框架
- **Cesium**：地理空间可视化

### 工具
- **Spector.js**：WebGL 调试
- **WebGL Insights**：性能分析
- **Shader Toy**：着色器分享
- **glMatrix**：矩阵运算库

---

## 📖 推荐资源

### 教程
- [WebGL Fundamentals](https://webglfundamentals.org/)
- [Learn WebGL](http://learnwebgl.brown37.net/)
- [MDN WebGL 教程](https://developer.mozilla.org/zh-CN/docs/Web/API/WebGL_API)

### 书籍
- *WebGL Programming Guide* (WebGL 编程指南)
- *Real-Time Rendering* (实时渲染)
- *Physically Based Rendering* (物理渲染)

### 社区
- [Shadertoy](https://www.shadertoy.com/)
- [WebGL Academy](http://www.webglacademy.com/)
- [Khronos WebGL Wiki](https://www.khronos.org/webgl/wiki/)

---

## 💡 最佳实践

### 1. 着色器优化
- 避免分支 (`if/else`)
- 使用内置函数 (`mix`, `step`, `smoothstep`)
- 精度控制 (`lowp`, `mediump`, `highp`)

### 2. 纹理优化
- 使用 Mipmap
- 纹理压缩 (ETC, S3TC)
- 纹理图集 (Texture Atlas)

### 3. 几何优化
- 合并网格
- 简化模型
- LOD 系统

### 4. 渲染优化
- 视锥剔除
- 遮挡剔除
- Z-Prepass

---

## 🚀 性能指标

| Demo | 顶点数 | Draw Calls | FPS | 内存 |
|------|--------|------------|-----|------|
| 3D 模型查看器 | 1K-10K | 1 | 60 | 10MB |
| 地形生成器 | 100K+ | 1-10 | 60 | 50MB |
| 粒子系统 | 100K+ | 1 | 60 | 20MB |
| 实例化渲染 | 1M+ | 1 | 60 | 30MB |
| PBR 材质 | 10K | 1-5 | 60 | 100MB |

---

**创建时间**: 2026-01-27  
**技术栈**: WebGL, GLSL, JavaScript  
**浏览器支持**: Chrome, Firefox, Safari, Edge
