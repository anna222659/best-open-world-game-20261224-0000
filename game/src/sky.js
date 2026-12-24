// Sky dome, sun, clouds, stars, fog and sea, all driven by the hour of the day.
import * as THREE from '../vendor/three.module.min.js';
import { shared } from './materials.js';
import { lerp } from './noise.js';

// hour, zenith, horizon, sunlight, sun strength, ambient strength
const HOURS = [
  [0, '#0b1436', '#26365f', '#8fa8ff', 0.7, 0.75], [5, '#1d2f63', '#7a6a8f', '#a9a0ff', 0.7, 0.8],
  [6.5, '#4c7fc0', '#ffbf8f', '#ffb27a', 2.1, 1.05], [9, '#3d8fd8', '#cfe6ee', '#fff0d2', 3.0, 1.35],
  [15, '#3b8ad2', '#d6e8e6', '#fff0cf', 3.1, 1.35], [17.6, '#4a80bd', '#ffd9a0', '#ffc983', 3.1, 1.15],
  [19, '#3f4f95', '#ff9d78', '#ff9560', 2.0, 0.95], [20.5, '#18264f', '#5a5285', '#97a0ff', 0.7, 0.8], [24, '#0b1436', '#26365f', '#8fa8ff', 0.7, 0.75],
].map(([h, top, low, sun, power, fill]) => ({ h, top: new THREE.Color(top), low: new THREE.Color(low), sun: new THREE.Color(sun), power, fill }));

const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=vn(p)*a;p=p*2.1+7.;a*=.5;}return s;}`;

export class Sky {
  constructor(scene) {
    this.scene = scene; this.hour = 16.6;
    this.uniforms = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, night: { value: 0 }, time: shared.time, wind: shared.wind };
    scene.fog = new THREE.FogExp2(0xffffff, 0.00072);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uniforms,
      vertexShader: 'varying vec3 v; void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v; uniform vec3 top,low,sunColor,sunDir; uniform float night,time; uniform vec2 wind; ${NOISE}
      void main(){ vec3 d=normalize(v); float y=max(d.y,0.), s=max(dot(d,sunDir),0.);
        vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));
        c+=sunColor*(pow(s,7.)*.16*(1.-night)+pow(s,90.)*.3); c=mix(c,vec3(1.,.97,.86)*mix(1.6,1.,night),smoothstep(.9988,.9993,s));
        if(d.y>.015){ vec2 p=d.xz/(d.y+.16)*1.5+wind*time*.006; float n=fb(p*1.25), edge=smoothstep(.5,.66,n), lit=smoothstep(.5,.8,fb(p*1.25+sunDir.xz*.16));
          vec3 cloud=mix(mix(vec3(1.),sunColor,.28)*mix(1.06,.3,night),mix(low,top,.42)*.95,lit*.75); c=mix(c,cloud,edge*.88*smoothstep(.015,.16,d.y));
          vec2 q=floor(d.xz/(d.y+.5)*190.); c+=night*(1.-edge)*step(.9965,h2(q))*h2(q+3.)*1.1; }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    this.dome.renderOrder = -1; this.dome.frustumCulled = false; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 700 }); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.5;
    this.fill = new THREE.HemisphereLight(0xffffff, 0xb9a888, 1.2); scene.add(this.sun, this.sun.target, this.fill);
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(3000, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...this.uniforms, eye: { value: new THREE.Vector3() }, haze: { value: 0.00072 } },
      vertexShader: 'varying vec3 p; void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 p; uniform vec3 top,low,sunColor,sunDir,eye; uniform float time,night,haze; uniform vec2 wind; ${NOISE}
      void main(){ float dist=distance(p,eye); vec3 V=normalize(eye-p); vec2 q=p.xz*.09;
        float a=vn(q+time*.35), b=vn(q*2.7-time*.5), fade=exp(-dist*.003);
        vec3 N=normalize(vec3((a-.5)*.35*fade+(b-.5)*.22*fade,1.,(b-.5)*.3*fade)); float f=pow(1.-max(dot(N,V),0.),3.);
        vec3 c=mix(mix(vec3(.05,.42,.47),vec3(.03,.1,.22),night),mix(low,top,.35),clamp(f*.85+.08,0.,1.));
        c+=sunColor*pow(max(dot(reflect(-V,N),sunDir),0.),130.)*1.3; c+=smoothstep(.76,.8,b*a*1.5)*.22*fade;
        float k=1.-exp(-haze*haze*dist*dist); gl_FragColor=vec4(mix(c,low,k),mix(.8,1.,max(k,f)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    scene.add(this.sea);
  }
  update(dt, focus, eye) {
    this.hour = (this.hour + dt / 45) % 24;
    let i = 1; while (HOURS[i].h < this.hour) i++;
    const a = HOURS[i - 1], b = HOURS[i], t = (this.hour - a.h) / (b.h - a.h), u = this.uniforms;
    u.top.value.lerpColors(a.top, b.top, t); u.low.value.lerpColors(a.low, b.low, t); u.sunColor.value.lerpColors(a.sun, b.sun, t);
    this.night = this.hour < 5 || this.hour > 20.5 ? 1 : this.hour < 6.5 ? 1 - (this.hour - 5) / 1.5 : this.hour > 19 ? (this.hour - 19) / 1.5 : 0;
    u.night.value = this.night;
    const day = this.hour >= 5.7 && this.hour <= 19.8, arc = day ? (this.hour - 5.2) / 15 : ((this.hour + 4.2) % 24) / 9.9;
    const lift = Math.sin(arc * Math.PI) * 0.95 + 0.06, turn = arc * Math.PI;
    u.sunDir.value.set(Math.cos(turn), Math.max(0.1, lift), 0.42).normalize();
    this.sun.color.copy(u.sunColor.value); this.sun.intensity = lerp(a.power, b.power, t); this.fill.intensity = lerp(a.fill, b.fill, t) * 1.5;
    this.fill.color.copy(u.top.value).lerp(u.low.value, 0.6); this.scene.fog.color.copy(u.low.value);
    // Snap the shadow box to its own texels so shadows do not shimmer as you move.
    const s = 190 / 2048 * 8; this.sun.target.position.set(Math.round(focus.x / s) * s, Math.round(focus.y / s) * s, Math.round(focus.z / s) * s);
    this.sun.position.copy(this.sun.target.position).addScaledVector(u.sunDir.value, 320);
    this.dome.position.copy(eye); this.sea.position.set(eye.x, 0, eye.z); this.sea.material.uniforms.eye.value.copy(eye);
  }
}
