# SVG Demos 目录

本目录包含 8 个展示 SVG 技术特点的专业示例程序。

## 📚 Demo 列表

### 1. 动画 Logo (01-animated-logo)
**技术特点**：
- SVG 路径描边动画 (`stroke-dasharray`, `stroke-dashoffset`)
- SMIL 动画 (`<animate>`, `<animateTransform>`)
- 形状变形动画 (`<animate attributeName="d">`)
- SVG 滤镜 (`<filter>`, `<feGaussianBlur>`, `<feDropShadow>`)
- 交互事件处理

**核心技术**：
- 路径长度计算 (`getTotalLength()`)
- 描边动画原理
- 形状插值算法
- DOM 事件系统

### 2. 交互式图表 (02-interactive-chart)
**技术特点**：
- 动态数据可视化
- 柱状图、折线图、饼图、雷达图
- 实时数据更新
- 鼠标交互与 Tooltip
- SVG 路径生成

**核心技术**：
- 数据到图形的映射
- 路径计算 (`<path>`, `<polygon>`, `<polyline>`)
- 动态 SVG 元素创建
- 事件委托

### 3. 滤镜效果 (03-svg-filter-effects)
**技术特点**：
- 高斯模糊 (`<feGaussianBlur>`)
- 投影 (`<feDropShadow>`)
- 发光效果 (`<feMerge>`)
- 置换扭曲 (`<feDisplacementMap>`)
- 光照效果 (`<feSpecularLighting>`)
- 颜色矩阵 (`<feColorMatrix>`)

**核心技术**：
- SVG 滤镜原语
- 滤镜链合成
- 卷积矩阵
- Perlin 噪声 (`<feTurbulence>`)

### 4. 形状变形动画 (04-morphing-shapes)
**技术特点**：
- 路径插值动画
- 多形状循环变形
- 缓动函数应用
- 平滑过渡

**核心技术**：
- SVG 路径格式 (M, L, C, Q, A 命令)
- 形状兼容性处理
- 贝塞尔曲线插值

### 5. 路径动画 (05-path-animation)
**技术特点**：
- 沿路径运动 (`<animateMotion>`)
- 路径跟随动画
- 复杂路径绘制
- 多对象协调

**核心技术**：
- `<animateMotion>` 元素
- 路径方向控制 (`rotate="auto"`)
- 时间函数 (`keyTimes`, `keySplines`)

### 6. 数据可视化 (06-data-visualization)
**技术特点**：
- 复杂图表系统
- 地图可视化
- 树状图、桑基图
- 实时数据流

**核心技术**：
- D3.js 风格的数据绑定
- 层次数据可视化
- SVG 坐标变换

### 7. SVG 小游戏 (07-svg-game)
**技术特点**：
- 碰撞检测
- 用户输入处理
- 游戏循环
- 动画状态机

**核心技术**：
- `getBBox()` 边界检测
- `requestAnimationFrame` 游戏循环
- SVG 元素变换

### 8. 生成艺术 (08-generative-art)
**技术特点**：
- 算法艺术生成
- 随机性与确定性
- 分形图案
- 对称性设计

**核心技术**：
- 递归算法
- 随机数种子
- 几何变换
- 颜色理论

---

## 🔬 SVG 核心技术总结

### 1. SVG 基础
- **矢量图形**：无损缩放，适合图标、LOGO
- **DOM 集成**：可用 JavaScript 操作
- **CSS 样式**：支持 CSS 动画和过渡
- **事件系统**：完整的鼠标/触摸事件

### 2. 动画技术
- **SMIL 动画**：`<animate>`, `<animateTransform>`, `<animateMotion>`
- **CSS 动画**：`@keyframes`, `transition`
- **JavaScript 动画**：`requestAnimationFrame`

### 3. 滤镜系统
- **滤镜原语**：20+ 种内置效果
- **滤镜链**：多个滤镜组合
- **性能考虑**：GPU 加速

### 4. 路径系统
- **路径命令**：M, L, H, V, C, S, Q, T, A, Z
- **路径操作**：长度、点、切线
- **路径动画**：描边动画、变形

### 5. 数据可视化
- **图表类型**：柱状图、折线图、饼图、雷达图
- **数据映射**：线性、对数、时间尺度
- **交互设计**：Tooltip、缩放、拖拽

---

## 📊 技术对比

| 技术 | SVG | Canvas | WebGL |
|------|-----|--------|-------|
| **类型** | 矢量图形 | 位图 | 3D 图形 |
| **模式** | 保留模式 | 即时模式 | 即时模式 |
| **缩放** | 无损 | 有损 | 有损 |
| **DOM** | 是 | 否 | 否 |
| **事件** | 原生支持 | 手动处理 | 手动处理 |
| **性能** | 中等 | 高 | 极高 |
| **适用** | 图表、图标 | 游戏、图像 | 3D、特效 |

---

## 🎯 学习路径

1. **入门**：01-animated-logo（基础动画）
2. **进阶**：02-interactive-chart（数据可视化）
3. **高级**：03-svg-filter-effects（滤镜系统）
4. **实战**：07-svg-game（实际应用）

---

## 📖 推荐资源

- [MDN SVG 教程](https://developer.mozilla.org/zh-CN/docs/Web/SVG)
- [SVG 规范](https://www.w3.org/TR/SVG2/)
- [D3.js 文档](https://d3js.org/)
- [SVG.js 库](https://svgjs.dev/)

---

**创建时间**: 2026-01-27  
**技术栈**: SVG, JavaScript, CSS
