import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { surfaceMap } from './materials.js'

export const tau = Math.PI * 2
export const box = (x, y, z, r = 0.025) => new RoundedBoxGeometry(x, y, z, 1, r)
export const hoop = (r, w, n = 36) => new T.TorusGeometry(r, w, 8, n)
export const pipe = (end, start, length, n = 32, open = false) =>
  new T.CylinderGeometry(end, start, length, n, 1, open).rotateX(Math.PI / 2)
export const bulb = (x, y, z) => new T.SphereGeometry(1, 32, 18).scale(x, y, z)
export const tube = (r, points) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), points.length * 4, r, 7)
export const light = (color, strength = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(strength) })

// Bake static fittings into one draw per material, leaving only actuators separate.
export function parts(group) {
  const chunks = new Map()
  function add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    if (!chunks.has(mat)) chunks.set(mat, [])
    chunks.get(mat).push(geo.index ? geo.toNonIndexed() : geo)
  }
  return {
    add,
    finish() {
      for (const [mat, geos] of chunks) group.add(new T.Mesh(mergeGeometries(geos), mat))
      chunks.clear()
    },
  }
}

// Local coordinates keep worn paint, chips and mineral deposits fixed to a
// moving hull. Reflections stay aligned with the surface above the vehicle.
export function finish(color, sheen = 0.24, wear = 0.32, scale = 0.68) {
  const mat = new T.MeshPhongMaterial({
    color,
    shininess: 32 + sheen * 90,
    specular: new T.Color().setScalar(0.09 + sheen * 0.53),
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      paint: { value: surfaceMap('rusty_metal_02') },
      etch: { value: surfaceMap('rusty_metal_02', true) },
      sheenLevel: { value: sheen },
      corrosion: { value: wear },
      texScale: { value: scale },
    })
    const vary = 'varying vec3 localPosition,localNormal;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPosition=position;localNormal=normal;',
      )
    s.fragmentShader =
      vary +
      `
      uniform sampler2D paint,etch;
      uniform float sheenLevel,corrosion,texScale;
      ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 p=localPosition*texScale;
        vec3 weights=localNormal*localNormal;
        weights*=weights;weights/=max(.01,dot(weights,vec3(1.)));
        vec3 patina=texture2D(paint,p.xy).rgb*weights.z+
          texture2D(paint,p.zy).rgb*weights.x+texture2D(paint,p.xz).rgb*weights.y;
        float dirt=1.-smoothstep(.043,.36,patina.g);
        diffuseColor.rgb*=mix(vec3(1.),patina+.35,corrosion*.81);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.021,.008),dirt*corrosion);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec2 g=texture2D(etch,p.xy+p.z*vec2(.63,-.84)).xy-.5;
        normal=normalize(normal+vec3(g,0.)*corrosion*1.6);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 eye=normalize(vViewPosition);
        vec3 R=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float edge=pow(1.-abs(dot(eye,normal)),3.);
        float sky=pow(max(0.,.5+.5*R.y),3.);
        float top=pow(max(0.,dot(R,normalize(vec3(.34,.83,-.32)))),12.);
        float glint=pow(max(0.,dot(R,normalize(vec3(-.53,.65,.5)))),25.);
        vec3 reflection=vec3(.15,.65,.91)*sky*.38+vec3(.6,.97,1.)*(top*.8+glint*.49);
        outgoingLight+=reflection*(.08+sheenLevel+edge*.74)*(1.-corrosion*dirt);
        outgoingLight+=vec3(.089,.31,.39)*edge*(.25+sky);
        #include <opaque_fragment>`,
        )
  }
  return mat
}
