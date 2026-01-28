/**
 * WebGL 着色器实验场
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const VERT = `
attribute vec2 aPos;
void main(){
    gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const presets = {
    plasma: `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
void main(){
    vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;
    float t = uTime * 0.6;
    float c = sin(uv.x*6.0 + t) + sin(uv.y*7.0 - t) + sin((uv.x+uv.y)*5.0 + t);
    vec3 col = 0.5 + 0.5*cos(vec3(0.2,0.6,1.0) + c + t);
    gl_FragColor = vec4(col, 1.0);
}
`,
    waves: `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    float y = sin(uv.x*10.0 + uTime) * 0.1 + sin(uv.x*20.0 - uTime*1.5) * 0.05;
    float d = abs(uv.y - 0.5 - y);
    float glow = smoothstep(0.02, 0.0, d);
    vec3 col = mix(vec3(0.05,0.1,0.2), vec3(0.2,0.8,1.0), glow);
    gl_FragColor = vec4(col, 1.0);
}
`,
    grid: `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 gv = fract(uv * 12.0) - 0.5;
    float line = smoothstep(0.02, 0.0, abs(gv.x)) + smoothstep(0.02, 0.0, abs(gv.y));
    float pulse = 0.5 + 0.5*sin(uTime + uv.x*6.0);
    vec3 col = mix(vec3(0.02,0.02,0.05), vec3(0.4,0.8,1.0)*pulse, line);
    gl_FragColor = vec4(col, 1.0);
}
`
};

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

const quad = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

let program = null;
let uRes, uTime;
let speed = 1;
let currentPreset = 'plasma';

const perfPanel = new UIComponents.PerformancePanel();

function usePreset(name){
    currentPreset = name;
    program = createProgram(VERT, presets[name]);
    gl.useProgram(program);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    uRes = gl.getUniformLocation(program, 'uRes');
    uTime = gl.getUniformLocation(program, 'uTime');
    perfPanel.setStat('模式', name);
}

usePreset('plasma');

new UIComponents.ControlPanel({
    title: 'Shader 预设',
    controls: [
        { type: 'button-group', buttons: [
            { label: 'Plasma', onClick: () => usePreset('plasma') },
            { label: 'Waves', style: 'secondary', onClick: () => usePreset('waves') },
            { label: 'Grid', style: 'secondary', onClick: () => usePreset('grid') }
        ]},
        { type: 'slider', id: 'speed', label: '动画速度', min: 0.2, max: 2.5, step: 0.1, value: 1, onChange: v => speed = v }
    ]
});

function render(t){
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t * 0.001 * speed);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(render);
}
render(0);
