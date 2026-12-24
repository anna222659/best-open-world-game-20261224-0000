// One house style for every surface: still regions look faded, waking wind washes colour back in and sways the plants.
import * as THREE from '../vendor/three.module.min.js';
import { HALF, REGIONS } from './config.js';

export const shared = {
  time: { value: 0 }, wind: { value: new THREE.Vector2(1, 0) }, gust: { value: 0.4 },
  sleepers: { value: REGIONS.map((r) => new THREE.Vector4(r.x, r.z, 0, 0)) }, // x, z, waking radius
};
const WAKE = `
uniform vec4 sleepers[5]; varying vec3 vWorld;
float hashy(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashy(i),hashy(i+vec2(1,0)),f.x),mix(hashy(i+vec2(0,1)),hashy(i+vec2(1,1)),f.x),f.y);}
vec3 wakeTint(vec3 c){
  float still=0., rim=0.;
  for(int i=0;i<5;i++){ float d=distance(vWorld.xz,sleepers[i].xy), R=sleepers[i].z;
    still=max(still,smoothstep(330.,210.,d)*smoothstep(R-30.,R+10.,d));
    if(R>1.&&R<400.) rim+=smoothstep(26.,0.,abs(d-R)); }
  float g=dot(c,vec3(.3,.59,.11));
  return mix(c,mix(vec3(g),c,.5)*vec3(.96,.98,1.04),still*.75)+rim*vec3(.5,.42,.2);
}`;

/** Patches a Lambert material. `sway` bends foliage in the wind; `ground` paints roads and fine texture. */
export function stylize(material, { sway = 0, ground = null } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    if (ground) shader.uniforms.roadMask = { value: ground };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld; uniform float time,gust; uniform vec2 wind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 root=modelMatrix*vec4(0,0,0,1);
        #ifdef USE_INSTANCING
          root=modelMatrix*instanceMatrix*vec4(0,0,0,1);
        #endif
        ${sway ? `float lean=${sway.toFixed(3)}*position.y*position.y*(.25+gust);
        transformed.xz+=wind*lean*(.6+.7*sin(time*(1.6+gust*1.5)-dot(root.xz,wind)*.09+root.x*.7));` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 placed=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          placed=instanceMatrix*placed;
        #endif
        vWorld=(modelMatrix*placed).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WAKE}\n${ground ? 'uniform sampler2D roadMask; uniform float time,gust; uniform vec2 wind;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${ground ? `vec2 w=vWorld.xz;
        float flatness=normalize(vNormal*mat3(viewMatrix)).y;
        float grain=soft(w*.9)*.5+soft(w*.23)*.5, strata=soft(vec2(vWorld.y*.55+soft(w*.05)*3.,1.));
        diffuseColor.rgb*=.86+grain*.26;
        diffuseColor.rgb*=mix(1.,.72+strata*.5,smoothstep(.88,.66,flatness));
        diffuseColor.rgb*=1.+.09*gust*smoothstep(.55,.8,soft((w-wind*time*14.)*vec2(.02)));
        float road=texture2D(roadMask,(w+${HALF.toFixed(1)})/${(HALF * 2).toFixed(1)}).r;
        road=smoothstep(.3,.62,road+(soft(w*1.3)-.5)*.35);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.52,.33)*(.82+grain*.35),road*.88);` : ''}
        diffuseColor.rgb=wakeTint(diffuseColor.rgb);`);
  };
  material.customProgramCacheKey = () => `wind-${sway}-${!!ground}`;
  return material;
}
export const solid = stylize(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
export const foliage = stylize(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { sway: 0.006 });
export const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
export const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: opacity >= 1, side: THREE.DoubleSide, fog: opacity >= 1 });
