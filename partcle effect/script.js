(() => {
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  if (reducedMotionQuery && reducedMotionQuery.matches) {
    return;
  }

  // --- Configuration (BreathDearMedusae physics + Neon & Purple palette) ---
  const CONFIG = {
    fovDeg: 75,
    cameraZ: 5.0,
    gridSpacing: 0.32,
    gridJitter: 0.2,
    cursorRadius: 0.047,
    cursorStrength: 3.0,
    dragFactor: 0.015,
    haloScaleX: 1.3,
    haloScaleY: 1.0,
    radiusBase: 1.5,
    radiusAmplitude: 0.29,
    shapeAmplitude: 0.46,
    rimWidth: 1.17,
    outerStartOffset: 0.26,
    outerEndOffset: 1.43,
    outerOscFreq: 2.6,
    outerOscAmp: 0.76,
    baseSize: 0.0156,
    activeSize: 0.0416,
    blobScaleX: 1.0,
    blobScaleY: 0.6,
    rotationSpeed: 0.1,
    rotationJitter: 0.2,
  };

  const VERTEX_SHADER = `#version 300 es
    precision highp float;

    in vec2 a_quad;
    in vec3 a_offset;
    in float a_random;

    uniform float u_time;
    uniform vec2 u_mouse;
    uniform float u_aspect;
    uniform float u_fovScale;
    uniform float u_cameraZ;

    out vec2 v_uv;
    out float v_rim;
    out vec3 v_worldPos;
    out float v_random;

    float hash21(vec2 p) {
      p = fract(p * vec2(127.1, 311.7));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    float valueNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);

      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));

      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    void main() {
      vec3 pos = a_offset;

      // 1. Continuous "Alive Flow" across the entire particle ocean
      float driftSpeed = u_time * 0.15;
      pos.x += (sin(driftSpeed + pos.y * 0.5) + sin(driftSpeed * 0.5 + pos.y * 2.0)) * 0.25;
      pos.y += (cos(driftSpeed + pos.x * 0.5) + cos(driftSpeed * 0.5 + pos.x * 2.0)) * 0.25;

      // 2. Elliptical halo distance & radial direction from smoothed mouse target
      vec2 diff = pos.xy - u_mouse;
      vec2 scaledDiff = vec2(diff.x / ${CONFIG.haloScaleX.toFixed(2)}, diff.y / ${CONFIG.haloScaleY.toFixed(2)});
      float dist = length(scaledDiff);
      vec2 dirToMouse = dist > 0.0001 ? normalize(diff) : vec2(1.0, 0.0);

      // 3. Breathing radius + organic 2D noise medusa lobes
      float breathCycle = sin(u_time * 0.8);
      float baseRadius = ${CONFIG.radiusBase.toFixed(2)} + breathCycle * ${CONFIG.radiusAmplitude.toFixed(2)};
      float shapeNoise = valueNoise(dirToMouse * 2.0 + vec2(0.0, u_time * 0.1));
      float currentRadius = baseRadius + shapeNoise * ${CONFIG.shapeAmplitude.toFixed(2)};

      float rimInfluence = smoothstep(${CONFIG.rimWidth.toFixed(2)}, 0.0, abs(dist - currentRadius));

      // 4. Outer diagonal ripple wave beyond the halo
      float outerInfluence = smoothstep(
        baseRadius + ${CONFIG.outerStartOffset.toFixed(2)},
        baseRadius + ${CONFIG.outerEndOffset.toFixed(2)},
        dist
      );
      float outerOsc = sin(u_time * ${CONFIG.outerOscFreq.toFixed(2)} + (pos.x * 0.6 + pos.y * 0.6))
        * ${CONFIG.outerOscAmp.toFixed(2)};
      pos.xy += dirToMouse * outerOsc * outerInfluence * 0.22;

      // 5. Breathing radial push & subtle Z-depth parallax
      float pushAmt = (breathCycle * 0.5 + 0.5) * 0.33 * rimInfluence;
      pos.xy += dirToMouse * pushAmt;
      pos.z += rimInfluence * 0.3 * sin(u_time);

      // 6. Superellipse capsule size & radial orientation with organic wobble
      float baseSize = ${CONFIG.baseSize.toFixed(4)} + sin(u_time + pos.x) * 0.003;
      float currentScale = baseSize + rimInfluence * ${CONFIG.activeSize.toFixed(4)};
      float stretch = rimInfluence * 0.0182;

      float scaleX = (currentScale + stretch) * ${CONFIG.blobScaleX.toFixed(2)};
      float scaleY = currentScale * ${CONFIG.blobScaleY.toFixed(2)};

      float angle = atan(dirToMouse.y, dirToMouse.x);
      angle += sin(u_time * ${CONFIG.rotationSpeed.toFixed(2)} + a_random * 6.2831853)
        * ${CONFIG.rotationJitter.toFixed(2)};

      float c = cos(angle);
      float s = sin(angle);

      vec2 scaledQuad = a_quad * vec2(scaleX, scaleY);
      vec2 rotatedQuad = vec2(
        scaledQuad.x * c - scaledQuad.y * s,
        scaledQuad.x * s + scaledQuad.y * c
      );

      vec3 worldPos = pos + vec3(rotatedQuad, 0.0);

      // Perspective projection matching Three.js camera at (0, 0, 5), fov = 75 deg
      float viewZ = max(u_cameraZ - worldPos.z, 0.1);
      vec2 ndc = vec2(
        (worldPos.x * u_fovScale / u_aspect) / viewZ,
        (worldPos.y * u_fovScale) / viewZ
      );

      gl_Position = vec4(ndc, 0.0, 1.0);

      v_uv = a_quad + 0.5;
      v_rim = rimInfluence;
      v_worldPos = pos;
      v_random = a_random;
    }
  `;

  const FRAGMENT_SHADER = `#version 300 es
    precision highp float;

    in vec2 v_uv;
    in float v_rim;
    in vec3 v_worldPos;
    in float v_random;

    uniform float u_time;

    out vec4 outColor;

    void main() {
      // 2.6-norm superellipse SDF
      vec2 p = abs(v_uv - 0.5) * 2.0;
      float d = pow(pow(p.x, 2.6) + pow(p.y, 2.6), 1.0 / 2.6);
      float shapeAlpha = 1.0 - smoothstep(0.76, 1.0, d);
      if (shapeAlpha < 0.01) discard;

      // Flowing spatial/temporal Neon & Purple gradient
      float t = u_time * 1.2;
      float p1 = sin(v_worldPos.x * 0.8 + t);
      float p2 = sin(v_worldPos.y * 0.8 + t * 0.8 + p1);
      float wave = clamp((p1 + p2) * 0.25 + 0.5, 0.0, 1.0);

      vec3 neonViolet  = vec3(0.55, 0.24, 1.00); // Electric neon purple
      vec3 neonMagenta = vec3(0.95, 0.27, 0.98); // Vivid neon orchid-magenta
      vec3 neonBlue    = vec3(0.22, 0.78, 1.00); // Electric neon cyan-blue accent

      vec3 activeColor;
      if (wave < 0.62) {
        activeColor = mix(neonViolet, neonMagenta, wave / 0.62);
      } else {
        activeColor = mix(neonMagenta, neonBlue, (wave - 0.62) / 0.38);
      }

      // Subtle inner neon core boost for crisp vibrancy
      float coreBoost = 1.0 + (1.0 - smoothstep(0.0, 0.7, d)) * 0.22 * v_rim;
      activeColor *= coreBoost;

      // Dormant resting specks: faint deep violet/indigo pinpoints
      vec3 baseColor = vec3(0.36, 0.18, 0.72);
      vec3 finalColor = mix(baseColor, activeColor, smoothstep(0.08, 0.78, v_rim));

      float baseAlpha = 0.26 + v_random * 0.16;
      float finalAlpha = shapeAlpha * mix(baseAlpha, 0.96, v_rim);

      // Premultiplied alpha for clean compositing over both transparent and opaque canvases
      outColor = vec4(finalColor * finalAlpha, finalAlpha);
    }
  `;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`Shader compile error: ${info}`);
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(`Program link error: ${info}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return program;
  }

  function mountMedusaeCanvas(canvas, { transparent = false } = {}) {
    const gl = canvas.getContext("webgl2", {
      alpha: transparent,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });

    if (!gl) {
      return;
    }

    const program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -0.5, -0.5,
         0.5, -0.5,
        -0.5,  0.5,
        -0.5,  0.5,
         0.5, -0.5,
         0.5,  0.5,
      ]),
      gl.STATIC_DRAW
    );

    const aQuadLoc = gl.getAttribLocation(program, "a_quad");
    gl.enableVertexAttribArray(aQuadLoc);
    gl.vertexAttribPointer(aQuadLoc, 2, gl.FLOAT, false, 0, 0);

    const instanceBuffer = gl.createBuffer();
    const aOffsetLoc = gl.getAttribLocation(program, "a_offset");
    const aRandomLoc = gl.getAttribLocation(program, "a_random");

    const uTimeLoc = gl.getUniformLocation(program, "u_time");
    const uMouseLoc = gl.getUniformLocation(program, "u_mouse");
    const uAspectLoc = gl.getUniformLocation(program, "u_aspect");
    const uFovScaleLoc = gl.getUniformLocation(program, "u_fovScale");
    const uCameraZLoc = gl.getUniformLocation(program, "u_cameraZ");

    const fovRad = (CONFIG.fovDeg * Math.PI) / 180;
    const fovScale = 1.0 / Math.tan(fovRad * 0.5);
    const visibleHeight = (2.0 * CONFIG.cameraZ) / fovScale;

    let particleCount = 0;
    let width = 0;
    let height = 0;
    let aspect = 1;
    let visibleWidth = visibleHeight;
    let isVisible = true;
    let rafId = null;

    const pointerNdc = { x: 0, y: 0 };
    const uMouse = { x: 0, y: 0 };

    function buildGridParticles() {
      const cols = Math.max(100, Math.ceil((visibleWidth * 2.4) / CONFIG.gridSpacing));
      const rows = Math.max(55, Math.ceil((visibleHeight * 2.4) / CONFIG.gridSpacing));
      const totalWidth = cols * CONFIG.gridSpacing;
      const totalHeight = rows * CONFIG.gridSpacing;

      particleCount = cols * rows;
      const stride = 4;
      const data = new Float32Array(particleCount * stride);

      let idx = 0;
      for (let r = 0; r < rows; r++) {
        const baseY = (r / (rows - 1) - 0.5) * totalHeight;
        for (let c = 0; c < cols; c++) {
          const baseX = (c / (cols - 1) - 0.5) * totalWidth;
          const jitterX = (Math.random() - 0.5) * CONFIG.gridJitter;
          const jitterY = (Math.random() - 0.5) * CONFIG.gridJitter;

          const base = idx * stride;
          data[base] = baseX + jitterX;
          data[base + 1] = baseY + jitterY;
          data[base + 2] = 0.0;
          data[base + 3] = Math.random();
          idx++;
        }
      }

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

      const bytes = Float32Array.BYTES_PER_ELEMENT;
      const byteStride = stride * bytes;

      gl.enableVertexAttribArray(aOffsetLoc);
      gl.vertexAttribPointer(aOffsetLoc, 3, gl.FLOAT, false, byteStride, 0);
      gl.vertexAttribDivisor(aOffsetLoc, 1);

      gl.enableVertexAttribArray(aRandomLoc);
      gl.vertexAttribPointer(aRandomLoc, 1, gl.FLOAT, false, byteStride, 3 * bytes);
      gl.vertexAttribDivisor(aRandomLoc, 1);
    }

    function resize() {
      const nextWidth = canvas.clientWidth || window.innerWidth;
      const nextHeight = canvas.clientHeight || window.innerHeight;
      if (!nextWidth || !nextHeight) return;

      width = nextWidth;
      height = nextHeight;
      aspect = width / Math.max(height, 1);
      visibleWidth = visibleHeight * aspect;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);

      buildGridParticles();
    }

    function updatePointer(clientX, clientY) {
      if (!isVisible) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;

      if (!inside) {
        pointerNdc.x = 0;
        pointerNdc.y = 0;
        return;
      }

      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2.0 - 1.0;
      pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2.0 - 1.0);
    }

    window.addEventListener("pointermove", (e) => {
      updatePointer(e.clientX, e.clientY);
    });

    window.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length > 0) {
          updatePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length > 0) {
          updatePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      pointerNdc.x = 0;
      pointerNdc.y = 0;
    });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
    }
    window.addEventListener("resize", resize);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (transparent) {
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
    } else {
      gl.clearColor(0.012, 0.004, 0.028, 1.0);
    }

    let prevTime = performance.now();

    function frame(now) {
      if (!isVisible) {
        rafId = null;
        return;
      }

      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const t = now * 0.001;

      const cursorWorldX = pointerNdc.x * (visibleWidth * 0.5);
      const cursorWorldY = pointerNdc.y * (visibleHeight * 0.5);

      const wanderScale = Math.min(visibleWidth, visibleHeight) * CONFIG.cursorRadius * CONFIG.cursorStrength;
      const wanderX = 0.5 * (Math.sin(t * 0.35) + Math.sin(t * 0.77 + 1.2)) * wanderScale;
      const wanderY = 0.5 * (Math.cos(t * 0.31) + Math.sin(t * 0.63 + 2.4)) * wanderScale;

      const targetX = cursorWorldX + wanderX;
      const targetY = cursorWorldY + wanderY;

      const drag = 1.0 - Math.pow(1.0 - CONFIG.dragFactor, dt * 60.0);
      uMouse.x += (targetX - uMouse.x) * drag;
      uMouse.y += (targetY - uMouse.y) * drag;

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniform1f(uTimeLoc, t);
      gl.uniform2f(uMouseLoc, uMouse.x, uMouse.y);
      gl.uniform1f(uAspectLoc, aspect);
      gl.uniform1f(uFovScaleLoc, fovScale);
      gl.uniform1f(uCameraZLoc, CONFIG.cameraZ);

      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, particleCount);

      rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (rafId !== null) return;
      prevTime = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    if (window.IntersectionObserver) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isVisible = entry.isIntersecting;
            if (isVisible) {
              startLoop();
            } else {
              pointerNdc.x = 0;
              pointerNdc.y = 0;
            }
          }
        },
        { rootMargin: "120px 0px" }
      );
      io.observe(canvas);
    }

    resize();
    startLoop();
  }

  const embeddedCanvases = document.querySelectorAll("canvas[data-medusae-particles]");
  if (embeddedCanvases.length > 0) {
    embeddedCanvases.forEach((canvas) => {
      mountMedusaeCanvas(canvas, { transparent: true });
    });
    return;
  }

  const standaloneCanvas = document.getElementById("particle-canvas");
  if (standaloneCanvas) {
    mountMedusaeCanvas(standaloneCanvas, { transparent: false });
  }
})();
