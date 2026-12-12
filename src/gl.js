/* Footy Bridge — custom WebGL2 renderer: sky, water, PBR-ish lit meshes, shadows, glows, post FX. */
(function (root) {
  'use strict';
  // ---------- math ----------
  const M = {
    ident() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
    mul(a, b) { const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+r]*b[c*4+k]; o[c*4+r] = s; } return o; },
    persp(fovy, asp, n, f, shift) { const t = 1/Math.tan(fovy/2), o = new Float32Array(16);
      o[0]=t/asp; o[5]=t; o[9]=-(shift||0); o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; },
    ortho(l, r, b, t, n, f) { const o = M.ident(); o[0]=2/(r-l); o[5]=2/(t-b); o[10]=-2/(f-n); o[12]=-(r+l)/(r-l); o[13]=-(t+b)/(t-b); o[14]=-(f+n)/(f-n); return o; },
    lookAt(e, c, u) { let zx=e[0]-c[0], zy=e[1]-c[1], zz=e[2]-c[2]; let l=Math.hypot(zx,zy,zz); zx/=l; zy/=l; zz/=l;
      let xx=u[1]*zz-u[2]*zy, xy=u[2]*zx-u[0]*zz, xz=u[0]*zy-u[1]*zx; l=Math.hypot(xx,xy,xz); xx/=l; xy/=l; xz/=l;
      const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
      return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0, -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]); },
    inv(m) { const o = new Float32Array(16);
      const a00=m[0],a01=m[1],a02=m[2],a03=m[3],a10=m[4],a11=m[5],a12=m[6],a13=m[7],a20=m[8],a21=m[9],a22=m[10],a23=m[11],a30=m[12],a31=m[13],a32=m[14],a33=m[15];
      const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
      let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06; if(!d) return M.ident(); d=1/d;
      o[0]=(a11*b11-a12*b10+a13*b09)*d; o[1]=(a02*b10-a01*b11-a03*b09)*d; o[2]=(a31*b05-a32*b04+a33*b03)*d; o[3]=(a22*b04-a21*b05-a23*b03)*d;
      o[4]=(a12*b08-a10*b11-a13*b07)*d; o[5]=(a00*b11-a02*b08+a03*b07)*d; o[6]=(a32*b02-a30*b05-a33*b01)*d; o[7]=(a20*b05-a22*b02+a23*b01)*d;
      o[8]=(a10*b10-a11*b08+a13*b06)*d; o[9]=(a01*b08-a00*b10-a03*b06)*d; o[10]=(a30*b04-a31*b02+a33*b00)*d; o[11]=(a21*b02-a20*b04-a23*b00)*d;
      o[12]=(a11*b07-a10*b09-a12*b06)*d; o[13]=(a00*b09-a01*b07+a02*b06)*d; o[14]=(a31*b01-a30*b03-a32*b00)*d; o[15]=(a20*b03-a21*b01+a22*b00)*d; return o; },
    trs(x, y, z, ry) { const c = Math.cos(ry||0), s = Math.sin(ry||0); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, x,y,z,1]); },
    xform(m, p) { const x=p[0],y=p[1],z=p[2]; const w=m[3]*x+m[7]*y+m[11]*z+m[15];
      return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w, (m[1]*x+m[5]*y+m[9]*z+m[13])/w, (m[2]*x+m[6]*y+m[10]*z+m[14])/w, w]; }
  };

  // ---------- geometry builder ----------
  function Geo() { this.v = []; }
  Geo.prototype.vert = function (p, n, uv, c, paint) { this.v.push(p[0],p[1],p[2], n[0],n[1],n[2], uv[0],uv[1], c[0],c[1],c[2], paint); };
  Geo.prototype.quad = function (a, b, c, d, n, uvs, col, paint) {
    this.vert(a,n,uvs[0],col,paint); this.vert(b,n,uvs[1],col,paint); this.vert(c,n,uvs[2],col,paint);
    this.vert(a,n,uvs[0],col,paint); this.vert(c,n,uvs[2],col,paint); this.vert(d,n,uvs[3],col,paint); };
  // axis-aligned box; uv in world units per face (top face: u=x, v=z relative to centre)
  Geo.prototype.box = function (cx, cy, cz, sx, sy, sz, col, paint, taper) {
    const x0=cx-sx/2, x1=cx+sx/2, y0=cy-sy/2, y1=cy+sy/2, z0=cz-sz/2, z1=cz+sz/2; const t = taper || 0;
    const tx0 = x0 + t, tx1 = x1 - t, tz0 = z0 + t*0.6, tz1 = z1 - t*0.6;
    const P = (x, y, z) => [x, y, z]; paint = paint === true ? 1 : (paint || 0);
    // top
    this.quad(P(tx0,y1,tz1),P(tx1,y1,tz1),P(tx1,y1,tz0),P(tx0,y1,tz0),[0,1,0],[[tx0,tz1-cz],[tx1,tz1-cz],[tx1,tz0-cz],[tx0,tz0-cz]],col,paint);
    // bottom
    this.quad(P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1),[0,-1,0],[[0,0],[sx,0],[sx,sz],[0,sz]],col,paint);
    // front z1
    const nf = t ? norm3([0, t*0.6, sy]) : [0,0,1];
    this.quad(P(x0,y0,z1),P(x1,y0,z1),P(tx1,y1,tz1),P(tx0,y1,tz1),nf,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],col,paint);
    const nb = t ? norm3([0, t*0.6, -sy]) : [0,0,-1];
    this.quad(P(x1,y0,z0),P(x0,y0,z0),P(tx0,y1,tz0),P(tx1,y1,tz0),nb,[[x1,y0],[x0,y0],[x0,y1],[x1,y1]],col,paint);
    const nr = t ? norm3([sy, t, 0]) : [1,0,0];
    this.quad(P(x1,y0,z1),P(x1,y0,z0),P(tx1,y1,tz0),P(tx1,y1,tz1),nr,[[z1,y0],[z0,y0],[z0,y1],[z1,y1]],col,paint);
    const nl = t ? norm3([-sy, t, 0]) : [-1,0,0];
    this.quad(P(x0,y0,z0),P(x0,y0,z1),P(tx0,y1,tz1),P(tx0,y1,tz0),nl,[[z0,y0],[z1,y0],[z1,y1],[z0,y1]],col,paint);
    return this; };
  // cylinder along Y (axis 'y') or Z (axis 'z')
  Geo.prototype.cyl = function (cx, cy, cz, r0, r1, h, seg, col, paint, axis) {
    paint = paint === true ? 1 : (paint || 0);
    const map = axis === 'z' ? (a, b, y) => [cx + a, cy + b, cz + y] : axis === 'x' ? (a, b, y) => [cx + y, cy + a, cz + b] : (a, b, y) => [cx + a, cy + y, cz + b];
    const nmap = axis === 'z' ? (a, b, y) => [a, b, y] : axis === 'x' ? (a, b, y) => [y, a, b] : (a, b, y) => [a, y, b];
    for (let i = 0; i < seg; i++) {
      const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2;
      const c0=Math.cos(a0), s0=Math.sin(a0), c1=Math.cos(a1), s1=Math.sin(a1); const sl = (r0 - r1)/h;
      this.quad(map(c0*r0,s0*r0,-h/2), map(c1*r0,s1*r0,-h/2), map(c1*r1,s1*r1,h/2), map(c0*r1,s0*r1,h/2),
        norm3(nmap((c0+c1)/2, (s0+s1)/2, sl)), [[0,0],[1,0],[1,1],[0,1]], col, paint);
      this.vert(map(0,0,h/2), nmap(0,0,1), [0,0], col, paint); this.vert(map(c0*r1,s0*r1,h/2), nmap(0,0,1), [0,0], col, paint); this.vert(map(c1*r1,s1*r1,h/2), nmap(0,0,1), [0,0], col, paint);
      this.vert(map(0,0,-h/2), nmap(0,0,-1), [0,0], col, paint); this.vert(map(c1*r0,s1*r0,-h/2), nmap(0,0,-1), [0,0], col, paint); this.vert(map(c0*r0,s0*r0,-h/2), nmap(0,0,-1), [0,0], col, paint);
    }
    return this; };
  // square-section beam between two points (cables, lattice members)
  Geo.prototype.beam = function (a, b, w, col, paint) {
    paint = paint === true ? 1 : (paint || 0); const d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]]; const L = Math.hypot(d[0], d[1], d[2]) || 1; const t = [d[0]/L, d[1]/L, d[2]/L];
    const up = Math.abs(t[1]) > 0.9 ? [1,0,0] : [0,1,0]; let u = [t[1]*up[2]-t[2]*up[1], t[2]*up[0]-t[0]*up[2], t[0]*up[1]-t[1]*up[0]]; u = norm3(u);
    const v = [t[1]*u[2]-t[2]*u[1], t[2]*u[0]-t[0]*u[2], t[0]*u[1]-t[1]*u[0]]; const h = w/2;
    const P = (p, su, sv) => [p[0]+u[0]*su*h+v[0]*sv*h, p[1]+u[1]*su*h+v[1]*sv*h, p[2]+u[2]*su*h+v[2]*sv*h];
    const sides = [[1,1,1,-1,u],[1,-1,-1,-1,v.map(x=>-x)],[-1,-1,-1,1,u.map(x=>-x)],[-1,1,1,1,v]];
    for (const [a1,b1,a2,b2,n] of sides) this.quad(P(a,a1,b1), P(a,a2,b2), P(b,a2,b2), P(b,a1,b1), n, [[0,0],[1,0],[1,1],[0,1]], col, paint);
    return this; };
  function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; }

  // ---------- shaders ----------
  const SKYFN = `
uniform vec3 uSkyTop, uSkyHor, uGround, uSunDir, uSunCol; uniform float uSunGlow;
vec3 skyCol(vec3 d){
  float h = d.y;
  vec3 c = mix(uSkyHor, uSkyTop, pow(clamp(h,0.0,1.0), 0.45));
  c = mix(c, uGround*0.6 + uSkyHor*0.4, clamp(-h*5.0,0.0,1.0));
  float sd = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(sd, 900.0)*10.0 + pow(sd, 10.0)*0.22*uSunGlow + pow(sd,3.0)*0.08*uSunGlow);
  return c;
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
float fpulse(float x, float w, float a, float b){ // fraction of [x-w/2, x+w/2] whose fract lies in [a,b]
  float l = x - w*0.5, r = x + w*0.5;
  float Fl = floor(l)*(b-a) + clamp(fract(l), a, b) - a, Fr = floor(r)*(b-a) + clamp(fract(r), a, b) - a;
  return clamp((Fr - Fl)/w, 0.0, 1.0); }
float hash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
`;
  const LIT_VS = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUv; in vec3 aCol; in float aPaint;
uniform mat4 uModel, uVP, uLightVP;
out vec3 vW, vN, vC; out vec2 vUv; out vec4 vL; out float vP; out vec3 vLocal;
void main(){ vec4 w = uModel*vec4(aPos,1.0); vW=w.xyz; vN=mat3(uModel)*aNor; vC=aCol; vUv=aUv; vP=aPaint; vLocal=aPos;
  vL = uLightVP*w; gl_Position = uVP*w; }`;
  const LIT_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW, vN, vC; in vec2 vUv; in vec4 vL; in float vP; in vec3 vLocal;
uniform vec3 uCam, uBase, uBase2, uEmis, uFog, uGrass0, uGrass1, uRock0, uRock1; uniform float uFogDen, uRough, uMetal, uTime, uNight, uShadowOn; uniform int uPat;
uniform sampler2DShadow uShadow;
out vec4 o;
${SKYFN}
float shadowAt(){
  if(uShadowOn < 0.5) return 1.0;
  vec3 p = vL.xyz/vL.w*0.5+0.5; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0) return 1.0;
  float b = 0.0015, s = 0.0; vec2 t = vec2(1.0/2048.0);
  s += texture(uShadow, vec3(p.xy+vec2(-t.x,-t.y), p.z-b)); s += texture(uShadow, vec3(p.xy+vec2(t.x,-t.y), p.z-b));
  s += texture(uShadow, vec3(p.xy+vec2(-t.x,t.y), p.z-b)); s += texture(uShadow, vec3(p.xy+vec2(t.x,t.y), p.z-b));
  return s*0.25;
}
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N=-N;
  float pm = vP > 0.5 ? 1.0 : 0.0;
  vec3 alb = vP < 0.5 ? vC : uBase;
  if (vP > 1.5 && vP < 2.5) alb = mix(uBase, uBase2, step(0.5, fract(vLocal.y*3.2)));
  else if (vP > 2.5 && vP < 3.5) alb = uBase2;
  else if (vP > 3.5) alb = mix(uBase, uBase2, step(0.5, fract(vLocal.y*2.6+0.1)));
  float rough = uRough, metal = uMetal; vec3 emis = uEmis*pm;
  vec3 wp = vW;
  if(uPat==1){ // concrete
    float n = fbm(wp*vec3(1.2,0.35,1.2)); alb *= 0.78 + 0.35*n; alb *= mix(0.55,1.0,smoothstep(-0.5,1.6,wp.y));
    alb *= 0.92 + 0.08*smoothstep(0.48,0.5,abs(fract(wp.y*0.25)-0.5));
  } else if(uPat==2){ // asphalt deck
    if(N.y>0.9 && pm>0.5){
      float n = noise(wp*6.0)*0.5+noise(wp*1.3)*0.5; alb = vec3(0.07,0.075,0.08)*(0.8+0.4*n); rough=0.75;
      float v = vUv.y; float u = wp.x;
      float centre = step(abs(v),0.09)*step(fract(u*0.22),0.55);
      float edge = step(abs(abs(v)-2.75),0.07);
      alb = mix(alb, vec3(0.95,0.78,0.2), centre*0.9); alb = mix(alb, vec3(0.92), edge*0.85);
    } else if(pm>0.5){ alb *= 0.8+0.3*fbm(wp*1.5); }
  } else if(uPat==3){ // terrain
    float n = fbm(wp*0.35);
    if(N.y>0.6){ alb = mix(uGrass0, uGrass1, n) * (0.85+0.3*noise(wp*3.0)); rough=0.95; }
    else { alb = mix(uRock0, uRock1, n)*(0.8+0.25*smoothstep(0.4,0.6,fract(wp.y*0.3+n))); rough=0.9; }
    alb = mix(alb, vC, pm);
  } else if(uPat==4){ alb *= 0.9+0.15*noise(wp*4.0); }
  else if(uPat==6){ // buildings: per-tower tint in vC, anti-aliased windows that settle into steady floor bands with distance
    alb = vC; float seed = hash(vC*113.0+0.37); float lum = dot(vC, vec3(0.3,0.59,0.11));
    float side = abs(N.x) > 0.5 ? 0.8 : 1.0; // the two facade directions read as different planes
    if (N.y > 0.5) { alb = mix(alb, vec3(0.12,0.14,0.19), uNight)*0.55; rough = 0.9; }
    else {
      bool glassy = lum < 0.3; // dark glass = curtain wall (wide panes); light stone/concrete = punched windows
      vec2 pitch = vec2(glassy ? 1.0/(1.6+seed*0.6) : 1.0/(2.2+seed*0.8), 1.0/3.2);
      vec2 c = vUv*pitch + vec2(seed*31.0, 0.0);
      vec2 fw = clamp(fwidth(c), vec2(1e-4), vec2(64.0));
      vec2 lodv = smoothstep(vec2(0.22), vec2(0.55), fw);                  // per axis: are bays / floors still bigger than a pixel?
      float lod = max(lodv.x, lodv.y);
      float x0 = glassy ? 0.06 : 0.2, x1 = glassy ? 0.94 : 0.8, y0 = glassy ? 0.12 : 0.24, y1 = glassy ? 0.9 : 0.84;
      // exact box-filtered window grid: crisp up close, settles to its average far away, never shimmers
      float win = fpulse(c.x, fw.x, x0, x1) * fpulse(c.y, fw.y, y0, y1);
      vec2 ci = floor(c);
      // which windows are lit: single windows up close (in blocks of 2 floors x 5 bays, offices lit together),
      // whole floors when the bays get too small, smooth patches when the floors do too
      float band = hash(vec3(floor(ci/vec2(5.0, 2.0)), seed*41.0 + 7.0));
      float densN = 0.12 + 0.45*band;
      float row = hash(vec3(floor(ci.x/12.0), ci.y, seed*23.0)); float densR = 0.05 + 0.45*row*row;
      float nz = noise(vec3(vUv.x*0.035, vUv.y*0.06, seed*19.0)); float densF = 0.06 + 0.12*nz;
      float k = 0.7 + 0.4*seed;
      float litCell = step(1.0 - clamp(densN*k, 0.0, 0.85), hash(vec3(ci, seed*13.0)));
      float lit = mix(mix(litCell, densR*k, lodv.x), densF*k, lodv.y);
      vec3 wc = mix(vec3(1.0,0.8,0.45), vec3(0.85,0.92,1.0), step(0.7, seed)); // mostly warm, some cool-white towers
      wc *= 0.8 + 0.4*mix(hash(vec3(ci.yx, seed)), 0.5, lod);
      alb = mix(mix(alb, vec3(0.22,0.26,0.34), uNight)*side, vec3(0.04,0.05,0.08), win*0.85); // by night every tower is the same dark blue-grey
      rough = mix(rough, 0.1, win); metal = mix(metal, 0.35, win*(1.0-uNight));
      emis += win*lit*wc*uNight*mix(1.9, 1.0, lod)*(side < 0.9 ? 0.8 : 1.0);
      float up = 1.0 - smoothstep(0.0, 70.0, wp.y);                      // street-light glow washing the lower floors
      emis += vec3(0.5,0.45,0.4)*side*uNight*0.03*up;
    }
  }
  vec3 V = normalize(uCam - wp); vec3 L = normalize(uSunDir);
  float sh = shadowAt();
  float diff = max(dot(N,L),0.0)*sh;
  vec3 hemi = mix(uGround*0.9, uSkyTop*0.9+uSkyHor*0.3, N.y*0.5+0.5);
  vec3 H = normalize(L+V); float sp = pow(max(dot(N,H),0.0), mix(400.0, 6.0, rough)) * (1.0-rough*0.85) * sh;
  float F = 0.04 + 0.96*pow(1.0-max(dot(N,V),0.0),5.0);
  vec3 env = skyCol(reflect(-V,N));
  vec3 dcol = alb*(1.0-metal*0.85);
  vec3 c = dcol*(diff*uSunCol + hemi*0.6) + sp*uSunCol*mix(vec3(0.6), alb, metal)*2.0;
  c += env*mix(F*(1.0-rough)*0.5, 0.45*(1.0-rough)*alb.g+0.1, metal);
  c += emis;
  float d = length(uCam-wp); float fg = 1.0-exp(-d*uFogDen);
  vec3 fogc = mix(uFog, skyCol(normalize(vec3(-V.x, max(-V.y,0.02), -V.z))), 0.5);
  c = mix(c, fogc, clamp(fg,0.0,1.0));
  o = vec4(pow(aces(c*1.05), vec3(1.0/2.2)), 1.0);
}`;
  const SKY_VS = `#version 300 es
in vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.9999,1.0); }`;
  const SKY_FS = `#version 300 es
precision highp float; in vec2 vP; uniform mat4 uInvVP; uniform vec3 uCam; uniform float uTime, uCloud, uNight, uClouds; out vec4 o;
${SKYFN}
void main(){
  vec4 a = uInvVP*vec4(vP,1.0,1.0); vec3 d = normalize(a.xyz/a.w - uCam);
  vec3 c = skyCol(d);
  if(uClouds>0.5 && d.y>0.0){
    vec2 p = d.xz/(d.y+0.12)*0.9 + vec2(uTime*0.006, uTime*0.002);
    float n = fbm(vec3(p*0.7, 1.0)); float n2 = fbm(vec3(p*1.7+3.0, 2.0));
    float cov = smoothstep(uCloud, uCloud+0.28, n*0.75+n2*0.35);
    float sd = max(dot(d,uSunDir),0.0);
    vec3 cc = mix(uSkyHor*0.9+vec3(0.05), vec3(1.0)*(0.55+0.45*(1.0-uNight)), 0.6) + uSunCol*pow(sd,6.0)*0.6;
    cc *= mix(1.0, 0.25, uNight);
    c = mix(c, cc*(0.75+0.35*n2), cov*0.9*smoothstep(0.0,0.25,d.y));
  }
  if(uNight>0.01 && d.y>0.0){
    vec3 q = floor(d*240.0); float h = hash(q); float st = step(0.9965, h)*smoothstep(0.0,0.3,d.y);
    c += vec3(st*(0.6+0.8*hash(q+1.7)))*uNight*(0.6+0.4*sin(uTime*2.0+h*50.0));
  }
  o = vec4(pow(aces(c), vec3(1.0/2.2)), 1.0);
}`;
  const WATER_VS = `#version 300 es
in vec3 aPos; uniform mat4 uVP, uLightVP; out vec3 vW; out vec4 vL; void main(){ vW=aPos; vL=uLightVP*vec4(aPos,1.0); gl_Position=uVP*vec4(aPos,1.0); }`;
  const WATER_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 vW; in vec4 vL; out vec4 o;
uniform vec3 uCam, uDeep, uShallow, uFog; uniform float uTime, uFogDen, uShadowOn; uniform vec4 uPil[24]; uniform int uNPil; uniform vec4 uBanks[4];
uniform sampler2DShadow uShadow;
${SKYFN}
vec2 wave(vec2 p, float t){
  vec2 g = vec2(0.0);
  vec4 D[5]; D[0]=vec4(0.8,0.6,0.35,1.1); D[1]=vec4(-0.5,0.85,0.22,1.7); D[2]=vec4(0.2,-0.95,0.12,2.9); D[3]=vec4(0.95,-0.3,0.08,4.3); D[4]=vec4(-0.7,-0.7,0.05,6.1);
  for(int i=0;i<5;i++){ vec2 dir=normalize(D[i].xy); float k=D[i].w*0.35; float ph=dot(dir,p)*k + t*sqrt(9.8*k)*0.7; g += dir*cos(ph)*D[i].z*k; }
  return g;
}
void main(){
  vec3 wp = vW; float dist = length(uCam-wp);
  vec2 g = wave(wp.xz, uTime) * mix(1.0, 0.25, smoothstep(60.0, 400.0, dist));
  float nn = noise(vec3(wp.xz*0.9, uTime*0.6))-0.5; float nn2 = noise(vec3(wp.xz*0.9+7.0, uTime*0.6))-0.5;
  g += vec2(nn,nn2)*0.25*(1.0-smoothstep(20.0,150.0,dist));
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(uCam-wp); vec3 R = reflect(-V,N); R.y = abs(R.y);
  float F = 0.02 + 0.98*pow(1.0-max(dot(N,V),0.0), 5.0);
  vec3 refl = skyCol(R);
  vec3 body = mix(uDeep, uShallow, 0.25+0.25*N.y) * (0.35 + 0.65*max(dot(uSunDir, vec3(0,1,0)),0.15));
  float sh = 1.0;
  if(uShadowOn>0.5){ vec3 p = vL.xyz/vL.w*0.5+0.5; if(p.x>0.0&&p.x<1.0&&p.y>0.0&&p.y<1.0) sh = 0.55+0.45*texture(uShadow, vec3(p.xy, p.z-0.002)); }
  vec3 c = mix(body*sh, refl, clamp(F,0.0,1.0));
  float spec = pow(max(dot(R, normalize(uSunDir)),0.0), 600.0)*6.0 + pow(max(dot(R, normalize(uSunDir)),0.0), 60.0)*0.25;
  c += uSunCol*spec*sh*min(uSunGlow,1.5);
  // foam around piers and banks
  float foam = 0.0;
  for(int i=0;i<24;i++){ if(i>=uNPil) break; vec2 dlt = abs(wp.xz-uPil[i].xy) - uPil[i].zw; float d = length(max(dlt,0.0)) + min(max(dlt.x,dlt.y),0.0);
    foam = max(foam, smoothstep(1.6, 0.0, d)); }
  for(int i=0;i<4;i++){ vec2 dlt = abs(wp.xz-uBanks[i].xy) - uBanks[i].zw; float d = length(max(dlt,0.0)) + min(max(dlt.x,dlt.y),0.0);
    foam = max(foam, smoothstep(2.4, 0.0, d)); }
  float fn = noise(vec3(wp.xz*1.6, uTime*0.8));
  c = mix(c, vec3(0.92)*(0.4+0.6*max(dot(uSunDir,vec3(0,1,0)),0.2)), foam*smoothstep(0.35,0.75,fn+foam*0.4)*0.85);
  float fg = 1.0-exp(-dist*uFogDen*0.85);
  c = mix(c, mix(uFog, skyCol(normalize(vec3(-V.x,0.02,-V.z))), 0.6), clamp(fg,0.0,1.0));
  o = vec4(pow(aces(c), vec3(1.0/2.2)), 1.0);
}`;
  const SHADOW_VS = `#version 300 es
in vec3 aPos; uniform mat4 uModel, uLightVP; void main(){ gl_Position = uLightVP*uModel*vec4(aPos,1.0); }`;
  const SHADOW_FS = `#version 300 es
precision mediump float; void main(){}`;
  const GLOW_VS = `#version 300 es
in vec3 aPos; in vec4 aCol; in float aSize; uniform mat4 uVP; uniform float uScale; out vec4 vC;
void main(){ vec4 p = uVP*vec4(aPos,1.0); gl_Position=p; gl_PointSize = clamp(aSize*uScale/max(p.w,0.1), 1.0, 256.0); vC=aCol; }`;
  const GLOW_FS = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o; void main(){ vec2 d = gl_PointCoord-0.5; float r = length(d)*2.0; float a = exp(-r*r*4.0) + exp(-r*20.0)*0.6; o = vec4(vC.rgb*a*vC.a, 0.0); }`;
  const POST_VS = `#version 300 es
in vec2 aP; out vec2 vU; void main(){ vU=aP*0.5+0.5; gl_Position=vec4(aP,0.0,1.0); }`;
  const POST_FS = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uTex; uniform int uMode; uniform float uTime; uniform vec2 uRes; uniform float uFlash; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 uv = vU; vec3 c;
  if(uMode==5){ vec2 px = uRes/ (uRes.y/150.0); uv = (floor(uv*px)+0.5)/px; }
  if(uMode==2){ vec2 off = (uv-0.5)*0.006; c = vec3(texture(uTex,uv+off).r, texture(uTex,uv).g, texture(uTex,uv-off).b); }
  else c = texture(uTex, uv).rgb;
  float vig = smoothstep(1.15, 0.35, length((vU-0.5)*vec2(1.0, 1.25)));
  if(uMode==0){ c *= mix(0.78,1.0,vig); }
  else if(uMode==1){ float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(c, vec3(l), -0.18); c = mix(c*vec3(0.92,1.02,1.08), c*vec3(1.1,0.98,0.85), smoothstep(0.2,0.8,l)); c = smoothstep(0.02,1.0,c); c *= mix(0.55,1.0,vig); float bar = step(0.06, vU.y)*step(vU.y, 0.94); c *= mix(0.15, 1.0, bar); }
  else if(uMode==2){ float s = 0.88+0.12*sin(vU.y*uRes.y*1.6); c *= s; c *= mix(0.6,1.05,vig); c += (h(vU*uRes+uTime)-0.5)*0.05; }
  else if(uMode==3){ float l = dot(c, vec3(0.3,0.59,0.11)); l = smoothstep(0.08,0.92,l); c = vec3(l)*mix(0.5,1.05,vig); c += (h(vU*uRes+fract(uTime))-0.5)*0.08; }
  else if(uMode==4){ float l = dot(c, vec3(0.3,0.59,0.11)); c = mix(vec3(l), c, 1.55); c = mix(c, c*vec3(1.15,0.75,1.25), 0.45); c += vec3(0.25,0.05,0.35)*pow(l,3.0); c *= mix(0.7,1.05,vig); }
  else if(uMode==5){ c = floor(c*8.0+0.5)/8.0; c *= mix(0.8,1.0,vig); }
  c += vec3(uFlash);
  o = vec4(c, 1.0);
}`;

  function compile(gl, vs, fs) {
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) + '\n' + s.split('\n').map((l,i)=>(i+1)+': '+l).join('\n')); return sh; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    ['aPos','aNor','aUv','aCol','aPaint'].forEach((n,i)=>gl.bindAttribLocation(p, i, n));
    gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const nm = info.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  function Renderer(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 not available');
    this.gl = gl; this.canvas = canvas;
    this.lit = compile(gl, LIT_VS, LIT_FS); this.sky = compile(gl, SKY_VS, SKY_FS); this.water = compile(gl, WATER_VS, WATER_FS);
    this.shadow = compile(gl, SHADOW_VS, SHADOW_FS); this.post = compile(gl, POST_VS, POST_FS);
    this.glowP = (() => { const vs = GLOW_VS, fs = GLOW_FS; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aCol'); gl.bindAttribLocation(p, 2, 'aSize'); gl.linkProgram(p);
      return { p, u: { uVP: gl.getUniformLocation(p, 'uVP'), uScale: gl.getUniformLocation(p, 'uScale') } }; })();
    // fullscreen tri
    this.fsVao = gl.createVertexArray(); gl.bindVertexArray(this.fsVao);
    const fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // water plane
    this.waterVao = gl.createVertexArray(); gl.bindVertexArray(this.waterVao);
    const wb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wb); const S = 3000;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-S,0,-S, S,0,-S, S,0,S, -S,0,-S, S,0,S, -S,0,S]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    // glow dynamic buffer
    this.glowVao = gl.createVertexArray(); gl.bindVertexArray(this.glowVao);
    this.glowBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuf); gl.bufferData(gl.ARRAY_BUFFER, 8*4*4000, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
    gl.bindVertexArray(null);
    this.glowData = new Float32Array(8*4000);
    this.shadowSize = 2048; this.makeShadow(2048);
    this.fbo = null; this.fw = 0; this.fh = 0;
  }
  Renderer.prototype.makeShadow = function (size) {
    const gl = this.gl; this.shadowSize = size;
    if (this.shTex) gl.deleteTexture(this.shTex); if (this.shFbo) gl.deleteFramebuffer(this.shFbo);
    this.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  Renderer.prototype.mesh = function (geo) {
    const gl = this.gl; const data = new Float32Array(geo.v);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const st = 48; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, st, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, st, 32);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, st, 44);
    gl.bindVertexArray(null); return { vao, count: data.length / 12 };
  };
  Renderer.prototype.ensureFbo = function (w, h) {
    const gl = this.gl; if (this.fbo && this.fw === w && this.fh === h) return;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.ftex); gl.deleteRenderbuffer(this.frb); }
    this.fw = w; this.fh = h;
    this.ftex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ftex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.frb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.frb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ftex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.frb);
    // 4x MSAA target (smooths building edges and cables); resolved into ftex before post. Falls back silently.
    if (this.msFbo) { gl.deleteFramebuffer(this.msFbo); gl.deleteRenderbuffer(this.msC); gl.deleteRenderbuffer(this.msD); this.msFbo = null; }
    try { const ns = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
      if (ns >= 2 && !this.noMsaa) {
        this.msC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.msC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.RGBA8, w, h);
        this.msD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.msD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.DEPTH_COMPONENT24, w, h);
        this.msFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFbo);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msC);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msD);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(this.msFbo); this.msFbo = null; this.noMsaa = true; }
      } } catch (e) { this.msFbo = null; this.noMsaa = true; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  // env: {skyTop, skyHor, ground, sunDir, sunCol, sunGlow, fog, fogDen, deep, shallow, cloud, night, clouds}
  // views: [{x,y,w,h (0..1 of canvas, y from bottom), vp, cam, items:[{mesh,model,base,pat,rough,metal,emis,cast}], glows:[...] }]
  Renderer.prototype.render = function (env, views, opts) {
    const gl = this.gl, cv = this.canvas; const W = cv.width, H = cv.height; const t = opts.time;
    this.ensureFbo(W, H);
    const lightVP = opts.lightVP;
    // shadow pass (shared across views: one big light frustum)
    if (opts.shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo); gl.viewport(0, 0, this.shadowSize, this.shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.0, 4.0);
      gl.useProgram(this.shadow.p); gl.uniformMatrix4fv(this.shadow.u.uLightVP, false, lightVP);
      for (const v of views) for (const it of v.items) { if (it.cast === false || it.hidden) continue; gl.uniformMatrix4fv(this.shadow.u.uModel, false, it.model); gl.bindVertexArray(it.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.count); }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFbo || this.fbo);
    gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    for (const v of views) {
      const vx = Math.round(v.x*W), vy = Math.round(v.y*H), vw = Math.round(v.w*W), vh = Math.round(v.h*H);
      gl.viewport(vx, vy, vw, vh); gl.scissor(vx, vy, vw, vh);
      const setEnv = (P) => { const u = P.u;
        gl.uniform3fv(u.uSkyTop, env.skyTop); gl.uniform3fv(u.uSkyHor, env.skyHor); gl.uniform3fv(u.uGround, env.ground);
        gl.uniform3fv(u.uSunDir, env.sunDir); gl.uniform3fv(u.uSunCol, env.sunCol); gl.uniform1f(u.uSunGlow, env.sunGlow); };
      // sky
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.useProgram(this.sky.p); setEnv(this.sky);
      gl.uniformMatrix4fv(this.sky.u.uInvVP, false, M.inv(v.vp)); gl.uniform3fv(this.sky.u.uCam, v.cam);
      gl.uniform1f(this.sky.u.uTime, t); gl.uniform1f(this.sky.u.uCloud, env.cloud); gl.uniform1f(this.sky.u.uNight, env.night); gl.uniform1f(this.sky.u.uClouds, opts.clouds ? 1 : 0);
      gl.bindVertexArray(this.fsVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      // lit meshes
      const L = this.lit; gl.useProgram(L.p); setEnv(L);
      gl.uniformMatrix4fv(L.u.uVP, false, v.vp); gl.uniformMatrix4fv(L.u.uLightVP, false, lightVP);
      gl.uniform3fv(L.u.uCam, v.cam); gl.uniform3fv(L.u.uFog, env.fog); gl.uniform1f(L.u.uFogDen, env.fogDen);
      gl.uniform1f(L.u.uTime, t); gl.uniform1f(L.u.uNight, env.night); gl.uniform1f(L.u.uShadowOn, opts.shadows ? 1 : 0);
      gl.uniform3fv(L.u.uGrass0, env.grass0); gl.uniform3fv(L.u.uGrass1, env.grass1); gl.uniform3fv(L.u.uRock0, env.rock0); gl.uniform3fv(L.u.uRock1, env.rock1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.uniform1i(L.u.uShadow, 0);
      for (const it of v.items) {
        if (it.hidden) continue;
        gl.uniformMatrix4fv(L.u.uModel, false, it.model); gl.uniform3fv(L.u.uBase, it.base || [1,1,1]); gl.uniform3fv(L.u.uBase2, it.base2 || [1,1,1]);
        gl.uniform1i(L.u.uPat, it.pat || 0); gl.uniform1f(L.u.uRough, it.rough == null ? 0.6 : it.rough); gl.uniform1f(L.u.uMetal, it.metal || 0);
        gl.uniform3fv(L.u.uEmis, it.emis || [0,0,0]);
        gl.bindVertexArray(it.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.count);
      }
      // water
      const Wt = this.water; gl.useProgram(Wt.p); setEnv(Wt);
      gl.uniformMatrix4fv(Wt.u.uVP, false, v.vp); gl.uniformMatrix4fv(Wt.u.uLightVP, false, lightVP);
      gl.uniform3fv(Wt.u.uCam, v.cam); gl.uniform3fv(Wt.u.uDeep, env.deep); gl.uniform3fv(Wt.u.uShallow, env.shallow); gl.uniform3fv(Wt.u.uFog, env.fog);
      gl.uniform1f(Wt.u.uTime, t); gl.uniform1f(Wt.u.uFogDen, env.fogDen); gl.uniform1f(Wt.u.uShadowOn, opts.shadows ? 1 : 0);
      gl.uniform1i(Wt.u.uShadow, 0);
      const pil = new Float32Array(24*4); const np = Math.min(24, (v.piers || []).length); for (let i = 0; i < np; i++) pil.set(v.piers[i], i*4);
      gl.uniform4fv(Wt.u.uPil, pil); gl.uniform1i(Wt.u.uNPil, np);
      const bk = new Float32Array(16); (v.banks || []).slice(0, 4).forEach((b, i) => bk.set(b, i*4)); gl.uniform4fv(Wt.u.uBanks, bk);
      gl.bindVertexArray(this.waterVao); gl.drawArrays(gl.TRIANGLES, 0, 6);
      // glows
      const gs = v.glows; if (gs && gs.length) {
        const n = Math.min(4000, gs.length/8); this.glowData.set(gs.length > this.glowData.length ? gs.subarray(0, this.glowData.length) : gs);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.glowData, 0, n*8);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        gl.useProgram(this.glowP.p); gl.uniformMatrix4fv(this.glowP.u.uVP, false, v.vp); gl.uniform1f(this.glowP.u.uScale, vh*0.9);
        gl.bindVertexArray(this.glowVao); gl.drawArrays(gl.POINTS, 0, n);
        gl.disable(gl.BLEND); gl.depthMask(true);
      }
    }
    gl.disable(gl.SCISSOR_TEST);
    if (this.msFbo) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); }
    // post
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.post.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ftex);
    gl.uniform1i(this.post.u.uTex, 0); gl.uniform1i(this.post.u.uMode, opts.post || 0); gl.uniform1f(this.post.u.uTime, t);
    gl.uniform2f(this.post.u.uRes, W, H); gl.uniform1f(this.post.u.uFlash, opts.flash || 0);
    gl.bindVertexArray(this.fsVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };

  root.FBGL = { M, Geo, Renderer };
})(window);
