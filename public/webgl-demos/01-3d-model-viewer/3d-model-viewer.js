// WebGL 3D 模型查看器

class WebGLModelViewer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        
        if (!this.gl) {
            alert('您的浏览器不支持 WebGL');
            return;
        }

        this.rotation = { x: 0, y: 0 };
        this.autoRotate = true;
        this.rotationSpeed = 1.0;
        this.lightIntensity = 1.0;
        this.wireframe = false;
        this.currentModel = 'cube';
        
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        this.init();
    }

    init() {
        this.setupCanvas();
        this.createShaders();
        this.setupControls();
        this.loadModel('cube');
        this.setupPerformance();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        const gl = this.gl;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.1, 0.1, 0.1, 1.0);

        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        });

        // 鼠标交互
        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
        });

        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.clientX - this.lastMouseX;
                const deltaY = e.clientY - this.lastMouseY;
                
                this.rotation.y += deltaX * 0.01;
                this.rotation.x += deltaY * 0.01;
                
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
            }
        });

        this.canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.cameraDistance += e.deltaY * 0.01;
            this.cameraDistance = Math.max(2, Math.min(10, this.cameraDistance));
        });

        this.cameraDistance = 5;
    }

    createShaders() {
        const gl = this.gl;

        // 顶点着色器
        const vsSource = `
            attribute vec3 aPosition;
            attribute vec3 aNormal;
            
            uniform mat4 uModelViewMatrix;
            uniform mat4 uProjectionMatrix;
            uniform mat4 uNormalMatrix;
            
            varying vec3 vNormal;
            varying vec3 vPosition;
            
            void main() {
                vec4 worldPosition = uModelViewMatrix * vec4(aPosition, 1.0);
                vPosition = worldPosition.xyz;
                vNormal = normalize((uNormalMatrix * vec4(aNormal, 0.0)).xyz);
                gl_Position = uProjectionMatrix * worldPosition;
            }
        `;

        // 片元着色器
        const fsSource = `
            precision mediump float;
            
            varying vec3 vNormal;
            varying vec3 vPosition;
            
            uniform vec3 uLightPosition;
            uniform float uLightIntensity;
            uniform vec3 uColor;
            
            void main() {
                vec3 normal = normalize(vNormal);
                vec3 lightDir = normalize(uLightPosition - vPosition);
                
                // 环境光
                vec3 ambient = uColor * 0.3;
                
                // 漫反射
                float diff = max(dot(normal, lightDir), 0.0);
                vec3 diffuse = uColor * diff * uLightIntensity;
                
                // 镜面反射
                vec3 viewDir = normalize(-vPosition);
                vec3 reflectDir = reflect(-lightDir, normal);
                float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);
                vec3 specular = vec3(1.0) * spec * 0.5;
                
                vec3 result = ambient + diffuse + specular;
                gl_FragColor = vec4(result, 1.0);
            }
        `;

        // 编译着色器
        const vertexShader = this.compileShader(gl.VERTEX_SHADER, vsSource);
        const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fsSource);

        // 创建程序
        this.program = gl.createProgram();
        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);

        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            console.error('Unable to initialize shader program:', gl.getProgramInfoLog(this.program));
            return;
        }

        // 获取属性和uniform位置
        this.programInfo = {
            attribLocations: {
                position: gl.getAttribLocation(this.program, 'aPosition'),
                normal: gl.getAttribLocation(this.program, 'aNormal'),
            },
            uniformLocations: {
                modelViewMatrix: gl.getUniformLocation(this.program, 'uModelViewMatrix'),
                projectionMatrix: gl.getUniformLocation(this.program, 'uProjectionMatrix'),
                normalMatrix: gl.getUniformLocation(this.program, 'uNormalMatrix'),
                lightPosition: gl.getUniformLocation(this.program, 'uLightPosition'),
                lightIntensity: gl.getUniformLocation(this.program, 'uLightIntensity'),
                color: gl.getUniformLocation(this.program, 'uColor'),
            },
        };
    }

    compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }

        return shader;
    }

    loadModel(type) {
        this.currentModel = type;
        let vertices, normals, indices;

        switch (type) {
            case 'cube':
                ({ vertices, normals, indices } = this.createCube());
                break;
            case 'sphere':
                ({ vertices, normals, indices } = this.createSphere(32, 32));
                break;
            case 'torus':
                ({ vertices, normals, indices } = this.createTorus(32, 16));
                break;
        }

        this.buffers = this.createBuffers(vertices, normals, indices);
        this.indexCount = indices.length;
        
        document.getElementById('vertices').textContent = vertices.length / 3;
        document.getElementById('triangles').textContent = indices.length / 3;
    }

    createCube() {
        const vertices = new Float32Array([
            -1,-1, 1,  1,-1, 1,  1, 1, 1, -1, 1, 1, // 前
            -1,-1,-1, -1, 1,-1,  1, 1,-1,  1,-1,-1, // 后
            -1, 1,-1, -1, 1, 1,  1, 1, 1,  1, 1,-1, // 上
            -1,-1,-1,  1,-1,-1,  1,-1, 1, -1,-1, 1, // 下
             1,-1,-1,  1, 1,-1,  1, 1, 1,  1,-1, 1, // 右
            -1,-1,-1, -1,-1, 1, -1, 1, 1, -1, 1,-1, // 左
        ]);

        const normals = new Float32Array([
            0,0,1, 0,0,1, 0,0,1, 0,0,1,
            0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
            0,1,0, 0,1,0, 0,1,0, 0,1,0,
            0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0,
            1,0,0, 1,0,0, 1,0,0, 1,0,0,
            -1,0,0, -1,0,0, -1,0,0, -1,0,0,
        ]);

        const indices = new Uint16Array([
            0,1,2, 0,2,3,    4,5,6, 4,6,7,
            8,9,10, 8,10,11, 12,13,14, 12,14,15,
            16,17,18, 16,18,19, 20,21,22, 20,22,23,
        ]);

        return { vertices, normals, indices };
    }

    createSphere(latBands, longBands) {
        const vertices = [];
        const normals = [];
        const indices = [];

        for (let lat = 0; lat <= latBands; lat++) {
            const theta = (lat * Math.PI) / latBands;
            const sinTheta = Math.sin(theta);
            const cosTheta = Math.cos(theta);

            for (let long = 0; long <= longBands; long++) {
                const phi = (long * 2 * Math.PI) / longBands;
                const sinPhi = Math.sin(phi);
                const cosPhi = Math.cos(phi);

                const x = cosPhi * sinTheta;
                const y = cosTheta;
                const z = sinPhi * sinTheta;

                vertices.push(x, y, z);
                normals.push(x, y, z);
            }
        }

        for (let lat = 0; lat < latBands; lat++) {
            for (let long = 0; long < longBands; long++) {
                const first = lat * (longBands + 1) + long;
                const second = first + longBands + 1;

                indices.push(first, second, first + 1);
                indices.push(second, second + 1, first + 1);
            }
        }

        return {
            vertices: new Float32Array(vertices),
            normals: new Float32Array(normals),
            indices: new Uint16Array(indices)
        };
    }

    createTorus(radialSegments, tubularSegments) {
        const vertices = [];
        const normals = [];
        const indices = [];
        const R = 1.0; // 主半径
        const r = 0.4; // 管半径

        for (let i = 0; i <= radialSegments; i++) {
            const u = (i / radialSegments) * Math.PI * 2;
            const cosU = Math.cos(u);
            const sinU = Math.sin(u);

            for (let j = 0; j <= tubularSegments; j++) {
                const v = (j / tubularSegments) * Math.PI * 2;
                const cosV = Math.cos(v);
                const sinV = Math.sin(v);

                const x = (R + r * cosV) * cosU;
                const y = r * sinV;
                const z = (R + r * cosV) * sinU;

                vertices.push(x, y, z);

                const nx = cosV * cosU;
                const ny = sinV;
                const nz = cosV * sinU;
                normals.push(nx, ny, nz);
            }
        }

        for (let i = 0; i < radialSegments; i++) {
            for (let j = 0; j < tubularSegments; j++) {
                const a = i * (tubularSegments + 1) + j;
                const b = a + tubularSegments + 1;

                indices.push(a, b, a + 1);
                indices.push(b, b + 1, a + 1);
            }
        }

        return {
            vertices: new Float32Array(vertices),
            normals: new Float32Array(normals),
            indices: new Uint16Array(indices)
        };
    }

    createBuffers(vertices, normals, indices) {
        const gl = this.gl;

        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        const normalBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);

        const indexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

        return { position: positionBuffer, normal: normalBuffer, indices: indexBuffer };
    }

    setupControls() {
        document.getElementById('speed').addEventListener('input', (e) => {
            this.rotationSpeed = parseFloat(e.target.value);
            document.getElementById('speedValue').textContent = this.rotationSpeed.toFixed(1);
        });

        document.getElementById('light').addEventListener('input', (e) => {
            this.lightIntensity = parseFloat(e.target.value);
            document.getElementById('lightValue').textContent = this.lightIntensity.toFixed(1);
        });
    }

    render(time) {
        const gl = this.gl;
        
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.program);

        // 自动旋转
        if (this.autoRotate && !this.isDragging) {
            this.rotation.y += 0.005 * this.rotationSpeed;
        }

        // 投影矩阵
        const aspect = this.canvas.width / this.canvas.height;
        const projectionMatrix = this.perspective(45 * Math.PI / 180, aspect, 0.1, 100.0);

        // 模型视图矩阵
        const modelViewMatrix = this.mat4Identity();
        this.mat4Translate(modelViewMatrix, [0, 0, -this.cameraDistance]);
        this.mat4RotateX(modelViewMatrix, this.rotation.x);
        this.mat4RotateY(modelViewMatrix, this.rotation.y);

        // 法线矩阵
        const normalMatrix = this.mat4Inverse(modelViewMatrix);
        this.mat4Transpose(normalMatrix);

        // 设置 uniforms
        gl.uniformMatrix4fv(this.programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
        gl.uniformMatrix4fv(this.programInfo.uniformLocations.modelViewMatrix, false, modelViewMatrix);
        gl.uniformMatrix4fv(this.programInfo.uniformLocations.normalMatrix, false, normalMatrix);
        gl.uniform3fv(this.programInfo.uniformLocations.lightPosition, [5, 5, 5]);
        gl.uniform1f(this.programInfo.uniformLocations.lightIntensity, this.lightIntensity);
        gl.uniform3fv(this.programInfo.uniformLocations.color, [0.4, 0.6, 1.0]);

        // 绑定顶点数据
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position);
        gl.vertexAttribPointer(this.programInfo.attribLocations.position, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.programInfo.attribLocations.position);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.normal);
        gl.vertexAttribPointer(this.programInfo.attribLocations.normal, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.programInfo.attribLocations.normal);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.indices);

        // 绘制
        if (this.wireframe) {
            for (let i = 0; i < this.indexCount; i += 3) {
                gl.drawElements(gl.LINE_LOOP, 3, gl.UNSIGNED_SHORT, i * 2);
            }
        } else {
            gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
        }
    }

    animate() {
        const startTime = performance.now();
        
        this.render();
        
        const endTime = performance.now();
        const fps = Math.round(1000 / (endTime - startTime));
        document.getElementById('fps').textContent = Math.min(fps, 60);

        requestAnimationFrame(() => this.animate());
    }

    // 矩阵工具函数
    mat4Identity() {
        return new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ]);
    }

    mat4Translate(mat, vec) {
        mat[12] += vec[0];
        mat[13] += vec[1];
        mat[14] += vec[2];
    }

    mat4RotateX(mat, angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const rot = [
            1, 0, 0, 0,
            0, c, s, 0,
            0, -s, c, 0,
            0, 0, 0, 1
        ];
        this.mat4Multiply(mat, rot);
    }

    mat4RotateY(mat, angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const rot = [
            c, 0, -s, 0,
            0, 1, 0, 0,
            s, 0, c, 0,
            0, 0, 0, 1
        ];
        this.mat4Multiply(mat, rot);
    }

    mat4Multiply(a, b) {
        const result = new Float32Array(16);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                result[i * 4 + j] = 0;
                for (let k = 0; k < 4; k++) {
                    result[i * 4 + j] += a[i * 4 + k] * b[k * 4 + j];
                }
            }
        }
        for (let i = 0; i < 16; i++) a[i] = result[i];
    }

    mat4Inverse(mat) {
        // 简化版逆矩阵（仅用于法线变换）
        return new Float32Array(mat);
    }

    mat4Transpose(mat) {
        const temp = new Float32Array(mat);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                mat[i * 4 + j] = temp[j * 4 + i];
            }
        }
    }

    perspective(fov, aspect, near, far) {
        const f = 1.0 / Math.tan(fov / 2);
        const rangeInv = 1.0 / (near - far);

        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (near + far) * rangeInv, -1,
            0, 0, near * far * rangeInv * 2, 0
        ]);
    }

    setupPerformance() {
        this.perfPanel = new UIComponents.PerformancePanel();
        setInterval(() => {
            this.perfPanel.setStat('模型', this.currentModel);
            this.perfPanel.setStat('顶点', document.getElementById('vertices').textContent);
            this.perfPanel.setStat('三角形', document.getElementById('triangles').textContent);
        }, 1000);
    }
}

// 全局函数
let viewer;

function loadModel(type) {
    viewer.loadModel(type);
}

function toggleWireframe() {
    viewer.wireframe = !viewer.wireframe;
}

function toggleAutoRotate() {
    viewer.autoRotate = !viewer.autoRotate;
}

// 初始化
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvas');
    viewer = new WebGLModelViewer(canvas);
});
