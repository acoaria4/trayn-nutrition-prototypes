// Shader pieces shared by more than one world. Everything here works in linear light.
export const noise = /* glsl */`
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){
  float a=.5,s=0.; mat2 m=mat2(.8,.6,-.6,.8);
  for(int i=0;i<4;i++){ s+=a*vnoise(p); p=m*p*2.03+7.1; a*=.5; }
  return s;
}`;

// Full-screen triangle vertex shader: ignores the camera and sits behind everything.
export const screenVertex = /* glsl */`
varying vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`;

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const ss = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
