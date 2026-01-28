/**
 * WebGL 水面模拟
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const VERT = `
attribute vec3 aPosition;
attribute vec2 aUv;
uniform mat4 uMVP;
uniform float uTime;
uniform float uAmp;
uniform float uSpeed;
varying vec3 vPos;
varying vec2 vUv;
void main(){
    vec3 pos = aPosition;
    float wave = sin(pos.x * 0.2 + uTime * uSpeed) + cos(pos.z * 0.25 - uTime * uSpeed * 0.8);
    pos.y += wave * uAmp;
    vPos = pos;
    vUv = aUv;
    gl_Position = uMVP * vec4(pos, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec3 vPos;
varying vec2 vUv;
uniform vec3 uLightDir;
void main(){
    vec3 n = normalize(vec3(-0.2, 1.0, -0.2));
    float diff = max(dot(n, normalize(uLightDir)), 0.0);
    vec3 base = mix(vec3(0.02,0.1,0.2), vec3(0.1,0.4,0.6), vUv.y);
    vec3 color = base * (0.3 + diff * 0.7);
    gl_FragColor = vec4(color, 1.0);
}
`;

function createShader(type, source){
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
}

function createProgram(vs, fs){
    const p = gl.createProgram();
    gl.attachShader(p, createShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, createShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    return p;
}

function resize(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0,0,canvas.width,canvas.height);
}
window.addEventListener('resize', resize);
resize();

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

function normalize(v){
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0]/l, v[1]/l, v[2]/l];
}

const program = createProgram(VERT, FRAG);
gl.useProgram(program);

const grid = 120;
const positions = [];
const uvs = [];
const indices = [];
const size = 60;

for (let z=0; z<=grid; z++) {
    for (let x=0; x<=grid; x++) {
        const px = (x/grid - 0.5) * size;
        const pz = (z/grid - 0.5) * size;
        positions.push(px, 0, pz);
        uvs.push(x/grid, z/grid);
    }
}

const idx = (x, z) => z * (grid + 1) + x;
for (let z=0; z<grid; z++) {
    for (let x=0; x<grid; x++) {
        const a = idx(x,z);
        const b = idx(x+1,z);
        const c = idx(x,z+1);
        const d = idx(x+1,z+1);
        indices.push(a,c,b, b,c,d);
    }
}

const posBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

const uvBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);

const idxBuffer = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

const aPosition = gl.getAttribLocation(program, 'aPosition');
const aUv = gl.getAttribLocation(program, 'aUv');
const uMVP = gl.getUniformLocation(program, 'uMVP');
const uTime = gl.getUniformLocation(program, 'uTime');
const uAmp = gl.getUniformLocation(program, 'uAmp');
const uSpeed = gl.getUniformLocation(program, 'uSpeed');
const uLightDir = gl.getUniformLocation(program, 'uLightDir');

function bindAttrib(buffer, location, size){
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
}

bindAttrib(posBuffer, aPosition, 3);
bindAttrib(uvBuffer, aUv, 2);

let amp = 1.5;
let speed = 1.0;

new UIComponents.ControlPanel({
    title: '水面参数',
    controls: [
        { type: 'slider', id: 'amp', label: '波高', min: 0.5, max: 3.0, step: 0.1, value: amp, onChange: v => amp = v },
        { type: 'slider', id: 'speed', label: '速度', min: 0.2, max: 2.5, step: 0.1, value: speed, onChange: v => speed = v }
    ]
});

const perfPanel = new UIComponents.PerformancePanel();
perfPanel.setStat('顶点', positions.length / 3);
perfPanel.setStat('三角形', indices.length / 3);

gl.enable(gl.DEPTH_TEST);

function render(t){
    gl.clearColor(0.02, 0.03, 0.06, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const eye = [Math.cos(t*0.0002) * 40, 20, Math.sin(t*0.0002) * 40];
    const view = lookAt(eye, [0,0,0], [0,1,0]);
    const proj = perspective(55*Math.PI/180, canvas.width/canvas.height, 0.1, 200);
    const mvp = multiply(proj, view);

    gl.uniformMatrix4fv(uMVP, false, new Float32Array(mvp));
    gl.uniform1f(uTime, t * 0.001);
    gl.uniform1f(uAmp, amp);
    gl.uniform1f(uSpeed, speed);
    gl.uniform3fv(uLightDir, new Float32Array([0.4, 1.0, 0.2]));

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

    requestAnimationFrame(render);
}

render(0);
