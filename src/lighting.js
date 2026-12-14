import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

// Pre-filter the studio reflections once. The city and the token viewer share them.
export function lighting(renderer, scene, camera, showcase, city) {
  let environment,
    composer,
    bloom,
    enabled = false
  const night = { value: 0 }
  const windows = city.geometry.attributes.color
  const mask = new Float32Array(windows.count)
  const light = new T.Color(0xffde86)
  for (let i = 0; i < mask.length; i++) {
    if (Math.abs(windows.getY(i) - light.g) < 0.001 && Math.abs(windows.getZ(i) - light.b) < 0.001)
      mask[i] = 1
  }
  city.geometry.setAttribute('litWindow', new T.BufferAttribute(mask, 1))
  city.material.onBeforeCompile = (shader) => {
    shader.uniforms.night = night
    shader.vertexShader =
      'attribute float litWindow; varying float windowLight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwindowLight=litWindow;',
      )
    shader.fragmentShader =
      'uniform float night; varying float windowLight;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += windowLight * night * vec3(1.35,.84,.19);',
      )
  }
  function refresh(quality, sky) {
    night.value = sky === 2 ? 1 : 0
    if (quality > 1 && !environment) {
      const studio = new RoomEnvironment(),
        pmrem = new T.PMREMGenerator(renderer)
      environment = pmrem.fromScene(studio, 0.04, 0.1, 100, { size: 64 })
      studio.dispose()
      pmrem.dispose()
    }
    scene.environment = showcase.environment = quality > 1 ? environment.texture : null
    showcase.environmentIntensity = 0.39
    scene.environmentIntensity = sky === 2 ? 0.14 : 0.22
    enabled = quality === 4 || (quality === 3 && sky === 2)
    if (!enabled) {
      release()
      return
    }
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    if (!composer) {
      const target = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: 2 })
      composer = new EffectComposer(renderer, target)
      composer.addPass(new RenderPass(scene, camera))
      bloom = new UnrealBloomPass(size, 0.19, 0.18, 1.01)
      composer.addPass(bloom)
      composer.addPass(new OutputPass())
    }
    composer.setPixelRatio(1)
    composer.setSize(size.x, size.y)
  }
  function release() {
    if (!composer) return
    composer.passes.forEach((pass) => pass.dispose())
    composer.dispose()
    composer = null
  }
  return {
    refresh,
    draw() {
      if (enabled) composer.render()
      else renderer.render(scene, camera)
    },
    dispose() {
      release()
      environment?.dispose()
    },
  }
}
