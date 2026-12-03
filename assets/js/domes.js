// Draws the altar's three domes from their 3D model on <canvas data-model="…/domes.bin">, when the sky around it
// (.name-sky) asks for it: data-view="lines" as a line engraving, data-view="relief" as a lit relief. With
// data-view="engraving" nothing is fetched or drawn here, and the page shows the engraving of the temple's poster.
//
// The model (made by scripts/domes-from-model.mjs) holds each shape once and where its copies stand. It is drawn
// twice: first every part in a colour of its own, with the way its surface faces and how far it stands; then, from
// that picture, the print: lines where two parts meet or a surface folds, or light on the forms themselves.
// Nothing is drawn until the picture has to change: at the start, when the canvas changes size, when another view
// is chosen, while the pointer turns the domes a little, and while the page is scrolled.
//
// The eye stands before the altar, low, and looks up at the domes: their upright lines draw together a little toward
// the wheels, and the rings are seen from below; what is farther from the eye, and from the middle, is drawn lighter.
// The picture is framed as the domes stand in their arch, which the page draws flat, as an elevation: the three within
// it, the middle wheel near its point, their feet under its lower edge. How strongly the eye may look up is bounded by
// that: from closer or steeper, the feet come into the picture or the side domes cross the arch.
// As the page is scrolled the eye comes closer, at the height of the domes' feet, and so looks up at them more steeply.
// Nothing grows: the picture keeps its height (the tip of the middle wheel and the foot of the middle dome keep their
// places), only the look from below deepens, by some five degrees; what is lower comes nearer and widens a little, and at
// the end the side domes' flanks reach the arch.
// The domes are solid: where no line and no light falls they have the page's own dark (--color-bg-dark).
// Without WebGL 2 on the graphics card, or without the file, the sky is told to show the engraving.

const sky = document.querySelector('.name-sky'), canvas = sky?.querySelector('canvas[data-model]');
// In the scene's units (the middle dome is 1.43 in radius and 5.6 high with its wheel, and stands on 0): where the eye
// stands at the top of the page, and where it has come to when the niche has left the screen; where it looks; its angle
// of view at the top of the page, upright, in degrees; the tip of the middle wheel, and how far under the picture's
// upper edge it is held, as a share of the picture's height; the foot of the middle dome, held where that lens has it;
// how far before and behind the place it looks at the eye sees; how far the pointer carries it round that place, in
// degrees.
const EYE = { from: [0, .3, 12], near: [0, .12, 9.6], to: [0, 3.97, 0], lens: 27.3, tip: [0, 5.595, 0], under: .096, foot: [0, 0, 0], reach: 5.5, turn: [4, 1.5] };
const LIGHT = [-.45, .62, .64];   // from the upper left, before the domes, as the eye has it

let model, redraw;
const wanted = () => sky.dataset.view !== 'engraving';
const flat = () => { sky.classList.add('is-flat'); sky.dataset.view = 'engraving'; };
const follow = () => { if (!wanted()) return; if (redraw) redraw(); else model ||= start().catch(flat); };
if (canvas) { new MutationObserver(follow).observe(sky, { attributes: true, attributeFilter: ['data-view'] }); follow(); }

// A colour token of the page as red, green, blue.
function tone(name) {
  const probe = document.createElement('i'); probe.style.color = `var(${name})`; canvas.after(probe);
  const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255); probe.remove(); return rgb;
}

const DRAW = {
  vertex: `#version 300 es
    layout(location=0) in vec3 point; layout(location=1) in vec3 facing;
    layout(location=2) in vec4 row0; layout(location=3) in vec4 row1; layout(location=4) in vec4 row2;
    uniform vec3 least, extent, mid, half_, shift; uniform float scale, first, lift; uniform mat3 turn; uniform vec4 lens;
    out vec3 normal, seen_, spread; out float away; flat out float part;
    void main() {
      vec3 p = least + point * extent, a = row0.xyz * scale, b = row1.xyz * scale, c = row2.xyz * scale;
      vec3 at = vec3(dot(a, p), dot(b, p), dot(c, p)) + mid + vec3(row0.w, row1.w, row2.w) * half_;
      vec3 seen = turn * at + shift;   // as the eye has it: to its right, upward, toward it
      float far = -seen.z; seen_ = seen;
      // how far this point lies from the shape's own middle, in its own half-width: 0 in the middle of a star, 1 at its tips
      vec3 q = (point - .5) * extent; spread = turn * vec3(dot(a, q), dot(b, q), dot(c, q)) / (length(vec3(a.x, b.x, c.x)) * max(extent.x, max(extent.y, extent.z)) * .5);
      // a direction is carried by the matrix of cofactors, whose rows are the cross products of the matrix's rows
      normal = turn * (vec3(dot(cross(b, c), facing), dot(cross(c, a), facing), dot(cross(a, b), facing)) * sign(dot(a, cross(b, c))));
      part = first + float(gl_InstanceID);
      away = (far - lens.z) / (lens.w - lens.z);
      // what is farther is drawn smaller; the picture is raised on the lens, as the front of a view camera is, to hold the middle dome between its two heights
      gl_Position = vec4(seen.x * lens.x, seen.y * lens.y + lift * far, (far * (lens.w + lens.z) - 2. * lens.w * lens.z) / (lens.w - lens.z), far);
    }`,
  fragment: `#version 300 es
    precision highp float;
    in vec3 normal, seen_, spread; in float away; flat in float part; uniform float kind, faceted, petal;
    layout(location=0) out vec4 which; layout(location=1) out vec4 how;
    void main() {
      float id = part + 1.;
      which = vec4(mod(id, 256.), mod(floor(id / 256.), 256.), floor(id / 65536.), kind) / 255.;
      // A round form is lit by the way its surface faces from point to point; a star or a plate, each face by itself.
      vec3 n = faceted > .5 ? normalize(cross(dFdx(seen_), dFdy(seen_))) : normalize(normal); if (n.z < 0.) n = -n;   // lit from the side that is seen
      // A layer of a rosette is a flat star in the model; the petals of the real ones fall away from the flower's middle.
      // So it is lit as a shallow cone: leaning outward from its middle, evenly all round.
      if (petal > .5) { vec3 out_ = spread - dot(spread, n) * n; float far_ = length(out_); if (far_ > .02) n = normalize(n + .9 * smoothstep(.05, .3, far_) * out_ / far_); }
      how = vec4(n * .5 + .5, clamp(away, 0., 1.));
    }`,
};
const PRINT = {
  vertex: `#version 300 es
    out vec2 uv;
    void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`,
  fragment: `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D which, how; uniform vec2 texel; uniform int taps, relief; uniform vec3 ivory, gold, light, ground;
    out vec4 colour;
    // One point of the picture.
    vec4 point(vec2 at) {
      vec4 here = texture(which, at), form = texture(how, at); vec3 n = form.xyz * 2. - 1.;
      float line = 0., kind = here.a;
      for (int i = 0; i < 2; i++) {   // looked for to the right and below only: a line one point wide, as fine as the screen draws
        vec2 to = at + texel * vec2(1 - i, i);
        vec4 there = texture(which, to);
        if (any(greaterThan(abs(there.rgb - here.rgb), vec3(.002)))) { line = 1.; kind = max(kind, there.a); }   // another part begins
        else if (fract(here.a * 255. / 2.) > .25 && dot(n, texture(how, to).xyz * 2. - 1.) < .82) line = 1.;     // the surface folds (odd kinds only)
      }
      if (kind == 0.) return vec4(0.);
      bool metal = kind * 255. > 2.5;
      // The eye rests on the middle dome: what stands off the middle of the picture, and what is farther away, is drawn lighter.
      float air = 1. - .4 * smoothstep(.12, .46, abs(at.x - .5));
      if (here.a == 0.) return vec4(metal ? gold : ivory, 1.) * air * (relief == 1 ? .5 : 1.);   // just outside a form: its outline
      air *= 1. - .5 * smoothstep(.3, 1., form.a);
      // The outline of a whole dome against the sky is drawn heavier than the pearls on it.
      for (int i = 0; i < 4; i++) if (texture(which, at + texel * 2. * vec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0)).a == 0.) line = 1.5;
      float lit = max(0., dot(n, light)), body;
      if (relief == 1) {
        // In relief the forms themselves carry the light, with a glint along their upper edge; lines only hint at where parts meet.
        float rim = pow(1. - n.z, 3.) * max(0., n.y);
        body = min(1., (metal ? .34 + .66 * lit : .1 + .9 * pow(lit, 1.4)) + .5 * rim);
        line *= .5;
      } else {
        // As lines: a little light on the forms, and lines drawn lighter on a surface that turns away, as an engraver lets a round form recede.
        body = metal ? .30 + .55 * lit : .05 + .30 * lit * lit;
        line *= metal ? 1. : mix(.42, 1., smoothstep(.1, .6, n.z));
      }
      return vec4(mix(ground, metal ? gold : ivory, mix(body, 1., min(1., line)) * air), 1.);
    }
    void main() {
      vec4 sum = vec4(0.);
      for (int y = 0; y < taps; y++) for (int x = 0; x < taps; x++) sum += point(uv + (vec2(x, y) + .5 - float(taps) * .5) * texel);
      colour = sum / float(taps * taps);
    }`,
};

async function start() {
  // Not where the browser would draw it without the graphics card: there one picture takes seconds.
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error('No WebGL 2');
  const file = await (await fetch(canvas.dataset.model)).arrayBuffer();
  const length = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length))), data = 4 + length;

  const program = ({ vertex, fragment }) => {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); set[name] = gl.getUniformLocation(p, name); }
    return { p, set };
  };
  const draw = program(DRAW), print = program(PRINT);

  // Each shape: its points, the way its surface faces at each (worked out here, from its triangles), and its copies.
  let first = 0;
  const shapes = head.shapes.map(s => {
    const points = new Uint16Array(file, data + s.at[0], s.points * 3), tris = new Uint16Array(file, data + s.at[1], s.triangles * 3), copies = new Int16Array(file, data + s.at[2], s.copies * 12);
    const at = i => [0, 1, 2].map(k => s.min[k] + points[i * 3 + k] / 65535 * s.size[k]), centre = s.min.map((v, k) => v + s.size[k] / 2), facing = new Float32Array(s.points * 3);
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [at(tris[t]), at(tris[t + 1]), at(tris[t + 2])], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const out = Math.sign(n.reduce((d, v, k) => d + v * ((a[k] + b[k] + c[k]) / 3 - centre[k]), 0)) || 1;   // away from the shape's middle, so neighbours agree
      for (const i of [tris[t], tris[t + 1], tris[t + 2]]) for (let k = 0; k < 3; k++) facing[i * 3 + k] += n[k] * out;
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buffer = (target, values) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, values, gl.STATIC_DRAW); };
    buffer(gl.ARRAY_BUFFER, points); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 0, 0);
    buffer(gl.ARRAY_BUFFER, facing); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    buffer(gl.ARRAY_BUFFER, copies);
    for (const row of [0, 1, 2]) { gl.enableVertexAttribArray(2 + row); gl.vertexAttribPointer(2 + row, 4, gl.SHORT, true, 24, row * 8); gl.vertexAttribDivisor(2 + row, 1); }
    buffer(gl.ELEMENT_ARRAY_BUFFER, tris);
    const shape = { ...s, vao, first, kind: 1 + 2 * s.gold + (s.fine ? 1 : 0) };   // 1 white, folding · 2 white, fine · 3 gold, folding · 4 gold, fine
    first += s.copies; return shape;
  });
  gl.bindVertexArray(null);

  // The first picture: which part, how it faces and how far it stands. Twice as fine as the screen where the screen itself is coarse.
  const target = gl.createFramebuffer(), which = gl.createTexture(), how = gl.createTexture(), depth = gl.createRenderbuffer();
  let wide = 0, high = 0, taps = 1;
  const fit = () => {
    const box = canvas.getBoundingClientRect(), dense = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(box.width * dense), h = Math.round(box.height * dense); if (!w || !h || (w === canvas.width && h === canvas.height)) return;
    canvas.width = w; canvas.height = h; taps = dense < 2 ? 2 : 1; wide = w * taps; high = h * taps;
    for (const [unit, texture] of [[0, which], [1, how]]) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, wide, high);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, which, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, how, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  };

  const ivory = tone('--color-text-on-dark'), gold = tone('--color-accent'), ground = tone('--color-bg-dark');
  const minus = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => a.map(v => v / Math.hypot(...a));
  // What an eye that looks at EYE.to sees by: its three directions (to its right, upward, toward itself) and how high it has a point
  // (upward for one step forward); then the lens, and how far the picture is raised on it, that hold the wheel's tip and the dome's
  // foot at their two heights of the picture. So the picture keeps its height wherever the eye stands.
  const sight = eye => { const back = unit(minus(eye, EYE.to)), right = unit(cross([0, 1, 0], back)), up = cross(back, right); return { eye, back, right, up, high: p => { const d = minus(p, eye); return -dot(up, d) / dot(back, d); } }; };
  const rest = sight(EYE.from), tipAt = 1 - 2 * EYE.under, footAt = tipAt - (rest.high(EYE.tip) - rest.high(EYE.foot)) / Math.tan(EYE.lens * Math.PI / 360);
  const view = eye => { const s = sight(eye), tip = s.high(EYE.tip), lens = (tipAt - footAt) / (tip - s.high(EYE.foot)); return { ...s, lens, lift: tipAt - lens * tip }; };
  const calm = !matchMedia('(prefers-reduced-motion: no-preference)').matches;
  // How far the niche has gone up the screen: 0 at the top of the page, 1 when its foot leaves the screen.
  const gone = () => { if (calm) return 0; const box = sky.getBoundingClientRect(); return Math.min(1, Math.max(0, scrollY / (box.bottom + scrollY))); };
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, due = 0;
  const render = () => {
    due = 0; fit(); if (!wide || !wanted() || canvas.getBoundingClientRect().bottom < 0) return;
    // The eye for this place of the page; then carried round the place it looks at by the pointer.
    const far = gone(), stood = EYE.from.map((v, k) => v + (EYE.near[k] - v) * far), stand = minus(stood, EYE.to), off = Math.hypot(...stand), rise = Math.asin(stand[1] / off);
    const v = view([EYE.to[0] + off * Math.cos(rise + pitch) * Math.sin(yaw), EYE.to[1] + off * Math.sin(rise + pitch), EYE.to[2] + off * Math.cos(rise + pitch) * Math.cos(yaw)]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, wide, high); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(draw.p);
    gl.uniformMatrix3fv(draw.set.turn, false, [v.right[0], v.up[0], v.back[0], v.right[1], v.up[1], v.back[1], v.right[2], v.up[2], v.back[2]]);
    gl.uniform3f(draw.set.shift, -dot(v.right, v.eye), -dot(v.up, v.eye), -dot(v.back, v.eye));
    gl.uniform4f(draw.set.lens, v.lens * high / wide, v.lens, off - EYE.reach, off + EYE.reach); gl.uniform1f(draw.set.lift, v.lift);
    gl.uniform3fv(draw.set.mid, head.mid); gl.uniform3fv(draw.set.half_, head.half);
    for (const s of shapes) {
      gl.uniform3fv(draw.set.least, s.min); gl.uniform3fv(draw.set.extent, s.size); gl.uniform1f(draw.set.scale, s.scale); gl.uniform1f(draw.set.first, s.first); gl.uniform1f(draw.set.kind, s.kind); gl.uniform1f(draw.set.faceted, s.flat); gl.uniform1f(draw.set.petal, s.petal);
      gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.triangles * 3, gl.UNSIGNED_SHORT, 0, s.copies);
    }
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(print.p); gl.uniform1i(print.set.which, 0); gl.uniform1i(print.set.how, 1); gl.uniform2f(print.set.texel, 1 / wide, 1 / high); gl.uniform1i(print.set.taps, taps);
    gl.uniform1i(print.set.relief, +(sky.dataset.view === 'relief'));
    gl.uniform3fv(print.set.ivory, ivory); gl.uniform3fv(print.set.gold, gold); gl.uniform3fv(print.set.ground, ground); gl.uniform3fv(print.set.light, unit(LIGHT));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    sky.classList.add('is-drawn');
    // while the pointer has carried the eye round, it follows a part of the way each time
    if (Math.abs(toYaw - yaw) + Math.abs(toPitch - pitch) > 2e-4) { yaw += (toYaw - yaw) * .12; pitch += (toPitch - pitch) * .12; redraw(); }
  };
  redraw = () => { due ||= requestAnimationFrame(render); };
  new ResizeObserver(redraw).observe(canvas);
  if (!calm) addEventListener('scroll', () => { if (wanted()) redraw(); }, { passive: true });
  if (!calm && matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => {
    toYaw = (e.clientX / innerWidth - .5) * -2 * EYE.turn[0] * Math.PI / 180; toPitch = (e.clientY / innerHeight - .5) * 2 * EYE.turn[1] * Math.PI / 180; if (wanted()) redraw();
  }, { passive: true });
  redraw();
}
