/** Vanilla port of the Morphs website division-card glow in src/js/glow.js. */
export const INK = {
  print: ["#36448f", "#5a6ac4", "#a9b6f0", "#fbfaff", "#f6d3c6", "#5c50a8"],
  consultancy: ["#b8420f", "#e8703c", "#f9b08e", "#fffaf4", "#f3bccb", "#ba3a4e"],
};
export const BLOCK = {
  print: [48 / 255, 61 / 255, 131 / 255],
  consultancy: [184 / 255, 66 / 255, 15 / 255],
};
const N = 8;
const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `precision highp float;
uniform vec2 r,m,o;uniform float t,on;uniform vec4 q[${N}];uniform vec3 c[6];uniform vec4 b[3];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){return .6*n(p)+.28*n(p*2.03+7.)+.12*n(p*4.1+3.);}
void main(){
  vec2 u=gl_FragCoord.xy/r,k=vec2(r.x/r.y,1.),p=u*k,p0=p;
  vec2 d=vec2(0.);float heat=0.;
  for(int i=0;i<${N};i++){vec2 e=p-q[i].xy;float w=exp(-dot(e,e)*8.);d+=q[i].zw*w;heat+=w*length(q[i].zw);}
  p-=d*1.05;
  vec2 e=p-m;float g=exp(-dot(e,e)*4.);
  p+=vec2(-e.y,e.x)*g*.75;
  vec2 s=p*.95-m*.6;
  vec2 w=vec2(f(s*1.2+t*.07),f(s*1.2+vec2(5.2,1.3)-t*.06));
  float a=f(s+1.7*(w-.5)+t*.03),v=f(s*1.3+2.*(w.yx-.5)+9.);
  float calm=0.,loose=.34+.5*smoothstep(.3,.7,f(p*1.5+w*1.4+4.));
  for(int i=0;i<3;i++){vec2 z=(u-b[i].xy)*k,y=b[i].zw*k;float e=length(max(abs(z)-y*.8,0.))-.03;calm+=(1.-calm)*(1.-smoothstep(0.,i==1?loose*.36:loose*.6,e));}
  float edge=smoothstep(.45,1.25,length((u-vec2(.3,.55))*vec2(1.25,1.)))*smoothstep(.3,.6,w.y);
  float l=a+g*.14+min(heat,.6)*.22+edge*.5+.07;l=mix(min(l,.95),.3,calm);
  vec3 deep=mix(c[0],c[5],smoothstep(.44,.72,f(s*1.25+1.5*(w.yx-.5)+21.)+g*.08));
  vec3 x=mix(c[1],deep,clamp(smoothstep(.45,.75,v)*.35+calm*.85,0.,1.));
  x=mix(x,c[2],smoothstep(.4,.7,l));
  x=mix(x,c[4],smoothstep(.4,.65,v)*smoothstep(.46,.68,l)*.8);
  x=mix(x,c[3],smoothstep(.55,.78,l));
  float aspect=r.x/max(r.y,1.);
  float R=on*(aspect+1.8)*1.6,z=length(p0-o)+(w.x-.5)*.7,al=1.-smoothstep(R-.45,R,z);
  al=max(al,smoothstep(.72,1.,on));
  x+=(h(gl_FragCoord.xy+fract(t))-.5)/90.;
  gl_FragColor=vec4(x*al,al);
}`;
const rgb = (v) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);

function painter(canvas, ink) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
  if (!gl) return null;
  const pr = gl.createProgram();
  [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([k, src]) => {
    const s = gl.createShader(k);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(pr, s);
  });
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  const buf = gl.createBuffer();
  const at = Object.fromEntries(["r", "m", "o", "t", "on", "q", "c", "b"].map((k) => [k, gl.getUniformLocation(pr, k)]));
  let colours = ink.flatMap(rgb);
  let boxes = [0.5, 0.5, 0.2, 0.1, 0.5, 0.5, 0.2, 0.1, 0.5, 0.5, 0.2, 0.1];
  let res = [1, 1];
  const bind = () => {
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(at.c, colours);
    gl.uniform4fv(at.b, boxes);
    gl.uniform2f(at.r, res[0], res[1]);
  };
  bind();
  return {
    size(w, h) {
      w = Math.max(1, w);
      h = Math.max(1, h);
      res = [w, h];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        bind();
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.r, w, h);
    },
    words(b) {
      boxes = b;
      gl.uniform4fv(at.b, b);
    },
    ink(next) {
      colours = next.flatMap(rgb);
      gl.uniform3fv(at.c, colours);
    },
    draw(s, t) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, res[0], res[1]);
      gl.uniform2f(at.r, res[0], res[1]);
      gl.uniform3fv(at.c, colours);
      gl.uniform4fv(at.b, boxes);
      gl.uniform2f(at.m, ...s.at);
      gl.uniform2f(at.o, ...s.from);
      gl.uniform1f(at.t, t);
      gl.uniform1f(at.on, s.on);
      gl.uniform4fv(at.q, s.trail.flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

let stop = null;
let live = null;

export function mountNatureHeroGlow(nature = "print") {
  const el = document.querySelector(".nature-hero");
  const canvas = document.querySelector("#nature-shader");
  if (!el || !canvas) return;
  if (live?.canvas === canvas && live.paint) {
    live.paint.ink(INK[nature] || INK.print);
    el.dataset.glow = nature;
    live.refit?.();
    return;
  }
  stop?.();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const list = [el].map((el, i) => {
    const paint = painter(canvas, INK[nature] || INK.print);
    live = { canvas, paint };
    const s = {
      el,
      paint,
      on: 0,
      live: false,
      over: false,
      hold: 0,
      k: 1,
      seed: 3 + i * 11,
      at: [0.5, 0.5],
      to: [0.5, 0.5],
      from: [0.5, 0.5],
      trail: Array.from({ length: N }, () => [0.5, 0.5, 0, 0]),
      onTarget: 0,
      ready: false,
    };
    if (!paint) el.classList.add("nogl");
    else el.classList.remove("nogl");
    el.dataset.glow = nature;
    s.fit = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w < 2 || h < 2) return;
      s.k = w / Math.max(h, 1);
      if (!paint) return;
      const z = Math.min(1, 720 / Math.max(w, 1));
      paint.size(Math.max(1, Math.round(w * z)), Math.max(1, Math.round(h * z)));
      s.ready = true;
      const boxes = [".hero-logo", "#database-title"].map((q) => {
        const e = el.querySelector(q);
        if (!e) return [0.5, 0.5, 0.2, 0.1];
        const x = e.offsetWidth / 2;
        const y = e.offsetHeight / 2;
        return [(e.offsetLeft + x) / w, 1 - (e.offsetTop + y) / h, x / Math.max(w, 1), y / Math.max(h, 1)];
      });
      paint.words([...boxes[0], ...boxes[1], ...boxes[1]]);
      if (s.on) paint.draw(s, s.seed);
    };
    s.point = (e) => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width;
      const y = (e.clientY - b.top) / b.height;
      el.style.setProperty("--x", `${x * 100}%`);
      el.style.setProperty("--y", `${y * 100}%`);
      return [x * s.k, 1 - y];
    };
    s.fit();
    return s;
  });

  const show = (s, p) => {
    if (s.live) return;
    s.live = true;
    s.el.classList.add("on");
    p = p || [0.5 * s.k, 0.5];
    if (s.on < 0.05) {
      s.at = [...p];
      s.trail.forEach((q) => {
        q[0] = p[0];
        q[1] = p[1];
        q[2] = q[3] = 0;
      });
    }
    s.to = [...p];
    s.from = [...p];
    s.onTarget = 1;
    if (reduced) {
      s.on = 1;
      s.el.classList.add("lit");
      s.paint?.draw(s, s.seed);
    }
  };
  const hide = (s) => {
    s.over = false;
    s.hold = 0;
  };

  const ac = new AbortController();
  const { signal } = ac;
  list.forEach((s) => {
    const on = (n, f) => s.el.addEventListener(n, f, { signal, passive: true });
    on("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        s.over = true;
        show(s, s.point(e));
      }
    });
    on("pointermove", (e) => {
      if (!s.live) return;
      s.to = s.point(e);
      s.hold = performance.now() + (e.pointerType === "mouse" ? 1e9 : 1200);
    });
    on("pointerleave", (e) => {
      if (e.pointerType === "mouse") hide(s);
    });
    on("focusin", () => show(s));
    on("focusout", () => {
      if (!s.over && mouse.matches) hide(s);
    });
    s.on = 1;
    s.onTarget = 1;
    show(s);
    if (s.ready) s.paint?.draw(s, s.seed);
  });

  const refit = () => list.forEach((s) => s.fit());
  if (live) live.refit = refit;
  const ro = new ResizeObserver(refit);
  ro.observe(el);
  requestAnimationFrame(() => requestAnimationFrame(refit));
  document.fonts?.ready.then(() => signal.aborted || refit());
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    live = null;
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    stop?.();
    mountNatureHeroGlow(nature);
  }, { signal });

  let raf = 0;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    const t = now / 1000;
    list.forEach((s) => {
      const easeOn = 1 - Math.exp(-dt * (s.onTarget > s.on ? 4 : 5));
      s.on += (s.onTarget - s.on) * easeOn;
      s.el.classList.toggle("lit", s.on > 0.62);
      if (!s.paint || !s.ready || (s.on < 0.001 && !s.live)) return;
      if (s.live && s.hold < now) s.to = [(0.5 + 0.3 * Math.sin(t * 0.6 + s.seed)) * s.k, 0.55 + 0.28 * Math.cos(t * 0.45 + s.seed)];
      const ease = 1 - Math.exp(-dt * 7);
      s.at = s.at.map((v, i) => v + (s.to[i] - v) * ease);
      let lead = s.at;
      s.trail.forEach((q, i) => {
        const k = 1 - Math.exp(-dt * (14 - i * 1.3));
        const x = q[0] + (lead[0] - q[0]) * k;
        const y = q[1] + (lead[1] - q[1]) * k;
        const f = 1 - Math.exp(-dt * 5);
        q[2] += (((x - q[0]) / Math.max(dt, 0.008)) * 0.16 - q[2]) * f;
        q[3] += (((y - q[1]) / Math.max(dt, 0.008)) * 0.16 - q[3]) * f;
        q[0] = x;
        q[1] = y;
        lead = q;
      });
      s.paint.draw(s, s.seed + t);
    });
    raf = requestAnimationFrame(tick);
  };
  if (!reduced) raf = requestAnimationFrame(tick);

  stop = () => {
    ac.abort();
    cancelAnimationFrame(raf);
    ro.disconnect();
    list.forEach((s) => s.paint?.free());
    live = null;
    stop = null;
  };
}

function hexRgb(value) {
  return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
}

function fallbackStill(canvas, nature) {
  const ctx = canvas.getContext("2d");
  const ink = INK[nature] || INK.print;
  const g = ctx.createRadialGradient(canvas.width * 0.62, canvas.height * 0.38, 20, canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.72);
  g.addColorStop(0, ink[2]);
  g.addColorStop(0.38, ink[1]);
  g.addColorStop(0.72, ink[0]);
  g.addColorStop(1, "#171d1a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const wash = ctx.createLinearGradient(0, 0, 0, canvas.height);
  wash.addColorStop(0, "rgba(23,29,26,0.12)");
  wash.addColorStop(1, "rgba(23,29,26,0.48)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export function renderNatureGlowStill(nature = "print", width = 1400, height = 520) {
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const paint = painter(source, INK[nature] || INK.print);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!paint) {
    fallbackStill(canvas, nature);
    return canvas;
  }
  paint.size(width, height);
  const aspect = width / Math.max(height, 1);
  const at = [0.62 * aspect, 0.52];
  const trail = Array.from({ length: N }, (_, i) => [at[0] - i * 0.04, at[1] + i * 0.01, 0.02, -0.01]);
  paint.words([0.28, 0.62, 0.18, 0.12, 0.3, 0.38, 0.22, 0.1, 0.3, 0.38, 0.22, 0.1]);
  paint.draw({ at, from: at, on: 1, trail }, 4.2);
  ctx.drawImage(source, 0, 0);
  paint.free();
  const wash = ctx.createLinearGradient(0, 0, 0, canvas.height);
  wash.addColorStop(0, "rgba(23,29,26,0.08)");
  wash.addColorStop(1, "rgba(23,29,26,0.42)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export function natureGlowPngBytes(nature = "print") {
  const canvas = renderNatureGlowStill(nature);
  const data = canvas.toDataURL("image/png");
  const raw = atob(data.split(",")[1] || "");
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export function natureBlockRgb(nature = "print") {
  return BLOCK[nature] || BLOCK.print;
}

export function natureInkHex(nature = "print") {
  return (INK[nature] || INK.print)[0];
}

export function natureInkRgb255(nature = "print") {
  return hexRgb(natureInkHex(nature));
}
