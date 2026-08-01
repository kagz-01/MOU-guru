import { useEffect, useRef } from "preact/hooks";

const vertexShaderSource = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentShaderSource = `
  precision highp float;
  uniform float u_time;
  uniform vec2 u_resolution;

  void main() {
    // Normalize coordinates and adjust for aspect ratio
    vec2 st = gl_FragCoord.xy / u_resolution.xy;
    st.x *= u_resolution.x / u_resolution.y;

    vec3 color = vec3(0.0);
    float t = u_time * 0.12;
    
    // Create organic fluid blobs that move smoothly over time
    vec2 p1 = vec2(sin(t * 1.1) * 0.8 + 1.0, cos(t * 0.8) * 0.5 + 0.5);
    vec2 p2 = vec2(cos(t * 1.3) * 0.6 + 1.0, sin(t * 0.9) * 0.7 + 0.5);
    vec2 p3 = vec2(sin(t * 0.7) * 0.9 + 1.0, cos(t * 1.2) * 0.6 + 0.5);

    // Calculate distances to blobs
    float d1 = length(st - p1);
    float d2 = length(st - p2);
    float d3 = length(st - p3);

    // Brand colors: deep blue, emerald, teal
    vec3 c1 = vec3(0.01, 0.10, 0.20); // Deep Blue
    vec3 c2 = vec3(0.00, 0.15, 0.10); // Emerald
    vec3 c3 = vec3(0.02, 0.20, 0.25); // Teal

    // Additive blending for a glowing fluid effect (Aurora)
    color += c1 * (0.3 / (d1 * d1 + 0.1));
    color += c2 * (0.3 / (d2 * d2 + 0.1));
    color += c3 * (0.3 / (d3 * d3 + 0.1));

    // Dark vignette at the edges to blend into the page
    float vignette = length(gl_FragCoord.xy / u_resolution.xy - 0.5);
    color *= smoothstep(0.9, 0.2, vignette);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // We use WebGL for premium 'Hard in Figma' fluid shader effects
    const gl = canvas.getContext("webgl");
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Shader compile error:", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = compileShader(
      gl.FRAGMENT_SHADER,
      fragmentShaderSource,
    );
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Full-screen quad
    const positions = new Float32Array([
      -1.0,
      -1.0,
      1.0,
      -1.0,
      -1.0,
      1.0,
      -1.0,
      1.0,
      1.0,
      -1.0,
      1.0,
      1.0,
    ]);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const timeLocation = gl.getUniformLocation(program, "u_time");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");

    let animId: number;
    const startTime = performance.now();

    const resize = () => {
      // Crisp rendering based on device pixel ratio
      const dpr = globalThis.devicePixelRatio || 1;
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
    };

    globalThis.addEventListener("resize", resize);
    resize();

    const render = (time: number) => {
      const uTime = (time - startTime) / 1000;
      gl.uniform1f(timeLocation, uTime);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      globalThis.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div class="absolute inset-0 w-full h-full overflow-hidden pointer-events-none -z-10">
      <canvas
        ref={canvasRef}
        class="w-full h-full"
        style={{ opacity: 0.8, filter: "blur(12px) contrast(1.1)" }}
      />
    </div>
  );
}
