// ==================== 体积云渲染引擎 ====================
// 使用 WebGL 2.0 实现实时体积云渲染

class VolumetricClouds {
    constructor(canvas) {
        this.canvas = canvas;
        
        // WebGL 上下文
        this.gl = canvas.getContext('webgl2', {
            antialias: false,
            alpha: false,
            preserveDrawingBuffer: false,
            powerPreference: 'high-performance'
        });
        
        if (!this.gl) {
            alert('需要 WebGL 2.0 支持！请使用最新版浏览器。');
            return;
        }
        
        // 渲染参数
        this.width = 1200;
        this.height = 800;
        this.resolutionScale = 1.0;
        
        // 云层参数
        this.cloudCoverage = 0.5;
        this.cloudDensity = 1.0;
        this.cloudAltitude = 1500;
        this.cloudThickness = 1000;
        this.windSpeed = 5;
        
        // 光照参数
        this.sunAngle = 45;
        this.sunAzimuth = 0;
        this.lightIntensity = 1.5;
        this.ambientIntensity = 0.3;
        this.enableGodRays = true;
        
        // 渲染质量
        this.marchSteps = 64;
        this.lightSteps = 6;
        this.detailLevel = 5;
        
        // 相机
        this.cameraPos = [0, 1000, 3000];
        this.cameraRotation = [0, 0.3];
        this.autoRotate = false;
        this.autoTime = false;
        
        // 时间
        this.time = 0;
        this.startTime = Date.now();
        
        // 统计
        this.fps = 0;
        this.frameCount = 0;
        this.lastFrameTime = performance.now();
        
        this.init();
    }

    init() {
        this.resizeCanvas();
        this.initShaders();
        this.initBuffers();
        this.initNoiseTexture();
        this.setupEventListeners();
        this.setupMouseControls();
        this.render();
    }

    resizeCanvas() {
        this.canvas.width = this.width * this.resolutionScale;
        this.canvas.height = this.height * this.resolutionScale;
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    // ==================== 着色器 ====================
    getVertexShader() {
        return `#version 300 es
        in vec2 a_position;
        out vec2 v_uv;
        
        void main() {
            v_uv = a_position * 0.5 + 0.5;
            gl_Position = vec4(a_position, 0.0, 1.0);
        }
        `;
    }

    getFragmentShader() {
        return `#version 300 es
        precision highp float;
        
        in vec2 v_uv;
        out vec4 fragColor;
        
        uniform vec2 u_resolution;
        uniform float u_time;
        uniform vec3 u_cameraPos;
        uniform vec2 u_cameraRot;
        
        // 云层参数
        uniform float u_coverage;
        uniform float u_density;
        uniform float u_altitude;
        uniform float u_thickness;
        uniform float u_windSpeed;
        
        // 光照
        uniform float u_sunAngle;
        uniform float u_sunAzimuth;
        uniform float u_lightIntensity;
        uniform float u_ambient;
        uniform bool u_godRays;
        
        // 质量
        uniform int u_marchSteps;
        uniform int u_lightSteps;
        uniform int u_detailLevel;
        
        // 噪声纹理
        uniform sampler2D u_noiseTexture;
        
        const float PI = 3.14159265359;
        const float EARTH_RADIUS = 6371000.0;
        const float ATMOSPHERE_RADIUS = 6471000.0;
        
        // ==================== 噪声函数 ====================
        
        // 3D Perlin Noise
        float hash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        
        float noise3D(vec3 x) {
            vec3 p = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            
            float n = p.x + p.y * 157.0 + 113.0 * p.z;
            return mix(
                mix(mix(hash(p + vec3(0, 0, 0)), hash(p + vec3(1, 0, 0)), f.x),
                    mix(hash(p + vec3(0, 1, 0)), hash(p + vec3(1, 1, 0)), f.x), f.y),
                mix(mix(hash(p + vec3(0, 0, 1)), hash(p + vec3(1, 0, 1)), f.x),
                    mix(hash(p + vec3(0, 1, 1)), hash(p + vec3(1, 1, 1)), f.x), f.y),
                f.z);
        }
        
        // 分形布朗运动（FBM）
        float fbm(vec3 p, int octaves) {
            float value = 0.0;
            float amplitude = 0.5;
            float frequency = 1.0;
            
            for (int i = 0; i < 8; i++) {
                if (i >= octaves) break;
                value += amplitude * noise3D(p * frequency);
                frequency *= 2.0;
                amplitude *= 0.5;
            }
            
            return value;
        }
        
        // Worley Noise (Cellular)
        float worley(vec3 p) {
            vec3 id = floor(p);
            vec3 fd = fract(p);
            
            float minDist = 1.0;
            
            for (int x = -1; x <= 1; x++) {
                for (int y = -1; y <= 1; y++) {
                    for (int z = -1; z <= 1; z++) {
                        vec3 coord = vec3(float(x), float(y), float(z));
                        vec3 cellId = id + coord;
                        vec3 cellPoint = vec3(
                            hash(cellId),
                            hash(cellId + 17.0),
                            hash(cellId + 31.0)
                        );
                        
                        vec3 diff = coord + cellPoint - fd;
                        float dist = length(diff);
                        minDist = min(minDist, dist);
                    }
                }
            }
            
            return minDist;
        }
        
        // ==================== 云层密度函数 ====================
        float getCloudDensity(vec3 pos) {
            // 高度衰减
            float heightGradient = smoothstep(u_altitude, u_altitude + 100.0, pos.y);
            heightGradient *= 1.0 - smoothstep(u_altitude + u_thickness - 200.0, u_altitude + u_thickness, pos.y);
            
            if (heightGradient < 0.01) return 0.0;
            
            // 风的影响
            vec3 windOffset = vec3(u_time * u_windSpeed * 0.1, 0.0, u_time * u_windSpeed * 0.05);
            vec3 samplePos = pos * 0.0003 + windOffset;
            
            // 基础形状（低频噪声）
            float lowFreq = fbm(samplePos * 0.5, 4);
            
            // 覆盖率控制
            float coverage = u_coverage;
            lowFreq = smoothstep(coverage - 0.1, coverage + 0.1, lowFreq);
            
            if (lowFreq < 0.01) return 0.0;
            
            // 高频细节
            float highFreq = fbm(samplePos * 4.0, u_detailLevel);
            
            // Worley 噪声（模拟云的边缘）
            float worleyNoise = 1.0 - worley(samplePos * 2.0);
            
            // 组合
            float density = lowFreq;
            density *= mix(1.0, highFreq, 0.5);
            density *= mix(0.8, 1.0, worleyNoise);
            density *= heightGradient;
            density *= u_density;
            
            return clamp(density, 0.0, 1.0);
        }
        
        // ==================== 光照计算 ====================
        vec3 getSunDirection() {
            float angleRad = radians(u_sunAngle);
            float azimuthRad = radians(u_sunAzimuth);
            
            return normalize(vec3(
                cos(angleRad) * cos(azimuthRad),
                sin(angleRad),
                cos(angleRad) * sin(azimuthRad)
            ));
        }
        
        // Henyey-Greenstein 相位函数
        float henyeyGreenstein(float cosTheta, float g) {
            float g2 = g * g;
            return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * cosTheta, 1.5));
        }
        
        // 计算光照（光线行进到太阳）
        float lightMarch(vec3 pos, vec3 lightDir) {
            float totalDensity = 0.0;
            float stepSize = u_thickness / float(u_lightSteps);
            
            for (int i = 0; i < 16; i++) {
                if (i >= u_lightSteps) break;
                
                pos += lightDir * stepSize;
                
                // 超出云层范围
                if (pos.y > u_altitude + u_thickness || pos.y < u_altitude) break;
                
                float density = getCloudDensity(pos);
                totalDensity += density * stepSize * 0.001;
            }
            
            // Beer-Lambert 定律（光的衰减）
            return exp(-totalDensity * u_lightIntensity);
        }
        
        // ==================== 大气散射 ====================
        vec3 atmosphereColor(vec3 dir, vec3 sunDir) {
            float cosTheta = dot(dir, sunDir);
            
            // Rayleigh 散射（蓝天）
            vec3 rayleigh = vec3(0.3, 0.5, 1.0) * (1.0 + cosTheta * cosTheta);
            
            // Mie 散射（日晕）
            float mie = pow(max(0.0, cosTheta), 8.0);
            
            // 太阳颜色
            vec3 sunColor = vec3(1.0, 0.9, 0.7);
            
            // 根据太阳高度调整颜色
            float sunHeight = sunDir.y;
            vec3 skyColor = mix(
                vec3(1.0, 0.6, 0.3),  // 日出/日落
                vec3(0.5, 0.7, 1.0),  // 正午
                smoothstep(0.0, 0.5, sunHeight)
            );
            
            return skyColor * rayleigh * u_ambient + sunColor * mie * 0.5;
        }
        
        // ==================== 主光线行进 ====================
        vec4 raymarch(vec3 ro, vec3 rd, vec3 sunDir) {
            // 计算云层包围盒交点
            float tMin = max(0.0, (u_altitude - ro.y) / rd.y);
            float tMax = (u_altitude + u_thickness - ro.y) / rd.y;
            
            if (tMax < 0.0 || tMin > tMax) {
                // 未击中云层，返回天空颜色
                return vec4(atmosphereColor(rd, sunDir), 0.0);
            }
            
            // 光线行进
            float t = tMin;
            float stepSize = (tMax - tMin) / float(u_marchSteps);
            
            float transmittance = 1.0;
            vec3 scatteredLight = vec3(0.0);
            
            for (int i = 0; i < 256; i++) {
                if (i >= u_marchSteps) break;
                if (transmittance < 0.01) break;
                
                vec3 pos = ro + rd * t;
                float density = getCloudDensity(pos);
                
                if (density > 0.01) {
                    // 计算光照
                    float lightEnergy = lightMarch(pos, sunDir);
                    
                    // 相位函数（前向散射）
                    float cosTheta = dot(rd, sunDir);
                    float phase = henyeyGreenstein(cosTheta, 0.3);
                    
                    // 散射光
                    vec3 sunColor = vec3(1.0, 0.95, 0.85) * u_lightIntensity;
                    vec3 ambient = vec3(0.5, 0.6, 0.7) * u_ambient;
                    
                    vec3 light = (sunColor * lightEnergy * phase + ambient) * density;
                    
                    // 累积
                    float absorb = exp(-density * stepSize * 0.05);
                    scatteredLight += light * transmittance * (1.0 - absorb);
                    transmittance *= absorb;
                }
                
                t += stepSize;
            }
            
            // 上帝之光效果
            if (u_godRays && transmittance > 0.1) {
                float godRay = max(0.0, dot(rd, sunDir));
                godRay = pow(godRay, 4.0);
                scatteredLight += vec3(1.0, 0.9, 0.7) * godRay * transmittance * 0.3;
            }
            
            // 背景天空
            vec3 background = atmosphereColor(rd, sunDir);
            vec3 finalColor = scatteredLight + background * transmittance;
            
            return vec4(finalColor, 1.0 - transmittance);
        }
        
        // ==================== 相机矩阵 ====================
        mat3 getCameraMatrix(vec3 pos, vec3 target) {
            vec3 forward = normalize(target - pos);
            vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
            vec3 up = cross(right, forward);
            return mat3(right, up, forward);
        }
        
        // ==================== 主函数 ====================
        void main() {
            // 归一化屏幕坐标
            vec2 uv = (gl_FragCoord.xy / u_resolution - 0.5) * 2.0;
            uv.x *= u_resolution.x / u_resolution.y;
            
            // 相机设置
            vec3 ro = u_cameraPos;
            
            // 根据旋转角度计算目标点
            float yaw = u_cameraRot.x;
            float pitch = u_cameraRot.y;
            
            vec3 target = ro + vec3(
                cos(pitch) * sin(yaw),
                sin(pitch),
                cos(pitch) * cos(yaw)
            ) * 1000.0;
            
            mat3 cam = getCameraMatrix(ro, target);
            
            // FOV
            float fov = 60.0;
            float focalLength = 1.0 / tan(radians(fov) * 0.5);
            vec3 rd = normalize(cam * vec3(uv, focalLength));
            
            // 太阳方向
            vec3 sunDir = getSunDirection();
            
            // 光线追踪
            vec4 cloud = raymarch(ro, rd, sunDir);
            
            // Tone Mapping
            vec3 color = cloud.rgb;
            color = color / (color + 1.0);  // Reinhard
            
            // Gamma 校正
            color = pow(color, vec3(1.0 / 2.2));
            
            fragColor = vec4(color, 1.0);
        }
        `;
    }

    // ==================== 着色器初始化 ====================
    initShaders() {
        const gl = this.gl;
        
        const vertexShader = this.compileShader(gl.VERTEX_SHADER, this.getVertexShader());
        const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, this.getFragmentShader());
        
        this.program = gl.createProgram();
        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);
        
        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            console.error('Program link failed:', gl.getProgramInfoLog(this.program));
            return;
        }
        
        gl.useProgram(this.program);
        
        // 获取 uniform 位置
        this.uniforms = {
            resolution: gl.getUniformLocation(this.program, 'u_resolution'),
            time: gl.getUniformLocation(this.program, 'u_time'),
            cameraPos: gl.getUniformLocation(this.program, 'u_cameraPos'),
            cameraRot: gl.getUniformLocation(this.program, 'u_cameraRot'),
            coverage: gl.getUniformLocation(this.program, 'u_coverage'),
            density: gl.getUniformLocation(this.program, 'u_density'),
            altitude: gl.getUniformLocation(this.program, 'u_altitude'),
            thickness: gl.getUniformLocation(this.program, 'u_thickness'),
            windSpeed: gl.getUniformLocation(this.program, 'u_windSpeed'),
            sunAngle: gl.getUniformLocation(this.program, 'u_sunAngle'),
            sunAzimuth: gl.getUniformLocation(this.program, 'u_sunAzimuth'),
            lightIntensity: gl.getUniformLocation(this.program, 'u_lightIntensity'),
            ambient: gl.getUniformLocation(this.program, 'u_ambient'),
            godRays: gl.getUniformLocation(this.program, 'u_godRays'),
            marchSteps: gl.getUniformLocation(this.program, 'u_marchSteps'),
            lightSteps: gl.getUniformLocation(this.program, 'u_lightSteps'),
            detailLevel: gl.getUniformLocation(this.program, 'u_detailLevel'),
            noiseTexture: gl.getUniformLocation(this.program, 'u_noiseTexture')
        };
    }

    compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile failed:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        
        return shader;
    }

    initBuffers() {
        const gl = this.gl;
        
        const positions = new Float32Array([
            -1, -1,
             1, -1,
            -1,  1,
             1,  1
        ]);
        
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
        
        const posLoc = gl.getAttribLocation(this.program, 'a_position');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    }

    initNoiseTexture() {
        // 简化版：可以预生成更复杂的噪声纹理
        const gl = this.gl;
        this.noiseTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.noiseTexture);
        
        const size = 256;
        const data = new Uint8Array(size * size * 4);
        for (let i = 0; i < size * size; i++) {
            data[i * 4] = Math.random() * 255;
            data[i * 4 + 1] = Math.random() * 255;
            data[i * 4 + 2] = Math.random() * 255;
            data[i * 4 + 3] = 255;
        }
        
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    }

    // ==================== 渲染循环 ====================
    render() {
        const gl = this.gl;
        const startTime = performance.now();
        
        this.time = (Date.now() - this.startTime) / 1000;
        
        // 自动旋转
        if (this.autoRotate) {
            this.cameraRotation[0] += 0.003;
        }
        
        // 时间流逝
        if (this.autoTime) {
            this.sunAngle = 45 + Math.sin(this.time * 0.2) * 30;
            document.getElementById('sun-angle').value = this.sunAngle;
            document.getElementById('sun-angle-value').textContent = Math.round(this.sunAngle) + '°';
        }
        
        // 设置 uniforms
        gl.useProgram(this.program);
        gl.uniform2f(this.uniforms.resolution, this.canvas.width, this.canvas.height);
        gl.uniform1f(this.uniforms.time, this.time);
        gl.uniform3fv(this.uniforms.cameraPos, this.cameraPos);
        gl.uniform2fv(this.uniforms.cameraRot, this.cameraRotation);
        gl.uniform1f(this.uniforms.coverage, this.cloudCoverage);
        gl.uniform1f(this.uniforms.density, this.cloudDensity);
        gl.uniform1f(this.uniforms.altitude, this.cloudAltitude);
        gl.uniform1f(this.uniforms.thickness, this.cloudThickness);
        gl.uniform1f(this.uniforms.windSpeed, this.windSpeed);
        gl.uniform1f(this.uniforms.sunAngle, this.sunAngle);
        gl.uniform1f(this.uniforms.sunAzimuth, this.sunAzimuth);
        gl.uniform1f(this.uniforms.lightIntensity, this.lightIntensity);
        gl.uniform1f(this.uniforms.ambient, this.ambientIntensity);
        gl.uniform1i(this.uniforms.godRays, this.enableGodRays ? 1 : 0);
        gl.uniform1i(this.uniforms.marchSteps, this.marchSteps);
        gl.uniform1i(this.uniforms.lightSteps, this.lightSteps);
        gl.uniform1i(this.uniforms.detailLevel, this.detailLevel);
        
        // 绑定纹理
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.noiseTexture);
        gl.uniform1i(this.uniforms.noiseTexture, 0);
        
        // 渲染
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        
        // 统计
        const renderTime = performance.now() - startTime;
        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastFrameTime;
        this.fps = Math.round(1000 / deltaTime);
        this.lastFrameTime = currentTime;
        
        this.updateStats();
        
        requestAnimationFrame(() => this.render());
    }

    updateStats() {
        document.getElementById('fps').textContent = this.fps;
        document.getElementById('march-steps').textContent = this.marchSteps;
        document.getElementById('density-samples').textContent = (this.marchSteps * this.detailLevel) + 'K';
        document.getElementById('light-samples').textContent = (this.marchSteps * this.lightSteps) + 'K';
        document.getElementById('noise-layers').textContent = this.detailLevel;
        
        const quality = this.marchSteps >= 96 ? 'Ultra' : this.marchSteps >= 64 ? 'High' : 'Medium';
        document.getElementById('quality').textContent = quality;
    }

    // ==================== 天气预设 ====================
    loadWeather(type) {
        switch (type) {
            case 'sunny':
                this.cloudCoverage = 0.2;
                this.cloudDensity = 0.5;
                this.lightIntensity = 2.0;
                break;
            case 'partly-cloudy':
                this.cloudCoverage = 0.5;
                this.cloudDensity = 1.0;
                this.lightIntensity = 1.5;
                break;
            case 'overcast':
                this.cloudCoverage = 0.8;
                this.cloudDensity = 1.5;
                this.lightIntensity = 0.8;
                break;
            case 'stormy':
                this.cloudCoverage = 0.9;
                this.cloudDensity = 2.5;
                this.lightIntensity = 0.5;
                this.windSpeed = 15;
                break;
            case 'sunset':
                this.cloudCoverage = 0.6;
                this.cloudDensity = 1.2;
                this.sunAngle = 10;
                this.lightIntensity = 2.5;
                break;
            case 'dramatic':
                this.cloudCoverage = 0.7;
                this.cloudDensity = 2.0;
                this.cloudThickness = 1500;
                this.lightIntensity = 1.8;
                break;
        }
        
        this.updateUIFromParams();
    }

    loadTime(time) {
        switch (time) {
            case 'dawn':
                this.sunAngle = 15;
                this.lightIntensity = 1.2;
                this.ambientIntensity = 0.2;
                break;
            case 'noon':
                this.sunAngle = 60;
                this.lightIntensity = 2.0;
                this.ambientIntensity = 0.4;
                break;
            case 'dusk':
                this.sunAngle = 10;
                this.lightIntensity = 1.5;
                this.ambientIntensity = 0.3;
                break;
            case 'night':
                this.sunAngle = -20;
                this.lightIntensity = 0.3;
                this.ambientIntensity = 0.1;
                break;
        }
        
        this.updateUIFromParams();
    }

    updateUIFromParams() {
        document.getElementById('coverage').value = this.cloudCoverage;
        document.getElementById('coverage-value').textContent = this.cloudCoverage.toFixed(2);
        document.getElementById('density').value = this.cloudDensity;
        document.getElementById('density-value').textContent = this.cloudDensity.toFixed(1);
        document.getElementById('sun-angle').value = this.sunAngle;
        document.getElementById('sun-angle-value').textContent = Math.round(this.sunAngle) + '°';
        document.getElementById('light-intensity').value = this.lightIntensity;
        document.getElementById('light-intensity-value').textContent = this.lightIntensity.toFixed(1);
        document.getElementById('ambient').value = this.ambientIntensity;
        document.getElementById('ambient-value').textContent = this.ambientIntensity.toFixed(2);
        document.getElementById('wind-speed').value = this.windSpeed;
        document.getElementById('wind-value').textContent = this.windSpeed + ' m/s';
    }

    // ==================== 事件处理 ====================
    setupEventListeners() {
        // 天气预设
        document.querySelectorAll('.weather-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.weather-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.loadWeather(e.target.dataset.weather);
            });
        });
        
        // 时间段
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.loadTime(e.target.dataset.time);
            });
        });
        
        // 滑块
        this.addSlider('coverage', (v) => { this.cloudCoverage = v; }, 2);
        this.addSlider('density', (v) => { this.cloudDensity = v; }, 1);
        this.addSlider('altitude', (v) => { this.cloudAltitude = v; }, 0, 'm');
        this.addSlider('thickness', (v) => { this.cloudThickness = v; }, 0, 'm');
        this.addSlider('wind-speed', (v) => { this.windSpeed = v; }, 0, ' m/s');
        this.addSlider('sun-angle', (v) => { this.sunAngle = v; }, 0, '°');
        this.addSlider('sun-azimuth', (v) => { this.sunAzimuth = v; }, 0, '°');
        this.addSlider('light-intensity', (v) => { this.lightIntensity = v; }, 1);
        this.addSlider('ambient', (v) => { this.ambientIntensity = v; }, 2);
        this.addSlider('march-steps-slider', (v) => { this.marchSteps = parseInt(v); }, 0);
        this.addSlider('light-steps', (v) => { this.lightSteps = parseInt(v); }, 0);
        this.addSlider('detail-level', (v) => { this.detailLevel = parseInt(v); }, 0);
        this.addSlider('res-scale', (v) => { 
            this.resolutionScale = parseFloat(v); 
            this.resizeCanvas(); 
        }, 2, 'x');
        
        // 复选框
        document.getElementById('god-rays').addEventListener('change', (e) => {
            this.enableGodRays = e.target.checked;
        });
        
        document.getElementById('auto-rotate').addEventListener('change', (e) => {
            this.autoRotate = e.target.checked;
        });
        
        document.getElementById('auto-time').addEventListener('change', (e) => {
            this.autoTime = e.target.checked;
        });
        
        // 重置相机
        document.getElementById('reset-camera').addEventListener('click', () => {
            this.cameraPos = [0, 1000, 3000];
            this.cameraRotation = [0, 0.3];
        });
    }

    addSlider(id, callback, decimals, suffix = '') {
        const slider = document.getElementById(id);
        const display = document.getElementById(id + '-value');
        
        slider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            callback(value);
            display.textContent = value.toFixed(decimals) + suffix;
        });
    }

    setupMouseControls() {
        let isDragging = false;
        let lastX = 0;
        let lastY = 0;
        
        this.canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const deltaX = e.clientX - lastX;
            const deltaY = e.clientY - lastY;
            
            if (e.shiftKey) {
                // 平移
                this.cameraPos[0] -= deltaX * 2;
                this.cameraPos[2] -= deltaY * 2;
            } else {
                // 旋转
                this.cameraRotation[0] -= deltaX * 0.005;
                this.cameraRotation[1] += deltaY * 0.005;
                this.cameraRotation[1] = Math.max(-1.5, Math.min(1.5, this.cameraRotation[1]));
            }
            
            lastX = e.clientX;
            lastY = e.clientY;
        });
        
        this.canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 100 : -100;
            this.cameraPos[2] += delta;
            this.cameraPos[2] = Math.max(1000, Math.min(8000, this.cameraPos[2]));
        });
    }
}

// ==================== 启动 ====================
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvas');
    const clouds = new VolumetricClouds(canvas);

    const perfPanel = new UIComponents.PerformancePanel();
    setInterval(() => {
        perfPanel.setStat('FPS', clouds.fps);
        perfPanel.setStat('步数', clouds.marchSteps);
        perfPanel.setStat('光照', clouds.lightSteps);
        perfPanel.setStat('细节', clouds.detailLevel);
        perfPanel.setStat('缩放', clouds.resolutionScale.toFixed(2));
    }, 1000);
});
