/* What light does on a surface: shine that follows the texture, reflections of sky and ground, puddles, dirt, low fog.
   These are changes to the shaders everything is drawn with, so they must be in place before the first frame */
import { THREE } from '../core/lib.js';

const swap = (name, from, to) => (THREE.ShaderChunk[name] = THREE.ShaderChunk[name].replace(from, to));
const add = (name, text) => (THREE.ShaderChunk[name] += '\n' + text + '\n');

export function bootSurface() {
  /* a lamp that does not reach a spot, or shines on its back, adds nothing there: skip the maths */
  const facing = 'directLight.visible&&dot(geometry.normal,directLight.direction)>0.';
  swap('lights_fragment_begin', /RE_Direct\( directLight, geometry, material, reflectedLight \);/g, 'if(' + facing + '){$&}');
  swap('lights_fragment_begin', /directLight\.visible && receiveShadow/g, facing + '&&receiveShadow');

  /* where on the map a dot is, and soft blotches to vary things with */
  add(
    'roughnessmap_pars_fragment',
    `#if defined( STILL ) || defined( WET )
      vec3 placeOf( vec3 v ) { return cameraPosition - vec3( dot( viewMatrix[ 0 ].xyz, v ), dot( viewMatrix[ 1 ].xyz, v ), dot( viewMatrix[ 2 ].xyz, v ) ); }
      float dice2( vec2 p ) { vec3 q = fract( p.xyx * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float blotch( vec2 p ) { vec2 i = floor( p ), f = p - i; f *= f * ( 3. - 2. * f );
        return mix( mix( dice2( i ), dice2( i + vec2( 1., 0. ) ), f.x ), mix( dice2( i + vec2( 0., 1. ) ), dice2( i + 1. ), f.x ), f.y ); }
    #endif`,
  );
  /* light spots in a texture are worn smooth, dark ones are rough */
  add(
    'roughnessmap_fragment',
    `#if defined( USE_MAP ) && ! defined( USE_ENVMAP ) && ! defined( USE_ROUGHNESSMAP )
      roughnessFactor *= 1.08 - .34 * clamp( dot( sampledDiffuseColor.rgb, vec3( .3, .59, .11 ) ) * 1.6, 0., 1. );
    #endif`,
  );
  add(
    'normal_fragment_maps',
    `#if defined( STILL ) || defined( WET )
      vec3 place = placeOf( vViewPosition );
      float flat_ = dot( geometryNormal, viewMatrix[ 1 ].xyz );
    #endif
    #ifdef STILL
      /* big soft stains break up the repeating texture, and walls are dirty where they meet the ground */
      float stain = blotch( place.xz * .27 + place.y * .41 );
      diffuseColor.rgb *= .84 + .3 * stain;
      diffuseColor.rgb *= mix( 1., .62 + .38 * smoothstep( 0., .7, place.y + stain * .35 ), 1. - smoothstep( .3, .6, abs( flat_ ) ) );
    #endif
    #ifdef WET
      /* rain stands in the low spots */
      float pool_ = smoothstep( .6, .7, blotch( place.xz * .31 ) * .72 + blotch( place.xz * 1.37 + 7. ) * .28 ) * smoothstep( .93, .99, flat_ ) * WET;
      diffuseColor.rgb *= mix( .86, .34, pool_ );
      roughnessFactor = mix( roughnessFactor * .8, .06, pool_ );
      normal = normalize( mix( normal, geometryNormal, pool_ * .95 ) );
    #endif`,
  );
  /* without a picture of the surroundings, shiny things mirror the horizon, the sky and the ground */
  add(
    'lights_fragment_maps',
    `#if defined( RE_IndirectSpecular ) && ! defined( USE_ENVMAP ) && ( NUM_HEMI_LIGHTS > 0 )
      {
        float upward = dot( reflect( - geometry.viewDir, geometry.normal ), hemisphereLights[ 0 ].direction );
        vec3 above = hemisphereLights[ 0 ].skyColor * .16;
        #ifdef USE_FOG
          above = mix( fogColor * 1.7, above * .8, smoothstep( .05, .7, upward ) );
        #endif
        radiance += mix( hemisphereLights[ 0 ].groundColor * .12, above, smoothstep( -.25, .1, upward ) );
      }
    #endif`,
  );
  /* fog lies low: thick along the ground, thin in the treetops, and it does not swing when you turn your head */
  swap('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth;varying vec3 vFogAt;');
  swap('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vFogAt = mvPosition.xyz;');
  swap('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth;varying vec3 vFogAt;');
  swap(
    'fog_fragment',
    /float fogFactor = 1\.0 - exp\([^;]*;/,
    `float fogUp = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, vFogAt );
     float fogThick = fogDensity * length( vFogAt ) * mix( 1.22, .74, smoothstep( 0., 10., fogUp ) );
     float fogFactor = 1. - exp( - fogThick * fogThick );`,
  );
}

/* a shaft of light in misty air: bright near the lamp, gone at the edges. For open cones with the tip at the lamp */
export const beam = (color, strength) =>
  new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
    vertexShader:
      'varying float h;varying vec3 n,e;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:
      'uniform vec3 color;uniform float strength;varying float h;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(color,strength*f*f*(.12+.88*h*h)*smoothstep(0.,.25,h)*smoothstep(.4,2.5,length(e)));}',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

/* the copy of a material that is used for things that never move */
const fixed = new Map();
export function still(m) {
  if (!m.isMeshStandardMaterial || m.transparent || m.userData.alone || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'))
    return m;
  if (!fixed.has(m)) {
    const c = m.clone();
    c.vertexColors = m.vertexColors;
    c.defines.STILL = '';
    if (m.userData.wet) c.defines.WET = m.userData.wet.toFixed(2);
    fixed.set(m, c);
  }
  return fixed.get(m);
}
