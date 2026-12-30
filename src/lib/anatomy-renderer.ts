import type { AnatomyCamera } from './anatomy-camera';
import { shortestAngle } from './anatomy-camera';
export type AnatomyAppearance = { background: string; accent: string; dark: boolean };
function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
}
type GL = WebGLRenderingContext & { endFrameEXP?: () => void };
type MeshData = {
  target: string | null;
  kind: string;
  vertices: string;
  indices: string;
  count: number;
};
type Mesh = {
  target: string | null;
  kind: string;
  vertex: WebGLBuffer;
  index: WebGLBuffer;
  count: number;
  pick: number;
};
function decode64(value: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i++) table[alphabet.charCodeAt(i)] = i;
  const bytes = new Uint8Array(
    Math.floor((value.length * 3) / 4) - (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0),
  );
  let bits = 0,
    buffer = 0,
    offset = 0;
  for (let i = 0; i < value.length; i++) {
    const digit = table[value.charCodeAt(i)];
    if (digit < 0) break;
    buffer = (buffer << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[offset++] = (buffer >> bits) & 255;
    }
  }
  return bytes;
}
const vertexShader = `
attribute vec3 position;
attribute vec3 normal;
attribute vec2 material;
uniform vec4 camera;
varying vec3 vNormal;
varying vec2 vMaterial;
void main() {
  float c = cos(camera.x), s = sin(camera.x);
  vec3 p = position * 0.0001;
  vec3 rotated = vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
  vNormal = normalize(vec3(c*normal.x+s*normal.z,normal.y,-s*normal.x+c*normal.z));
  vMaterial = material;
  gl_Position = vec4(rotated.x/camera.w,(rotated.y-camera.y)/camera.z,-rotated.z/3.0,1.0);
}`;
const fragmentShader = `
precision mediump float;
varying vec3 vNormal;
varying vec2 vMaterial;
uniform vec3 tint;
uniform float picking;
uniform float pickId;
uniform float selected;
void main() {
  if (picking > 0.5) { gl_FragColor = vec4(pickId/255.0,0.0,0.0,1.0); return; }
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  float key = max(dot(n,normalize(vec3(-0.5,0.8,1.0))),0.0);
  float fill = max(dot(n,normalize(vec3(0.8,0.1,0.5))),0.0);
  float rim = pow(1.0-abs(n.z),3.0)*0.16;
  float spec = pow(max(dot(n,normalize(vec3(-0.25,0.4,1.0))),0.0),28.0)*0.15;
  float ao = 0.65+0.35*vMaterial.x;
  float tendon = mix(0.0,vMaterial.y*0.16,1.0-selected);
  vec3 lit = (tint+tendon)*(0.25+key*0.66+fill*0.2)*ao+spec+rim;
  gl_FragColor = vec4(lit,1.0);
}`;
// Render only on camera/selection changes. No idle animation loop or network assets.
export async function createAnatomyRenderer(
  gl: GL,
  initial: AnatomyCamera,
  selected: string,
  appearance: AnatomyAppearance,
) {
  const data = (await import('../../assets/anatomy/model.json')).default as MeshData[];
  const shaders: WebGLShader[] = [];
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not create anatomy shader');
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) || 'Anatomy shader failed');
    return shader;
  };
  const program = gl.createProgram();
  if (!program) throw new Error('Could not create anatomy renderer');
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShader));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShader));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) || 'Anatomy shader link failed');
  const attributes = ['position', 'normal', 'material'].map((n) =>
    gl.getAttribLocation(program, n),
  );
  const uniforms = Object.fromEntries(
    ['camera', 'tint', 'picking', 'pickId', 'selected'].map((n) => [
      n,
      gl.getUniformLocation(program, n),
    ]),
  );
  const ids = [...new Set(data.map((d) => d.target).filter(Boolean))] as string[];
  const meshes: Mesh[] = data.map((d) => {
    const vertex = gl.createBuffer()!,
      index = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vertex);
    gl.bufferData(gl.ARRAY_BUFFER, decode64(d.vertices), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, decode64(d.indices), gl.STATIC_DRAW);
    return {
      target: d.target,
      kind: d.kind,
      vertex,
      index,
      count: d.count,
      pick: d.target ? ids.indexOf(d.target) + 1 : 0,
    };
  });
  let background = rgb(appearance.background);
  let accent = rgb(appearance.accent);
  let dark = appearance.dark;
  let camera = { ...initial },
    current = selected,
    frame = 0,
    disposed = false;
  function draw(picking = false) {
    if (disposed) return;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    if (picking) gl.clearColor(0, 0, 0, 1);
    else gl.clearColor(...background, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.disable(gl.DITHER);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(program);
    const half = camera.span / 2;
    gl.uniform4f(
      uniforms.camera,
      (camera.angle * Math.PI) / 180,
      camera.center,
      half,
      (half * gl.drawingBufferWidth) / gl.drawingBufferHeight,
    );
    gl.uniform1f(uniforms.picking, picking ? 1 : 0);
    for (const m of meshes) {
      // A named cutaway exposes the real deep extensor geometry, never a painted overlay.
      if (
        current === 'erector-spinae' &&
        (m.kind === 'fascia' || m.target === 'latissimus-dorsi' || m.target === 'trapezius')
      )
        continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vertex);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.index);
      attributes.forEach((a) => gl.enableVertexAttribArray(a));
      gl.vertexAttribPointer(attributes[0], 3, gl.SHORT, false, 12, 0);
      gl.vertexAttribPointer(attributes[1], 3, gl.BYTE, true, 12, 6);
      gl.vertexAttribPointer(attributes[2], 2, gl.UNSIGNED_BYTE, true, 12, 9);
      const active = m.target === current;
      gl.uniform3f(
        uniforms.tint,
        ...((active
          ? accent
          : m.kind === 'bone'
            ? dark
              ? [0.59, 0.59, 0.61]
              : [0.55, 0.55, 0.58]
            : dark
              ? [0.76, 0.76, 0.79]
              : [0.57, 0.57, 0.6]) as [number, number, number]),
      );
      gl.uniform1f(uniforms.selected, active ? 1 : 0);
      gl.uniform1f(uniforms.pickId, m.pick);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
    if (!picking) {
      gl.flush();
      gl.endFrameEXP?.();
    }
  }
  const update = (next: AnatomyCamera, id: string, reducedMotion = false) => {
    cancelAnimationFrame(frame);
    current = id;
    const from = { ...camera },
      to = { ...next, angle: shortestAngle(camera.angle, next.angle) };
    if (reducedMotion) {
      camera = to;
      draw();
      return;
    }
    const start = Date.now();
    const tick = () => {
      if (disposed) return;
      const t = Math.min(1, (Date.now() - start) / 650),
        ease = t * t * (3 - 2 * t);
      camera = {
        ...to,
        angle: from.angle + (to.angle - from.angle) * ease,
        center: from.center + (to.center - from.center) * ease,
        span: from.span + (to.span - from.span) * ease,
      };
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  const pick = (x: number, y: number) => {
    if (disposed || x < 0 || x > 1 || y < 0 || y > 1) return null;
    // This renderer owns the context. Expo GL does not support querying
    // FRAMEBUFFER_BINDING; binding null restores its native drawing surface.
    const fbo = gl.createFramebuffer(),
      texture = gl.createTexture(),
      depth = gl.createRenderbuffer();
    const pixel = new Uint8Array(4);
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(
        gl.RENDERBUFFER,
        gl.DEPTH_COMPONENT16,
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
      );
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
        draw(true);
        gl.readPixels(
          Math.min(gl.drawingBufferWidth - 1, Math.floor(x * gl.drawingBufferWidth)),
          Math.min(gl.drawingBufferHeight - 1, Math.floor((1 - y) * gl.drawingBufferHeight)),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixel,
        );
      }
    } catch (error) {
      console.warn('Anatomy picking unavailable; use the muscle selector.', error);
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(texture);
      gl.deleteRenderbuffer(depth);
      draw();
    }
    return ids[pixel[0] - 1] || null;
  };
  draw();
  return {
    update,
    pick,
    redraw: () => draw(),
    setAppearance(next: AnatomyAppearance) {
      background = rgb(next.background);
      accent = rgb(next.accent);
      dark = next.dark;
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      meshes.forEach((m) => {
        gl.deleteBuffer(m.vertex);
        gl.deleteBuffer(m.index);
      });
      shaders.forEach((s) => gl.deleteShader(s));
      gl.deleteProgram(program);
    },
  };
}
export type AnatomyRenderer = Awaited<ReturnType<typeof createAnatomyRenderer>>;
