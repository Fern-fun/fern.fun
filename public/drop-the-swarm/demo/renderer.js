// Draws textured quads with WebGL 2, one instanced draw call for each texture.
const FLOATS = 10; // The same layout as DrawList in C#.

const VERTEX = `#version 300 es
layout(location=0) in vec4 axes; layout(location=1) in vec2 centre; layout(location=2) in vec4 colour;
uniform vec2 camera, scale; uniform vec4 part;
out vec2 uv; out vec4 tint;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec2 world = centre + axes.xy * corner.x + axes.zw * corner.y;
  gl_Position = vec4((world - camera) * scale, 0.0, 1.0);
  uv = part.xy + (corner * 0.5 + 0.5) * part.zw; tint = colour;
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 uv; in vec4 tint; uniform sampler2D image; out vec4 result;
void main() { vec4 c = texture(image, uv) * tint; result = vec4(c.rgb * c.a, c.a); }`;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser has no WebGL 2.');
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    this.camera = gl.getUniformLocation(program, 'camera');
    this.scale = gl.getUniformLocation(program, 'scale');
    this.part = gl.getUniformLocation(program, 'part');
    gl.uniform4f(this.part, 0, 0, 1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [[0, 4, 0], [1, 2, 16], [2, 4, 24]].forEach(([place, size, offset]) => {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, FLOATS * 4, offset);
      gl.vertexAttribDivisor(place, 1);
    });
    gl.enable(gl.BLEND);
    gl.clearColor(0.031, 0.039, 0.078, 1);
  }

  /** Makes a texture from an image, or from RGBA bytes with a size. The latter repeat. */
  texture(source, width, height = width) {
    const gl = this.gl, texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (width) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, width ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return texture;
  }

  begin() {
    const { gl, canvas } = this;
    const ratio = Math.min(devicePixelRatio, 2);
    const width = Math.round(innerWidth * ratio), height = Math.round(innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** zoom: screen units of the page for one unit of the world. */
  look(x, y, zoom) {
    this.gl.uniform2f(this.camera, x, y);
    this.gl.uniform2f(this.scale, 2 * zoom / innerWidth, -2 * zoom / innerHeight);
  }

  /** Fills the screen with a repeating picture. x and y: which of its pixels is at the left and top. */
  fill(texture, width, height, x, y, pixelSize) {
    const across = innerWidth / pixelSize / width, down = innerHeight / pixelSize / height;
    this.look(0, 0, 1);
    this.gl.uniform4f(this.part, x / width, y / height, across, down);
    this.draw(texture, new Float32Array([innerWidth / 2, 0, 0, innerHeight / 2, 0, 0, 1, 1, 1, 1]), 1);
    this.gl.uniform4f(this.part, 0, 0, 1, 1);
  }

  draw(texture, quads, count, add) {
    if (!count) return;
    const gl = this.gl;
    gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bufferData(gl.ARRAY_BUFFER, quads, gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  }
}
