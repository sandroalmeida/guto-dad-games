import * as T from 'three'
import { random } from './ocean.js'

const vert = `
varying vec2 vUv;
void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}
`
// World-space shafts of light, water surface, silt and the range front of the sonar.
// Keep this separate from material shading so that it affects the entire ecosystem.
const water = `
uniform sampler2D sceneColor, depth, glow;
uniform mat4 basis;
uniform vec3 sun, sea;
uniform vec2 scale, pixel;
uniform float clockTime, altitude, pulse, exposure, fog, sunlight;
varying vec2 vUv;
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  float t=clockTime*.23;
  vec2 uv=vUv, p=uv*2.-1.;
  vec3 dir=(basis*vec4(p*scale,-1.,0.)).xyz;
  float d=texture2D(depth,uv).r;
  float z=.12*800./(800.-d*799.88);
  float dist=z*length(dir);
  dir=normalize(dir);
  vec3 light=normalize(vec3(.27,.9,-.32));
  float alignment=max(0.,dot(light,dir));
  float f=1.-exp(-fog*fog*z*z);
  vec3 c=texture2D(sceneColor,uv).rgb;
  float h=smoothstep(-.45,.9,dir.y);
  float clearWater=(.72+altitude*.32)*sunlight;
  c*=1.-f*.64;
  c+=sea*f*(.15+h*.4);
  vec2 shaft=dir.xz-light.xz*dir.y/light.y;
  float angle=atan(shaft.y,shaft.x)*10.;
  float stripe=noise(vec2(angle,t*.33))*.54+noise(vec2(angle*3.6,t*.8))*.29+noise(vec2(angle*12.,t))*.17;
  float rays=pow(stripe,3.)*(.085+h*.54+.53*alignment)*smoothstep(0.,95.,dist);
  float halo=pow(alignment,4.);
  float surface=smoothstep(.04,1.,dir.y)*f;
  vec2 sky=dir.xz/max(.025,dir.y)*vec2(16.,22.);
  float ripple=noise(sky*.47+t)*.55+noise(sky+vec2(t,-t))*.26+noise(sky*3.-t)*.19;
  float foam=pow(1.-abs(ripple-.53),24.);
  c+=sun*clearWater*(f*(h*h*.56+.72*halo)+rays+surface*foam*(.26+2.*halo));
  c+=vec3(1.,.99,.86)*pow(alignment,65.)*f*sunlight*(.44+ripple);
  vec2 b=5.*pixel;
  vec3 glow1=texture2D(glow,uv).rgb;
  vec3 glow2=(texture2D(glow,uv+b).rgb+texture2D(glow,uv-b).rgb+
      texture2D(glow,uv+vec2(b.x,-b.y)).rgb+texture2D(glow,uv+vec2(-b.x,b.y)).rgb)*.25;
  c+=.34*glow1+.24*glow2;
  if(pulse>0.) {
    float front=abs(dist-pulse);
    c+=vec3(.054,.78,.89)*(.65*exp(-front*.98)+.095*exp(-front*.085))*(1.-smoothstep(130.,240.,dist));
  }
  c*=exposure*(1.-.26*dot(p,p));
  c=mix(c,1.-exp(-c*1.6),smoothstep(.48,1.8,c));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(hash(gl_FragCoord.xy+fract(t)*32.)-.5)*.013;
}`
const bright = `
uniform sampler2D sceneColor;
uniform vec2 pixel;
varying vec2 vUv;
void main(){
  vec3 c=vec3(0.);
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
    vec3 s=texture2D(sceneColor,vUv+vec2(float(x),float(y))*pixel*1.6).rgb;
    c+=s*smoothstep(.55,.96,max(s.r,max(s.g,s.b)));
  }
  gl_FragColor=vec4(c/9.,1.);
}`

export function createRenderer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', alpha: false })
  const sceneTarget = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const bloomTarget = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    sceneColor: { value: sceneTarget.texture },
    depth: { value: sceneTarget.depthTexture },
    glow: { value: bloomTarget.texture },
    pixel: { value: new T.Vector2() },
    scale: { value: new T.Vector2() },
    basis: { value: new T.Matrix4() },
    sun: { value: new T.Color() },
    sunlight: { value: 1 },
    sea: { value: new T.Color() },
    clockTime: { value: 0 },
    altitude: { value: 0 },
    pulse: { value: 0 },
    exposure: { value: 1 },
    fog: { value: 0 },
  }
  const pass = (fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vert,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
    })
  const first = pass(bright),
    second = pass(water)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), first)
  quad.frustumCulled = false
  post.add(quad)
  function resize(camera, quality) {
    const w = innerWidth,
      h = innerHeight
    const ratio = Math.min(
      devicePixelRatio,
      Math.sqrt((quality === 'high' ? 3.6e6 : quality === 'low' ? 0.65e6 : 1.8e6) / (w * h)),
    )
    const width = Math.floor(w * ratio),
      height = Math.floor(h * ratio)
    renderer.setSize(width, height, false)
    sceneTarget.setSize(width, height)
    bloomTarget.setSize(Math.ceil(width / 5), Math.ceil(height / 5))
    uniforms.pixel.value.set(1 / width, 1 / height)
    camera.aspect = w / h
    camera.fov = camera.aspect < 0.8 ? 86 : 66
    camera.updateProjectionMatrix()
  }
  function draw(scene, camera, time, pulse, exposure) {
    renderer.setRenderTarget(sceneTarget)
    renderer.render(scene, camera)
    const k = Math.tan((camera.fov * Math.PI) / 360)
    uniforms.scale.value.set(k * camera.aspect, k)
    uniforms.basis.value.copy(camera.matrixWorld)
    uniforms.altitude.value = camera.position.y / 166
    uniforms.clockTime.value = time
    uniforms.sun.value.set(scene.userData.sky)
    uniforms.sunlight.value = scene.userData.sunlight ?? 1
    uniforms.sea.value.copy(scene.background)
    uniforms.fog.value = scene.fog.density
    uniforms.exposure.value = exposure
    uniforms.pulse.value = pulse
    renderer.setRenderTarget(bloomTarget)
    quad.material = first
    renderer.render(post, ortho)
    renderer.setRenderTarget(null)
    quad.material = second
    renderer.render(post, ortho)
  }
  return { draw, resize }
}

export function plankton() {
  const rand = random(637),
    vertices = []
  for (let i = 0; i < 2700; i++) vertices.push(rand() * 100, rand() * 100, rand() * 100)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time; varying float alpha;
      void main(){
        vec3 p=mod(position+vec3(sin(time*.16+position.y),time*.28,.0)-cameraPosition+50.,100.)-50.;
        vec4 mv=viewMatrix*vec4(p+cameraPosition,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((28.+mod(position.x,4.)*11.)/-mv.z,1.,7.);
        alpha=(1.-smoothstep(10.,50.,length(p)))*smoothstep(.0,5.,length(p))*.55;
      }`,
    fragmentShader: `varying float alpha;
      void main(){gl_FragColor=vec4(.47,.86,.96,(1.-smoothstep(.06,.5,length(gl_PointCoord-.5)))*alpha);}`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const object = new T.Points(geometry, mat)
  object.frustumCulled = false
  return { object, update: (t) => (mat.uniforms.time.value = t) }
}
