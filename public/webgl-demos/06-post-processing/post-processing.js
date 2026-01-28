/**
 * WebGL 后期处理
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SCENE_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform float uTime;
void main(){
    vec2 uv = vUv - 0.5;
    float r = length(uv);
    float glow = smoothstep(0.25, 0.0, r);
    vec3 col = mix(vec3(0.02,0.05,0.1), vec3(0.2,0.7,1.0), glow);
    col += 0.2 * sin(uTime + uv.xyx * 8.0);
    gl_FragColor = vec4(col, 1.0);
}
`;

const POST_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uTime;
uniform float uVignette;
void main(){
    float shift = 0.003;
    vec2 uv = vUv;
    vec3 col;
    col.r = texture2D(uTex, uv + vec2(shift,0.0)).r;
    col.g = texture2D(uTex, uv).g;
    col.b = texture2D(uTex, uv - vec2(shift,0.0)).b;

    float vignette = smoothstep(0.8, uVignette, length(uv - 0.5));
    col *= (1.0 - vignette);
    col += 0.03 * sin(uTime + uv.xyx * 10.0);
    gl_FragColor = vec4(col, 1.0);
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

const quad = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

const sceneProgram = createProgram(VERT, SCENE_FRAG);
const postProgram = createProgram(VERT, POST_FRAG);

function resize(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0,0,canvas.width,canvas.height);
    setupFBO();
}
window.addEventListener('resize', resize);

let fbo, tex;
function setupFBO(){
    if (tex) gl.deleteTexture(tex);
    if (fbo) gl.deleteFramebuffer(fbo);

    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

resize();

const perfPanel = new UIComponents.PerformancePanel();
perfPanel.setStat('Pass', 2);

let vignette = 0.9;
new UIComponents.ControlPanel({
    title: '后期控制',
    controls: [
        { type: 'slider', id: 'vignette', label: '暗角', min: 0.6, max: 0.98, step: 0.01, value: vignette, onChange: v => vignette = v }
    ]
});

function drawScene(t){
    gl.useProgram(sceneProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const aPos = gl.getAttribLocation(sceneProgram, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const uTime = gl.getUniformLocation(sceneProgram, 'uTime');
    gl.uniform1f(uTime, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

function drawPost(t){
    gl.useProgram(postProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const aPos = gl.getAttribLocation(postProgram, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(postProgram, 'uTime');
    const uTex = gl.getUniformLocation(postProgram, 'uTex');
    const uVig = gl.getUniformLocation(postProgram, 'uVignette');
    gl.uniform1f(uTime, t);
    gl.uniform1f(uVig, vignette);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uTex, 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

function render(time){
    const t = time * 0.001;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawScene(t);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawPost(t);

    requestAnimationFrame(render);
}

render(0);
