/**
 * WebGL PBR 材质 (简化版)
 */

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl');
if (!gl) alert('当前浏览器不支持 WebGL');

const VERT = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vPos;
varying vec3 vNormal;
void main(){
    vec4 world = uModel * vec4(aPosition, 1.0);
    vPos = world.xyz;
    vNormal = mat3(uModel) * aNormal;
    gl_Position = uMVP * vec4(aPosition, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec3 vPos;
varying vec3 vNormal;
uniform vec3 uCam;
uniform vec3 uLight;
uniform float uRoughness;
uniform float uMetalness;

vec3 fresnelSchlick(float cosTheta, vec3 F0){
    return F0 + (1.0 - F0) * pow(1.0 - cosTheta, 5.0);
}

void main(){
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCam - vPos);
    vec3 L = normalize(uLight - vPos);
    vec3 H = normalize(V + L);

    float NdotL = max(dot(N, L), 0.0);
    float NdotV = max(dot(N, V), 0.0);
    float NdotH = max(dot(N, H), 0.0);
    float VdotH = max(dot(V, H), 0.0);

    float alpha = uRoughness * uRoughness;
    float alpha2 = alpha * alpha;

    float denom = (NdotH * NdotH * (alpha2 - 1.0) + 1.0);
    float D = alpha2 / (3.14159 * denom * denom + 0.0001);

    float k = (uRoughness + 1.0);
    k = (k * k) / 8.0;
    float Gv = NdotV / (NdotV * (1.0 - k) + k);
    float Gl = NdotL / (NdotL * (1.0 - k) + k);
    float G = Gv * Gl;

    vec3 F0 = mix(vec3(0.04), vec3(0.9,0.8,0.6), uMetalness);
    vec3 F = fresnelSchlick(VdotH, F0);

    vec3 numerator = D * G * F;
    float denomSpec = 4.0 * NdotV * NdotL + 0.0001;
    vec3 specular = numerator / denomSpec;

    vec3 kd = (vec3(1.0) - F) * (1.0 - uMetalness);
    vec3 baseColor = vec3(0.9, 0.6, 0.3);
    vec3 diffuse = kd * baseColor / 3.14159;

    vec3 color = (diffuse + specular) * NdotL;
    color = pow(color, vec3(1.0/2.2));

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

function createSphere(segments=40){
    const positions = [];
    const normals = [];
    const indices = [];
    for (let y=0; y<=segments; y++) {
        const v = y / segments;
        const theta = v * Math.PI;
        for (let x=0; x<=segments; x++) {
            const u = x / segments;
            const phi = u * Math.PI * 2;
            const nx = Math.sin(theta) * Math.cos(phi);
            const ny = Math.cos(theta);
            const nz = Math.sin(theta) * Math.sin(phi);
            positions.push(nx, ny, nz);
            normals.push(nx, ny, nz);
        }
    }
    const idx = (x,y) => y * (segments + 1) + x;
    for (let y=0; y<segments; y++) {
        for (let x=0; x<segments; x++) {
            const a = idx(x,y);
            const b = idx(x+1,y);
            const c = idx(x,y+1);
            const d = idx(x+1,y+1);
            indices.push(a,c,b, b,c,d);
        }
    }
    return { positions, normals, indices };
}

const program = createProgram(VERT, FRAG);
gl.useProgram(program);

const sphere = createSphere(40);

const posBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sphere.positions), gl.STATIC_DRAW);

const norBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, norBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sphere.normals), gl.STATIC_DRAW);

const idxBuffer = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(sphere.indices), gl.STATIC_DRAW);

const aPosition = gl.getAttribLocation(program, 'aPosition');
const aNormal = gl.getAttribLocation(program, 'aNormal');
const uMVP = gl.getUniformLocation(program, 'uMVP');
const uModel = gl.getUniformLocation(program, 'uModel');
const uCam = gl.getUniformLocation(program, 'uCam');
const uLight = gl.getUniformLocation(program, 'uLight');
const uRough = gl.getUniformLocation(program, 'uRoughness');
const uMetal = gl.getUniformLocation(program, 'uMetalness');

function bindAttrib(buffer, loc, size){
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
}

bindAttrib(posBuffer, aPosition, 3);
bindAttrib(norBuffer, aNormal, 3);

let roughness = 0.4;
let metalness = 0.2;
new UIComponents.ControlPanel({
    title: 'PBR 参数',
    controls: [
        { type: 'slider', id: 'rough', label: '粗糙度', min: 0.05, max: 1.0, step: 0.05, value: roughness, onChange: v => roughness = v },
        { type: 'slider', id: 'metal', label: '金属度', min: 0.0, max: 1.0, step: 0.05, value: metalness, onChange: v => metalness = v }
    ]
});

const perfPanel = new UIComponents.PerformancePanel();
perfPanel.setStat('顶点', sphere.positions.length / 3);
perfPanel.setStat('三角形', sphere.indices.length / 3);

gl.enable(gl.DEPTH_TEST);

function render(time){
    gl.clearColor(0.02, 0.02, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const angle = time * 0.0004;
    const model = rotationY(angle);
    const eye = [Math.cos(angle) * 3.2, 1.6, Math.sin(angle) * 3.2];
    const view = lookAt(eye, [0,0,0], [0,1,0]);
    const proj = perspective(50*Math.PI/180, canvas.width/canvas.height, 0.1, 20);
    const mvp = multiply(proj, multiply(view, model));

    gl.uniformMatrix4fv(uModel, false, new Float32Array(model));
    gl.uniformMatrix4fv(uMVP, false, new Float32Array(mvp));
    gl.uniform3fv(uCam, new Float32Array(eye));
    gl.uniform3fv(uLight, new Float32Array([2, 3, 2]));
    gl.uniform1f(uRough, roughness);
    gl.uniform1f(uMetal, metalness);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
    gl.drawElements(gl.TRIANGLES, sphere.indices.length, gl.UNSIGNED_SHORT, 0);

    requestAnimationFrame(render);
}

render(0);
