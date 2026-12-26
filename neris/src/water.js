import * as T from 'three'
import { random } from './ocean.js'
import { cockpit } from './cockpit.js'
import * as optics from './render/optics.js'

const key = new T.Vector3(0.34, 0.83, -0.32).normalize()
const occlusionLayer = 2,
  driftLayer = 3
const shadowFocus = new T.Vector3()

export function createRenderer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', alpha: false })
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  function buffer(options = {}) {
    return new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false, ...options })
  }
  const sceneTarget = buffer({ depthBuffer: true, depthTexture: new T.DepthTexture(1, 1) })
  const volume = buffer({ minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  const reflect = buffer()
  const spread = buffer()
  const caustics = buffer({
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    type: T.UnsignedByteType,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  caustics.setSize(512, 512)

  // Only static solids occlude distant sun shafts. Reuse the shadow atlas for
  // consecutive frames and recenter it well before the sub leaves the covered area.
  const lightCamera = new T.OrthographicCamera(-180, 180, 180, -180, 0.1, 620)
  lightCamera.layers.set(occlusionLayer)
  const atlas = buffer({
    type: T.UnsignedByteType,
    depthBuffer: true,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const mask = new T.MeshDepthMaterial({ side: T.DoubleSide })
  let shadowScene
  function bake(scene, camera) {
    if (scene === shadowScene && camera.position.distanceToSquared(shadowFocus) < 18 ** 2) return
    shadowScene = scene
    shadowFocus.copy(camera.position)
    lightCamera.position.copy(shadowFocus).addScaledVector(key, 310)
    lightCamera.lookAt(shadowFocus)
    lightCamera.updateMatrixWorld()
    U.sunMatrix.value.multiplyMatrices(lightCamera.projectionMatrix, lightCamera.matrixWorldInverse)
    const override = scene.overrideMaterial
    scene.overrideMaterial = mask
    renderer.setRenderTarget(atlas)
    renderer.render(scene, lightCamera)
    scene.overrideMaterial = override
  }

  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniform = (value) => ({ value })
  const U = {
    sceneColor: uniform(sceneTarget.texture),
    depthMap: uniform(sceneTarget.depthTexture),
    occluders: uniform(atlas.depthTexture),
    waterMap: uniform(caustics.texture),
    volume: uniform(volume.texture),
    bloomMap: uniform(reflect.texture),
    brightMap: uniform(null),
    pixel: uniform(new T.Vector2()),
    scale: uniform(new T.Vector2()),
    stride: uniform(new T.Vector2()),
    volSize: uniform(new T.Vector2()),
    basis: uniform(new T.Matrix4()),
    sunMatrix: uniform(new T.Matrix4()),
    clipRange: uniform(new T.Vector2()),
    lightDirection: uniform(key),
    source: uniform(new T.Vector3()),
    aim: uniform(new T.Vector3()),
    lamp: uniform(0),
    sky: uniform(new T.Color()),
    sea: uniform(new T.Color()),
    port: uniform(new T.Vector3()),
    starboard: uniform(new T.Vector3()),
    thrust: uniform(-1),
    wake: uniform(new T.Vector3()),
    gateCenter: uniform(new T.Vector3()),
    gateAxis: uniform(new T.Vector3()),
    gateRadius: uniform(0),
    gateTint: uniform(new T.Color()),
    sunlight: uniform(1),
    t: uniform(0),
    pulse: uniform(0),
    exposure: uniform(1),
    density: uniform(0.014),
    ice: uniform(0),
    clarity: uniform(1),
  }
  const pass = (fragmentShader) =>
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: optics.fullscreen,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
    })
  const lenses = pass(optics.lensMap),
    shafts = pass(optics.scatter),
    bright = pass(optics.bright)
  const blur = pass(optics.diffuse),
    final = pass(optics.composite)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), lenses)
  quad.frustumCulled = false
  post.add(quad)
  let lastQuality
  function resize(camera, quality) {
    const w = innerWidth,
      h = innerHeight,
      low = quality === 'low',
      high = quality === 'high'
    const ratio = Math.min(devicePixelRatio, Math.sqrt((high ? 3.6e6 : low ? 0.69e6 : 1.86e6) / (w * h)))
    const width = Math.max(2, Math.floor(w * ratio)),
      height = Math.max(2, Math.floor(h * ratio))
    renderer.setSize(width, height, false)
    if (quality !== lastQuality) {
      sceneTarget.dispose()
      sceneTarget.samples = low ? 0 : Math.min(renderer.capabilities.maxSamples, high ? 4 : 2)
      const n = low ? 768 : high ? 2048 : 1536
      atlas.setSize(n, n)
      shadowScene = null
      shafts.defines = { AO_COUNT: low ? 5 : high ? 16 : 10, RAY_COUNT: low ? 9 : high ? 24 : 16 }
      if (!hdr) {
        shafts.defines.LDR = 1
        final.defines.LDR = 1
      }
      shafts.needsUpdate = true
      lastQuality = quality
    }
    sceneTarget.setSize(width, height)
    const shrink = low ? 3 : 2
    volume.setSize(Math.ceil(width / shrink), Math.ceil(height / shrink))
    reflect.setSize(Math.ceil(width / 4), Math.ceil(height / 4))
    spread.setSize(reflect.width, reflect.height)
    U.pixel.value.set(1 / width, 1 / height)
    U.volSize.value.set(volume.width, volume.height)
    camera.aspect = w / h
    camera.fov = camera.aspect < 0.8 ? 86 : 66
    camera.updateProjectionMatrix()
  }
  function renderPass(material, destination) {
    renderer.setRenderTarget(destination)
    quad.material = material
    renderer.render(post, ortho)
  }
  let renderCockpit
  function draw(scene, camera, time, pulse, exposure, dive) {
    const { sky, sunlight = 1, stage = 0, lamp } = scene.userData
    bake(scene, camera)
    renderer.setRenderTarget(sceneTarget)
    renderer.render(scene, camera)
    const k = Math.tan((camera.fov * Math.PI) / 360)
    U.scale.value.set(k * camera.aspect, k)
    U.clipRange.value.set(camera.near, camera.far)
    U.basis.value.copy(camera.matrixWorld)
    U.t.value = time
    U.sky.value.set(sky)
    U.sunlight.value = sunlight
    U.sea.value.copy(scene.background)
    U.ice.value = stage === 6 ? 1 : 0
    U.density.value = [0.014, 0.016, 0.014, 0.015, 0.018, 0.016, 0.012, 0.017, 0.016, 0.013][stage]
    U.clarity.value = [1, 0.7, 0.41, 1, 0.04, 0.77, 1, 0.035, 0.15, 1][stage]
    U.exposure.value = exposure
    U.pulse.value = pulse
    const gate = scene.userData.gate
    U.gateRadius.value = gate?.r || 0
    if (gate) {
      U.gateCenter.value.copy(gate)
      U.gateAxis.value.set(Math.sin(gate.yaw), 0, Math.cos(gate.yaw))
      U.gateTint.value.set(scene.userData.exit ? 0xffa139 : 0x05e7fc)
    }
    U.thrust.value = -1
    if (dive?.sub.object.visible) {
      const vehicle = dive.sub.object
      U.thrust.value = Math.min(1, dive.vel.length() / 27)
      U.wake.value.set(0, 0, 1).applyQuaternion(vehicle.quaternion)
      U.port.value.set(-1.006, -0.113, 2.17).applyQuaternion(vehicle.quaternion).add(vehicle.position)
      U.starboard.value.set(1.006, -0.113, 2.17).applyQuaternion(vehicle.quaternion).add(vehicle.position)
    }
    U.lamp.value = lamp?.visible ? (scene.userData.external ? 1 : 0.132) : 0
    if (lamp) {
      U.source.value.copy(lamp.position)
      U.aim.value.subVectors(lamp.target.position, lamp.position).normalize()
    }
    renderPass(lenses, caustics)
    renderPass(shafts, volume)
    renderPass(bright, reflect)
    U.brightMap.value = reflect.texture
    U.stride.value.set(1.27 / reflect.width, 0)
    renderPass(blur, spread)
    U.brightMap.value = spread.texture
    U.stride.value.set(0, 1.27 / reflect.height)
    renderPass(blur, reflect)
    renderPass(final, null)

    // Draw near-camera motes in their own pass. Each one is tested against
    // the original scene depth, so it doesn't inherit the depth of a cliff behind it.
    const dust = scene.userData.dust
    if (dust) {
      dust.material.uniforms.screenDepth.value = sceneTarget.depthTexture
      dust.material.uniforms.viewport.value.set(sceneTarget.width, sceneTarget.height)
      dust.material.uniforms.bearing.value.copy(U.aim.value)
      dust.material.uniforms.lampOn.value = lamp.visible ? 1 : 0
      const old = camera.layers.mask,
        bg = scene.background
      scene.background = null
      renderer.autoClear = false
      camera.layers.set(driftLayer)
      renderer.render(scene, camera)
      camera.layers.mask = old
      renderer.autoClear = true
      scene.background = bg
    }
    if (dive?.view === 1) {
      renderCockpit ||= cockpit()
      renderCockpit(renderer, dive, time)
    }
  }
  return { draw, resize }
}

export function plankton() {
  const rand = random(637),
    vertices = []
  for (let i = 0; i < 9100; i++) vertices.push(rand() * 92, rand() * 92, rand() * 92)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const mat = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      screenDepth: { value: null },
      viewport: { value: new T.Vector2() },
      bearing: { value: new T.Vector3() },
      lampOn: { value: 0 },
    },
    vertexShader: `
      uniform float time,lampOn;
      uniform vec2 viewport;
      uniform vec3 bearing;
      varying float alpha,seed;
      void main(){
        seed=fract(74.412*position.x);
        vec3 current=vec3(sin(time*.23+position.y)*.63+time*.073,
          time*(seed>.985?.88:-.09+.085*seed),cos(time*.13+position.z)*.65);
        vec3 p=mod(position+current-cameraPosition+46.,92.)-46.;
        vec4 mv=viewMatrix*vec4(p+cameraPosition,1.);
        gl_Position=projectionMatrix*mv;
        float d=length(p);
        float beam=smoothstep(.912,.985,dot(normalize(p),bearing))*lampOn;
        float size=(.023+.115*pow(seed,8.))*viewport.y;
        gl_PointSize=clamp(size/max(.1,-mv.z),1.,14.);
        alpha=(1.-smoothstep(6.,45.,d))*smoothstep(.3,4.,d)*(.32+.55*beam)*
            (.42+.58*seed)*(.8+.2*sin(position.z+time*1.35));
      }`,
    fragmentShader: `
      varying float alpha,seed;
      uniform sampler2D screenDepth;
      uniform vec2 viewport;
      void main(){
        if(gl_FragCoord.z>texture2D(screenDepth,gl_FragCoord.xy/viewport).r)discard;
        float r=length(gl_PointCoord-.5);
        float a=1.-smoothstep(.015,.49,r);
        if(seed>.985)a=.58*exp(-abs(r-.36)*19.)+.36*a;
        gl_FragColor=vec4(mix(vec3(.53,.84,.96),vec3(1.,.93,.75),seed),a*alpha);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
  })
  const object = new T.Points(geometry, mat)
  object.layers.set(driftLayer)
  object.frustumCulled = false
  return { object, update: (t) => (mat.uniforms.time.value = t) }
}
