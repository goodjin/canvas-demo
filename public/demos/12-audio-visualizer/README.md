# 音频频谱可视化

## 技术概述

实时音频分析与可视化工具，使用 Web Audio API 和 FFT 算法实现音频频谱分析。

## 核心技术

### 1. Web Audio API
```javascript
const audioContext = new AudioContext();
const analyser = audioContext.createAnalyser();
analyser.fftSize = 2048;
```

### 2. FFT 分析
- 快速傅里叶变换
- 频域分析
- 时域波形

### 3. 频谱处理
- 频率分箱
- 对数缩放
- 平滑处理

### 4. 可视化模式
- 柱状图频谱
- 波形显示
- 圆形频谱
- 粒子反应

### 5. 音频处理
- 音量控制
- 均衡器
- 滤波器

## 应用场景

- 🎵 音乐播放器
- 🎙️ 录音工具
- 🎧 音频编辑器
- 🎮 音游可视化
- 🎨 VJ 视觉效果
