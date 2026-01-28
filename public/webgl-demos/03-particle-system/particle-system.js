/**
 * WebGL 粒子系统
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const VERT = `
attribute vec3 aPosition;
attribute float aSize;
attribute vec3 aColor;
uniform mat4 uProj;
uniform float uTime;
varying vec3 vColor;
void main(){
    vec3 pos = aPosition;
    pos.y += sin(uTime + pos.x * 0.2) * 0.5;
    gl_Position = uProj * vec4(pos, 1.0);
    gl_PointSize = aSize;
    vColor = aColor;
}
`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
void main(){
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    float alpha = smoothstep(0.5, 0.2, d);
    gl_FragColor = vec4(vColor, alpha);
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

const count = 8000;
const positions = new Float32Array(count * 3);
const sizes = new Float32Array(count);
const colors = new Float32Array(count * 3);

for (let i=0;i<count;i++){
    positions[i*3] = (Math.random() - 0.5) * 20;
    positions[i*3+1] = (Math.random() - 0.5) * 12;
    positions[i*3+2] = (Math.random() - 0.5) * 20;
    sizes[i] = Math.random() * 4 + 2;
    colors[i*3] = 0.3 + Math.random()*0.7;
    colors[i*3+1] = 0.5 + Math.random()*0.5;
    colors[i*3+2] = 1.0;
}

function bindAttrib(data, name, size){
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
}

bindAttrib(positions, 'aPosition', 3);
bindAttrib(sizes, 'aSize', 1);
bindAttrib(colors, 'aColor', 3);

function perspective(fov, aspect, near, far){
    const f = 1 / Math.tan(fov/2);
    return [
        f/aspect,0,0,0,
        0,f,0,0,
        0,0,(far+near)/(near-far),-1,
        0,0,(2*far*near)/(near-far),0
    ];
}

const uProj = gl.getUniformLocation(program, 'uProj');
const uTime = gl.getUniformLocation(program, 'uTime');

gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

const perfPanel = new UIComponents.PerformancePanel();
perfPanel.setStat('粒子', count);

function render(t){
    gl.clearColor(0.03, 0.04, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const proj = perspective(60 * Math.PI/180, canvas.width/canvas.height, 0.1, 100);
    gl.uniformMatrix4fv(uProj, false, new Float32Array(proj));
    gl.uniform1f(uTime, t * 0.001);
    gl.drawArrays(gl.POINTS, 0, count);
    requestAnimationFrame(render);
}
render(0);
