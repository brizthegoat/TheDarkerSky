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
  /* the ground. Its picture is laid on from where the earth faces: from above on the flat, from the side on a bank, so nothing is
     stretched. Two sizes of it, one turned, take turns, so you do not see it repeat. SOIL: meters one picture covers */
  add(
    'roughnessmap_pars_fragment',
    `#ifdef SOIL
      vec3 soilAt, soilN, soilW, soilBump; float soilMix;
      const mat2 SOILTURN = mat2( .7986, .6018, -.6018, .7986 );
      /* from the side: whichever of the two sides the bank faces more */
      vec4 sideOf( sampler2D t ) { return texture2D( t, ( soilW.x > soilW.z ? soilAt.zy : soilAt.xy ) / SOIL ); }
      #ifdef TRAIL
        uniform sampler2D trailMap, mudMap, mudNormal; uniform vec4 trailAt; float worn_;
      #endif
      vec3 bumpOf( vec4 c ) { return c.xyz * 2. - 1.; }
    #endif`,
  );
  THREE.ShaderChunk.map_fragment = `#if defined( SOIL ) && defined( USE_MAP )
      soilAt = placeOf( vViewPosition );
      { vec3 n = normalize( vNormal ); soilN = vec3( dot( viewMatrix[ 0 ].xyz, n ), dot( viewMatrix[ 1 ].xyz, n ), dot( viewMatrix[ 2 ].xyz, n ) ); }
      #ifdef FRAY
        /* a round patch with a ragged edge, so a row of them reads as one trodden path */
        float rim_ = length( vUv - .5 ) * 2. + ( blotch( soilAt.xz * 2.1 ) - .5 ) * .5 + ( blotch( soilAt.xz * 9. ) - .5 ) * .22;
        if ( rim_ > .84 ) discard;
      #endif
      soilW = pow( abs( soilN ), vec3( 5. ) );
      soilW /= soilW.x + soilW.y + soilW.z;
      float soilWide = blotch( soilAt.xz * .14 ), soilNear = blotch( soilAt.xz * .63 + 11. );
      soilMix = smoothstep( .44, .56, soilWide );
      vec4 sampledDiffuseColor = mix( texture2D( map, soilAt.xz / SOIL ), texture2D( map, SOILTURN * soilAt.xz * ( .63 / SOIL ) ), soilMix );
      #ifdef BANK
        sampledDiffuseColor = mix( sideOf( map ), sampledDiffuseColor, soilW.y );
      #endif
      float soilDamp = smoothstep( .35, .8, soilWide * .6 + soilNear * .4 );
      #ifdef TRAIL
        /* worn down to the mud. The edge wanders, and what lies high in the picture, leaves and twigs, stays on top of it */
        float trod_ = texture2D( trailMap, ( soilAt.xz - trailAt.xy ) * trailAt.zw ).r;
        float high_ = dot( sampledDiffuseColor.rgb, vec3( .3, .59, .11 ) );
        worn_ = smoothstep( .3, .66, trod_ + ( blotch( soilAt.xz * .8 ) - .5 ) * .34 + ( blotch( soilAt.xz * 3.7 ) - .5 ) * .2 - min( high_, .3 ) * 1.1 + .06 ) * step( .01, trod_ );
        vec3 mud_ = texture2D( mudMap, soilAt.xz / 3.1 ).rgb * mix( vec3( .98, .78, .58 ), vec3( .62, .5, .38 ), smoothstep( .55, 1., trod_ ) );
        sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb * mix( 1., .72, smoothstep( .02, .35, trod_ ) ), mud_, worn_ );
      #endif
      diffuseColor *= sampledDiffuseColor;
      #ifdef FLAT
        /* the level part of the same earth: comes out exactly like a bank does where it is level, for far less work */
        diffuseColor.rgb *= mix( 1.42, .92, soilDamp ) * vec3( .8, .68, .55 );
      #elif defined( BANK )
        diffuseColor.rgb *= mix( 1.42, .92, soilDamp );
      #else
        diffuseColor.rgb *= mix( 1.75, 1.2, soilDamp );
      #endif
      #ifdef BANK
        /* cut earth: layers that are not quite level, darker and wetter towards the bottom, turf along the top */
        float side_ = 1. - smoothstep( .55, .85, soilN.y );
        float level_ = soilAt.y + ( soilNear - .5 ) * .7;
        vec3 earth_ = vec3( .8, .68, .55 );
        if ( side_ > 0. ) {
          float layer_ = blotch( vec2( level_ * 4.6, ( soilAt.x + soilAt.z ) * .1 ) );
          vec3 cut_ = mix( vec3( .52, .43, .35 ), vec3( 1.16, .94, .72 ), smoothstep( .3, .75, layer_ ) );
          earth_ = mix( earth_, cut_ * mix( .5, 1., smoothstep( -.1, 1.1, level_ ) ), side_ );
        }
        diffuseColor.rgb *= earth_;
        float turf_ = smoothstep( 2.25, 2.75, level_ ) * ( 1. - smoothstep( 4., 7., soilAt.y ) );
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( .62, .68, .42 ), turf_ * ( .45 + .55 * soilNear ) );
      #endif
    #else
      ${THREE.ShaderChunk.map_fragment}
    #endif`;
  THREE.ShaderChunk.normal_fragment_maps = `#if defined( SOIL ) && defined( USE_NORMALMAP )
      {
        vec2 flatN = bumpOf( texture2D( normalMap, soilAt.xz / SOIL ) ).xy;
        #ifdef TRAIL
          flatN = mix( flatN, bumpOf( texture2D( mudNormal, soilAt.xz / 3.1 ) ).xy, worn_ );
        #endif
        vec3 lean = vec3( flatN.x, 0., flatN.y );
        #ifdef BANK
          vec2 S = bumpOf( sideOf( normalMap ) ).xy;
          lean = mix( soilW.x > soilW.z ? vec3( 0., S.y, S.x ) : vec3( S.x, S.y, 0. ), lean, soilW.y );
        #endif
        vec3 n = normalize( soilN + lean * 1.25 );
        normal = normalize( ( viewMatrix * vec4( n, 0. ) ).xyz );
      }
    #else
      ${THREE.ShaderChunk.normal_fragment_maps}
    #endif`;
  /* light spots in a texture are worn smooth, dark ones are rough */
  add(
    'roughnessmap_fragment',
    `#if defined( USE_MAP ) && ! defined( USE_ENVMAP ) && ! defined( USE_ROUGHNESSMAP )
      #ifdef SOIL
        roughnessFactor = mix( 1., .8, soilDamp );
      #else
      roughnessFactor *= 1.08 - .34 * clamp( dot( sampledDiffuseColor.rgb, vec3( .3, .59, .11 ) ) * 1.6, 0., 1. );
      #endif
    #endif`,
  );
  /* guns: paint wears off along the edges. How sharply the surface bends says where an edge is */
  add(
    'roughnessmap_fragment',
    `#ifdef WORN
      {
        vec3 bentN = normalize( vNormal );
        float bend_ = length( fwidth( bentN ) ) / max( length( fwidth( vViewPosition ) ), 1e-6 );
        float rub_ = smoothstep( 95., 330., bend_ ) * smoothstep( .3, .85, diffuseColor.g / max( diffuse.g, .001 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.6 + .12, rub_ );
        roughnessFactor = mix( roughnessFactor, .34, rub_ );
      }
    #endif`,
  );
  add(
    'normal_fragment_maps',
    `#if defined( STILL ) || defined( WET )
      vec3 place = placeOf( vViewPosition );
      float flat_ = dot( geometryNormal, viewMatrix[ 1 ].xyz );
    #endif
    #if defined( STILL ) && ! defined( SOIL )
      /* big soft stains break up the repeating texture, and walls are dirty where they meet the ground */
      float stain = blotch( place.xz * .27 + place.y * .41 );
      diffuseColor.rgb *= .84 + .3 * stain;
      diffuseColor.rgb *= mix( 1., .62 + .38 * smoothstep( 0., .7, place.y + stain * .35 ), 1. - smoothstep( .3, .6, abs( flat_ ) ) );
    #endif
    #ifdef WET
      /* rain stands in the low spots */
      float pool_ = smoothstep( .6, .7, blotch( place.xz * .31 ) * .72 + blotch( place.xz * 1.37 + 7. ) * .28 ) * smoothstep( .93, .99, flat_ ) * WET;
      #ifdef TRAIL
        pool_ *= worn_;
      #endif
      #ifdef PUDDLE
        /* a hole full of rain: shallow and brown at the edge, dark in the middle */
        pool_ = 1. - smoothstep( .5, .84, rim_ );
        normal = normalize( mix( normal, geometryNormal, pool_ ) );
        diffuseColor.rgb = mix( diffuseColor.rgb * .8, vec3( .075, .058, .042 ), pool_ );
        pool_ = min( pool_, .97 );
      #endif
      #ifdef MIRE
        /* soaked in the middle, and water stands in the dents of it */
        float soak_ = 1. - smoothstep( .45, .82, rim_ );
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( .27, .235, .21 ), soak_ );
        pool_ = soak_ * smoothstep( .56, .68, blotch( place.xz * 2.3 ) * .6 + blotch( place.xz * 6.1 + 3. ) * .4 );
        diffuseColor.rgb *= mix( 1., .6, pool_ );
      #elif ! defined( PUDDLE )
        diffuseColor.rgb *= mix( .86, .34, pool_ );
      #endif
      #ifdef PUDDLE
        roughnessFactor = mix( .8, .07, pool_ );
      #elif defined( MIRE )
        roughnessFactor = mix( mix( roughnessFactor, .42, soak_ ), .1, pool_ );
      #elif defined( SOIL )
        roughnessFactor = mix( roughnessFactor, .85, pool_ );
      #else
        roughnessFactor = mix( roughnessFactor * .8, .06, pool_ );
      #endif
      normal = normalize( mix( normal, geometryNormal, pool_ * .95 ) );
    #endif`,
  );
  /* earth does not glitter like glass when the sun stands low, not even wet earth */
  add(
    'lights_physical_fragment',
    `#if defined( SOIL ) && ! defined( PUDDLE ) && ! defined( MIRE )
      material.specularColor *= .5;
      material.specularF90 = .3;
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
        #ifdef PUDDLE
          above *= mix( 1., mix( .5, 2.3, smoothstep( .1, .6, upward ) ), pool_ );
        #elif defined( SOIL )
          above *= .55;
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
/* ground with paths worn into it: filled in by render/trail.js */
export const trails = new Map();
export function still(m) {
  if (!m.isMeshStandardMaterial || m.transparent || m.userData.alone || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'))
    return m;
  if (!fixed.has(m)) {
    const c = m.clone();
    c.vertexColors = m.vertexColors;
    c.defines.STILL = '';
    if (m.userData.wet) c.defines.WET = m.userData.wet.toFixed(2);
    if (m.userData.soil) c.defines.SOIL = m.userData.soil.toFixed(2);
    for (const k of ['bank', 'fray', 'puddle', 'mire', 'flat']) if (m.userData[k]) c.defines[k.toUpperCase()] = '';
    const t = trails.get(m);
    if (t) {
      c.defines.TRAIL = '';
      c.onBeforeCompile = s =>
        Object.assign(s.uniforms, {
          trailMap: { value: t.map },
          trailAt: { value: t.at },
          mudMap: { value: t.mud },
          mudNormal: { value: t.mudN },
        });
    }
    fixed.set(m, c);
  }
  return fixed.get(m);
}
