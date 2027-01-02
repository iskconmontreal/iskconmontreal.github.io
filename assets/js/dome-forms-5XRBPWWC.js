import"./chunk-WOT6VMZA.js";function O(r,w){let e=document.createElement("i");e.style.color=`var(${r})`,w.after(e);let y=getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(i=>i/255);return e.remove(),y}var C={vertex:`#version 300 es
    layout(location=0) in vec3 point; layout(location=1) in vec3 facing;
    layout(location=2) in vec4 row0; layout(location=3) in vec4 row1; layout(location=4) in vec4 row2;
    uniform vec3 least, extent, mid, half_, shift; uniform float scale, first, lift; uniform mat3 turn; uniform vec4 lens; uniform bool placed, solid; uniform float sort; uniform mat4 whole; uniform vec4 domes[3]; uniform vec3 feet;
    out vec3 normal, seen_, spread; out float away, up; flat out float part;
    void main() {
      vec3 p = least + (placed && sort == 1. ? vec3((point.xy - .5) * 1.28 + .5, point.z) : point) * extent, a = row0.xyz * scale, b = row1.xyz * scale, c = row2.xyz * scale;
      vec3 at = vec3(dot(a, p), dot(b, p), dot(c, p)) + mid + vec3(row0.w, row1.w, row2.w) * half_;
      if (placed) {   // each dome set on the photographed one: its middle, its width, its height as far as feet says, and from there to the wheel's tip
        int i = at.x < -1.6 ? 0 : at.x > 1.6 ? 2 : 1; vec4 d = domes[i]; float mid_ = i == 0 ? -feet.x : i == 2 ? feet.x : 0., bend = i == 1 ? feet.y : feet.z;
        at = vec3(d.x + (at.x - mid_) * d.y, (at.y < bend ? 0. : bend * (d.z - d.w)) + at.y * (at.y < bend ? d.z : d.w), at.z * d.y);
      }
      vec3 seen = turn * at + shift;   // as the eye has it: to its right, upward, toward it
      float far = -seen.z; seen_ = seen;
      up = point.z;   // how high on its own shape
      // how far this point lies from the shape's own middle, in its own half-width: 0 in the middle of a star, 1 at its tips
      vec3 q = (point - .5) * extent; spread = turn * vec3(dot(a, q), dot(b, q), dot(c, q)) / (length(vec3(a.x, b.x, c.x)) * max(extent.x, max(extent.y, extent.z)) * .5);
      // a direction is carried by the matrix of cofactors, whose rows are the cross products of the matrix's rows
      normal = turn * (vec3(dot(cross(b, c), facing), dot(cross(c, a), facing), dot(cross(a, b), facing)) * sign(dot(a, cross(b, c))));
      part = first + float(gl_InstanceID);
      away = (far - lens.z) / (lens.w - lens.z);
      if (placed) { vec4 on = whole * vec4(seen, 1.); gl_Position = solid ? on : vec4(on.xy, (away * 2. - 1.) * on.w, on.w); return; }
      // what is farther is drawn smaller; the picture is raised on the lens, as the front of a view camera is, to hold the middle dome between its two heights
      gl_Position = vec4(seen.x * lens.x, seen.y * lens.y + lift * far, (far * (lens.w + lens.z) - 2. * lens.w * lens.z) / (lens.w - lens.z), far);
    }`,fragment:`#version 300 es
    precision highp float;
    in vec3 normal, seen_, spread; in float away; flat in float part; uniform float kind, faceted, petal, cut; uniform bool placed; uniform vec3 from;
    layout(location=0) out vec4 which; layout(location=1) out vec4 how;
    void main() {
      if (placed && mix(from.y, seen_.y, (1. + from.z) / (from.z - seen_.z)) < -cut) discard;   // what the railing before them hides, from where one stands
      float id = part + 1.;
      which = vec4(mod(id, 256.), mod(floor(id / 256.), 256.), floor(id / 65536.), kind) / 255.;
      // A round form is lit by the way its surface faces from point to point; a star or a plate, each face by itself.
      vec3 n = faceted > .5 ? normalize(cross(dFdx(seen_), dFdy(seen_))) : normalize(normal); if (n.z < 0.) n = -n;   // lit from the side that is seen
      // A layer of a rosette is a flat star in the model; the petals of the real ones fall away from the flower's middle.
      // So it is lit as a shallow cone: leaning outward from its middle, evenly all round.
      if (petal > .5) { vec3 out_ = spread - dot(spread, n) * n; float far_ = length(out_); if (far_ > .02) n = normalize(n + .9 * smoothstep(.05, .3, far_) * out_ / far_); }
      how = vec4(n * .5 + .5, clamp(away, 0., 1.));
    }`},L={vertex:`#version 300 es
    out vec2 uv;
    void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`,fragment:`#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D which, how; uniform vec2 texel; uniform int taps, relief; uniform bool open_; uniform vec3 ivory, gold, light, ground;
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
      if (open_) return vec4(metal ? gold : ivory, 1.) * min(1., line) * mix(1., air, .5);   // lines alone, for what stands behind them to be seen
      return vec4(mix(ground, metal ? gold : ivory, mix(body, 1., min(1., line)) * air), 1.);
    }
    void main() {
      vec4 sum = vec4(0.);
      for (int y = 0; y < taps; y++) for (int x = 0; x < taps; x++) sum += point(uv + (vec2(x, y) + .5 - float(taps) * .5) * texel);
      colour = sum / float(taps * taps);
    }`},H=(()=>{let w=[[0,.5],[.5,.49],[.87,.4],[.98,.24]],e=w.flatMap(([i,d])=>Array.from({length:8},(v,t)=>{let h=t*2*Math.PI/8;return[.5+d*Math.cos(h),.5+d*Math.sin(h),i]})),y=w.slice(1).flatMap((i,d)=>Array.from({length:8},(v,t)=>{let h=d*8+t,m=d*8+(t+1)%8;return[h,m,m+8,h,m+8,h+8]}).flat());e.push([.5,.5,1]);for(let i=0;i<8;i++)y.push((w.length-1)*8+i,(w.length-1)*8+(i+1)%8,e.length-1);return{round:new Uint16Array(e.flat().map(i=>Math.round(i*65535))),faces:new Uint16Array(y),points:e.length,triangles:y.length/3}})(),V=async r=>{let w=new Uint8Array(await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),e=new DataView(w.buffer).getUint32(0,!0);for(let{at:y,points:i,triangles:d,copies:v}of JSON.parse(new TextDecoder().decode(w.subarray(4,4+e))).shapes)for(let[t,h,m]of[[0,i*3,3],[1,d*3,0],[2,v*12,12]]){let T=4+e+y[t],_=w.slice(T,T+h*2),E=new Uint16Array(w.buffer,T,h),b=h/m,g=u=>_[u]|_[h+u]<<8;if(m)for(let u=0;u<m;u++)for(let s=0,p=0;s<b;s++){let R=g(u*b+s);E[s*m+u]=p+=R&1?-(R+1)/2:R/2}else for(let u=0,s=0;u<h;u++){let p=g(u);E[u]=s-p,p||s++}}return w.buffer},k=(r,w)=>{let e=new DataView(r).getUint32(0,!0),y=JSON.parse(new TextDecoder().decode(new Uint8Array(r,4,e))),i=4+e,d=0,v=y.shapes.map(t=>{t={...t,sort:t.copies>1e3?1:t.points>5e3?2:t.name.endsWith("ribs")?3:0},w&&t.sort===1&&(t={...t,...H});let h=t.round??new Uint16Array(r,i+t.at[0],t.points*3),m=t.faces??new Uint16Array(r,i+t.at[1],t.triangles*3),T=new Int16Array(r,i+t.at[2],t.copies*12),_=w&&t.copies>3?T.filter((s,p)=>T[p-p%12+11]/32767*y.half[2]+y.mid[2]>-.25):T;t={...t,copies:_.length/12};let E=s=>[0,1,2].map(p=>t.min[p]+h[s*3+p]/65535*t.size[p]),b=t.min.map((s,p)=>s+t.size[p]/2),g=new Float32Array(t.points*3);for(let s=0;s<m.length;s+=3){let[p,R,n]=[E(m[s]),E(m[s+1]),E(m[s+2])],a=R.map((f,c)=>f-p[c]),o=n.map((f,c)=>f-p[c]),x=[a[1]*o[2]-a[2]*o[1],a[2]*o[0]-a[0]*o[2],a[0]*o[1]-a[1]*o[0]],l=Math.sign(x.reduce((f,c,F)=>f+c*((p[F]+R[F]+n[F])/3-b[F]),0))||1;for(let f of[m[s],m[s+1],m[s+2]])for(let c=0;c<3;c++)g[f*3+c]+=x[c]*l}let u={...t,points:h,count:t.points,tris:m,facing:g,stands:_,first:d,kind:1+2*t.gold+(t.fine?1:0)};return d+=t.copies,u});return{head:y,shapes:v}},G=(r,w,e,{head:y,shapes:i}=k(w,e))=>{for(let d of i){d.vao=r.createVertexArray(),r.bindVertexArray(d.vao);let v=(t,h)=>{r.bindBuffer(t,r.createBuffer()),r.bufferData(t,h,r.STATIC_DRAW)};v(r.ARRAY_BUFFER,d.points),r.enableVertexAttribArray(0),r.vertexAttribPointer(0,3,r.UNSIGNED_SHORT,!0,0,0),v(r.ARRAY_BUFFER,d.facing),r.enableVertexAttribArray(1),r.vertexAttribPointer(1,3,r.FLOAT,!1,0,0),v(r.ARRAY_BUFFER,d.stands);for(let t of[0,1,2])r.enableVertexAttribArray(2+t),r.vertexAttribPointer(2+t,4,r.SHORT,!0,24,t*8),r.vertexAttribDivisor(2+t,1);v(r.ELEMENT_ARRAY_BUFFER,d.tris)}return r.bindVertexArray(null),{head:y,shapes:i}},X=({mid:r,half:w},e,y,{feet:i,domes:d,shift:v})=>{let t=[...e.stands.subarray(y*12,y*12+12)].map(n=>Math.max(-1,n/32767)),h=[0,1,2].map(n=>[0,1,2].map(a=>t[n*4+a]*e.scale)),m=[0,1,2].map(n=>r[n]+t[n*4+3]*w[n]),T=[],_=[],E=1,[b,g,u]=h,s=(n,a)=>[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]],p=[s(g,u),s(u,b),s(b,g)],R=Math.sign(b.reduce((n,a,o)=>n+a*p[0][o],0))||1;for(let n=0;n<e.count;n++){let a=[0,1,2].map(A=>e.min[A]+e.points[n*3+A]/65535*e.size[A]),[o,x,l]=h.map((A,B)=>A[0]*a[0]+A[1]*a[1]+A[2]*a[2]+m[B]),f=[0,1,2].map(A=>e.facing[n*3+A]),c=p.map(A=>R*(A[0]*f[0]+A[1]*f[1]+A[2]*f[2])),F=Math.hypot(...c)||1;E=o<-1.6?0:o>1.6?2:1;let[P,U,D,z]=d.slice(E*4,E*4+4),M=E===1?i[1]:i[2],S=P+(o-(E-1)*i[0])*U+v[0],N=(x<M?x*D:M*(D-z)+x*z)+v[1],I=l*U+v[2];T.push(S,-N,.0247*S-I),_.push(c[0]/F,-c[1]/F,-c[2]/F)}return{at:T,to:_,which:E}};async function W(r,w){let e=r.getContext("webgl2",{antialias:!1,premultipliedAlpha:!0,failIfMajorPerformanceCaveat:!0});if(!e)throw new Error("No WebGL 2");let y=await V(await(await fetch(w)).arrayBuffer()),i=({vertex:n,fragment:a})=>{let o=e.createProgram();for(let[l,f]of[[e.VERTEX_SHADER,n],[e.FRAGMENT_SHADER,a]]){let c=e.createShader(l);if(e.shaderSource(c,f),e.compileShader(c),!e.getShaderParameter(c,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(c));e.attachShader(o,c)}if(e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(o));let x={};for(let l=0;l<e.getProgramParameter(o,e.ACTIVE_UNIFORMS);l++){let{name:f}=e.getActiveUniform(o,l);x[f]=e.getUniformLocation(o,f)}return{p:o,set:x}},d=i(C),v=i(L),{head:t,shapes:h}=G(e,y),m=e.createFramebuffer(),T=e.createTexture(),_=e.createTexture(),E=e.createRenderbuffer(),b=0,g=0,u=1,s=(n,a,o)=>{if(!(n*o===b&&a*o===g)){r.width=n,r.height=a,u=o,b=n*u,g=a*u;for(let[x,l]of[[0,T],[1,_]]){e.activeTexture(e.TEXTURE0+x),e.bindTexture(e.TEXTURE_2D,l),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,b,g,0,e.RGBA,e.UNSIGNED_BYTE,null);for(let[f,c]of[[e.TEXTURE_MIN_FILTER,e.NEAREST],[e.TEXTURE_MAG_FILTER,e.NEAREST],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE]])e.texParameteri(e.TEXTURE_2D,f,c)}e.bindRenderbuffer(e.RENDERBUFFER,E),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,b,g),e.bindFramebuffer(e.FRAMEBUFFER,m),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,T,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,_,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,E),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1])}},p=Object.fromEntries([["ivory","--color-text-on-dark"],["gold","--color-accent"],["ground","--color-bg-dark"]].map(([n,a])=>[n,O(a,r)])),R=({p:n,set:a},o)=>{e.useProgram(n);for(let[x,l]of Object.entries(o)){let f=a[x]??a[x+"[0]"];f!==void 0&&(Array.isArray(l)?l.length===16?e.uniformMatrix4fv(f,!1,l):l.length===9?e.uniformMatrix3fv(f,!1,l):x==="domes"?e.uniform4fv(f,l):e[`uniform${l.length}fv`](f,l):typeof l=="boolean"||x==="taps"||x==="relief"?e.uniform1i(f,+l):e.uniform1f(f,l))}};return{fit:s,get size(){return[b,g]},draw(n,a){e.bindFramebuffer(e.FRAMEBUFFER,m),e.viewport(0,0,b,g),e.enable(e.DEPTH_TEST),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),R(d,{mid:t.mid,half_:t.half,...n});for(let o of h)R(d,{least:o.min,extent:o.size,scale:o.scale,first:o.first,kind:o.kind,faceted:+o.flat,petal:+o.petal,sort:o.sort}),e.bindVertexArray(o.vao),e.drawElementsInstanced(e.TRIANGLES,o.triangles*3,e.UNSIGNED_SHORT,0,o.copies);e.bindVertexArray(null),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,r.width,r.height),e.disable(e.DEPTH_TEST),R(v,{texel:[1/b,1/g],taps:u,...p,...a}),e.uniform1i(v.set.which,0),e.uniform1i(v.set.how,1),e.drawArrays(e.TRIANGLES,0,3)}}}export{C as DRAW,W as forge,G as mesh,k as read,X as stood,O as tone,V as whole};
