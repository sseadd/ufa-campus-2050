import { MercatorCoordinate, type CustomLayerInterface } from 'maplibre-gl';
import { AIR_CORRIDOR, BRIDGE_CABLES } from '../../data/campusData';

// Обычный line в MapLibre лежит на земле. Для вант и пунктира используем
// матрицу той же камеры и глубину сцены, без второго Canvas или WebGL-контекста.
export function elevatedLines(
  progress: () => number,
  hubs: number[][],
  winter: () => boolean,
): CustomLayerInterface {
  const cables = BRIDGE_CABLES.map(([a, b]) => [MercatorCoordinate.fromLngLat(a, 78), MercatorCoordinate.fromLngLat(b, 22)]);
  const start = MercatorCoordinate.fromLngLat(AIR_CORRIDOR.from, AIR_CORRIDOR.altitude);
  const end = MercatorCoordinate.fromLngLat(AIR_CORRIDOR.to, AIR_CORRIDOR.landing);
  const dashes = 34;
  const vertices = new Float32Array((cables.length * 2 + dashes * 6) * 4);
  let program: WebGLProgram;
  let buffer: WebGLBuffer;
  let array: WebGLVertexArrayObject;
  let color: WebGLUniformLocation | null;
  return {
    id: 'future-air', type: 'custom', renderingMode: '3d',
    onAdd(_, gl) {
      program = gl.createProgram()!;
      function attach(type: number, source: string) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, '#version 300 es\n' + source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      attach(gl.VERTEX_SHADER, 'layout(location=0) in vec4 clip; void main(){gl_Position=clip;}');
      attach(gl.FRAGMENT_SHADER, 'precision mediump float; uniform vec4 tint; out vec4 pixel; void main(){pixel=tint;}');
      gl.linkProgram(program);
      color = gl.getUniformLocation(program, 'tint');
      array = gl.createVertexArray()!;
      buffer = gl.createBuffer()!;
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    },
    render(gl, { defaultProjectionData: { mainMatrix: matrix } }) {
      const p = progress();
      if (!p) { hubs.length = 0; return; }
      // Сначала проекция в двойной точности, затем компактный буфер clip-координат.
      let n = 0;
      function vertex(x: number, y: number, z: number) {
        for (let i=0; i<4; i++) vertices[n++] = matrix[i]*x + matrix[4+i]*y + matrix[8+i]*z + matrix[12+i];
      }
      for (const cable of cables) for (const v of cable) vertex(v.x, v.y, v.z*p);
      const cableVertices = n / 4;
      function dash(t: number) {
        vertex(start.x+(end.x-start.x)*t, start.y+(end.y-start.y)*t, start.z+(end.z-start.z)*t + start.z*t*(1-t));
      }
      for (let i=0; i<dashes*p; i++) {
        const a = n;
        dash(i/dashes);
        dash(Math.min(p,i===dashes-1 ? 1 : (i+0.62)/dashes));
        if (i===0 || i===dashes-1) {
          const k = i===0 ? a : a+4;
          hubs[Number(i>0)] = [(1+vertices[k]/vertices[k+3])/2,(1-vertices[k+1]/vertices[k+3])/2];
        }
        const dx = (vertices[a+4]/vertices[a+7]-vertices[a]/vertices[a+3])*gl.drawingBufferWidth;
        const dy = (vertices[a+5]/vertices[a+7]-vertices[a+1]/vertices[a+3])*gl.drawingBufferHeight;
        const width = 3 * Math.min(devicePixelRatio,1.5) / (Math.hypot(dx,dy) || 1);
        vertices.copyWithin(a+8,a,a+8);
        vertices.copyWithin(a+16,a,a+8);
        for (let j=0; j<6; j++) {
          const k = a+4*j;
          const scale = vertices[k+3] * width * (j===0 || j===1 || j===3 ? 1 : -1);
          vertices[k] -= dy*scale/gl.drawingBufferWidth;
          vertices[k+1] += dx*scale/gl.drawingBufferHeight;
        }
        n += 16;
      }
      const total = n / 4;
      gl.useProgram(program);
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      if (n > 0) gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices,0,n);
      if (cableVertices > 0) {
        if (winter()) gl.uniform4f(color,0.01*p,0.52*p,0.78*p,p);
        else gl.uniform4f(color,0.03*p,0.36*p,0.35*p,p);
        gl.drawArrays(gl.LINES,0,cableVertices);
      }
      if (total > cableVertices) {
        if (winter()) gl.uniform4f(color,0.96*p,0.62*p,0.04*p,p);
        else gl.uniform4f(color,0.016*p,0.47*p,0.34*p,p);
        gl.drawArrays(gl.TRIANGLES,cableVertices,total-cableVertices);
      }
      gl.bindVertexArray(null);
    },
    onRemove(_, gl) {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(array);
      gl.deleteProgram(program);
    },
  };
}
