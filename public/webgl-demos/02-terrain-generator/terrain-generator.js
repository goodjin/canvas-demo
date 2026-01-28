/**
 * WebGL 地形生成器
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const VERT = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vNormal;
varying vec3 vWorld;
void main(){
    vec4 world = uModel * vec4(aPosition, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(uModel) * aNormal;
    gl_Position = uMVP * vec4(aPosition, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vWorld;
uniform vec3 uLightDir;
void main(){
    vec3 n = normalize(vNormal);
    float diff = max(dot(n, normalize(uLightDir)), 0.0);
    float height = vWorld.y;
    vec3 base = mix(vec3(0.1,0.4,0.1), vec3(0.6,0.6,0.6), smoothstep(0.2, 1.0, height));
    vec3 color = base * (0.3 + diff * 0.7);
    gl_FragColor = vec4(color, 1.0);
}
`;

function createShader(type, source){
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s));
    }
    return s;
}

function createProgram(vs, fs){
    const p = gl.createProgram();
    gl.attachShader(p, createShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, createShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(p));
    }
    return p;
}

function resize(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0,0,canvas.width,canvas.height);
}
window.addEventListener('resize', resize);
resize();

function noise(x, z){
    return (Math.sin(x*0.2) + Math.cos(z*0.18)) * 0.5 + Math.sin((x+z)*0.05) * 1.2;
}

function normalize(v){
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0]/l, v[1]/l, v[2]/l];
}

function createTerrain(size=80, step=1, heightScale=1){
    const positions = [];
    const normals = [];
    const indices = [];
    const half = (size * step) / 2;
    const heightMap = [];

    for (let z = 0; z <= size; z++) {
        for (let x = 0; x <= size; x++) {
            const wx = x * step - half;
            const wz = z * step - half;
            const h = noise(x, z) * 0.8 * heightScale;
            heightMap.push(h);
            positions.push(wx, h, wz);
            normals.push(0,1,0);
        }
    }

    const idx = (x, z) => z * (size + 1) + x;
    for (let z = 0; z < size; z++) {
        for (let x = 0; x < size; x++) {
            const a = idx(x, z);
            const b = idx(x + 1, z);
            const c = idx(x, z + 1);
            const d = idx(x + 1, z + 1);
            indices.push(a, c, b, b, c, d);
        }
    }

    for (let z = 1; z < size; z++) {
        for (let x = 1; x < size; x++) {
            const hL = heightMap[idx(x - 1, z)];
            const hR = heightMap[idx(x + 1, z)];
            const hD = heightMap[idx(x, z - 1)];
            const hU = heightMap[idx(x, z + 1)];
            const nx = hL - hR;
            const nz = hD - hU;
            const n = normalize([nx, 2, nz]);
            const i = idx(x, z) * 3;
            normals[i] = n[0];
            normals[i+1] = n[1];
            normals[i+2] = n[2];
        }
    }

    return { positions, normals, indices };
}

function perspective(fov, aspect, near, far){
    const f = 1 / Math.tan(fov/2);
    return [
        f/aspect,0,0,0,
        0,f,0,0,
        0,0,(far+near)/(near-far),-1,
        0,0,(2*far*near)/(near-far),0
    ];
}

function lookAt(eye, target, up){
    const z = normalize([eye[0]-target[0], eye[1]-target[1], eye[2]-target[2]]);
    const x = normalize([up[1]*z[2]-up[2]*z[1], up[2]*z[0]-up[0]*z[2], up[0]*z[1]-up[1]*z[0]]);
    const y = [z[1]*x[2]-z[2]*x[1], z[2]*x[0]-z[0]*x[2], z[0]*x[1]-z[1]*x[0]];
    return [
        x[0],y[0],z[0],0,
        x[1],y[1],z[1],0,
        x[2],y[2],z[2],0,
        -(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),
        -(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),
        -(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),
        1
    ];
}

function multiply(a, b){
    const out = new Array(16).fill(0);
    for (let i=0;i<4;i++) {
        for (let j=0;j<4;j++) {
            out[i*4+j] = a[i*4+0]*b[0*4+j] + a[i*4+1]*b[1*4+j] + a[i*4+2]*b[2*4+j] + a[i*4+3]*b[3*4+j];
        }
    }
    return out;
}

function rotationY(angle){
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
        c,0,-s,0,
        0,1,0,0,
        s,0,c,0,
        0,0,0,1
    ];
}

const program = createProgram(VERT, FRAG);
gl.useProgram(program);

gl.enable(gl.DEPTH_TEST);

let size = 90;
let heightScale = 1;
let terrain = createTerrain(size, 1, heightScale);

const posBuffer = gl.createBuffer();
const norBuffer = gl.createBuffer();
const idxBuffer = gl.createBuffer();

function uploadTerrain(){
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(terrain.positions), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, norBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(terrain.normals), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(terrain.indices), gl.STATIC_DRAW);
}

uploadTerrain();

const aPosition = gl.getAttribLocation(program, 'aPosition');
const aNormal = gl.getAttribLocation(program, 'aNormal');
const uMVP = gl.getUniformLocation(program, 'uMVP');
const uModel = gl.getUniformLocation(program, 'uModel');
const uLightDir = gl.getUniformLocation(program, 'uLightDir');

function bindAttrib(buffer, location, size){
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
}

bindAttrib(posBuffer, aPosition, 3);
bindAttrib(norBuffer, aNormal, 3);

const perfPanel = new UIComponents.PerformancePanel();
perfPanel.setStat('顶点', terrain.positions.length / 3);
perfPanel.setStat('三角形', terrain.indices.length / 3);

new UIComponents.ControlPanel({
    title: '地形控制',
    controls: [
        {
            type: 'slider',
            id: 'height',
            label: '高度起伏',
            min: 0.5,
            max: 2.0,
            step: 0.1,
            value: heightScale,
            onChange: v => {
                heightScale = v;
                terrain = createTerrain(size, 1, heightScale);
                uploadTerrain();
                perfPanel.setStat('顶点', terrain.positions.length / 3);
                perfPanel.setStat('三角形', terrain.indices.length / 3);
            }
        }
    ]
});

function render(time){
    gl.clearColor(0.03, 0.05, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const angle = time * 0.0002;
    const model = rotationY(angle);
    const eye = [Math.cos(angle) * 60, 30, Math.sin(angle) * 60];
    const view = lookAt(eye, [0,0,0], [0,1,0]);
    const proj = perspective(60 * Math.PI/180, canvas.width/canvas.height, 0.1, 200);
    const mvp = multiply(proj, multiply(view, model));

    gl.uniformMatrix4fv(uModel, false, new Float32Array(model));
    gl.uniformMatrix4fv(uMVP, false, new Float32Array(mvp));
    gl.uniform3fv(uLightDir, new Float32Array([0.5, 1.0, 0.2]));

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
    gl.drawElements(gl.TRIANGLES, terrain.indices.length, gl.UNSIGNED_SHORT, 0);

    requestAnimationFrame(render);
}

render(0);
