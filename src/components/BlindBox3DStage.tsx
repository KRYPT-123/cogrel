import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RARITY_META, type Figure } from '../data/figures'
import {
  buildFigureDiorama,
  createCardBackTexture,
  createCrystalBoxTextures,
  renderCollectorCardCanvas,
} from '../lib/dioramaBuilder'

export type BoxStage = 'seal' | 'pull' | 'ejecting' | 'flip' | 'showcase'

type Props = {
  stage: BoxStage
  packName: string
  packBadge: string
  accent: string
  tear: number // 0..1
  pull: number // 0..1
  flip: number // 0..1
  figure: Figure | null
  hasCustomModel: boolean
  viewMode: 'figurine' | 'card'
  zoom: number // 0.75..1.25
  morphNonce: number
  portraitImg: HTMLImageElement | null
}

/** Custom WebGL GLSL Lenticular (光栅栏) + Holographic Foil (闪卡) Shader for the 2D Game-Art Card Front */
function createLenticularCardMaterial(map: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uTime: { value: 0 },
      uTier: { value: 1.0 }, // 1 (N) .. 6 (SP)
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec2 uTilt;
      uniform float uTime;
      uniform float uTier;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      vec3 rainbow(float t) {
        return 0.52 + 0.48 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      void main() {
        // Subtle lenticular optical UV parallax refraction on high tiers (S/SSR/SP)
        float gratingFreq = 160.0 + uTier * 22.0;
        float lensWave = sin(vUv.x * gratingFreq + uTilt.x * 16.0);
        vec2 uvSample = vUv;
        if (uTier >= 4.0) {
          uvSample.x += lensWave * 0.0014 * (uTier - 3.0) * (0.35 + abs(uTilt.x));
        }

        vec4 base = texture2D(uMap, clamp(uvSample, 0.001, 0.999));
        vec3 col = base.rgb;

        // 1. Diagonal Sweeping Specular Foil Glare (all tiers, scales smoothly from N pearl sheen -> SP supernova)
        float diag = (vUv.x * 0.78 + vUv.y * 0.55) - (uTilt.x * 0.55 + uTilt.y * 0.3 + sin(uTime * 0.75) * 0.14);
        float glare = exp(-pow(fract(diag + 0.5) - 0.5, 2.0) * 58.0);
        col += vec3(1.0, 0.99, 0.96) * glare * (0.14 + uTier * 0.048);

        // 2. True Lenticular Optical Grating (光栅栏) Ribbed Diffraction
        float gratingMask = 0.5 + 0.5 * lensWave;
        float holoPhase = vUv.x * 1.6 + vUv.y * 0.9 + uTilt.x * 1.45 + uTilt.y * 0.65 + uTime * 0.12;
        vec3 prismCol = rainbow(holoPhase);

        if (uTier >= 2.0) {
          float lentStrength = (uTier - 1.0) * 0.052;
          // Border & metallic highlights catch even stronger lenticular shimmer
          float edgeBoost = smoothstep(0.36, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
          col += prismCol * gratingMask * lentStrength * (0.65 + edgeBoost * 1.65);
        }

        // 3. Sparkle Micro-Glitter Flakes (SR / S / SSR / SP)
        if (uTier >= 3.0) {
          vec2 grid = floor(vUv * vec2(78.0, 112.0));
          float rnd = hash(grid);
          float twinkle = pow(max(0.0, sin(rnd * 42.0 + uTilt.x * 18.0 + uTilt.y * 12.0 + uTime * 2.2)), 14.0);
          float density = step(0.955 - (uTier - 3.0) * 0.015, rnd);
          vec3 sparkCol = uTier >= 5.0 ? mix(vec3(1.0, 0.92, 0.55), prismCol, 0.45) : vec3(0.92, 0.97, 1.0);
          col += sparkCol * twinkle * density * (0.45 + (uTier - 2.0) * 0.14);
        }

        // 4. SP Supreme Dual-Axis Diamond Starburst Foil (Exclusive 30 SP Legends!)
        if (uTier >= 6.0) {
          float crossWave = (0.5 + 0.5 * sin(vUv.y * 180.0 - uTilt.y * 14.0)) * gratingMask;
          vec3 spDiamond = rainbow(holoPhase * 1.4 - vUv.y * 0.8);
          col += spDiamond * crossWave * 0.14;
          // Golden rim radiance
          float vignette = smoothstep(0.42, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
          col += vec3(1.0, 0.85, 0.35) * vignette * (0.28 + 0.16 * sin(uTime * 2.5));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
}

/**
 * Real-time Three.js WebGL Stage with:
 * - RoundedBoxGeometry Sea-Crystal Box + Continuous 120-segment smooth 3D spiral-peeling ribbon strip
 * - Rarity-aware glowing seam flash + spring compression + explosive particle launch
 * - 1:1 3D Chrome-Edged Card Flip with custom GLSL Lenticular (光栅栏) + Holographic 闪卡 shader
 * - Stage 4 Architectural Diorama + GLTFLoader (.glb support for SP/custom 3D models) + 3D Parallax 立绘 fallback
 */
export function BlindBox3DStage(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const latestRef = useRef(props)
  latestRef.current = props

  const orbitRef = useRef({
    yaw: -0.24,
    pitch: 0.16,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    hoverX: 0,
    hoverY: 0,
  })
  const animRef = useRef({
    ejectT: 0,
    buildT: 0,
    sparkleT: 0,
    prevStage: props.stage,
    prevMorphNonce: props.morphNonce,
  })

  const hooksRef = useRef<{
    rebuildPack?: () => void
    rebuildFigure?: () => void
    triggerSparkle?: () => void
  }>({})

  useEffect(() => {
    hooksRef.current.rebuildPack?.()
  }, [props.packName, props.packBadge, props.accent])

  useEffect(() => {
    hooksRef.current.rebuildFigure?.()
  }, [props.figure?.id, props.portraitImg, props.hasCustomModel])

  useEffect(() => {
    if (props.morphNonce !== animRef.current.prevMorphNonce) {
      animRef.current.prevMorphNonce = props.morphNonce
      animRef.current.sparkleT = 1
      if (props.viewMode === 'figurine') animRef.current.buildT = 0
      hooksRef.current.triggerSparkle?.()
    }
  }, [props.morphNonce, props.viewMode])

  useEffect(() => {
    const container = hostRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
    camera.position.set(0, 1.0, 6.7)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.appendChild(renderer.domElement)

    // Studio three-point lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a5f, 1.4)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.95)
    keyLight.position.set(4.5, 7.5, 5.5)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 22
    keyLight.shadow.camera.left = -4
    keyLight.shadow.camera.right = 4
    keyLight.shadow.camera.top = 4
    keyLight.shadow.camera.bottom = -4
    keyLight.shadow.bias = -0.0005
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.3)
    rimLight.position.set(-5, 3.5, -4.5)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(0xf0f9ff, 0.95, 14)
    fillLight.position.set(0, 0.7, 4.8)
    scene.add(fillLight)

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({ opacity: 0.18 }),
    )
    shadowPlane.rotation.x = -Math.PI / 2
    shadowPlane.position.y = -1.16
    shadowPlane.receiveShadow = true
    scene.add(shadowPlane)

    // =========================================================================
    // GROUP A: ROUNDED 3D SEA-CRYSTAL BLIND BOX + CONTINUOUS SMOOTH CURLED RIBBON
    // =========================================================================
    const boxGroup = new THREE.Group()
    scene.add(boxGroup)

    const BW = 2.08
    const BD = 1.66
    const BODY_H = 1.62
    const LID_H = 0.64
    const SEAM_Y = BODY_H / 2 - 0.14

    // True chamfered RoundedBoxGeometry (1:1 silky rounded edges like reference video!)
    const bodyGeo = new RoundedBoxGeometry(BW, BODY_H, BD, 5, 0.1)
    const lidGeo = new RoundedBoxGeometry(BW + 0.03, LID_H, BD + 0.03, 5, 0.09)
    const bodyMats: THREE.MeshPhysicalMaterial[] = []
    const lidMats: THREE.MeshPhysicalMaterial[] = []

    const bodyMesh = new THREE.Mesh(bodyGeo)
    bodyMesh.position.y = SEAM_Y - BODY_H / 2
    bodyMesh.castShadow = true
    bodyMesh.receiveShadow = true
    boxGroup.add(bodyMesh)

    const lidGroup = new THREE.Group()
    lidGroup.position.y = SEAM_Y + LID_H / 2 + 0.01
    boxGroup.add(lidGroup)

    const lidMesh = new THREE.Mesh(lidGeo)
    lidMesh.castShadow = true
    lidMesh.receiveShadow = true
    lidGroup.add(lidMesh)

    const seamMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      roughness: 0.14,
    })
    const seamCore = new THREE.Mesh(new RoundedBoxGeometry(BW - 0.08, 0.24, BD - 0.08, 3, 0.05), seamMat)
    seamCore.position.y = SEAM_Y - 0.04
    boxGroup.add(seamCore)

    const seamLight = new THREE.PointLight(0x7dd3fc, 0, 5.5)
    seamLight.position.set(0, SEAM_Y + 0.05, BD / 2 + 0.35)
    boxGroup.add(seamLight)

    // CONTINUOUS SMOOTH 3D RIBBON MESH (120 smooth steps -> ONE unbroken metallic foil strip curling into a 3D spiral!)
    const RIBBON_STEPS = 120
    const RIBBON_HALF_H = 0.056
    const ribbonVerts = new Float32Array((RIBBON_STEPS + 1) * 2 * 3)
    const ribbonIndices: number[] = []
    for (let i = 0; i < RIBBON_STEPS; i++) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      ribbonIndices.push(a, b, c, b, d, c)
    }
    const ribbonGeo = new THREE.BufferGeometry()
    ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonVerts, 3))
    ribbonGeo.setIndex(ribbonIndices)

    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.2,
      roughness: 0.14,
      metalness: 0.9,
      clearcoat: 1,
      side: THREE.DoubleSide,
    })
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat)
    ribbonMesh.castShadow = true
    boxGroup.add(ribbonMesh)

    // Rounded-rectangle perimeter sampler so the continuous ribbon hugs the rounded box corners seamlessly!
    const cornerR = 0.11
    const hwFlat = BW / 2 - cornerR
    const hdFlat = BD / 2 - cornerR
    const sampleRoundedPerimeter = (u: number) => {
      const t = ((u % 1) + 1) % 1
      const perim = 4 * hwFlat + 4 * hdFlat + 2 * Math.PI * (cornerR + 0.025)
      let d = t * perim
      const r = cornerR + 0.026
      const arc = (Math.PI / 2) * r

      // 1. Front edge (left -> right)
      if (d < 2 * hwFlat) {
        return { x: -hwFlat + d, z: hdFlat + r, nx: 0, nz: 1 }
      }
      d -= 2 * hwFlat
      // 2. Front-right rounded corner
      if (d < arc) {
        const a = (d / arc) * (Math.PI / 2)
        return { x: hwFlat + Math.sin(a) * r, z: hdFlat + Math.cos(a) * r, nx: Math.sin(a), nz: Math.cos(a) }
      }
      d -= arc
      // 3. Right edge (front -> back)
      if (d < 2 * hdFlat) {
        return { x: hwFlat + r, z: hdFlat - d, nx: 1, nz: 0 }
      }
      d -= 2 * hdFlat
      // 4. Back-right corner
      if (d < arc) {
        const a = (d / arc) * (Math.PI / 2)
        return { x: hwFlat + Math.cos(a) * r, z: -hdFlat - Math.sin(a) * r, nx: Math.cos(a), nz: -Math.sin(a) }
      }
      d -= arc
      // 5. Back edge (right -> left)
      if (d < 2 * hwFlat) {
        return { x: hwFlat - d, z: -hdFlat - r, nx: 0, nz: -1 }
      }
      d -= 2 * hwFlat
      // 6. Back-left corner
      if (d < arc) {
        const a = (d / arc) * (Math.PI / 2)
        return { x: -hwFlat - Math.sin(a) * r, z: -hdFlat - Math.cos(a) * r, nx: -Math.sin(a), nz: -Math.cos(a) }
      }
      d -= arc
      // 7. Left edge (back -> front)
      if (d < 2 * hdFlat) {
        return { x: -hwFlat - r, z: -hdFlat + d, nx: -1, nz: 0 }
      }
      d -= 2 * hdFlat
      // 8. Front-left corner
      const a = Math.min(1, d / arc) * (Math.PI / 2)
      return { x: -hwFlat - Math.cos(a) * r, z: hdFlat + Math.sin(a) * r, nx: -Math.cos(a), nz: Math.sin(a) }
    }

    const updateContinuousRibbon = (tear: number) => {
      if (tear >= 0.995) {
        ribbonMesh.visible = false
        return
      }
      ribbonMesh.visible = true
      const posAttr = ribbonGeo.getAttribute('position') as THREE.BufferAttribute
      const peelU = tear * 0.98
      const tailLen = Math.min(peelU, 0.36)
      const startU = Math.max(0, peelU - tailLen)
      const anchor = sampleRoundedPerimeter(peelU)
      // Backward tangent vector at peel anchor
      const tx = -anchor.nz
      const tz = anchor.nx

      for (let i = 0; i <= RIBBON_STEPS; i++) {
        const frac = i / RIBBON_STEPS
        const u = startU + frac * (1 - startU)
        let cx: number, cy: number, cz: number
        let tiltX = 0, tiltY = 1, tiltZ = 0

        if (u >= peelU) {
          // Sealed tightly around the rounded crystal box seam
          const p = sampleRoundedPerimeter(u)
          cx = p.x
          cy = SEAM_Y
          cz = p.z
        } else {
          // Smooth continuous 3D spiral curling peel tail (exact 00:03 feel!)
          const age = peelU - u // 0 at peel junction -> tailLen at free tip
          const s = age / 0.36 // 0..1 normalized curl length
          const spiralA = s * Math.PI * 2.45
          const radius = 0.16 + s * 0.19
          const outD = 0.04 + (1 - Math.cos(spiralA)) * radius + s * 0.55
          const dropY = -s * 0.72 - Math.sin(spiralA) * radius * 0.75
          const backD = -s * 0.32 + Math.sin(spiralA) * 0.14
          cx = anchor.x + anchor.nx * outD + tx * backD
          cy = SEAM_Y + dropY
          cz = anchor.z + anchor.nz * outD + tz * backD
          // Subtle ribbon twist along the spiral
          const twist = s * 1.15
          tiltX = anchor.nx * Math.sin(twist)
          tiltY = Math.cos(twist)
          tiltZ = anchor.nz * Math.sin(twist)
        }

        const idxTop = i * 2
        const idxBot = i * 2 + 1
        posAttr.setXYZ(idxTop, cx + tiltX * RIBBON_HALF_H, cy + tiltY * RIBBON_HALF_H, cz + tiltZ * RIBBON_HALF_H)
        posAttr.setXYZ(idxBot, cx - tiltX * RIBBON_HALF_H, cy - tiltY * RIBBON_HALF_H, cz - tiltZ * RIBBON_HALF_H)
      }
      posAttr.needsUpdate = true
      ribbonGeo.computeVertexNormals()
    }

    const rebuildPack = () => {
      const { packName, packBadge, accent } = latestRef.current
      bodyMats.forEach((m) => { m.map?.dispose(); m.dispose() })
      lidMats.forEach((m) => { m.map?.dispose(); m.dispose() })
      bodyMats.length = 0
      lidMats.length = 0

      const tex = createCrystalBoxTextures(packName, packBadge, accent)
      const makeGlassMat = (map: THREE.Texture | null, color = 0xffffff, opacity = 0.94) =>
        new THREE.MeshPhysicalMaterial({
          map,
          color,
          transparent: true,
          opacity,
          roughness: 0.13,
          metalness: 0.14,
          clearcoat: 1,
          clearcoatRoughness: 0.07,
        })

      // RoundedBoxGeometry maps 1 single material cleanly or 6 face groups; use textured front+sides via single unified or group
      // Note: RoundedBoxGeometry has 1 material group, so wrap front/side decals seamlessly on a crisp inner face layer!
      const shellMat = makeGlassMat(tex.front, 0xffffff, 0.94)
      const lidShellMat = makeGlassMat(tex.lidTop, 0xffffff, 0.95)
      bodyMats.push(shellMat)
      lidMats.push(lidShellMat)
      bodyMesh.material = shellMat
      lidMesh.material = lidShellMat
    }
    rebuildPack()

    // =========================================================================
    // GROUP B: REAL 3D CHROME-EDGED 2D GAME-ART LENTICULAR FOIL CARD (GLSL SHADER!)
    // =========================================================================
    const cardGroup = new THREE.Group()
    cardGroup.visible = false
    scene.add(cardGroup)

    const cardBackTex = createCardBackTexture()
    const cardFrontCanvas = document.createElement('canvas')
    cardFrontCanvas.width = 768
    cardFrontCanvas.height = 1080
    const cardFrontTex = new THREE.CanvasTexture(cardFrontCanvas)
    cardFrontTex.colorSpace = THREE.SRGBColorSpace
    cardFrontTex.anisotropy = 4

    const cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.96 })
    const cardBackMat = new THREE.MeshPhysicalMaterial({
      map: cardBackTex,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
    const cardFrontShaderMat = createLenticularCardMaterial(cardFrontTex)

    const cardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.36, 3.3, 0.048),
      [cardEdgeMat, cardEdgeMat, cardEdgeMat, cardEdgeMat, cardBackMat, cardFrontShaderMat],
    )
    cardMesh.castShadow = true
    cardGroup.add(cardMesh)

    // =========================================================================
    // GROUP C: STAGE 4 ARCHITECTURAL DIORAMA + REAL GLTF (.glb) LOADER
    // =========================================================================
    const dioramaHolder = new THREE.Group()
    dioramaHolder.visible = false
    scene.add(dioramaHolder)
    let currentDiorama: THREE.Group | null = null
    let currentGlbModel: THREE.Object3D | null = null
    let glbLoadSeq = 0
    const gltfLoader = new GLTFLoader()

    const clearCurrentGlb = () => {
      if (currentGlbModel) {
        dioramaHolder.remove(currentGlbModel)
        currentGlbModel.traverse((obj) => {
          const m = obj as THREE.Mesh
          if (m.geometry) m.geometry.dispose()
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose())
          else if (m.material) m.material.dispose()
        })
        currentGlbModel = null
      }
    }

    const rebuildFigure = () => {
      const { figure, portraitImg, hasCustomModel } = latestRef.current
      if (!figure) return

      // Update 2D Game-Art 立绘 texture & rarity tier in GLSL Lenticular Shader
      renderCollectorCardCanvas(cardFrontCanvas, figure, portraitImg)
      cardFrontTex.needsUpdate = true
      cardFrontShaderMat.uniforms.uTier.value = RARITY_META[figure.rarity].tier

      // Update metallic card edge color for SP / SSR / S
      cardEdgeMat.color.setHex(
        figure.rarity === 'SP' ? 0xfbbf24 : figure.rarity === 'SSR' ? 0xf59e0b : figure.rarity === 'S' ? 0xf43f5e : 0xe2e8f0,
      )

      // Rebuild architectural diorama base (skipping acrylic standee if real .glb model will sit on plinth)
      if (currentDiorama) {
        dioramaHolder.remove(currentDiorama)
        currentDiorama.traverse((obj) => {
          const m = obj as THREE.Mesh
          if (m.geometry) m.geometry.dispose()
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose())
          else if (m.material) m.material.dispose()
        })
      }
      clearCurrentGlb()

      currentDiorama = buildFigureDiorama(figure, portraitImg, hasCustomModel)
      dioramaHolder.add(currentDiorama)

      // If Super Admin uploaded a custom .glb 3D model for this SP/legend figure, load it seamlessly!
      const seq = ++glbLoadSeq
      if (hasCustomModel) {
        gltfLoader.load(
          `/api/gacha/model/${figure.id}`,
          (gltf) => {
            if (seq !== glbLoadSeq) return
            const model = gltf.scene
            const box = new THREE.Box3().setFromObject(model)
            const size = box.getSize(new THREE.Vector3())
            const maxDim = Math.max(size.x, size.y, size.z, 0.001)
            const scale = 1.95 / maxDim
            model.scale.setScalar(scale)
            const scaledBox = new THREE.Box3().setFromObject(model)
            const center = scaledBox.getCenter(new THREE.Vector3())
            model.position.set(-center.x - 0.02, -0.42 - scaledBox.min.y, -center.z + 0.06)
            model.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) {
                c.castShadow = true
                c.receiveShadow = true
              }
            })
            currentGlbModel = model
            dioramaHolder.add(model)
          },
          undefined,
          () => {
            // Graceful fallback to 2D-立绘 crystal diorama if .glb fails to parse
            if (seq !== glbLoadSeq || !latestRef.current.figure) return
            if (currentDiorama) dioramaHolder.remove(currentDiorama)
            currentDiorama = buildFigureDiorama(latestRef.current.figure, latestRef.current.portraitImg, false)
            dioramaHolder.add(currentDiorama)
          },
        )
      }
    }
    rebuildFigure()

    // =========================================================================
    // GROUP D: 3D SPARKLE / STARDUST PARTICLE BURST (Pop burst + 00:18 Morph)
    // =========================================================================
    const PARTICLE_COUNT = 84
    const pGeo = new THREE.BufferGeometry()
    const pPos = new Float32Array(PARTICLE_COUNT * 3)
    const pVel = new Float32Array(PARTICLE_COUNT * 3)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pPos[i * 3 + 1] = -99
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.14,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const particles = new THREE.Points(pGeo, pMat)
    scene.add(particles)

    const triggerSparkle = () => {
      const rar = latestRef.current.figure?.rarity
      pMat.color.setHex(rar === 'SP' ? 0xfde047 : rar === 'SSR' ? 0xfbbf24 : rar === 'S' ? 0xfda4af : 0xe0f2fe)
      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const theta = Math.random() * Math.PI * 2
        const r = 0.2 + Math.random() * 1.15
        posAttr.setXYZ(i, Math.cos(theta) * r, (Math.random() - 0.5) * 1.6, Math.sin(theta) * r)
        pVel[i * 3] = Math.cos(theta) * (0.65 + Math.random() * 1.7)
        pVel[i * 3 + 1] = 0.8 + Math.random() * 2.4
        pVel[i * 3 + 2] = Math.sin(theta) * (0.65 + Math.random() * 1.7)
      }
      posAttr.needsUpdate = true
      animRef.current.sparkleT = 1
    }

    hooksRef.current = { rebuildPack, rebuildFigure, triggerSparkle }

    const resize = () => {
      const w = container.clientWidth || 640
      const h = container.clientHeight || 460
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    let rafId = 0
    const clock = new THREE.Clock()

    const tick = () => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, clock.getDelta())
      const elapsed = clock.elapsedTime
      const cur = latestRef.current
      const orb = orbitRef.current
      const st = animRef.current

      // Feed real-time tilt & clock to the WebGL GLSL Lenticular + Foil shader!
      cardFrontShaderMat.uniforms.uTime.value = elapsed
      cardFrontShaderMat.uniforms.uTilt.value.set(
        orb.hoverX * 0.85 + Math.sin(cur.flip * Math.PI) * 0.65,
        orb.hoverY * 0.75,
      )

      if (st.prevStage !== cur.stage) {
        if (cur.stage === 'ejecting') {
          st.ejectT = 0
          triggerSparkle()
        }
        if (cur.stage === 'showcase') {
          st.buildT = 0
          orb.yaw = -0.22
          orb.pitch = 0.16
          orb.velYaw = 0.007
          triggerSparkle()
        }
        st.prevStage = cur.stage
      }

      const targetZ = cur.stage === 'showcase' ? (cur.viewMode === 'card' ? 6.25 : 5.75) / cur.zoom : 6.65
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 8)
      camera.position.y += ((cur.stage === 'showcase' ? 1.05 : 0.92) - camera.position.y) * Math.min(1, dt * 8)
      camera.lookAt(0, cur.stage === 'showcase' ? 0.04 : 0.0, 0)

      if (st.sparkleT > 0) {
        st.sparkleT = Math.max(0, st.sparkleT - dt * 1.35)
        pMat.opacity = st.sparkleT * 0.95
        const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          posAttr.setXYZ(
            i,
            posAttr.getX(i) + pVel[i * 3] * dt,
            posAttr.getY(i) + pVel[i * 3 + 1] * dt,
            posAttr.getZ(i) + pVel[i * 3 + 2] * dt,
          )
        }
        posAttr.needsUpdate = true
      } else {
        pMat.opacity = 0
      }

      // STAGE 1 & STAGE 2: ROUNDED SEA-CRYSTAL BOX
      if (cur.stage === 'seal' || cur.stage === 'pull') {
        boxGroup.visible = true
        cardGroup.visible = false
        dioramaHolder.visible = false

        const idleBob = Math.sin(elapsed * 1.9) * 0.042
        if (cur.stage === 'seal') {
          const targetRY = -0.52 - cur.tear * Math.PI * 1.48 + orb.hoverX * 0.25
          const targetRX = 0.16 + orb.hoverY * 0.15
          boxGroup.rotation.y += (targetRY - boxGroup.rotation.y) * Math.min(1, dt * 10)
          boxGroup.rotation.x += (targetRX - boxGroup.rotation.x) * Math.min(1, dt * 10)
          boxGroup.position.set(0, idleBob, 0)
          boxGroup.scale.set(1, 1, 1)

          const seamGap = cur.tear > 0.72 ? ((cur.tear - 0.72) / 0.28) * 0.14 : 0
          lidGroup.position.y = SEAM_Y + LID_H / 2 + 0.01 + seamGap
          lidGroup.rotation.set(0, 0, 0)

          seamMat.emissive.setHex(0x38bdf8)
          seamMat.emissiveIntensity = 0.28 + cur.tear * 2.2
          seamLight.color.setHex(0x7dd3fc)
          seamLight.intensity = cur.tear * 2.4
          updateContinuousRibbon(cur.tear)
        } else {
          updateContinuousRibbon(1)
          const targetRY = -0.48 + orb.hoverX * 0.22
          const targetRX = 0.2 + cur.pull * 0.12 + orb.hoverY * 0.12
          boxGroup.rotation.y += (targetRY - boxGroup.rotation.y) * Math.min(1, dt * 9)
          boxGroup.rotation.x += (targetRX - boxGroup.rotation.x) * Math.min(1, dt * 9)

          const shake = cur.pull * cur.pull * 0.045
          boxGroup.position.set(Math.sin(elapsed * 64) * shake, idleBob - cur.pull * 0.35, Math.cos(elapsed * 56) * shake)
          boxGroup.scale.set(1 + cur.pull * 0.06, 1 - cur.pull * 0.12, 1 + cur.pull * 0.06)

          lidGroup.position.y = SEAM_Y + LID_H / 2 + 0.12 + cur.pull * 0.18
          lidGroup.rotation.set(-cur.pull * 0.08, 0, 0)

          seamMat.emissiveIntensity = 1.5 + cur.pull * 3.8
          seamLight.intensity = 2.0 + cur.pull * 4.4
        }
      }

      // STAGE 2.5: EXPLOSIVE LID LAUNCH & CARD EJECTION
      else if (cur.stage === 'ejecting') {
        st.ejectT = Math.min(1, st.ejectT + dt * 1.65)
        const e = 1 - Math.pow(1 - st.ejectT, 3)

        // Flash rarity color in the energy seam on pop!
        const rar = cur.figure?.rarity
        const flashHex = rar === 'SP' ? 0xfde047 : rar === 'SSR' ? 0xf59e0b : rar === 'S' ? 0xf43f5e : rar === 'SR' ? 0xa855f7 : 0x38bdf8
        seamMat.emissive.setHex(flashHex)
        seamLight.color.setHex(flashHex)

        boxGroup.visible = st.ejectT < 0.85
        cardGroup.visible = true
        dioramaHolder.visible = false
        updateContinuousRibbon(1)

        lidGroup.position.y = SEAM_Y + LID_H / 2 + 0.28 + e * 4.2
        lidGroup.rotation.x = -e * 0.9
        boxGroup.position.y = -0.35 - e * 2.8
        const sBox = Math.max(0.01, 1 - e * 0.65)
        boxGroup.scale.set(sBox, sBox, sBox)

        cardGroup.position.set(0, -1.6 + e * 1.66, 0)
        cardGroup.rotation.set((1 - e) * 0.4, (1 - e) * 0.8, 0)
        const sCard = 0.45 + e * 0.55
        cardGroup.scale.set(sCard, sCard, sCard)
        seamLight.intensity = (1 - e) * 5.5
      }

      // STAGE 3: 1:1 3D LENTICULAR FOIL CARD FLIP
      else if (cur.stage === 'flip') {
        boxGroup.visible = false
        cardGroup.visible = true
        dioramaHolder.visible = false

        const targetRY = cur.flip * Math.PI + orb.hoverX * 0.22
        const targetRX = -orb.hoverY * 0.18
        cardGroup.rotation.y += (targetRY - cardGroup.rotation.y) * Math.min(1, dt * 14)
        cardGroup.rotation.x += (targetRX - cardGroup.rotation.x) * Math.min(1, dt * 10)
        cardGroup.position.set(0, Math.sin(elapsed * 2.1) * 0.055, 0)
        cardGroup.scale.set(1, 1, 1)
      }

      // STAGE 4: 3D DIORAMA FIGURINE <-> 2D GAME-ART LENTICULAR FOIL CARD
      else if (cur.stage === 'showcase') {
        boxGroup.visible = false
        if (cur.viewMode === 'card') {
          cardGroup.visible = true
          dioramaHolder.visible = false
          const targetRY = Math.PI + orb.hoverX * 0.42
          const targetRX = -orb.hoverY * 0.28
          cardGroup.rotation.y += (targetRY - cardGroup.rotation.y) * Math.min(1, dt * 10)
          cardGroup.rotation.x += (targetRX - cardGroup.rotation.x) * Math.min(1, dt * 10)
          cardGroup.position.set(0, Math.sin(elapsed * 2) * 0.05, 0)
          const sc = 0.96 + (cur.zoom - 1) * 0.5
          cardGroup.scale.set(sc, sc, sc)
        } else {
          cardGroup.visible = false
          dioramaHolder.visible = true

          if (!orb.dragging) {
            orb.yaw += orb.velYaw
            orb.velYaw *= 0.93
            if (Math.abs(orb.velYaw) < 0.0022) orb.yaw += dt * 0.12
            orb.pitch += (0.16 - orb.pitch) * dt * 1.4
          }
          dioramaHolder.rotation.y = orb.yaw
          dioramaHolder.rotation.x = Math.max(-0.22, Math.min(0.45, orb.pitch))
          dioramaHolder.position.y = Math.sin(elapsed * 1.6) * 0.025

          if (currentDiorama) {
            st.buildT = Math.min(1.4, st.buildT + dt * 2.1)
            const total = Math.max(1, currentDiorama.children.length)
            for (const child of currentDiorama.children) {
              const order = (child.userData.buildOrder ?? 0) / total
              const localT = Math.max(0, Math.min(1, (st.buildT - order * 0.52) * 3.2))
              const ease = 1 - Math.pow(1 - localT, 3)
              const s = Math.max(0.001, ease)
              child.scale.set(s, s, s)
              const ty = child.userData.targetY ?? child.position.y
              child.position.y = ty + (1 - ease) * 0.45
              if (child.name === 'rarity-halo') child.rotation.z = elapsed * 0.7
              if (child.name === 'rarity-halo-2') child.rotation.y = -elapsed * 0.85
            }
          }
        }
      }

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      bodyMats.forEach((m) => { m.map?.dispose(); m.dispose() })
      lidMats.forEach((m) => { m.map?.dispose(); m.dispose() })
      bodyGeo.dispose()
      lidGeo.dispose()
      ribbonGeo.dispose()
      ribbonMat.dispose()
      cardBackTex.dispose()
      cardFrontTex.dispose()
      cardEdgeMat.dispose()
      cardBackMat.dispose()
      cardFrontShaderMat.dispose()
      pGeo.dispose()
      pMat.dispose()
      clearCurrentGlb()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
        if (props.stage !== 'showcase' || props.viewMode !== 'figurine') return
        e.currentTarget.setPointerCapture(e.pointerId)
        orbitRef.current.dragging = true
        orbitRef.current.lastX = e.clientX
        orbitRef.current.lastY = e.clientY
        orbitRef.current.velYaw = 0
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        orbitRef.current.hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
        orbitRef.current.hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
        if (!orbitRef.current.dragging) return
        const dx = e.clientX - orbitRef.current.lastX
        const dy = e.clientY - orbitRef.current.lastY
        orbitRef.current.lastX = e.clientX
        orbitRef.current.lastY = e.clientY
        orbitRef.current.yaw += dx * 0.011
        orbitRef.current.velYaw = dx * 0.0085
        orbitRef.current.pitch = Math.max(-0.22, Math.min(0.45, orbitRef.current.pitch + dy * 0.006))
      }}
      onPointerUp={(e) => {
        try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
        orbitRef.current.dragging = false
      }}
      onPointerCancel={() => { orbitRef.current.dragging = false }}
      onPointerLeave={() => {
        orbitRef.current.hoverX = 0
        orbitRef.current.hoverY = 0
      }}
      style={{ touchAction: props.stage === 'showcase' && props.viewMode === 'figurine' ? 'none' : 'auto' }}
      className={`relative h-[370px] w-full max-w-[680px] select-none sm:h-[440px] ${
        props.stage === 'showcase' && props.viewMode === 'figurine' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      }`}
    />
  )
}
