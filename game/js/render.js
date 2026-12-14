// Step to Victory - WebGL2 map renderer (single quad, id-map shader: fast on integrated GPUs)
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uId, uRelief, uFill, uCtrl;
uniform vec2 uMap, uView, uCenter; uniform float uZoom;
uniform float uHover, uSel; uniform int uMode;
out vec4 o;
bool isSea(float i){ return i < .5 || (i > 59999.5 && i < 65534.5); }
float pid(vec2 m){ vec4 t = texture(uId, m / uMap); return floor(t.r*255.+.5) + floor(t.g*255.+.5)*256.; }
vec4 fill(float id){ float i = id; return texelFetch(uFill, ivec2(int(mod(i,64.)), int(floor(i/64.))), 0); }
void main(){
  vec2 s = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  vec2 m = (s - uView*.5) / uZoom + uCenter;
  if (m.x < 0. || m.y < 0. || m.x > uMap.x || m.y > uMap.y) { vec2 e = max(vec2(0.), max(-m, m - uMap)); float fd = clamp(length(e) / 900., 0., 1.); o = vec4(mix(vec3(.36,.53,.71)*.93, vec3(.2,.29,.40), fd), 1.); return; }
  float id = pid(m);
  vec3 rel = texture(uRelief, m / uMap).rgb;
  float shade = rel.r;
  vec3 c;
  if (isSea(id)) {                      // sea
    c = mix(vec3(.62,.77,.87), vec3(.36,.53,.71), clamp(rel.g*1.2,0.,1.));
    c *= .93 + .14*shade;
  } else if (id > 65534.5) {           // non playable land
    c = vec3(.62,.60,.56) * (.62 + .62*shade);
  } else {
    vec4 f = fill(id);
    c = f.rgb;
    vec4 oc = texelFetch(uCtrl, ivec2(int(mod(id,64.)), int(floor(id/64.))), 0);
    if (oc.a > .5) { float st = step(.5, fract((m.x + m.y) / 9.)); c = mix(c, oc.rgb, st); }
    float sh = .70 + .62*shade;        // mixed style: soft relief
    c *= sh;
    c = mix(c, vec3(.93,.92,.90), smoothstep(.45,.85,rel.g)*.22);   // rugged highlands lighter
    float riv = smoothstep(.35,.8,rel.b) * smoothstep(.35,.9,uZoom);
    c = mix(c, vec3(.35,.55,.75), riv*.75);
    if (abs(id-uHover) < .5) c = mix(c, vec3(1.), .22);
    if (abs(id-uSel) < .5) c = mix(c, vec3(1.,.95,.6), .30);
  }
  if (isSea(id) && id > .5) { if (abs(id-uHover) < .5) c = mix(c, vec3(1.), .12); if (abs(id-uSel) < .5) c = mix(c, vec3(1.,.95,.6), .22); }
  // borders
  if (!isSea(id)) {
    float px = max(1., .8/uZoom);
    float a = pid(m+vec2(px,0.)), b = pid(m-vec2(px,0.)), cc = pid(m+vec2(0.,px)), d = pid(m-vec2(0.,px));
    bool pb = a!=id || b!=id || cc!=id || d!=id;
    if (pb && id < 65534.5) {
      float own = fill(id).a;
      bool cb = false;
      for (int k=0;k<4;k++){ float n = k==0?a:k==1?b:k==2?cc:d; if (n!=id){ if (isSea(n) || n>65534.5) cb = true; else if (abs(fill(n).a-own)>.001) cb = true; } }
      if (cb) c *= .38; else if (uZoom > .35) c *= mix(1., .80, smoothstep(.35,.9,uZoom));
    } else if (pb) c *= .85;
    if (abs(id-uSel) < .5 && pb) c = vec3(1.,.9,.4);
  } else {
    float px = max(1., .8/uZoom);
    float a = pid(m+vec2(px,0.)), b = pid(m-vec2(px,0.)), cc = pid(m+vec2(0.,px)), d = pid(m-vec2(0.,px));
    if (!isSea(a) || !isSea(b) || !isSea(cc) || !isSea(d)) c *= .55;   // coastline
    else if ((a!=id || b!=id || cc!=id || d!=id) && uZoom > .45) c *= mix(1., .9, smoothstep(.45, 1., uZoom)); // sea zone borders
  }
  o = vec4(c,1.);
}`;

export class MapRenderer {
  constructor(canvas, meta, idImg, reliefImg) {
    this.canvas = canvas; this.meta = meta;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL2 not supported');
    this.gl = gl;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    this.pr = pr; gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ['uId', 'uRelief', 'uFill', 'uCtrl', 'uMap', 'uView', 'uCenter', 'uZoom', 'uHover', 'uSel', 'uMode']) this.u[n] = gl.getUniformLocation(pr, n);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.texId = this.tex(0, idImg, gl.NEAREST);
    this.texRelief = this.tex(1, reliefImg, gl.LINEAR);
    this.fillData = new Uint8Array(64 * 64 * 4);
    this.texFill = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.texFill);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.fillData);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    this.ctrlData = new Uint8Array(64 * 64 * 4);
    this.texCtrl = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.texCtrl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.ctrlData);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    gl.uniform1i(this.u.uId, 0); gl.uniform1i(this.u.uRelief, 1); gl.uniform1i(this.u.uFill, 2); gl.uniform1i(this.u.uCtrl, 3);
    gl.uniform2f(this.u.uMap, meta.width, meta.height);
    this.hover = -1; this.sel = -1; this.dirty = true;
    // CPU copy of id map for picking
    const c = document.createElement('canvas'); c.width = meta.width; c.height = meta.height;
    const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(idImg, 0, 0);
    const d = cx.getImageData(0, 0, meta.width, meta.height).data;
    this.ids = new Uint16Array(meta.width * meta.height);
    for (let i = 0, j = 0; i < this.ids.length; i++, j += 4) this.ids[i] = d[j] | (d[j + 1] << 8);
  }
  tex(unit, img, filter) {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  setFill(pid, r, g, b, ownerIdx) { const o = pid * 4; this.fillData[o] = r; this.fillData[o + 1] = g; this.fillData[o + 2] = b; this.fillData[o + 3] = ownerIdx; }
  setCtrl(pid, r, g, b, on) { const o = pid * 4; this.ctrlData[o] = r; this.ctrlData[o + 1] = g; this.ctrlData[o + 2] = b; this.ctrlData[o + 3] = on ? 255 : 0; }
  uploadFill() {
    { const gl = this.gl; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.texCtrl); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, this.ctrlData); } const gl = this.gl; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.texFill); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, this.fillData); this.dirty = true; }
  pick(mx, my) { const x = mx | 0, y = my | 0; if (x < 0 || y < 0 || x >= this.meta.width || y >= this.meta.height) return 0; return this.ids[y * this.meta.width + x]; }
  draw(cam) {
    const gl = this.gl, dpr = cam.dpr;
    const w = this.canvas.width, h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(this.u.uView, w, h); gl.uniform2f(this.u.uCenter, cam.x, cam.y); gl.uniform1f(this.u.uZoom, cam.zoom * dpr);
    gl.uniform1f(this.u.uHover, this.hover); gl.uniform1f(this.u.uSel, this.sel); gl.uniform1i(this.u.uMode, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.dirty = false;
  }
}
