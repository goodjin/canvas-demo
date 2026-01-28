/**
 * WebGL 实例化渲染
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const ext = gl.getExtension('ANGLE_instanced_arrays');

const VERT = `
attribute vec2 aPos;
attribute vec2 aOffset;
attribute vec3 aColor;
uniform float uTime;
varying vec3 vColor;
void main(){
    vec2 pos = aPos * 0.018 + aOffset;
    pos.y += sin(uTime + aOffset.x * 6.0) * 0.02;
    gl_Position = vec4(pos, 0.0, 1.0);
    vColor = aColor;
}
`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
void main(){
    gl_FragColor = vec4(vColor, 1.0);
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

const program = createProgram(VERT, FRAG);
gl.useProgram(program);

const quad = new Float32Array([-1,-1, 1,-1, -1,1, 1,1]);
const quadBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

const grid = 80;
const offsets = [];
const colors = [];
for (let y=0; y<grid; y++) {
    for (let x=0; x<grid; x++) {
        const ox = (x / grid - 0.5) * 2.0;
        const oy = (y / grid - 0.5) * 2.0;
        offsets.push(ox, oy);
        colors.push(0.3 + x/grid, 0.4 + y/grid*0.6, 1.0 - x/grid*0.4);
    }
}

const offsetBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, offsetBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(offsets), gl.STATIC_DRAW);

const colorBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

const aPos = gl.getAttribLocation(program, 'aPos');
const aOffset = gl.getAttribLocation(program, 'aOffset');
const aColor = gl.getAttribLocation(program, 'aColor');
const uTime = gl.getUniformLocation(program, 'uTime');

function bindAttrib(buffer, loc, size, divisor){
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    if (ext) ext.vertexAttribDivisorANGLE(loc, divisor);
}

if (!ext) {
    console.warn('实例化扩展不可用，使用降级模式');
}

bindAttrib(quadBuffer, aPos, 2, 0);
bindAttrib(offsetBuffer, aOffset, 2, 1);
bindAttrib(colorBuffer, aColor, 3, 1);

const perfPanel = new UIComponents.PerformancePanel();
perfPanel.setStat('实例', grid * grid);

function render(time){
    gl.clearColor(0.02, 0.03, 0.06, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, time * 0.001);

    if (ext) {
        ext.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, grid * grid);
    } else {
        for (let i=0;i<Math.min(400, grid*grid);i++) {
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
    }

    requestAnimationFrame(render);
}
render(0);
