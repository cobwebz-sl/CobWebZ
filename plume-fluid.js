/* =========================================================================
   PLUME EMBER FLUID FIELD — WebGL Navier-Stokes GPU Fluid Simulation
   256px velocity grid, 1024px dye grid, vorticity confinement (curl 50),
   40-step Jacobi pressure solve, thermal burnt-orange & incandescent amber
   ink ribbons composited smoothly behind the obsidian hero typography.
   ========================================================================= */
(() => {
  'use strict';

  const canvas = document.querySelector('[data-plume-canvas]');
  if (!canvas) return;

  const root = canvas.closest('.hero--home') || canvas.parentElement;
  if (!root) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;

  const CONFIG = {
    simResolution: 128,
    dyeResolution: 384,
    curl: 44,
    pressureIterations: 12,
    velocityDissipation: 0.95,
    dyeDissipation: 0.955,
    splatRadius: 0.36,
    forceStrength: 8.5,
    pressureDecay: 0.72,
    threshold: 0.16,
    edgeSoftness: 0.58,
    ink: [0.91, 0.36, 0.14],
  };

  const VERT = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';
  const P = 'precision highp float;';
  const S = 'precision mediump sampler2D;';

  const FRAGS = {
    splat: `${P} ${S}
      uniform sampler2D uTarget; uniform float aspect, radius; uniform vec3 color; uniform vec2 point; varying vec2 vUv;
      void main(){ vec2 d = vUv - point; d.x *= aspect; vec3 base = texture2D(uTarget, vUv).xyz; gl_FragColor = vec4(base + exp(-dot(d,d)/radius) * color, 1.0); }`,
    advection: `${P} ${S}
      uniform sampler2D uVelocity, uSource; uniform vec2 texel; uniform float dt, dissipation; varying vec2 vUv;
      void main(){ vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texel; gl_FragColor = vec4(dissipation * texture2D(uSource, coord).rgb, 1.0); }`,
    divergence: `${P} ${S}
      uniform sampler2D uVelocity; uniform vec2 texel; varying vec2 vUv;
      vec2 vel(vec2 uv){ vec2 s = vec2(1.0); if(uv.x<0.0){uv.x=0.0;s.x=-1.0;} if(uv.x>1.0){uv.x=1.0;s.x=-1.0;} if(uv.y<0.0){uv.y=0.0;s.y=-1.0;} if(uv.y>1.0){uv.y=1.0;s.y=-1.0;} return s*texture2D(uVelocity,uv).xy; }
      void main(){ vec2 L=vUv-vec2(texel.x,0.0),R=vUv+vec2(texel.x,0.0),T=vUv+vec2(0.0,texel.y),B=vUv-vec2(0.0,texel.y); gl_FragColor = vec4(0.5*(vel(R).x-vel(L).x+vel(T).y-vel(B).y),0.0,0.0,1.0); }`,
    curl: `${P} ${S}
      uniform sampler2D uVelocity; uniform vec2 texel; varying vec2 vUv;
      void main(){ vec2 L=vUv-vec2(texel.x,0.0),R=vUv+vec2(texel.x,0.0),T=vUv+vec2(0.0,texel.y),B=vUv-vec2(0.0,texel.y); gl_FragColor = vec4(texture2D(uVelocity,R).y-texture2D(uVelocity,L).y-texture2D(uVelocity,T).x+texture2D(uVelocity,B).x,0.0,0.0,1.0); }`,
    vorticity: `${P} ${S}
      uniform sampler2D uVelocity, uCurl; uniform vec2 texel; uniform float strength, dt; varying vec2 vUv;
      void main(){ vec2 L=vUv-vec2(texel.x,0.0),R=vUv+vec2(texel.x,0.0),T=vUv+vec2(0.0,texel.y),B=vUv-vec2(0.0,texel.y); vec2 f = normalize(vec2(abs(texture2D(uCurl,T).x)-abs(texture2D(uCurl,B).x), abs(texture2D(uCurl,R).x)-abs(texture2D(uCurl,L).x))+0.0001) * strength * texture2D(uCurl,vUv).x; gl_FragColor = vec4(texture2D(uVelocity,vUv).xy + f*dt, 0.0, 1.0); }`,
    pressure: `${P} ${S}
      uniform sampler2D uPressure, uDivergence; uniform vec2 texel; varying vec2 vUv;
      void main(){ vec2 L=clamp(vUv-vec2(texel.x,0.0),0.0,1.0),R=clamp(vUv+vec2(texel.x,0.0),0.0,1.0),T=clamp(vUv+vec2(0.0,texel.y),0.0,1.0),B=clamp(vUv-vec2(0.0,texel.y),0.0,1.0); gl_FragColor = vec4((texture2D(uPressure,L).x+texture2D(uPressure,R).x+texture2D(uPressure,T).x+texture2D(uPressure,B).x-texture2D(uDivergence,vUv).x)*0.25,0.0,0.0,1.0); }`,
    gradientSubtract: `${P} ${S}
      uniform sampler2D uPressure, uVelocity; uniform vec2 texel; varying vec2 vUv;
      void main(){ float pL=texture2D(uPressure,clamp(vUv-vec2(texel.x,0.0),0.0,1.0)).x, pR=texture2D(uPressure,clamp(vUv+vec2(texel.x,0.0),0.0,1.0)).x, pT=texture2D(uPressure,clamp(vUv+vec2(0.0,texel.y),0.0,1.0)).x, pB=texture2D(uPressure,clamp(vUv-vec2(0.0,texel.y),0.0,1.0)).x; gl_FragColor = vec4(texture2D(uVelocity,vUv).xy - vec2(pR-pL, pT-pB), 0.0, 1.0); }`,
    clear: `${P} ${S}
      uniform sampler2D uTexture; uniform float value; varying vec2 vUv;
      void main(){ gl_FragColor = value * texture2D(uTexture, vUv); }`,
    display: `${P}
      uniform sampler2D uTexture; uniform float threshold, softness; uniform vec3 ink; varying vec2 vUv;
      void main(){
        float d = clamp(length(texture2D(uTexture,vUv).rgb),0.0,1.25);
        float soft = smoothstep(threshold, threshold + softness, d);
        float core = smoothstep(0.62, 1.18, d);
        vec3 deep = vec3(0.56, 0.14, 0.03);
        vec3 mid = ink;
        vec3 hot = vec3(1.0, 0.72, 0.48);
        vec3 col = mix(deep, mid, smoothstep(0.16, 0.65, d));
        col = mix(col, hot, core * 0.58);
        float a = soft * 0.88 * smoothstep(0.0, 0.22, vUv.y);
        gl_FragColor = vec4(col * a, a);
      }`,
  };

  const ctxAttrs = { alpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false };
  let gl = canvas.getContext('webgl2', ctxAttrs);
  const isWebGL2 = Boolean(gl);
  if (!gl) gl = canvas.getContext('webgl', ctxAttrs) || canvas.getContext('experimental-webgl', ctxAttrs);
  if (!gl) return;

  let halfFloatTexType;
  let internalFormat;
  if (isWebGL2) {
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    halfFloatTexType = gl.HALF_FLOAT;
    internalFormat = gl.RGBA16F;
  } else {
    const halfFloatExt = gl.getExtension('OES_texture_half_float');
    gl.getExtension('OES_texture_half_float_linear');
    if (!halfFloatExt) return;
    halfFloatTexType = halfFloatExt.HALF_FLOAT_OES;
    internalFormat = gl.RGBA;
  }

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(fragSrc) {
    const vs = compileShader(gl.VERTEX_SHADER, VERT);
    const fs = compileShader(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    const uniforms = {};
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(prog, i).name;
      uniforms[name] = gl.getUniformLocation(prog, name);
    }
    return { program: prog, uniforms, posLoc: gl.getAttribLocation(prog, 'aPos') };
  }

  const programs = {};
  for (const [key, frag] of Object.entries(FRAGS)) {
    programs[key] = createProgram(frag);
    if (!programs[key]) return;
  }

  // Fullscreen quad vertex buffer
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  function createFBO(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, halfFloatTexType, null);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (!complete) return null;

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture: tex, fbo, width: w, height: h };
  }

  function createDoubleFBO(w, h) {
    const a = createFBO(w, h);
    const b = createFBO(w, h);
    if (!a || !b) return null;
    return {
      read: a,
      write: b,
      swap() {
        const tmp = this.read;
        this.read = this.write;
        this.write = tmp;
      },
    };
  }

  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let width = 1;
  let height = 1;

  const measure = () => {
    const r = root.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    dpr = 1;
    width = Math.max(1, Math.round(cssW * dpr));
    height = Math.max(1, Math.round(cssH * dpr));
    canvas.width = width;
    canvas.height = height;
  };
  measure();

  const aspect = width / height;
  const smallScreen = window.innerWidth < 768;
  const simRes = smallScreen ? 160 : CONFIG.simResolution;
  const dyeRes = smallScreen ? 512 : CONFIG.dyeResolution;
  const simW = simRes;
  const simH = Math.max(1, Math.round(simRes / aspect));
  const dyeW = dyeRes;
  const dyeH = Math.max(1, Math.round(dyeRes / aspect));

  const velocity = createDoubleFBO(simW, simH);
  const dye = createDoubleFBO(dyeW, dyeH);
  const divergence = createFBO(simW, simH);
  const curl = createFBO(simW, simH);
  const pressure = createDoubleFBO(simW, simH);
  if (!velocity || !dye || !divergence || !curl || !pressure) return;

  canvas.dataset.plume = 'active';
  gl.disable(gl.BLEND);

  let activeTexUnit = 0;
  function drawPass(progObj, target, setup) {
    gl.useProgram(progObj.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(progObj.posLoc);
    gl.vertexAttribPointer(progObj.posLoc, 2, gl.FLOAT, false, 0, 0);
    activeTexUnit = 0;
    if (setup) setup(progObj.uniforms);
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.width, target.height);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function bindTex(loc, tex) {
    const unit = activeTexUnit++;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(loc, unit);
  }

  const mouse = {
    x: width * (0.5 + 0.34 * Math.sin(0)),
    y: height * (0.44 + 0.2 * Math.sin(0.6)),
    vx: 0,
    vy: 0,
    moved: false
  };
  let lastPointerTime = 0;

  const moveTo = (clientX, clientY, scale = CONFIG.forceStrength) => {
    const r = root.getBoundingClientRect();
    const x = (clientX - r.left) * dpr;
    const y = (clientY - r.top) * dpr;
    mouse.vx = (x - mouse.x) * scale;
    mouse.vy = (y - mouse.y) * scale;
    mouse.x = x;
    mouse.y = y;
    mouse.moved = true;
  };

  const burst = (px, py) => {
    if (reduceMotion.matches || !width || !height) return;
    const spokes = 6;
    const offset = 10 * dpr;
    const power = 280 * dpr;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const sx = px + Math.cos(a) * offset;
      const sy = py + Math.sin(a) * offset;
      splat(sx, sy, Math.cos(a) * power, Math.sin(a) * power);
    }
  };

  const onPointerMove = (e) => {
    lastPointerTime = performance.now();
    moveTo(e.clientX, e.clientY);
  };
  const onPointerDown = (e) => {
    if (!inView) return;
    const r = root.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    const x = (e.clientX - r.left) * dpr;
    const y = (e.clientY - r.top) * dpr;
    mouse.x = x;
    mouse.y = y;
    lastPointerTime = performance.now();
    burst(x, y);
  };

  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  function splat(x, y, vx, vy) {
    const px = x / width;
    const py = 1 - y / height;
    const activeRadius = width / dpr < 768 ? 0.12 : CONFIG.splatRadius;
    const radius = activeRadius / 100;
    const a = width / height;

    drawPass(programs.splat, velocity.write, (u) => {
      bindTex(u.uTarget, velocity.read.texture);
      gl.uniform1f(u.aspect, a);
      gl.uniform1f(u.radius, radius);
      gl.uniform2f(u.point, px, py);
      gl.uniform3f(u.color, vx, -vy, 0);
    });
    velocity.swap();

    drawPass(programs.splat, dye.write, (u) => {
      bindTex(u.uTarget, dye.read.texture);
      gl.uniform1f(u.aspect, a);
      gl.uniform1f(u.radius, radius);
      gl.uniform2f(u.point, px, py);
      gl.uniform3f(u.color, 3, 3, 3);
    });
    dye.swap();
  }

  function step(dt) {
    const tx = 1 / simW;
    const ty = 1 / simH;
    const dtx = 1 / dyeW;
    const dty = 1 / dyeH;
    const frameScale = dt * 60;
    const velDiss = Math.pow(CONFIG.velocityDissipation, frameScale);
    const dyeDiss = Math.pow(CONFIG.dyeDissipation, frameScale);

    drawPass(programs.curl, curl, (u) => {
      bindTex(u.uVelocity, velocity.read.texture);
      gl.uniform2f(u.texel, tx, ty);
    });

    drawPass(programs.vorticity, velocity.write, (u) => {
      bindTex(u.uVelocity, velocity.read.texture);
      bindTex(u.uCurl, curl.texture);
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1f(u.strength, CONFIG.curl);
      gl.uniform1f(u.dt, dt);
    });
    velocity.swap();

    drawPass(programs.divergence, divergence, (u) => {
      bindTex(u.uVelocity, velocity.read.texture);
      gl.uniform2f(u.texel, tx, ty);
    });

    drawPass(programs.clear, pressure.write, (u) => {
      bindTex(u.uTexture, pressure.read.texture);
      gl.uniform1f(u.value, CONFIG.pressureDecay);
    });
    pressure.swap();

    for (let i = 0; i < CONFIG.pressureIterations; i++) {
      drawPass(programs.pressure, pressure.write, (u) => {
        bindTex(u.uPressure, pressure.read.texture);
        bindTex(u.uDivergence, divergence.texture);
        gl.uniform2f(u.texel, tx, ty);
      });
      pressure.swap();
    }

    drawPass(programs.gradientSubtract, velocity.write, (u) => {
      bindTex(u.uPressure, pressure.read.texture);
      bindTex(u.uVelocity, velocity.read.texture);
      gl.uniform2f(u.texel, tx, ty);
    });
    velocity.swap();

    drawPass(programs.advection, velocity.write, (u) => {
      bindTex(u.uVelocity, velocity.read.texture);
      bindTex(u.uSource, velocity.read.texture);
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, velDiss);
    });
    velocity.swap();

    drawPass(programs.advection, dye.write, (u) => {
      bindTex(u.uVelocity, velocity.read.texture);
      bindTex(u.uSource, dye.read.texture);
      gl.uniform2f(u.texel, dtx, dty);
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, dyeDiss);
    });
    dye.swap();
  }

  function render() {
    drawPass(programs.display, null, (u) => {
      bindTex(u.uTexture, dye.read.texture);
      gl.uniform1f(u.threshold, CONFIG.threshold);
      gl.uniform1f(u.softness, CONFIG.edgeSoftness);
      gl.uniform3f(u.ink, CONFIG.ink[0], CONFIG.ink[1], CONFIG.ink[2]);
    });
  }

  let raf = 0;
  let inView = true;
  let lastTime = performance.now();
  let ambientClock = 0;

  function frame(now) {
    raf = 0;
    if (!inView || reduceMotion.matches) return;
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.016);
    lastTime = now;

    // Gentle autonomous figure-eight current on arrival and while pointer is idle
    if (now - lastPointerTime > 1600 || lastPointerTime === 0) {
      ambientClock += dt * 0.85;
      const r = root.getBoundingClientRect();
      const targetX = r.left + r.width * (0.5 + 0.34 * Math.sin(ambientClock));
      const targetY = r.top + r.height * (0.44 + 0.2 * Math.sin(ambientClock * 1.7 + 0.6));
      moveTo(targetX, targetY, CONFIG.forceStrength * 0.62);
    }

    if (mouse.moved) {
      splat(mouse.x, mouse.y, mouse.vx, mouse.vy);
      mouse.moved = false;
    }

    step(dt);
    render();
    raf = requestAnimationFrame(frame);
  }

  const startLoop = () => {
    if (!raf && inView && !reduceMotion.matches) {
      lastTime = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      if (inView) startLoop();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }, { threshold: 0.01 }).observe(root);
  }

  window.addEventListener('resize', measure, { passive: true });
  startLoop();
})();
