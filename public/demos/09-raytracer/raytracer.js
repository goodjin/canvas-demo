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

    div(s) {
        return new Vec3(this.x / s, this.y / s, this.z / s);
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
        return Math.sqrt(this.dot(this));
    }

    normalize() {
        const len = this.length();
        return len > 0 ? this.div(len) : new Vec3(0, 0, 0);
    }

    reflect(n) {
        return this.sub(n.mul(2 * this.dot(n)));
    }

    refract(n, eta) {
        const cosi = Math.max(-1, Math.min(1, this.dot(n)));
        let etai = 1, etat = eta;
        let normal = n;
        
        if (cosi < 0) {
            // 从外部进入
            [etai, etat] = [etat, etai];
            normal = n.mul(-1);
        }
        
        const k = 1 - Math.pow(etai / etat, 2) * (1 - cosi * cosi);
        return k < 0 ? new Vec3(0, 0, 0) : this.mul(etai / etat).add(normal.mul(etai / etat * Math.abs(cosi) - Math.sqrt(k)));
    }

    multiply(v) {
        return new Vec3(this.x * v.x, this.y * v.y, this.z * v.z);
    }
}

class Ray {
    constructor(origin, direction) {
        this.origin = origin;
        this.direction = direction.normalize();
    }

    at(t) {
        return this.origin.add(this.direction.mul(t));
    }
}

class Material {
    constructor(color, emission = 0, reflectivity = 0, transparency = 0, refractiveIndex = 1.5) {
        this.color = color;
        this.emission = emission;
        this.reflectivity = reflectivity;
        this.transparency = transparency;
        this.refractiveIndex = refractiveIndex;
    }
}

class Sphere {
    constructor(center, radius, material) {
        this.center = center;
        this.radius = radius;
        this.material = material;
    }

    intersect(ray) {
        const oc = ray.origin.sub(this.center);
        const a = ray.direction.dot(ray.direction);
        const b = 2.0 * oc.dot(ray.direction);
        const c = oc.dot(oc) - this.radius * this.radius;
        const discriminant = b * b - 4 * a * c;

        if (discriminant < 0) return null;

        const t = (-b - Math.sqrt(discriminant)) / (2.0 * a);
        if (t > 0.001) {
            const point = ray.at(t);
            const normal = point.sub(this.center).normalize();
            return { t, point, normal, material: this.material };
        }

        return null;
    }
}

class Plane {
    constructor(point, normal, material) {
        this.point = point;
        this.normal = normal.normalize();
        this.material = material;
    }

    intersect(ray) {
        const denom = this.normal.dot(ray.direction);
        if (Math.abs(denom) > 0.0001) {
            const t = this.point.sub(ray.origin).dot(this.normal) / denom;
            if (t > 0.001) {
                const point = ray.at(t);
                return { t, point, normal: this.normal, material: this.material };
            }
        }
        return null;
    }
}

class RayTracer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 400;
        this.height = 300;
        this.objects = [];
        this.lights = [];
        this.camera = new Vec3(0, 2, 8);
        this.maxDepth = 3;
        this.samples = 1;
        this.enableShadows = true;
        this.enableReflections = true;
        this.enableRefractions = true;
        this.cameraRotation = 0;
        this.autoRotate = false;
        this.rendering = false;

        this.setupCanvas();
        this.setupEventListeners();
        this.setupScene1();
        this.startRendering();
    }

    setupCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.imageData = this.ctx.createImageData(this.width, this.height);
    }

    setupEventListeners() {
        document.getElementById('scene1').addEventListener('click', () => {
            this.setupScene1();
            this.render();
        });

        document.getElementById('scene2').addEventListener('click', () => {
            this.setupScene2();
            this.render();
        });

        document.getElementById('scene3').addEventListener('click', () => {
            this.setupScene3();
            this.render();
        });

        document.getElementById('scene4').addEventListener('click', () => {
            this.setupScene4();
            this.render();
        });

        document.getElementById('resolution').addEventListener('change', (e) => {
            const scales = [100, 150, 200, 300, 400];
            const scale = scales[parseInt(e.target.value) - 1];
            this.width = scale;
            this.height = Math.floor(scale * 0.75);
            this.canvas.width = this.width;
            this.canvas.height = this.height;
            this.imageData = this.ctx.createImageData(this.width, this.height);
            document.getElementById('resolutionValue').textContent = `${this.width}x${this.height}`;
            this.render();
        });

        document.getElementById('samples').addEventListener('change', (e) => {
            this.samples = parseInt(e.target.value);
            document.getElementById('samplesValue').textContent = this.samples;
            this.render();
        });

        document.getElementById('depth').addEventListener('change', (e) => {
            this.maxDepth = parseInt(e.target.value);
            document.getElementById('depthValue').textContent = this.maxDepth;
            this.render();
        });

        document.getElementById('cameraRot').addEventListener('input', (e) => {
            this.cameraRotation = parseInt(e.target.value);
            document.getElementById('cameraRotValue').textContent = `${this.cameraRotation}°`;
            this.render();
        });

        document.getElementById('shadows').addEventListener('change', (e) => {
            this.enableShadows = e.target.checked;
            this.render();
        });

        document.getElementById('reflections').addEventListener('change', (e) => {
            this.enableReflections = e.target.checked;
            this.render();
        });

        document.getElementById('refractions').addEventListener('change', (e) => {
            this.enableRefractions = e.target.checked;
            this.render();
        });

        document.getElementById('render').addEventListener('click', () => {
            this.render();
        });

        document.getElementById('autoRotate').addEventListener('click', (e) => {
            this.autoRotate = !this.autoRotate;
            e.target.style.background = this.autoRotate ? '#e74c3c' : '#667eea';
        });
    }

    setupScene1() {
        this.objects = [];
        this.lights = [new Vec3(5, 10, 5), new Vec3(-5, 8, 3)];

        // 地面
        this.objects.push(new Plane(
            new Vec3(0, 0, 0),
            new Vec3(0, 1, 0),
            new Material(new Vec3(0.8, 0.8, 0.8), 0, 0.1)
        ));

        // 球体
        this.objects.push(new Sphere(
            new Vec3(0, 1, 0),
            1,
            new Material(new Vec3(0.8, 0.3, 0.3), 0, 0.8)
        ));

        this.objects.push(new Sphere(
            new Vec3(-2.5, 0.7, -1),
            0.7,
            new Material(new Vec3(0.3, 0.8, 0.3), 0, 0.3)
        ));

        this.objects.push(new Sphere(
            new Vec3(2.5, 0.5, -0.5),
            0.5,
            new Material(new Vec3(0.3, 0.3, 0.8), 0, 0.5)
        ));
    }

    setupScene2() {
        this.objects = [];
        this.lights = [new Vec3(3, 8, 5)];

        // 地面
        this.objects.push(new Plane(
            new Vec3(0, 0, 0),
            new Vec3(0, 1, 0),
            new Material(new Vec3(0.9, 0.9, 0.9), 0, 0.05)
        ));

        // 玻璃球
        this.objects.push(new Sphere(
            new Vec3(0, 1.2, 0),
            1.2,
            new Material(new Vec3(0.95, 0.95, 0.95), 0, 0.1, 0.95, 1.5)
        ));

        // 镜面球
        this.objects.push(new Sphere(
            new Vec3(-2.8, 0.8, -1),
            0.8,
            new Material(new Vec3(1, 0.85, 0.5), 0, 0.95)
        ));

        // 彩色球
        this.objects.push(new Sphere(
            new Vec3(2.5, 0.6, 0.5),
            0.6,
            new Material(new Vec3(0.9, 0.2, 0.5), 0, 0.4)
        ));
    }

    setupScene3() {
        this.objects = [];
        this.lights = [new Vec3(0, 10, 0)];

        // 地面和天花板
        this.objects.push(new Plane(
            new Vec3(0, 0, 0),
            new Vec3(0, 1, 0),
            new Material(new Vec3(0.8, 0.8, 0.8), 0, 0.3)
        ));

        // 镜面球阵列
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            const radius = 3;
            this.objects.push(new Sphere(
                new Vec3(Math.cos(angle) * radius, 0.8, Math.sin(angle) * radius),
                0.8,
                new Material(new Vec3(0.9, 0.9, 0.9), 0, 0.9)
            ));
        }

        // 中心发光球
        this.objects.push(new Sphere(
            new Vec3(0, 1, 0),
            0.5,
            new Material(new Vec3(1, 1, 1), 2)
        ));
    }

    setupScene4() {
        this.objects = [];
        this.lights = [new Vec3(5, 12, 5), new Vec3(-5, 10, -5)];

        // 彩色地面
        this.objects.push(new Plane(
            new Vec3(0, 0, 0),
            new Vec3(0, 1, 0),
            new Material(new Vec3(0.95, 0.95, 0.95), 0, 0.2)
        ));

        // 彩虹球
        const colors = [
            new Vec3(1, 0.2, 0.2),
            new Vec3(1, 0.6, 0.2),
            new Vec3(1, 1, 0.2),
            new Vec3(0.2, 1, 0.2),
            new Vec3(0.2, 0.6, 1),
            new Vec3(0.6, 0.2, 1),
            new Vec3(1, 0.2, 0.8)
        ];

        for (let i = 0; i < 7; i++) {
            const angle = (i / 7) * Math.PI * 2;
            const radius = 3.5;
            const size = 0.6 + Math.sin(i) * 0.2;
            this.objects.push(new Sphere(
                new Vec3(Math.cos(angle) * radius, size, Math.sin(angle) * radius),
                size,
                new Material(colors[i], 0, 0.3 + Math.random() * 0.4)
            ));
        }
    }

    rotateCamera(angle) {
        const rad = angle * Math.PI / 180;
        const dist = 8;
        this.camera = new Vec3(
            Math.sin(rad) * dist,
            2,
            Math.cos(rad) * dist
        );
    }

    intersect(ray) {
        let closest = null;
        let minT = Infinity;

        for (let obj of this.objects) {
            const hit = obj.intersect(ray);
            if (hit && hit.t < minT) {
                minT = hit.t;
                closest = hit;
            }
        }

        return closest;
    }

    trace(ray, depth = 0) {
        if (depth > this.maxDepth) {
            return new Vec3(0.1, 0.1, 0.15); // 天空色
        }

        const hit = this.intersect(ray);
        if (!hit) {
            return new Vec3(0.1, 0.1, 0.15);
        }

        let color = hit.material.color.mul(hit.material.emission);

        // 光照计算
        for (let light of this.lights) {
            const lightDir = light.sub(hit.point).normalize();
            const lightDist = light.sub(hit.point).length();

            // 阴影检测
            if (this.enableShadows) {
                const shadowRay = new Ray(hit.point, lightDir);
                const shadowHit = this.intersect(shadowRay);
                if (shadowHit && shadowHit.t < lightDist) {
                    continue;
                }
            }

            // 漫反射
            const diff = Math.max(0, hit.normal.dot(lightDir));
            color = color.add(hit.material.color.mul(diff * 0.7));

            // 高光
            const reflected = lightDir.mul(-1).reflect(hit.normal);
            const spec = Math.pow(Math.max(0, reflected.dot(ray.direction.mul(-1))), 32);
            color = color.add(new Vec3(1, 1, 1).mul(spec * 0.5));
        }

        // 反射
        if (this.enableReflections && hit.material.reflectivity > 0 && depth < this.maxDepth) {
            const reflectDir = ray.direction.reflect(hit.normal);
            const reflectRay = new Ray(hit.point, reflectDir);
            const reflectColor = this.trace(reflectRay, depth + 1);
            color = color.mul(1 - hit.material.reflectivity).add(reflectColor.mul(hit.material.reflectivity));
        }

        // 折射
        if (this.enableRefractions && hit.material.transparency > 0 && depth < this.maxDepth) {
            const refractDir = ray.direction.refract(hit.normal, hit.material.refractiveIndex);
            if (refractDir.length() > 0) {
                const refractRay = new Ray(hit.point, refractDir);
                const refractColor = this.trace(refractRay, depth + 1);
                color = color.mul(1 - hit.material.transparency).add(refractColor.mul(hit.material.transparency));
            }
        }

        return color;
    }

    render() {
        if (this.rendering) return;
        this.rendering = true;

        const startTime = performance.now();
        this.rotateCamera(this.cameraRotation);

        const lookAt = new Vec3(0, 1, 0);
        const up = new Vec3(0, 1, 0);
        const forward = lookAt.sub(this.camera).normalize();
        const right = forward.cross(up).normalize();
        const realUp = right.cross(forward).normalize();

        const fov = 60 * Math.PI / 180;
        const aspectRatio = this.width / this.height;
        const viewportHeight = 2 * Math.tan(fov / 2);
        const viewportWidth = viewportHeight * aspectRatio;

        const data = this.imageData.data;

        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                let color = new Vec3(0, 0, 0);

                // 超采样抗锯齿
                for (let s = 0; s < this.samples; s++) {
                    const u = (x + Math.random()) / this.width;
                    const v = (y + Math.random()) / this.height;

                    const px = (2 * u - 1) * viewportWidth / 2;
                    const py = (1 - 2 * v) * viewportHeight / 2;

                    const rayDir = forward.add(right.mul(px)).add(realUp.mul(py)).normalize();
                    const ray = new Ray(this.camera, rayDir);

                    color = color.add(this.trace(ray));
                }

                color = color.div(this.samples);

                // Gamma 校正
                color = new Vec3(
                    Math.sqrt(color.x),
                    Math.sqrt(color.y),
                    Math.sqrt(color.z)
                );

                const idx = (y * this.width + x) * 4;
                data[idx] = Math.min(255, color.x * 255);
                data[idx + 1] = Math.min(255, color.y * 255);
                data[idx + 2] = Math.min(255, color.z * 255);
                data[idx + 3] = 255;
            }
        }

        this.ctx.putImageData(this.imageData, 0, 0);

        const renderTime = (performance.now() - startTime).toFixed(2);
        const fps = (1000 / renderTime).toFixed(1);
        document.getElementById('renderInfo').textContent = 
            `渲染时间: ${renderTime}ms | FPS: ${fps} | 分辨率: ${this.width}x${this.height} | 采样: ${this.samples}x`;

        this.rendering = false;
    }

    startRendering() {
        this.render();
        
        const animate = () => {
            if (this.autoRotate && !this.rendering) {
                this.cameraRotation = (this.cameraRotation + 1) % 360;
                document.getElementById('cameraRot').value = this.cameraRotation;
                document.getElementById('cameraRotValue').textContent = `${this.cameraRotation}°`;
                this.render();
            }
            requestAnimationFrame(animate);
        };
        animate();
    }
}

// 初始化
const canvas = document.getElementById('raytracerCanvas');
const raytracer = new RayTracer(canvas);

const perfPanel = new UIComponents.PerformancePanel();
setInterval(() => {
    perfPanel.setStat('分辨率', `${raytracer.width}×${raytracer.height}`);
    perfPanel.setStat('采样', raytracer.samples);
    perfPanel.setStat('深度', raytracer.maxDepth);
    perfPanel.setStat('阴影', raytracer.enableShadows ? '开' : '关');
    perfPanel.setStat('反射', raytracer.enableReflections ? '开' : '关');
    perfPanel.setStat('折射', raytracer.enableRefractions ? '开' : '关');
}, 1000);
