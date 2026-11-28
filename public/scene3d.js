(function () {
  const canvas = document.getElementById("hero-3d-canvas");
  if (!canvas) return;

  const visual = canvas.closest(".hero-visual");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
  const reducedMotion = typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showFallback() {
    if (visual) visual.classList.add("webgl-unavailable");
    canvas.setAttribute("aria-hidden", "true");
  }

  if (!gl) {
    showFallback();
    return;
  }

  const vsSource = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    uniform mat4 uModelView;
    uniform mat4 uProjection;
    uniform mat3 uNormalMatrix;
    varying vec3 vNormal;
    varying vec3 vPos;
    void main() {
      vec4 mvPos = uModelView * vec4(aPos, 1.0);
      vPos = mvPos.xyz;
      vNormal = normalize(uNormalMatrix * aNormal);
      gl_Position = uProjection * mvPos;
    }
  `;

  const fsSource = `
    precision mediump float;
    uniform float uDarkMode;
    varying vec3 vNormal;
    varying vec3 vPos;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(-vPos);

      vec3 L1 = normalize(vec3(-0.6, 0.8, 0.9));
      vec3 L2 = normalize(vec3(0.8, -0.4, 0.5));

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0);

      vec3 H1 = normalize(L1 + V);
      float spec1 = pow(max(dot(N, H1), 0.0), 28.0);

      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.5);

      vec3 baseColor = mix(vec3(0.13, 0.16, 0.22), vec3(0.24, 0.28, 0.38), uDarkMode);
      vec3 fillColor = mix(vec3(0.32, 0.38, 0.50), vec3(0.45, 0.54, 0.72), uDarkMode);
      vec3 rimColor = mix(vec3(0.78, 0.84, 0.95), vec3(0.86, 0.91, 1.0), uDarkMode);

      vec3 color = baseColor * (0.38 + 0.62 * diff1)
                 + fillColor * (0.48 * diff2)
                 + vec3(0.96, 0.98, 1.0) * (spec1 * 0.52)
                 + rimColor * (fresnel * (0.42 + 0.2 * uDarkMode));

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = compileShader(gl.VERTEX_SHADER, vsSource);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fsSource);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    showFallback();
    return;
  }

  const program = gl.createProgram();
  if (!program) {
    showFallback();
    return;
  }
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    showFallback();
    return;
  }
  gl.useProgram(program);

  function normalize(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  // Crisp low-poly faceted Torus Knot with flat per-face outward normals
  const p = 2;
  const q = 3;
  const tubularSegments = 52;
  const radialSegments = 7;
  const tubeRadius = 0.27;

  function knotPoint(u) {
    const r = 0.72 + 0.3 * Math.cos(q * u);
    return [r * Math.cos(p * u), r * Math.sin(p * u), 0.36 * Math.sin(q * u)];
  }

  const rings = [];
  const centers = [];

  for (let i = 0; i < tubularSegments; i++) {
    const u = (i / tubularSegments) * Math.PI * 2;
    const center = knotPoint(u);
    const next = knotPoint(u + 0.005);
    const tangent = normalize(sub(next, center));
    const radial = normalize(center);
    const binormal = normalize(cross(tangent, radial));
    const normal = normalize(cross(binormal, tangent));

    centers.push(center);
    const ring = [];
    for (let j = 0; j < radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const nx = normal[0] * cv + binormal[0] * sv;
      const ny = normal[1] * cv + binormal[1] * sv;
      const nz = normal[2] * cv + binormal[2] * sv;
      ring.push([
        center[0] + nx * tubeRadius,
        center[1] + ny * tubeRadius,
        center[2] + nz * tubeRadius,
      ]);
    }
    rings.push(ring);
  }

  const positions = [];
  const normals = [];

  function pushQuad(v0, v1, v2, v3, ringCenter) {
    const mid = [
      (v0[0] + v1[0] + v2[0] + v3[0]) * 0.25,
      (v0[1] + v1[1] + v2[1] + v3[1]) * 0.25,
      (v0[2] + v1[2] + v2[2] + v3[2]) * 0.25,
    ];
    let n = normalize(cross(sub(v1, v0), sub(v2, v0)));
    // Ensure normal always points outward from the tube center
    const outward = sub(mid, ringCenter);
    if (dot(n, outward) < 0) {
      n = [-n[0], -n[1], -n[2]];
    }

    const tris = [v0, v1, v2, v0, v2, v3];
    for (let k = 0; k < tris.length; k++) {
      positions.push(tris[k][0], tris[k][1], tris[k][2]);
      normals.push(n[0], n[1], n[2]);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    const ni = (i + 1) % tubularSegments;
    const avgCenter = [
      (centers[i][0] + centers[ni][0]) * 0.5,
      (centers[i][1] + centers[ni][1]) * 0.5,
      (centers[i][2] + centers[ni][2]) * 0.5,
    ];
    for (let j = 0; j < radialSegments; j++) {
      const nj = (j + 1) % radialSegments;
      pushQuad(rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj], avgCenter);
    }
  }

  function bindAttr(data, name, size) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  bindAttr(positions, "aPos", 3);
  bindAttr(normals, "aNormal", 3);

  const vertexCount = positions.length / 3;

  const uModelView = gl.getUniformLocation(program, "uModelView");
  const uProjection = gl.getUniformLocation(program, "uProjection");
  const uNormalMatrix = gl.getUniformLocation(program, "uNormalMatrix");
  const uDarkMode = gl.getUniformLocation(program, "uDarkMode");

  function perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  let rotX = 0.45;
  let rotY = 0.6;
  let velX = 0;
  let velY = reducedMotion ? 0 : 0.0045;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let time = 0;

  let animationFrame = 0;
  let isVisible = !document.hidden;
  let isContextLost = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function render() {
    animationFrame = 0;
    if (isContextLost || !isVisible) return;
    time += 0.016;
    if (!dragging) {
      rotX += velX;
      rotY += velY;
      velX *= 0.95;
      if (!reducedMotion) {
        velY += (0.0045 - velY) * 0.03;
      } else {
        velY *= 0.92;
      }
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = perspective(Math.PI / 4, aspect, 0.1, 20.0);

    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const floatY = reducedMotion ? 0 : Math.sin(time * 1.4) * 0.045;

    const m00 = cy, m01 = sx * sy, m02 = cx * sy;
    const m10 = 0,  m11 = cx,      m12 = -sx;
    const m20 = -sy, m21 = sx * cy, m22 = cx * cy;

    const mv = new Float32Array([
      m00, m10, m20, 0,
      m01, m11, m21, 0,
      m02, m12, m22, 0,
      0, floatY, -3.25, 1,
    ]);

    const nm = new Float32Array([
      m00, m10, m20,
      m01, m11, m21,
      m02, m12, m22,
    ]);

    const isDark = document.documentElement.getAttribute("data-theme") === "dark" ? 1.0 : 0.0;
    gl.uniform1f(uDarkMode, isDark);
    gl.uniformMatrix4fv(uProjection, false, proj);
    gl.uniformMatrix4fv(uModelView, false, mv);
    gl.uniformMatrix3fv(uNormalMatrix, false, nm);

    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    animationFrame = requestAnimationFrame(render);
  }

  function startRendering() {
    if (!animationFrame && isVisible && !isContextLost) {
      animationFrame = requestAnimationFrame(render);
    }
  }

  document.addEventListener("visibilitychange", () => {
    isVisible = !document.hidden;
    if (!isVisible && animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    } else {
      startRendering();
    }
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    isContextLost = true;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    showFallback();
  });

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.008;
    velX = dy * 0.008;
    rotY += velY;
    rotX += velX;
  });

  function endDrag() {
    dragging = false;
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  window.addEventListener("resize", resize, { passive: true });
  if (typeof ResizeObserver !== "undefined" && visual) {
    const observer = new ResizeObserver(resize);
    observer.observe(visual);
  }
  resize();
  startRendering();
})();
