# Canvas Demo 项目

一个展示 HTML5 Canvas API 强大功能的演示项目集合。

## 项目结构

```
canvas-demo/
├── public/                        # 部署根目录 (Web Root)
│   ├── index.html                 # 主页入口
│   ├── assets/                    # 主页预览等静态资源
│   ├── styles/                    # 全局样式
│   ├── js/                        # 通用组件与逻辑
│   ├── demos/                     # Canvas demos（16个）
│   ├── svg-demos/                 # SVG demos（8个）
│   └── webgl-demos/               # WebGL demos（8个）
├── docs/                          # 技术详解文档
│   ├── Canvas技术详解.md
│   ├── SVG技术详解.md
│   └── WebGL技术详解.md
├── README.md                      # 项目说明
└── .gitignore                     # Git 忽略配置
```

## 功能特性

### 1. 粒子动画系统 ✨
- 粒子物理模拟
- 碰撞检测
- 重力效果
- 粒子间连线
- 鼠标交互

### 2. 图像处理工具 🖼️
- 图片上传和加载
- 多种滤镜效果：灰度、怀旧、反色、模糊、锐化、边缘检测、像素化
- 亮度和对比度调节
- 像素级操作
- 卷积滤镜
- 图片导出

### 3. 绘图板应用 🎨
- 多种绘图工具：画笔、橡皮擦、直线、矩形、圆形、填充
- 颜色选择器
- 线宽调节
- 撤销功能
- 清空画布
- 图片保存
- 触摸屏支持

### 4. 动态时钟 🕐
- 三种样式：经典、现代、极简
- 实时更新
- 平滑动画
- 可配置显示选项
- 坐标变换应用

## 技术亮点

- **面向对象设计**：每个功能都使用 ES6 类封装
- **Canvas API 综合运用**：
  - 2D 上下文绘制
  - 路径操作
  - 像素操作（ImageData）
  - 坐标变换
  - 渐变和阴影
  - 动画循环（requestAnimationFrame）
- **响应式设计**：适配不同屏幕尺寸
- **性能优化**：高效的动画循环和状态管理
- **用户体验**：流畅的交互和实时反馈

## 如何运行

1. 克隆或下载本项目
2. 进入 `public` 目录
3. 使用浏览器打开 `index.html`
4. 点击相应卡片进入各个演示页面

或者使用本地服务器（推荐）：

```bash
# 使用 Python
python -m http.server 8000 --directory public

# 或使用 Node.js
npx serve public
```

然后访问 `http://localhost:8000`

## 浏览器兼容性

- Chrome/Edge（推荐）
- Firefox
- Safari
- 需要支持 HTML5 Canvas API 和 ES6

## 学习资源

本项目涵盖的 Canvas API 知识点：

- 基础绘图（路径、形状、文字）
- 样式和颜色（渐变、阴影）
- 变换（平移、旋转、缩放）
- 像素操作（getImageData、putImageData）
- 动画（requestAnimationFrame）
- 事件处理和交互
- 图像处理算法

## License

MIT License
