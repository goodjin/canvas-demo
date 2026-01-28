# WebGL 技术详解

## 什么是 WebGL？

WebGL（Web Graphics Library）是一个 **JavaScript API**，用于在浏览器中渲染 **3D 和高性能 2D 图形**，无需插件。它基于 **OpenGL ES** 标准，利用 **GPU 加速**实现高性能渲染。

### 核心特点

- **GPU 加速**：利用显卡并行计算能力
- **跨平台**：在所有现代浏览器中运行
- **无需插件**：原生浏览器 API
- **基于 Canvas**：通过 `canvas.getContext('webgl')` 使用

## WebGL 与 Canvas 的关系

### WebGL 是 Canvas 的上下文

```javascript
const canvas = document.getElementById('canvas');

// Canvas 2D 上下文
const ctx2d = canvas.getContext('2d');

// WebGL 上下文（3D）
const gl = canvas.getContext('webgl');

// WebGL 2 上下文
const gl2 = canvas.getContext('webgl2');
```

### 为什么 WebGL 不能独立创建？

WebGL 必须通过 Canvas 获取，原因如下：

1. **渲染目标**：Canvas 提供像素缓冲区
2. **DOM 集成**：Canvas 是 DOM 元素，可以定位、缩放
3. **事件系统**：Canvas 提供鼠标、触摸事件
4. **资源管理**：Canvas 管理 WebGL 上下文的生命周期

```javascript
// ❌ 不能这样创建
const gl = new WebGLRenderingContext(); // TypeError

// ✅ 必须通过 Canvas
const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl');
```

## WebGL 基础概念

### 1. 渲染管线

```
顶点数据 → 顶点着色器 → 图元装配 → 光栅化 → 片元着色器 → 帧缓冲
```

### 2. 着色器（Shaders）

着色器是在 **GPU 上运行**的程序，使用 **GLSL** 语言编写。

#### 顶点着色器（Vertex Shader）

```glsl
// 处理每个顶点的位置
attribute vec3 aPosition; // 输入：顶点位置
attribute vec2 aTexCoord; // 输入：纹理坐标

uniform mat4 uModelViewMatrix; // 模型视图矩阵
uniform mat4 uProjectionMatrix; // 投影矩阵

varying vec2 vTexCoord; // 传递给片元着色器

void main() {
    // 计算最终位置
    gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
    vTexCoord = aTexCoord;
}
```

#### 片元着色器（Fragment Shader）

```glsl
// 处理每个像素的颜色
precision mediump float;

varying vec2 vTexCoord; // 从顶点着色器接收
uniform sampler2D uTexture; // 纹理

void main() {
    // 从纹理采样颜色
    gl_FragColor = texture2D(uTexture, vTexCoord);
}
```

### 3. 基本 WebGL 程序

```javascript
// 1. 获取 WebGL 上下文
const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');

// 2. 创建着色器
function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

// 3. 创建程序并链接着色器
const program = gl.createProgram();
gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);
gl.linkProgram(program);

// 4. 准备顶点数据
const vertices = new Float32Array([
    -0.5, -0.5, 0.0,  // 顶点 1
     0.5, -0.5, 0.0,  // 顶点 2
     0.0,  0.5, 0.0   // 顶点 3
]);

// 5. 创建缓冲区并上传数据
const vertexBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

// 6. 获取 attribute 位置
const positionLocation = gl.getAttribLocation(program, 'aPosition');
gl.enableVertexAttribArray(positionLocation);
gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);

// 7. 渲染
gl.useProgram(program);
gl.clearColor(0.0, 0.0, 0.0, 1.0);
gl.clear(gl.COLOR_BUFFER_BIT);
gl.drawArrays(gl.TRIANGLES, 0, 3);
```

## WebGL 1 vs WebGL 2

### 功能对比

| 特性 | WebGL 1 | WebGL 2 |
|------|---------|---------|
| **基于标准** | OpenGL ES 2.0 | OpenGL ES 3.0 |
| **3D 纹理** | ❌ | ✅ |
| **实例化渲染** | ❌（需扩展） | ✅ 原生支持 |
| **多重渲染目标** | ❌ | ✅ (MRT) |
| **变换反馈** | ❌ | ✅ |
| **整数纹理** | ❌ | ✅ |
| **采样器对象** | ❌ | ✅ |
| **浏览器支持** | 97% | 95% |

### WebGL 2 关键新特性

#### 1. 实例化渲染（性能提升 10-100 倍）

```javascript
// WebGL 1：绘制 10000 棵树需要 10000 次 drawArrays 调用
for (let i = 0; i < 10000; i++) {
    updateModelMatrix(i);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
}

// WebGL 2：只需一次调用
gl.drawArraysInstanced(gl.TRIANGLES, 0, vertexCount, 10000);

// 顶点着色器中获取实例 ID
attribute vec3 aPosition;
uniform mat4 uModelMatrices[10000];

void main() {
    mat4 modelMatrix = uModelMatrices[gl_InstanceID];
    gl_Position = uProjectionMatrix * uViewMatrix * modelMatrix * vec4(aPosition, 1.0);
}
```

#### 2. 3D 纹理

```javascript
// 用于体积渲染（医学图像、烟雾效果）
const texture3D = gl.createTexture();
gl.bindTexture(gl.TEXTURE_3D, texture3D);
gl.texImage3D(
    gl.TEXTURE_3D,
    0,                  // mip level
    gl.RGBA,           // 内部格式
    width, height, depth,
    0,                  // border
    gl.RGBA,           // 格式
    gl.UNSIGNED_BYTE,  // 类型
    data               // 3D 数据
);
```

#### 3. 多重渲染目标（MRT）

```javascript
// 一次渲染输出到多个纹理（延迟渲染）
const framebuffer = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);

// 附加多个颜色附件
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colorTexture, 0);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, normalTexture, 0);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, depthTexture, 0);

gl.drawBuffers([
    gl.COLOR_ATTACHMENT0,
    gl.COLOR_ATTACHMENT1,
    gl.COLOR_ATTACHMENT2
]);

// 片元着色器输出到多个目标
// layout(location = 0) out vec4 outColor;
// layout(location = 1) out vec4 outNormal;
// layout(location = 2) out vec4 outDepth;
```

## WebGL 视频处理

### 1. 视频作为纹理

```javascript
// 创建视频元素
const video = document.createElement('video');
video.src = 'video.mp4';
video.loop = true;
video.muted = true;
video.play();

// 创建纹理
const texture = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, texture);

// 设置纹理参数
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

// 渲染循环：每帧更新纹理
function render() {
    // 上传视频当前帧到纹理
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    
    // 渲染到屏幕（可以应用滤镜）
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    
    requestAnimationFrame(render);
}
render();
```

### 2. 实时视频滤镜

```glsl
// 片元着色器：色度键（绿幕抠像）
precision mediump float;
varying vec2 vTexCoord;
uniform sampler2D uVideoTexture;

void main() {
    vec4 color = texture2D(uVideoTexture, vTexCoord);
    
    // 检测绿色
    float greenScreen = step(0.5, color.g) * step(color.r, 0.3) * step(color.b, 0.3);
    
    // 绿色区域变透明
    if (greenScreen > 0.5) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
    } else {
        gl_FragColor = color;
    }
}
```

### 3. 高级视频特效

```javascript
// 灰度滤镜
const grayscaleShader = `
precision mediump float;
varying vec2 vTexCoord;
uniform sampler2D uTexture;

void main() {
    vec4 color = texture2D(uTexture, vTexCoord);
    float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    gl_FragColor = vec4(vec3(gray), color.a);
}
`;

// 模糊滤镜（高斯模糊）
const blurShader = `
precision mediump float;
varying vec2 vTexCoord;
uniform sampler2D uTexture;
uniform vec2 uResolution;

void main() {
    vec2 texelSize = 1.0 / uResolution;
    vec4 result = vec4(0.0);
    
    for (int x = -2; x <= 2; x++) {
        for (int y = -2; y <= 2; y++) {
            vec2 offset = vec2(float(x), float(y)) * texelSize;
            result += texture2D(uTexture, vTexCoord + offset);
        }
    }
    
    gl_FragColor = result / 25.0;
}
`;

// 色彩调整
const colorAdjustShader = `
precision mediump float;
varying vec2 vTexCoord;
uniform sampler2D uTexture;
uniform float uBrightness; // -1.0 到 1.0
uniform float uContrast;   // 0.0 到 2.0
uniform float uSaturation; // 0.0 到 2.0

void main() {
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 亮度
    color.rgb += uBrightness;
    
    // 对比度
    color.rgb = (color.rgb - 0.5) * uContrast + 0.5;
    
    // 饱和度
    float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    color.rgb = mix(vec3(gray), color.rgb, uSaturation);
    
    gl_FragColor = color;
}
`;
```

## WebGL 生成视频

### 方式 1：MediaRecorder API（推荐）

```javascript
const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');

// 捕获 Canvas 流
const stream = canvas.captureStream(60); // 60 FPS

// 创建录制器
const recorder = new MediaRecorder(stream, {
    mimeType: 'video/webm;codecs=vp9',
    videoBitsPerSecond: 8000000 // 8 Mbps
});

const chunks = [];
recorder.ondataavailable = e => chunks.push(e.data);

recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    
    // 下载视频
    const a = document.createElement('a');
    a.href = url;
    a.download = 'webgl-video.webm';
    a.click();
};

// 开始录制
recorder.start();

// 渲染动画
let frame = 0;
function animate() {
    renderFrame(frame);
    frame++;
    
    if (frame < 300) { // 5 秒 @ 60fps
        requestAnimationFrame(animate);
    } else {
        recorder.stop(); // 停止录制
    }
}
animate();
```

### 方式 2：帧序列导出 + FFmpeg

```javascript
// 逐帧渲染并保存为图片
async function exportFrameSequence() {
    const totalFrames = 300;
    const frames = [];
    
    for (let i = 0; i < totalFrames; i++) {
        // 渲染当前帧
        renderFrame(i);
        
        // 导出为 Blob
        const blob = await new Promise(resolve => {
            canvas.toBlob(resolve, 'image/png');
        });
        
        frames.push(blob);
        
        // 显示进度
        console.log(`Rendered frame ${i + 1}/${totalFrames}`);
    }
    
    // 使用 FFmpeg（需要服务器端处理）
    // ffmpeg -framerate 60 -i frame_%04d.png -c:v libx264 output.mp4
    
    return frames;
}
```

### 方式 3：WebCodecs API（最新）

```javascript
// 仅支持 Chrome 94+
async function encodeVideo() {
    const canvas = document.getElementById('canvas');
    const gl = canvas.getContext('webgl');
    
    // 创建视频编码器
    const encoder = new VideoEncoder({
        output: (chunk, metadata) => {
            // 保存编码后的数据块
            videoChunks.push(chunk);
        },
        error: e => console.error(e)
    });
    
    // 配置编码器
    encoder.configure({
        codec: 'vp09.00.10.08',
        width: canvas.width,
        height: canvas.height,
        bitrate: 8_000_000,
        framerate: 60
    });
    
    // 逐帧编码
    const totalFrames = 300;
    for (let i = 0; i < totalFrames; i++) {
        renderFrame(i);
        
        // 从 Canvas 创建 VideoFrame
        const frame = new VideoFrame(canvas, {
            timestamp: i * 16666 // 微秒（60fps）
        });
        
        encoder.encode(frame);
        frame.close();
    }
    
    await encoder.flush();
    encoder.close();
    
    // 使用 MP4Mux 等库合成最终视频文件
}
```

## WebGL 实际应用案例

### 1. 剪映 Web 版

```javascript
// 视频时间轴渲染
class VideoTimeline {
    constructor(gl) {
        this.gl = gl;
        this.clips = [];
    }
    
    addClip(videoElement, startTime, duration) {
        const texture = this.createVideoTexture(videoElement);
        this.clips.push({ texture, startTime, duration });
    }
    
    render(currentTime) {
        this.clips.forEach(clip => {
            if (currentTime >= clip.startTime && 
                currentTime < clip.startTime + clip.duration) {
                // 渲染该片段，应用特效
                this.renderClip(clip);
            }
        });
    }
}
```

### 2. Three.js（3D 场景）

```javascript
import * as THREE from 'three';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 16/9, 0.1, 1000);
const renderer = new THREE.WebGLRenderer(); // 内部使用 WebGL

// 添加 3D 模型
const geometry = new THREE.BoxGeometry();
const material = new THREE.MeshPhongMaterial({ color: 0x00ff00 });
const cube = new THREE.Mesh(geometry, material);
scene.add(cube);

// 添加光照
const light = new THREE.DirectionalLight(0xffffff, 1);
scene.add(light);

// 渲染循环
function animate() {
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.01;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
```

### 3. WebGL Globe（3D 地球）

```javascript
// 球体几何
function createSphere(radius, segments) {
    const vertices = [];
    const texCoords = [];
    
    for (let lat = 0; lat <= segments; lat++) {
        const theta = lat * Math.PI / segments;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        
        for (let lon = 0; lon <= segments; lon++) {
            const phi = lon * 2 * Math.PI / segments;
            const sinPhi = Math.sin(phi);
            const cosPhi = Math.cos(phi);
            
            const x = cosPhi * sinTheta;
            const y = cosTheta;
            const z = sinPhi * sinTheta;
            
            vertices.push(radius * x, radius * y, radius * z);
            texCoords.push(1 - lon / segments, 1 - lat / segments);
        }
    }
    
    return { vertices, texCoords };
}

// 加载地球纹理
const earthTexture = loadTexture(gl, 'earth.jpg');
```

### 4. Shadertoy（创意着色器）

```glsl
// 创建酷炫的视觉效果
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec3 col = 0.5 + 0.5 * cos(iTime + uv.xyx + vec3(0, 2, 4));
    fragColor = vec4(col, 1.0);
}
```

## WebGL 性能优化

### 1. 减少状态切换

```javascript
// ❌ 不好：频繁切换着色器
for (let obj of objects) {
    gl.useProgram(obj.program);
    drawObject(obj);
}

// ✅ 好：按着色器分组
const groups = groupByProgram(objects);
for (let [program, objs] of groups) {
    gl.useProgram(program);
    for (let obj of objs) {
        drawObject(obj);
    }
}
```

### 2. 批处理

```javascript
// 合并多个小对象到一个缓冲区
const batchBuffer = new Float32Array(totalVertices * 3);
let offset = 0;

objects.forEach(obj => {
    batchBuffer.set(obj.vertices, offset);
    offset += obj.vertices.length;
});

gl.bufferData(gl.ARRAY_BUFFER, batchBuffer, gl.STATIC_DRAW);
gl.drawArrays(gl.TRIANGLES, 0, totalVertices);
```

### 3. 使用索引缓冲

```javascript
// 顶点复用
const vertices = new Float32Array([
    -1, -1, 0,  // 0
     1, -1, 0,  // 1
     1,  1, 0,  // 2
    -1,  1, 0   // 3
]);

const indices = new Uint16Array([
    0, 1, 2,  // 第一个三角形
    0, 2, 3   // 第二个三角形
]);

const indexBuffer = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
```

### 4. 纹理压缩

```javascript
// 使用压缩纹理格式（需要扩展支持）
const ext = gl.getExtension('WEBGL_compressed_texture_s3tc');
if (ext) {
    gl.compressedTexImage2D(
        gl.TEXTURE_2D,
        0,
        ext.COMPRESSED_RGBA_S3TC_DXT5_EXT,
        width, height, 0,
        compressedData
    );
}
```

## WebGL 常见问题

### 1. 丢失上下文

```javascript
canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    console.log('WebGL context lost');
});

canvas.addEventListener('webglcontextrestored', () => {
    console.log('WebGL context restored');
    reinitializeWebGL(); // 重新初始化
});
```

### 2. 调试工具

- **Spector.js**：WebGL 调试器
- **Chrome DevTools**：查看 WebGL 调用
- **WebGL Inspector**：性能分析

### 3. 降级处理

```javascript
const gl = canvas.getContext('webgl2') || 
           canvas.getContext('webgl') || 
           canvas.getContext('experimental-webgl');

if (!gl) {
    alert('您的浏览器不支持 WebGL');
}
```

## 浏览器支持

| 特性 | Chrome | Firefox | Safari | Edge | 支持率 |
|------|--------|---------|--------|------|--------|
| **WebGL 1** | ✅ 9+ | ✅ 4+ | ✅ 5.1+ | ✅ 11+ | 97% |
| **WebGL 2** | ✅ 56+ | ✅ 51+ | ✅ 15+ | ✅ 79+ | 95% |
| **MediaRecorder** | ✅ 47+ | ✅ 25+ | ✅ 14.1+ | ✅ 79+ | 96% |
| **WebCodecs** | ✅ 94+ | ❌ | ❌ | ✅ 94+ | 67% |

## 学习资源

### 书籍和教程
- **WebGL Programming Guide** - Kouichi Matsuda
- **WebGL Fundamentals** - https://webglfundamentals.org
- **The Book of Shaders** - https://thebookofshaders.com

### 框架和库
- **Three.js** - 最流行的 3D 库
- **Babylon.js** - 游戏引擎
- **PixiJS** - 2D WebGL 渲染器
- **Regl** - 函数式 WebGL 封装

## 总结

WebGL 是 Web 3D 图形和高性能 2D 渲染的核心技术：

- ✅ **GPU 加速**：比 Canvas 2D 快 10-100 倍
- ✅ **3D 渲染**：完整的 3D 场景支持
- ✅ **视频处理**：实时滤镜、特效、绿幕抠像
- ✅ **视频生成**：可录制或导出视频
- ✅ **跨平台**：所有现代浏览器支持

- ⚠️ **学习曲线陡峭**：需要理解图形学基础
- ⚠️ **需要通过 Canvas**：不能独立创建
- ⚠️ **调试困难**：需要专门的调试工具

**选择建议**：
- 简单 2D 图形 → Canvas 2D
- 大量元素或特效 → WebGL（或 PixiJS）
- 3D 场景 → Three.js / Babylon.js
- 视频处理 → WebGL + MediaRecorder
- 照片编辑 → Canvas 2D（简单）或 WebGL（高级）
