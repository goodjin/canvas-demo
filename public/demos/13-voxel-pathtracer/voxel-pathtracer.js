// ==================== 向量和矩阵工具类 ====================
class Vec3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    add(v) {
        return new Vec3(this.x + v.x, this.y + v.y, this.z + v.z);
    }

    sub(v) {
        return new Vec3(this.x - v.x, this.y - v.y, this.z - v.z);
    }

    mul(s) {
        return new Vec3(this.x * s, this.y * s, this.z * s);
    }

    mulVec(v) {
        return new Vec3(this.x * v.x, this.y * v.y, this.z * v.z);
    }

    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    cross(v) {
        return new Vec3(
            this.y * v.z - this.z * v.y,
            this.z * v.x - this.x * v.z,
            this.x * v.y - this.y * v.x
        );
    }

    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    normalize() {
        const len = this.length();
        return len > 0 ? this.mul(1 / len) : new Vec3(0, 0, 0);
    }

    clone() {
        return new Vec3(this.x, this.y, this.z);
    }
}

// ==================== 光线类 ====================
class Ray {
    constructor(origin, direction) {
        this.origin = origin;
        this.direction = direction.normalize();
    }

    at(t) {
        return this.origin.add(this.direction.mul(t));
    }
}

// ==================== 体素类 ====================
class Voxel {
    constructor(x, y, z, color, emission = 0) {
        this.x = Math.floor(x);
        this.y = Math.floor(y);
        this.z = Math.floor(z);
        this.color = color; // Vec3
        this.emission = emission; // 自发光强度
    }

    getKey() {
        return `${this.x},${this.y},${this.z}`;
    }
}

// ==================== 体素路径追踪引擎 ====================
class VoxelPathTracer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { willReadFrequently: true });
        
        // 场景
        this.voxels = new Map();
        this.gridSize = 16;
        
        // 相机
        this.cameraPos = new Vec3(25, 15, 25);
        this.cameraTarget = new Vec3(8, 8, 8);
        this.cameraAngle = 45;
        this.cameraPitch = 30;
        this.cameraDistance = 25;
        
        // 渲染设置
        this.width = 400;
        this.height = 300;
        this.samplesPerFrame = 1;
        this.maxBounces = 4;
        this.skyIntensity = 0.5;
        this.totalSamples = 0;
        
        // 累积缓冲区
        this.accumBuffer = null;
        
        // 效果开关
        this.enableGI = true;
        this.enableAO = true;
        this.enableShadows = true;
        
        // 编辑模式
        this.editMode = 'add';
        this.currentColor = new Vec3(1, 0.3, 0.3);
        
        // 性能统计
        this.rayCount = 0;
        this.renderTime = 0;
        this.lastFrameTime = 0;
        this.fps = 0;
        
        // 自动旋转
        this.autoRotate = false;
        
        this.init();
    }

    init() {
        this.resizeCanvas();
        this.loadCornellBox();
        this.setupEventListeners();
        this.updateCamera();
        this.restartRender();
        this.render();
    }

    resizeCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.accumBuffer = new Float32Array(this.width * this.height * 3);
    }

    // ==================== 场景预设 ====================
    loadCornellBox() {
        this.voxels.clear();
        const s = this.gridSize;
        
        // 地板（白色）
        for (let x = 0; x < s; x++) {
            for (let z = 0; z < s; z++) {
                this.addVoxel(x, 0, z, new Vec3(0.8, 0.8, 0.8));
            }
        }
        
        // 天花板（白色）
        for (let x = 0; x < s; x++) {
            for (let z = 0; z < s; z++) {
                this.addVoxel(x, s - 1, z, new Vec3(0.8, 0.8, 0.8));
            }
        }
        
        // 后墙（白色）
        for (let x = 0; x < s; x++) {
            for (let y = 0; y < s; y++) {
                this.addVoxel(x, y, 0, new Vec3(0.8, 0.8, 0.8));
            }
        }
        
        // 左墙（红色）
        for (let z = 0; z < s; z++) {
            for (let y = 0; y < s; y++) {
                this.addVoxel(0, y, z, new Vec3(0.9, 0.2, 0.2));
            }
        }
        
        // 右墙（绿色）
        for (let z = 0; z < s; z++) {
            for (let y = 0; y < s; y++) {
                this.addVoxel(s - 1, y, z, new Vec3(0.2, 0.9, 0.2));
            }
        }
        
        // 中央立方体（白色）
        for (let x = 5; x <= 7; x++) {
            for (let y = 1; y <= 4; y++) {
                for (let z = 5; z <= 7; z++) {
                    this.addVoxel(x, y, z, new Vec3(0.9, 0.9, 0.9));
                }
            }
        }
        
        // 天花板光源（发光体）
        const lightSize = 3;
        const lightStart = Math.floor(s / 2 - lightSize / 2);
        for (let x = lightStart; x < lightStart + lightSize; x++) {
            for (let z = lightStart; z < lightStart + lightSize; z++) {
                const key = `${x},${s - 1},${z}`;
                if (this.voxels.has(key)) {
                    const voxel = this.voxels.get(key);
                    voxel.emission = 5.0;
                    voxel.color = new Vec3(1, 1, 1);
                }
            }
        }
    }

    loadSculpture() {
        this.voxels.clear();
        const s = this.gridSize;
        const center = s / 2;
        
        // 地板
        for (let x = 0; x < s; x++) {
            for (let z = 0; z < s; z++) {
                this.addVoxel(x, 0, z, new Vec3(0.3, 0.3, 0.35));
            }
        }
        
        // 抽象雕塑（螺旋塔）
        for (let y = 1; y < s - 2; y++) {
            const angle = y * 0.5;
            const radius = 3 + Math.sin(y * 0.3) * 1.5;
            const x = Math.floor(center + Math.cos(angle) * radius);
            const z = Math.floor(center + Math.sin(angle) * radius);
            
            const hue = y / s;
            const color = this.hslToRgb(hue, 0.8, 0.6);
            
            for (let dx = -1; dx <= 1; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    this.addVoxel(x + dx, y, z + dz, color);
                }
            }
        }
        
        // 顶部光源
        for (let x = 6; x < 10; x++) {
            for (let z = 6; z < 10; z++) {
                const voxel = new Voxel(x, s - 1, z, new Vec3(1, 0.9, 0.8), 3.0);
                this.voxels.set(voxel.getKey(), voxel);
            }
        }
    }

    loadTemple() {
        this.voxels.clear();
        const s = this.gridSize;
        
        // 地板（石砖）
        for (let x = 0; x < s; x++) {
            for (let z = 0; z < s; z++) {
                const checker = (x + z) % 2 === 0;
                const color = checker ? new Vec3(0.5, 0.5, 0.5) : new Vec3(0.4, 0.4, 0.4);
                this.addVoxel(x, 0, z, color);
            }
        }
        
        // 四根柱子
        const pillarPositions = [
            [3, 3], [12, 3], [3, 12], [12, 12]
        ];
        
        for (const [px, pz] of pillarPositions) {
            for (let y = 1; y < s - 2; y++) {
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dz = -1; dz <= 1; dz++) {
                        this.addVoxel(px + dx, y, pz + dz, new Vec3(0.7, 0.6, 0.5));
                    }
                }
            }
        }
        
        // 中央祭坛
        for (let x = 6; x <= 9; x++) {
            for (let z = 6; z <= 9; z++) {
                this.addVoxel(x, 1, z, new Vec3(0.8, 0.7, 0.3));
                this.addVoxel(x, 2, z, new Vec3(0.9, 0.8, 0.4));
                if (x >= 7 && x <= 8 && z >= 7 && z <= 8) {
                    const voxel = new Voxel(x, 3, z, new Vec3(1, 0.9, 0.5), 2.0);
                    this.voxels.set(voxel.getKey(), voxel);
                }
            }
        }
    }

    loadCity() {
        this.voxels.clear();
        const s = this.gridSize;
        
        // 地板（街道）
        for (let x = 0; x < s; x++) {
            for (let z = 0; z < s; z++) {
                this.addVoxel(x, 0, z, new Vec3(0.2, 0.2, 0.25));
            }
        }
        
        // 生成随机建筑
        const buildings = 12;
        for (let i = 0; i < buildings; i++) {
            const bx = Math.floor(Math.random() * (s - 4)) + 1;
            const bz = Math.floor(Math.random() * (s - 4)) + 1;
            const bw = Math.floor(Math.random() * 3) + 2;
            const bd = Math.floor(Math.random() * 3) + 2;
            const bh = Math.floor(Math.random() * 8) + 3;
            
            const hue = Math.random();
            const color = this.hslToRgb(hue, 0.4, 0.5);
            
            for (let x = bx; x < bx + bw && x < s; x++) {
                for (let z = bz; z < bz + bd && z < s; z++) {
                    for (let y = 1; y <= bh && y < s; y++) {
                        this.addVoxel(x, y, z, color);
                    }
                    
                    // 顶部窗户（发光）
                    if (Math.random() > 0.7) {
                        const voxel = new Voxel(x, bh, z, new Vec3(1, 1, 0.8), 1.5);
                        this.voxels.set(voxel.getKey(), voxel);
                    }
                }
            }
        }
    }

    loadCrystal() {
        this.voxels.clear();
        const s = this.gridSize;
        const center = s / 2;
        
        // 洞穴墙壁
        for (let x = 0; x < s; x++) {
            for (let y = 0; y < s; y++) {
                for (let z = 0; z < s; z++) {
                    const dx = x - center;
                    const dy = y - center;
                    const dz = z - center;
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    
                    if (dist > center - 2 && dist < center) {
                        this.addVoxel(x, y, z, new Vec3(0.2, 0.15, 0.2));
                    }
                }
            }
        }
        
        // 水晶簇
        const crystals = 8;
        for (let i = 0; i < crystals; i++) {
            const angle = (i / crystals) * Math.PI * 2;
            const radius = 4;
            const cx = Math.floor(center + Math.cos(angle) * radius);
            const cz = Math.floor(center + Math.sin(angle) * radius);
            const cy = Math.floor(center);
            
            const hue = i / crystals;
            const color = this.hslToRgb(hue, 0.9, 0.6);
            
            // 水晶柱
            for (let y = 0; y < 5; y++) {
                const size = Math.max(1, 3 - y);
                for (let dx = -size; dx <= size; dx++) {
                    for (let dz = -size; dz <= size; dz++) {
                        if (Math.abs(dx) + Math.abs(dz) <= size) {
                            const voxel = new Voxel(cx + dx, cy + y, cz + dz, color, 1.0);
                            this.voxels.set(voxel.getKey(), voxel);
                        }
                    }
                }
            }
        }
    }

    addVoxel(x, y, z, color, emission = 0) {
        const voxel = new Voxel(x, y, z, color, emission);
        this.voxels.set(voxel.getKey(), voxel);
    }

    // ==================== 光线行进算法（DDA）====================
    rayMarch(ray) {
        // DDA 体素遍历算法
        let x = Math.floor(ray.origin.x);
        let y = Math.floor(ray.origin.y);
        let z = Math.floor(ray.origin.z);
        
        const stepX = ray.direction.x > 0 ? 1 : -1;
        const stepY = ray.direction.y > 0 ? 1 : -1;
        const stepZ = ray.direction.z > 0 ? 1 : -1;
        
        const tDeltaX = Math.abs(1 / ray.direction.x);
        const tDeltaY = Math.abs(1 / ray.direction.y);
        const tDeltaZ = Math.abs(1 / ray.direction.z);
        
        let tMaxX = tDeltaX * (stepX > 0 ? (x + 1 - ray.origin.x) : (ray.origin.x - x));
        let tMaxY = tDeltaY * (stepY > 0 ? (y + 1 - ray.origin.y) : (ray.origin.y - y));
        let tMaxZ = tDeltaZ * (stepZ > 0 ? (z + 1 - ray.origin.z) : (ray.origin.z - z));
        
        let normal = null;
        let maxSteps = 100;
        
        while (maxSteps-- > 0) {
            const key = `${x},${y},${z}`;
            if (this.voxels.has(key)) {
                return {
                    hit: true,
                    voxel: this.voxels.get(key),
                    normal: normal,
                    position: new Vec3(x + 0.5, y + 0.5, z + 0.5)
                };
            }
            
            // 找出下一步
            if (tMaxX < tMaxY) {
                if (tMaxX < tMaxZ) {
                    x += stepX;
                    tMaxX += tDeltaX;
                    normal = new Vec3(-stepX, 0, 0);
                } else {
                    z += stepZ;
                    tMaxZ += tDeltaZ;
                    normal = new Vec3(0, 0, -stepZ);
                }
            } else {
                if (tMaxY < tMaxZ) {
                    y += stepY;
                    tMaxY += tDeltaY;
                    normal = new Vec3(0, -stepY, 0);
                } else {
                    z += stepZ;
                    tMaxZ += tDeltaZ;
                    normal = new Vec3(0, 0, -stepZ);
                }
            }
            
            // 出界检查
            if (x < -5 || x > this.gridSize + 5 || 
                y < -5 || y > this.gridSize + 5 || 
                z < -5 || z > this.gridSize + 5) {
                break;
            }
        }
        
        return { hit: false };
    }

    // ==================== 路径追踪核心算法 ====================
    traceRay(ray, depth = 0) {
        this.rayCount++;
        
        if (depth >= this.maxBounces) {
            return this.getSkyColor(ray.direction);
        }
        
        const hit = this.rayMarch(ray);
        
        if (!hit.hit) {
            return this.getSkyColor(ray.direction);
        }
        
        const voxel = hit.voxel;
        
        // 发光体直接返回
        if (voxel.emission > 0) {
            return voxel.color.mul(voxel.emission);
        }
        
        // 漫反射材质
        const albedo = voxel.color;
        
        // 生成随机半球方向（重要性采样）
        const randomDir = this.randomHemisphere(hit.normal);
        const newRay = new Ray(hit.position.add(randomDir.mul(0.01)), randomDir);
        
        // 递归追踪
        const incomingLight = this.traceRay(newRay, depth + 1);
        
        // 朗伯特漫反射 BRDF
        const cosTheta = Math.max(0, hit.normal.dot(randomDir));
        
        // 渲染方程：Lo = Le + BRDF * Li * cosθ
        return albedo.mulVec(incomingLight).mul(cosTheta * 2.0);
    }

    // 天空颜色（环境光）
    getSkyColor(direction) {
        const t = direction.y * 0.5 + 0.5;
        const top = new Vec3(0.5, 0.7, 1.0);
        const bottom = new Vec3(1.0, 1.0, 1.0);
        return top.mul(t).add(bottom.mul(1 - t)).mul(this.skyIntensity);
    }

    // 随机半球采样（余弦加权）
    randomHemisphere(normal) {
        // 生成均匀半球分布
        const u1 = Math.random();
        const u2 = Math.random();
        
        const r = Math.sqrt(u1);
        const theta = 2 * Math.PI * u2;
        
        const x = r * Math.cos(theta);
        const z = r * Math.sin(theta);
        const y = Math.sqrt(Math.max(0, 1 - u1));
        
        // 构建局部坐标系
        const w = normal;
        const a = Math.abs(w.x) > 0.9 ? new Vec3(0, 1, 0) : new Vec3(1, 0, 0);
        const u = a.cross(w).normalize();
        const v = w.cross(u);
        
        // 转换到世界坐标
        return u.mul(x).add(v.mul(z)).add(w.mul(y)).normalize();
    }

    // ==================== 相机系统 ====================
    updateCamera() {
        const angleRad = (this.cameraAngle * Math.PI) / 180;
        const pitchRad = (this.cameraPitch * Math.PI) / 180;
        
        const target = new Vec3(this.gridSize / 2, this.gridSize / 2, this.gridSize / 2);
        
        this.cameraPos = new Vec3(
            target.x + this.cameraDistance * Math.cos(pitchRad) * Math.cos(angleRad),
            target.y + this.cameraDistance * Math.sin(pitchRad),
            target.z + this.cameraDistance * Math.cos(pitchRad) * Math.sin(angleRad)
        );
        
        this.cameraTarget = target;
    }

    getCameraRay(x, y) {
        // 归一化屏幕坐标
        const u = (x / this.width) * 2 - 1;
        const v = 1 - (y / this.height) * 2;
        
        // 相机坐标系
        const forward = this.cameraTarget.sub(this.cameraPos).normalize();
        const right = forward.cross(new Vec3(0, 1, 0)).normalize();
        const up = right.cross(forward);
        
        // FOV
        const fov = 60 * Math.PI / 180;
        const aspect = this.width / this.height;
        const halfHeight = Math.tan(fov / 2);
        const halfWidth = aspect * halfHeight;
        
        // 光线方向
        const direction = forward
            .add(right.mul(u * halfWidth))
            .add(up.mul(v * halfHeight))
            .normalize();
        
        return new Ray(this.cameraPos, direction);
    }

    // ==================== 渲染循环 ====================
    render() {
        const startTime = performance.now();
        
        // 自动旋转
        if (this.autoRotate) {
            this.cameraAngle += 0.5;
            if (this.cameraAngle >= 360) this.cameraAngle -= 360;
            this.updateCamera();
            this.restartRender();
            document.getElementById('angle-value').textContent = Math.round(this.cameraAngle) + '°';
            document.getElementById('camera-angle').value = this.cameraAngle;
        }
        
        // 渐进式路径追踪
        this.rayCount = 0;
        
        for (let sample = 0; sample < this.samplesPerFrame; sample++) {
            for (let y = 0; y < this.height; y++) {
                for (let x = 0; x < this.width; x++) {
                    // 抗锯齿：随机偏移
                    const jitterX = x + Math.random() - 0.5;
                    const jitterY = y + Math.random() - 0.5;
                    
                    const ray = this.getCameraRay(jitterX, jitterY);
                    const color = this.traceRay(ray);
                    
                    // 累积到缓冲区
                    const idx = (y * this.width + x) * 3;
                    this.accumBuffer[idx] += color.x;
                    this.accumBuffer[idx + 1] += color.y;
                    this.accumBuffer[idx + 2] += color.z;
                }
            }
            this.totalSamples++;
        }
        
        // 显示累积结果
        const imageData = this.ctx.createImageData(this.width, this.height);
        for (let i = 0; i < this.width * this.height; i++) {
            const scale = 1 / this.totalSamples;
            
            // Gamma 校正
            const r = Math.sqrt(this.accumBuffer[i * 3] * scale);
            const g = Math.sqrt(this.accumBuffer[i * 3 + 1] * scale);
            const b = Math.sqrt(this.accumBuffer[i * 3 + 2] * scale);
            
            imageData.data[i * 4] = Math.min(255, r * 255);
            imageData.data[i * 4 + 1] = Math.min(255, g * 255);
            imageData.data[i * 4 + 2] = Math.min(255, b * 255);
            imageData.data[i * 4 + 3] = 255;
        }
        
        this.ctx.putImageData(imageData, 0, 0);
        
        // 更新统计
        this.renderTime = performance.now() - startTime;
        const currentTime = performance.now();
        this.fps = Math.round(1000 / (currentTime - this.lastFrameTime));
        this.lastFrameTime = currentTime;
        
        this.updateStats();
        
        requestAnimationFrame(() => this.render());
    }

    restartRender() {
        this.totalSamples = 0;
        this.accumBuffer.fill(0);
    }

    updateStats() {
        document.getElementById('samples').textContent = this.totalSamples;
        document.getElementById('render-time').textContent = Math.round(this.renderTime) + 'ms';
        document.getElementById('ray-count').textContent = this.rayCount.toLocaleString();
        document.getElementById('voxel-count').textContent = this.voxels.size;
        document.getElementById('fps').textContent = this.fps;
        
        // 进度条
        const progress = Math.min(100, (this.totalSamples / 500) * 100);
        document.getElementById('progress').style.width = progress + '%';
    }

    // ==================== 工具函数 ====================
    hslToRgb(h, s, l) {
        let r, g, b;
        
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        
        return new Vec3(r, g, b);
    }

    hexToVec3(hex) {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return new Vec3(r, g, b);
    }

    // ==================== 事件处理 ====================
    setupEventListeners() {
        // 场景选择
        document.getElementById('scene-select').addEventListener('change', (e) => {
            // 仅更新选择，不加载
        });
        
        document.getElementById('load-scene').addEventListener('click', () => {
            const scene = document.getElementById('scene-select').value;
            switch (scene) {
                case 'cornell': this.loadCornellBox(); break;
                case 'sculpture': this.loadSculpture(); break;
                case 'temple': this.loadTemple(); break;
                case 'city': this.loadCity(); break;
                case 'crystal': this.loadCrystal(); break;
            }
            this.restartRender();
        });
        
        // 分辨率
        document.getElementById('resolution').addEventListener('input', (e) => {
            const resolutions = [
                [200, 150],
                [400, 300],
                [600, 450],
                [800, 600]
            ];
            const res = resolutions[e.target.value - 1];
            this.width = res[0];
            this.height = res[1];
            document.getElementById('res-value').textContent = `${res[0]}x${res[1]}`;
            this.resizeCanvas();
            this.restartRender();
        });
        
        // 采样数
        document.getElementById('samples-per-frame').addEventListener('input', (e) => {
            this.samplesPerFrame = parseInt(e.target.value);
            document.getElementById('spp-value').textContent = e.target.value;
        });
        
        // 弹射次数
        document.getElementById('max-bounces').addEventListener('input', (e) => {
            this.maxBounces = parseInt(e.target.value);
            document.getElementById('bounces-value').textContent = e.target.value;
            this.restartRender();
        });
        
        // 天空亮度
        document.getElementById('sky-intensity').addEventListener('input', (e) => {
            this.skyIntensity = parseFloat(e.target.value);
            document.getElementById('sky-value').textContent = e.target.value;
            this.restartRender();
        });
        
        // 相机控制
        document.getElementById('camera-angle').addEventListener('input', (e) => {
            this.cameraAngle = parseFloat(e.target.value);
            document.getElementById('angle-value').textContent = Math.round(this.cameraAngle) + '°';
            this.updateCamera();
            this.restartRender();
        });
        
        document.getElementById('camera-pitch').addEventListener('input', (e) => {
            this.cameraPitch = parseFloat(e.target.value);
            document.getElementById('pitch-value').textContent = Math.round(this.cameraPitch) + '°';
            this.updateCamera();
            this.restartRender();
        });
        
        document.getElementById('camera-distance').addEventListener('input', (e) => {
            this.cameraDistance = parseFloat(e.target.value);
            document.getElementById('dist-value').textContent = e.target.value;
            this.updateCamera();
            this.restartRender();
        });
        
        document.getElementById('auto-rotate').addEventListener('change', (e) => {
            this.autoRotate = e.target.checked;
        });
        
        // 颜色选择
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentColor = this.hexToVec3(e.target.dataset.color);
            });
        });
        
        // 编辑工具
        document.getElementById('add-voxel').addEventListener('click', () => {
            this.editMode = 'add';
            alert('点击画布添加体素（功能演示，实际需要完整的拾取系统）');
        });
        
        document.getElementById('remove-voxel').addEventListener('click', () => {
            this.editMode = 'remove';
            alert('点击画布删除体素（功能演示）');
        });
        
        document.getElementById('clear-scene').addEventListener('click', () => {
            if (confirm('确定要清空场景吗？')) {
                this.voxels.clear();
                this.restartRender();
            }
        });
        
        document.getElementById('restart-render').addEventListener('click', () => {
            this.restartRender();
        });
        
        // 效果开关
        document.getElementById('enable-gi').addEventListener('change', (e) => {
            this.enableGI = e.target.checked;
            this.restartRender();
        });
        
        document.getElementById('enable-ao').addEventListener('change', (e) => {
            this.enableAO = e.target.checked;
            this.restartRender();
        });
        
        document.getElementById('enable-shadows').addEventListener('change', (e) => {
            this.enableShadows = e.target.checked;
            this.restartRender();
        });
    }
}

// ==================== 启动应用 ====================
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvas');
    const tracer = new VoxelPathTracer(canvas);

    const perfPanel = new UIComponents.PerformancePanel();
    setInterval(() => {
        perfPanel.setStat('采样', tracer.totalSamples);
        perfPanel.setStat('光线', tracer.rayCount.toLocaleString());
        perfPanel.setStat('体素', tracer.voxels.size);
        perfPanel.setStat('FPS', tracer.fps);
        perfPanel.setStat('弹射', tracer.maxBounces);
    }, 1000);
});
