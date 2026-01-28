// ==================== WebGL GPU 路径追踪器 ====================
// 使用 Fragment Shader 实现并行路径追踪

class GPUPathTracer {
    constructor(canvas) {
        this.canvas = canvas;
        
        // WebGL 上下文
        this.gl = canvas.getContext('webgl2', {
            antialias: false,
            depth: false,
            alpha: false,
            preserveDrawingBuffer: true
        });
        
        if (!this.gl) {
            alert('您的浏览器不支持 WebGL 2.0！\n请使用最新版 Chrome/Firefox/Edge。');
            return;
        }
        
        // 渲染参数
        this.width = 800;
        this.height = 600;
        this.samplesPerFrame = 4;
        this.maxBounces = 6;
        this.totalSamples = 0;
        this.accumulate = true;
        
        // 相机参数
        this.cameraPos = [0, 1, 5];
        this.cameraTarget = [0, 1, 0];
        this.cameraRotation = [0, 0];
        this.fov = 60;
        this.aperture = 0;
        this.focusDistance = 10;
        this.autoRotate = false;
        
        // 场景数据
        this.spheres = [];
        
        // 性能统计
        this.fps = 0;
        this.lastFrameTime = performance.now();
        this.frameCount = 0;
        
        // 初始化
        this.init();
    }

    init() {
        this.detectGPU();
        this.resizeCanvas();
        this.initShaders();
        this.initBuffers();
        this.loadCornellBox();
        this.setupEventListeners();
        this.setupMouseControls();
        this.render();
    }

    detectGPU() {
        const debugInfo = this.gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
            const renderer = this.gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
            document.getElementById('gpu-name').textContent = renderer.substring(0, 30);
        } else {
            document.getElementById('gpu-name').textContent = 'WebGL 2.0';
        }
    }

    resizeCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.gl.viewport(0, 0, this.width, this.height);
        document.getElementById('resolution').textContent = `${this.width}x${this.height}`;
    }

    // ==================== 着色器代码 ====================
    getVertexShader() {
        return `#version 300 es
        in vec2 a_position;
        out vec2 v_texCoord;
        
        void main() {
            v_texCoord = a_position * 0.5 + 0.5;
            gl_Position = vec4(a_position, 0.0, 1.0);
        }
        `;
    }

    getFragmentShader() {
        return `#version 300 es
        precision highp float;
        
        in vec2 v_texCoord;
        out vec4 fragColor;
        
        // 渲染参数
        uniform vec2 u_resolution;
        uniform float u_time;
        uniform int u_frame;
        uniform int u_samplesPerFrame;
        uniform int u_maxBounces;
        uniform bool u_accumulate;
        
        // 相机参数
        uniform vec3 u_cameraPos;
        uniform vec3 u_cameraTarget;
        uniform float u_fov;
        uniform float u_aperture;
        uniform float u_focusDistance;
        
        // 场景参数
        uniform int u_numSpheres;
        uniform vec4 u_spheres[20];      // xyz=位置, w=半径
        uniform vec4 u_materials[20];    // xyz=颜色, w=材质类型
        uniform vec4 u_properties[20];   // x=粗糙度, y=金属度, z=折射率, w=发光强度
        
        // 环境光
        uniform float u_envIntensity;
        
        // 累积纹理
        uniform sampler2D u_accumTexture;
        uniform int u_totalSamples;
        
        // 常量
        const float PI = 3.14159265359;
        const float INF = 1e10;
        const float EPSILON = 0.001;
        
        // 材质类型
        const float MAT_DIFFUSE = 0.0;
        const float MAT_METAL = 1.0;
        const float MAT_GLASS = 2.0;
        const float MAT_EMISSIVE = 3.0;
        const float MAT_MIRROR = 4.0;
        const float MAT_GLOSSY = 5.0;
        
        // ==================== 随机数生成器 ====================
        uint seed = 0u;
        
        uint hash(uint x) {
            x += (x << 10u);
            x ^= (x >> 6u);
            x += (x << 3u);
            x ^= (x >> 11u);
            x += (x << 15u);
            return x;
        }
        
        void initRandom(vec2 uv) {
            seed = hash(uint(uv.x * 1000.0) + hash(uint(uv.y * 1000.0) + hash(uint(u_time * 1000.0) + uint(u_frame))));
        }
        
        float random() {
            seed = hash(seed);
            return float(seed) / 4294967295.0;
        }
        
        vec3 randomInUnitSphere() {
            float theta = random() * 2.0 * PI;
            float phi = acos(2.0 * random() - 1.0);
            float r = pow(random(), 1.0/3.0);
            float x = r * sin(phi) * cos(theta);
            float y = r * sin(phi) * sin(theta);
            float z = r * cos(phi);
            return vec3(x, y, z);
        }
        
        vec3 randomInHemisphere(vec3 normal) {
            vec3 v = randomInUnitSphere();
            return dot(v, normal) > 0.0 ? v : -v;
        }
        
        // ==================== 光线结构 ====================
        struct Ray {
            vec3 origin;
            vec3 direction;
        };
        
        struct HitRecord {
            bool hit;
            float t;
            vec3 point;
            vec3 normal;
            vec3 color;
            float materialType;
            float roughness;
            float metallic;
            float ior;
            float emission;
        };
        
        // ==================== 光线-球体相交 ====================
        bool intersectSphere(Ray ray, vec3 center, float radius, float tMin, float tMax, out float t) {
            vec3 oc = ray.origin - center;
            float a = dot(ray.direction, ray.direction);
            float b = 2.0 * dot(oc, ray.direction);
            float c = dot(oc, oc) - radius * radius;
            float discriminant = b * b - 4.0 * a * c;
            
            if (discriminant < 0.0) return false;
            
            float sqrtD = sqrt(discriminant);
            float root = (-b - sqrtD) / (2.0 * a);
            
            if (root < tMin || root > tMax) {
                root = (-b + sqrtD) / (2.0 * a);
                if (root < tMin || root > tMax) {
                    return false;
                }
            }
            
            t = root;
            return true;
        }
        
        // ==================== 场景相交 ====================
        HitRecord intersectScene(Ray ray) {
            HitRecord rec;
            rec.hit = false;
            rec.t = INF;
            
            for (int i = 0; i < u_numSpheres; i++) {
                vec3 center = u_spheres[i].xyz;
                float radius = u_spheres[i].w;
                float t;
                
                if (intersectSphere(ray, center, radius, EPSILON, rec.t, t)) {
                    rec.hit = true;
                    rec.t = t;
                    rec.point = ray.origin + ray.direction * t;
                    rec.normal = normalize(rec.point - center);
                    rec.color = u_materials[i].xyz;
                    rec.materialType = u_materials[i].w;
                    rec.roughness = u_properties[i].x;
                    rec.metallic = u_properties[i].y;
                    rec.ior = u_properties[i].z;
                    rec.emission = u_properties[i].w;
                }
            }
            
            return rec;
        }
        
        // ==================== 反射和折射 ====================
        vec3 reflect(vec3 v, vec3 n) {
            return v - 2.0 * dot(v, n) * n;
        }
        
        vec3 refract(vec3 uv, vec3 n, float etai_over_etat) {
            float cos_theta = min(dot(-uv, n), 1.0);
            vec3 r_out_perp = etai_over_etat * (uv + cos_theta * n);
            vec3 r_out_parallel = -sqrt(abs(1.0 - dot(r_out_perp, r_out_perp))) * n;
            return r_out_perp + r_out_parallel;
        }
        
        float schlick(float cosine, float ior) {
            float r0 = (1.0 - ior) / (1.0 + ior);
            r0 = r0 * r0;
            return r0 + (1.0 - r0) * pow(1.0 - cosine, 5.0);
        }
        
        // ==================== 天空颜色 ====================
        vec3 skyColor(vec3 direction) {
            float t = 0.5 * (direction.y + 1.0);
            vec3 top = vec3(0.5, 0.7, 1.0);
            vec3 bottom = vec3(1.0, 1.0, 1.0);
            return mix(bottom, top, t) * u_envIntensity;
        }
        
        // ==================== 路径追踪核心 ====================
        vec3 trace(Ray ray) {
            vec3 color = vec3(1.0);
            vec3 accumulated = vec3(0.0);
            
            for (int bounce = 0; bounce < 20; bounce++) {
                if (bounce >= u_maxBounces) break;
                
                HitRecord rec = intersectScene(ray);
                
                if (!rec.hit) {
                    accumulated += color * skyColor(ray.direction);
                    break;
                }
                
                // 发光材质
                if (rec.emission > 0.0) {
                    accumulated += color * rec.color * rec.emission;
                    break;
                }
                
                // 根据材质类型处理
                if (rec.materialType == MAT_DIFFUSE || rec.materialType == MAT_GLOSSY) {
                    // 漫反射
                    vec3 target = rec.point + rec.normal + randomInUnitSphere() * rec.roughness;
                    ray.origin = rec.point + rec.normal * EPSILON;
                    ray.direction = normalize(target - rec.point);
                    color *= rec.color;
                    
                } else if (rec.materialType == MAT_METAL || rec.materialType == MAT_MIRROR) {
                    // 金属反射
                    vec3 reflected = reflect(ray.direction, rec.normal);
                    ray.origin = rec.point + rec.normal * EPSILON;
                    ray.direction = normalize(reflected + randomInUnitSphere() * rec.roughness);
                    color *= rec.color;
                    
                    if (dot(ray.direction, rec.normal) <= 0.0) break;
                    
                } else if (rec.materialType == MAT_GLASS) {
                    // 玻璃折射/反射
                    float etai_over_etat = dot(ray.direction, rec.normal) < 0.0 ? (1.0 / rec.ior) : rec.ior;
                    vec3 unit_direction = normalize(ray.direction);
                    
                    float cos_theta = min(dot(-unit_direction, rec.normal), 1.0);
                    float sin_theta = sqrt(1.0 - cos_theta * cos_theta);
                    
                    bool cannot_refract = etai_over_etat * sin_theta > 1.0;
                    vec3 direction;
                    
                    if (cannot_refract || schlick(cos_theta, rec.ior) > random()) {
                        direction = reflect(unit_direction, rec.normal);
                    } else {
                        direction = refract(unit_direction, rec.normal, etai_over_etat);
                    }
                    
                    ray.origin = rec.point + direction * EPSILON;
                    ray.direction = direction;
                    color *= rec.color;
                }
                
                // 俄罗斯轮盘赌（Russian Roulette）
                float p = max(color.r, max(color.g, color.b));
                if (random() > p) break;
                color /= p;
            }
            
            return accumulated;
        }
        
        // ==================== 相机光线 ====================
        Ray getCameraRay(vec2 uv) {
            // 计算相机坐标系
            vec3 forward = normalize(u_cameraTarget - u_cameraPos);
            vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
            vec3 up = cross(right, forward);
            
            // FOV
            float theta = u_fov * PI / 180.0;
            float halfHeight = tan(theta / 2.0);
            float halfWidth = halfHeight * u_resolution.x / u_resolution.y;
            
            // 光线方向
            vec3 direction = normalize(
                forward + 
                right * uv.x * halfWidth + 
                up * uv.y * halfHeight
            );
            
            // 景深效果
            vec3 origin = u_cameraPos;
            if (u_aperture > 0.0) {
                vec3 focusPoint = u_cameraPos + direction * u_focusDistance;
                vec2 rd = u_aperture * (vec2(random(), random()) - 0.5);
                origin = u_cameraPos + right * rd.x + up * rd.y;
                direction = normalize(focusPoint - origin);
            }
            
            return Ray(origin, direction);
        }
        
        // ==================== 主函数 ====================
        void main() {
            initRandom(v_texCoord);
            
            vec3 color = vec3(0.0);
            
            // 多重采样抗锯齿
            for (int i = 0; i < 16; i++) {
                if (i >= u_samplesPerFrame) break;
                
                // 像素内随机偏移
                vec2 offset = vec2(random(), random()) - 0.5;
                vec2 uv = ((gl_FragCoord.xy + offset) / u_resolution - 0.5) * 2.0;
                uv.y = -uv.y;
                
                Ray ray = getCameraRay(uv);
                color += trace(ray);
            }
            
            color /= float(u_samplesPerFrame);
            
            // 累积渲染
            if (u_accumulate && u_totalSamples > 0) {
                vec3 prevColor = texture(u_accumTexture, v_texCoord).rgb;
                float weight = float(u_totalSamples) / float(u_totalSamples + u_samplesPerFrame);
                color = mix(color, prevColor, weight);
            }
            
            // Gamma 校正
            color = pow(color, vec3(1.0 / 2.2));
            
            fragColor = vec4(color, 1.0);
        }
        `;
    }

    // ==================== 着色器初始化 ====================
    initShaders() {
        const gl = this.gl;
        
        // 编译着色器
        const vertexShader = this.compileShader(gl.VERTEX_SHADER, this.getVertexShader());
        const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, this.getFragmentShader());
        
        // 创建程序
        this.program = gl.createProgram();
        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);
        
        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            console.error('程序链接失败:', gl.getProgramInfoLog(this.program));
            return;
        }
        
        gl.useProgram(this.program);
        
        // 获取 uniform 位置
        this.uniforms = {
            resolution: gl.getUniformLocation(this.program, 'u_resolution'),
            time: gl.getUniformLocation(this.program, 'u_time'),
            frame: gl.getUniformLocation(this.program, 'u_frame'),
            samplesPerFrame: gl.getUniformLocation(this.program, 'u_samplesPerFrame'),
            maxBounces: gl.getUniformLocation(this.program, 'u_maxBounces'),
            accumulate: gl.getUniformLocation(this.program, 'u_accumulate'),
            cameraPos: gl.getUniformLocation(this.program, 'u_cameraPos'),
            cameraTarget: gl.getUniformLocation(this.program, 'u_cameraTarget'),
            fov: gl.getUniformLocation(this.program, 'u_fov'),
            aperture: gl.getUniformLocation(this.program, 'u_aperture'),
            focusDistance: gl.getUniformLocation(this.program, 'u_focusDistance'),
            numSpheres: gl.getUniformLocation(this.program, 'u_numSpheres'),
            spheres: gl.getUniformLocation(this.program, 'u_spheres'),
            materials: gl.getUniformLocation(this.program, 'u_materials'),
            properties: gl.getUniformLocation(this.program, 'u_properties'),
            envIntensity: gl.getUniformLocation(this.program, 'u_envIntensity'),
            accumTexture: gl.getUniformLocation(this.program, 'u_accumTexture'),
            totalSamples: gl.getUniformLocation(this.program, 'u_totalSamples')
        };
        
        // 创建累积纹理
        this.accumTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.accumTexture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.width, this.height, 0, gl.RGBA, gl.FLOAT, null);
        
        // 创建 Framebuffer
        this.framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.accumTexture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('着色器编译失败:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        
        return shader;
    }

    initBuffers() {
        const gl = this.gl;
        
        // 全屏四边形
        const positions = new Float32Array([
            -1, -1,
             1, -1,
            -1,  1,
             1,  1
        ]);
        
        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
        
        const positionLocation = gl.getAttribLocation(this.program, 'a_position');
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
    }

    // ==================== 场景定义 ====================
    loadCornellBox() {
        this.spheres = [
            // 左墙（红色）
            { center: [-1e5 - 1, 40.8, 81.6], radius: 1e5, color: [0.75, 0.25, 0.25], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 },
            // 右墙（绿色）
            { center: [1e5 + 99, 40.8, 81.6], radius: 1e5, color: [0.25, 0.75, 0.25], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 },
            // 后墙（白色）
            { center: [50, 40.8, -1e5], radius: 1e5, color: [0.75, 0.75, 0.75], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 },
            // 地板（白色）
            { center: [50, -1e5, 81.6], radius: 1e5, color: [0.75, 0.75, 0.75], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 },
            // 天花板（白色）
            { center: [50, 1e5 + 81.6, 81.6], radius: 1e5, color: [0.75, 0.75, 0.75], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 },
            // 光源（发光）
            { center: [50, 81.6 - 0.27, 81.6], radius: 10, color: [1, 1, 1], material: 3, roughness: 0, metallic: 0, ior: 1.5, emission: 12 },
            // 左球（漫反射）
            { center: [27, 16.5, 47], radius: 16.5, color: [0.9, 0.9, 0.9], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 },
            // 右球（玻璃）
            { center: [73, 16.5, 78], radius: 16.5, color: [0.99, 0.99, 0.99], material: 2, roughness: 0, metallic: 0, ior: 1.5, emission: 0 }
        ];
        
        this.updateCameraForScene();
        this.resetRender();
    }

    loadSpheresScene() {
        this.spheres = [];
        
        // 地板
        this.spheres.push({ center: [0, -1000, 0], radius: 1000, color: [0.5, 0.5, 0.5], material: 0, roughness: 1, metallic: 0, ior: 1.5, emission: 0 });
        
        // 随机球体
        for (let i = 0; i < 15; i++) {
            const x = (Math.random() - 0.5) * 10;
            const z = (Math.random() - 0.5) * 10;
            const radius = Math.random() * 0.5 + 0.5;
            const material = Math.floor(Math.random() * 3);
            const r = Math.random();
            const g = Math.random();
            const b = Math.random();
            
            this.spheres.push({
                center: [x, radius, z],
                radius: radius,
                color: [r, g, b],
                material: material,
                roughness: Math.random(),
                metallic: material === 1 ? 1 : 0,
                ior: 1.5,
                emission: 0
            });
        }
        
        this.updateCameraForScene();
        this.resetRender();
    }

    updateCameraForScene() {
        if (this.spheres.length > 0 && this.spheres[0].radius < 100) {
            this.cameraPos = [0, 2, 8];
            this.cameraTarget = [0, 1, 0];
        } else {
            this.cameraPos = [50, 52, 295.6];
            this.cameraTarget = [50, 40.8, 81.6];
        }
    }

    // ==================== 渲染循环 ====================
    render() {
        const gl = this.gl;
        const startTime = performance.now();
        
        // 自动旋转
        if (this.autoRotate) {
            this.cameraRotation[0] += 0.01;
            this.updateCameraPosition();
            this.resetRender();
        }
        
        // 设置 uniforms
        gl.useProgram(this.program);
        gl.uniform2f(this.uniforms.resolution, this.width, this.height);
        gl.uniform1f(this.uniforms.time, performance.now() / 1000);
        gl.uniform1i(this.uniforms.frame, this.frameCount++);
        gl.uniform1i(this.uniforms.samplesPerFrame, this.samplesPerFrame);
        gl.uniform1i(this.uniforms.maxBounces, this.maxBounces);
        gl.uniform1i(this.uniforms.accumulate, this.accumulate ? 1 : 0);
        gl.uniform3fv(this.uniforms.cameraPos, this.cameraPos);
        gl.uniform3fv(this.uniforms.cameraTarget, this.cameraTarget);
        gl.uniform1f(this.uniforms.fov, this.fov);
        gl.uniform1f(this.uniforms.aperture, this.aperture);
        gl.uniform1f(this.uniforms.focusDistance, this.focusDistance);
        gl.uniform1i(this.uniforms.numSpheres, Math.min(this.spheres.length, 20));
        gl.uniform1f(this.uniforms.envIntensity, parseFloat(document.getElementById('env-slider').value));
        gl.uniform1i(this.uniforms.totalSamples, this.totalSamples);
        
        // 球体数据
        const sphereData = new Float32Array(20 * 4);
        const materialData = new Float32Array(20 * 4);
        const propertyData = new Float32Array(20 * 4);
        
        for (let i = 0; i < Math.min(this.spheres.length, 20); i++) {
            const s = this.spheres[i];
            sphereData[i * 4] = s.center[0];
            sphereData[i * 4 + 1] = s.center[1];
            sphereData[i * 4 + 2] = s.center[2];
            sphereData[i * 4 + 3] = s.radius;
            
            materialData[i * 4] = s.color[0];
            materialData[i * 4 + 1] = s.color[1];
            materialData[i * 4 + 2] = s.color[2];
            materialData[i * 4 + 3] = s.material;
            
            propertyData[i * 4] = s.roughness;
            propertyData[i * 4 + 1] = s.metallic;
            propertyData[i * 4 + 2] = s.ior;
            propertyData[i * 4 + 3] = s.emission;
        }
        
        gl.uniform4fv(this.uniforms.spheres, sphereData);
        gl.uniform4fv(this.uniforms.materials, materialData);
        gl.uniform4fv(this.uniforms.properties, propertyData);
        
        // 绑定累积纹理
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.accumTexture);
        gl.uniform1i(this.uniforms.accumTexture, 0);
        
        // 渲染到纹理
        if (this.accumulate) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        } else {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        
        // 复制到屏幕
        if (this.accumulate) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        
        this.totalSamples += this.samplesPerFrame;
        
        // 更新统计
        const renderTime = performance.now() - startTime;
        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastFrameTime;
        this.fps = Math.round(1000 / deltaTime);
        this.lastFrameTime = currentTime;
        
        this.updateStats();
        
        requestAnimationFrame(() => this.render());
    }

    resetRender() {
        this.totalSamples = 0;
        this.frameCount = 0;
        
        // 清空累积纹理
        const gl = this.gl;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    updateStats() {
        document.getElementById('fps').textContent = this.fps;
        document.getElementById('samples').textContent = this.totalSamples;
        
        const pixelsPerSec = (this.width * this.height * this.fps / 1000000).toFixed(1);
        document.getElementById('pixels-per-sec').textContent = pixelsPerSec + 'M';
        
        // 性能条
        const perfPercent = Math.min(100, (this.fps / 60) * 100);
        document.getElementById('perf-bar').style.width = perfPercent + '%';
        document.getElementById('perf-text').textContent = this.fps >= 60 ? '流畅' : this.fps >= 30 ? '良好' : '较慢';
    }

    // ==================== 相机控制 ====================
    updateCameraPosition() {
        const distance = Math.sqrt(
            Math.pow(this.cameraPos[0] - this.cameraTarget[0], 2) +
            Math.pow(this.cameraPos[2] - this.cameraTarget[2], 2)
        );
        
        this.cameraPos[0] = this.cameraTarget[0] + distance * Math.sin(this.cameraRotation[0]);
        this.cameraPos[2] = this.cameraTarget[2] + distance * Math.cos(this.cameraRotation[0]);
        this.cameraPos[1] = this.cameraTarget[1] + distance * Math.sin(this.cameraRotation[1]);
    }

    // ==================== 事件处理 ====================
    setupEventListeners() {
        // 场景选择
        document.getElementById('load-scene').addEventListener('click', () => {
            const scene = document.getElementById('scene-select').value;
            if (scene === 'cornell') this.loadCornellBox();
            else if (scene === 'spheres') this.loadSpheresScene();
            // 其他场景可以继续添加
        });
        
        // 分辨率
        document.getElementById('resolution-slider').addEventListener('input', (e) => {
            const resolutions = [[400, 300], [600, 450], [800, 600], [1024, 768], [1280, 960]];
            const res = resolutions[parseInt(e.target.value) - 1];
            this.width = res[0];
            this.height = res[1];
            document.getElementById('res-value').textContent = `${res[0]}x${res[1]}`;
            this.resizeCanvas();
            this.resetRender();
        });
        
        // 采样数
        document.getElementById('spp-slider').addEventListener('input', (e) => {
            this.samplesPerFrame = parseInt(e.target.value);
            document.getElementById('spp-value').textContent = e.target.value;
        });
        
        // 弹射次数
        document.getElementById('bounces-slider').addEventListener('input', (e) => {
            this.maxBounces = parseInt(e.target.value);
            document.getElementById('bounces-value').textContent = e.target.value;
            this.resetRender();
        });
        
        // 累积渲染
        document.getElementById('accumulate').addEventListener('change', (e) => {
            this.accumulate = e.target.checked;
            this.resetRender();
        });
        
        // FOV
        document.getElementById('fov-slider').addEventListener('input', (e) => {
            this.fov = parseFloat(e.target.value);
            document.getElementById('fov-value').textContent = e.target.value + '°';
            this.resetRender();
        });
        
        // 光圈
        document.getElementById('aperture-slider').addEventListener('input', (e) => {
            this.aperture = parseFloat(e.target.value);
            document.getElementById('aperture-value').textContent = e.target.value;
            this.resetRender();
        });
        
        // 焦距
        document.getElementById('focus-slider').addEventListener('input', (e) => {
            this.focusDistance = parseFloat(e.target.value);
            document.getElementById('focus-value').textContent = e.target.value;
            this.resetRender();
        });
        
        // 自动旋转
        document.getElementById('auto-rotate').addEventListener('change', (e) => {
            this.autoRotate = e.target.checked;
        });
        
        // 重置渲染
        document.getElementById('reset-render').addEventListener('click', () => {
            this.resetRender();
        });
        
        // 环境光
        document.getElementById('env-slider').addEventListener('input', (e) => {
            document.getElementById('env-value').textContent = e.target.value;
            this.resetRender();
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
            
            this.cameraRotation[0] += deltaX * 0.005;
            this.cameraRotation[1] += deltaY * 0.005;
            this.cameraRotation[1] = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.cameraRotation[1]));
            
            this.updateCameraPosition();
            this.resetRender();
            
            lastX = e.clientX;
            lastY = e.clientY;
        });
        
        this.canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            isDragging = false;
        });
    }
}

// ==================== 启动应用 ====================
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvas');
    const tracer = new GPUPathTracer(canvas);

    const perfPanel = new UIComponents.PerformancePanel();
    setInterval(() => {
        perfPanel.setStat('FPS', tracer.fps);
        perfPanel.setStat('采样/帧', tracer.samplesPerFrame);
        perfPanel.setStat('总采样', tracer.totalSamples);
        perfPanel.setStat('分辨率', `${tracer.width}×${tracer.height}`);
        perfPanel.setStat('弹射', tracer.maxBounces);
    }, 1000);
});
