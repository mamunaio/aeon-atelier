'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RotateCw, RotateCcw } from 'lucide-react'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config'
import type { GarmentKind } from '../../types'
import type { BodyForm, CustomLayer, CustomizerLocation, LightingMood, PrintArea } from './types'
import type { StudioCanvasHandle } from './StudioCanvas'

interface Garment3DStudioProps {
  kind: GarmentKind
  bodyForm: BodyForm
  baseColor: string
  trimColor: string
  fabric: string
  lightingMood: LightingMood
  location: CustomizerLocation
  printArea: PrintArea
  layers: CustomLayer[]
  selectedId: string | null
  showZones: boolean
  onSelect: (id: string | null) => void
  onUpdateLayer: (id: string, patch: Partial<CustomLayer>, recordHistory?: boolean) => void
}

const IMAGE_CACHE = new Map<string, HTMLImageElement>()

function loadCachedImage(src: string, onLoaded: () => void): HTMLImageElement | null {
  const hit = IMAGE_CACHE.get(src)
  if (hit) return hit
  const img = new window.Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    IMAGE_CACHE.set(src, img)
    onLoaded()
  }
  img.src = src
  return null
}

function createFabricBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 128, 128)
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const shade = ((x + y) % 8 === 0 ? 150 : 105) + Math.floor(Math.random() * 14 - 7)
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`
      ctx.fillRect(x, y, 2, 2)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(8, 8)
  return tex
}

function roughnessForFabric(fabric: string): number {
  const f = fabric.toLowerCase()
  if (f.includes('leather')) return 0.44
  if (f.includes('tech') || f.includes('poly')) return 0.68
  if (f.includes('denim')) return 0.92
  return 0.86
}

function cameraTargetForLocation(
  loc: CustomizerLocation,
  kind: GarmentKind
): { pos: [number, number, number]; look: [number, number, number] } {
  if (kind === 'cap' || kind === 'hat') {
    return { pos: [0, 0.35, 2.9], look: [0, -0.05, 0] }
  }
  if (loc === 'back') return { pos: [0, 0.18, -3.35], look: [0, -0.05, 0] }
  if (loc === 'sleeve' || loc === 'side') return { pos: [-3.15, 0.25, 0.75], look: [-0.35, 0.05, 0] }
  if (loc === 'leftChest') return { pos: [0.35, 0.32, 2.55], look: [0.15, 0.12, 0] }
  if (loc === 'rightChest') return { pos: [-0.35, 0.32, 2.55], look: [-0.15, 0.12, 0] }
  return { pos: [0, 0.18, 3.35], look: [0, -0.05, 0] }
}

function drawLayersOnRegion(
  ctx: CanvasRenderingContext2D,
  layers: CustomLayer[],
  region: { x: number; y: number; w: number; h: number },
  selectedId: string | null,
  onImageLoaded: () => void
) {
  for (const l of layers) {
    if (!l.visible) continue
    const nx = l.x / CANVAS_WIDTH
    const ny = l.y / CANVAS_HEIGHT
    const px = region.x + nx * region.w
    const py = region.y + ny * region.h
    const scaleFactor = region.w / CANVAS_WIDTH

    ctx.save()
    ctx.translate(px, py)
    ctx.rotate((l.rotation * Math.PI) / 180)
    ctx.scale(l.scaleX * scaleFactor, l.scaleY * scaleFactor)

    if (l.type === 'text') {
      const weight = l.fontWeight === 'normal' ? 'normal' : 'bold'
      const style = l.fontStyle === 'italic' ? 'italic' : 'normal'
      const size = l.fontSize ?? 24
      ctx.font = `${style} ${weight} ${size}px "${l.fontFamily || 'Space Grotesk'}", sans-serif`
      ctx.fillStyle = l.fill || '#F2EFE9'
      ctx.textBaseline = 'top'
      const text = l.text || 'TEXT'
      ctx.fillText(text, 0, 0)

      if (l.id === selectedId) {
        const w = Math.max(40, ctx.measureText(text).width)
        const h = size * 1.15
        ctx.strokeStyle = '#E2C15A'
        ctx.lineWidth = 2 / Math.max(0.2, scaleFactor)
        ctx.setLineDash([5, 4])
        ctx.strokeRect(-6, -4, w + 12, h + 8)
      }
    } else if (l.type === 'image' && l.src) {
      const img = loadCachedImage(l.src, onImageLoaded)
      if (img) {
        const w = l.width ?? 120
        const h = l.height ?? 120
        ctx.drawImage(img, 0, 0, w, h)
        if (l.id === selectedId) {
          ctx.strokeStyle = '#E2C15A'
          ctx.lineWidth = 2 / Math.max(0.2, scaleFactor)
          ctx.setLineDash([5, 4])
          ctx.strokeRect(-4, -4, w + 8, h + 8)
        }
      }
    }
    ctx.restore()
  }
}

function drawZoneGuide(
  ctx: CanvasRenderingContext2D,
  area: PrintArea,
  region: { x: number; y: number; w: number; h: number }
) {
  const gx = region.x + (area.x / CANVAS_WIDTH) * region.w
  const gy = region.y + (area.y / CANVAS_HEIGHT) * region.h
  const gw = (area.width / CANVAS_WIDTH) * region.w
  const gh = (area.height / CANVAS_HEIGHT) * region.h
  ctx.save()
  ctx.strokeStyle = 'rgba(224, 62, 54, 0.72)'
  ctx.lineWidth = 2
  ctx.setLineDash([7, 5])
  ctx.strokeRect(gx, gy, gw, gh)
  ctx.restore()
}

function buildAnatomicalTorsoGeometry(bodyForm: BodyForm): THREE.LatheGeometry {
  // Smooth spline profile from bottom hem to sloped shoulder & neck
  const rawPts: THREE.Vector2[] =
    bodyForm === 'women'
      ? [
          new THREE.Vector2(0.01, -0.66),
          new THREE.Vector2(0.49, -0.66),
          new THREE.Vector2(0.46, -0.46),
          new THREE.Vector2(0.37, -0.14),
          new THREE.Vector2(0.42, 0.14),
          new THREE.Vector2(0.47, 0.36),
          new THREE.Vector2(0.43, 0.52),
          new THREE.Vector2(0.23, 0.62),
          new THREE.Vector2(0.01, 0.62),
        ]
      : bodyForm === 'kids'
      ? [
          new THREE.Vector2(0.01, -0.52),
          new THREE.Vector2(0.38, -0.52),
          new THREE.Vector2(0.37, -0.26),
          new THREE.Vector2(0.36, 0.04),
          new THREE.Vector2(0.39, 0.28),
          new THREE.Vector2(0.37, 0.44),
          new THREE.Vector2(0.19, 0.52),
          new THREE.Vector2(0.01, 0.52),
        ]
      : [
          new THREE.Vector2(0.01, -0.68),
          new THREE.Vector2(0.46, -0.68),
          new THREE.Vector2(0.44, -0.42),
          new THREE.Vector2(0.44, -0.10),
          new THREE.Vector2(0.49, 0.22),
          new THREE.Vector2(0.51, 0.44),
          new THREE.Vector2(0.46, 0.57),
          new THREE.Vector2(0.24, 0.65),
          new THREE.Vector2(0.01, 0.65),
        ]

  const curve = new THREE.SplineCurve(rawPts)
  const smoothPts = curve.getPoints(36)
  // phiStart = -Math.PI aligns u = 0.5 to +Z (front), matching CylinderGeometry UV mapping
  return new THREE.LatheGeometry(smoothPts, 48, -Math.PI, Math.PI * 2)
}

const Garment3DStudio = forwardRef<StudioCanvasHandle, Garment3DStudioProps>(
  function Garment3DStudio(
    {
      kind,
      bodyForm,
      baseColor,
      trimColor,
      fabric,
      lightingMood,
      location,
      printArea,
      layers,
      selectedId,
      showZones,
      onSelect,
      onUpdateLayer,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement>(null)
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
    const sceneRef = useRef<THREE.Scene | null>(null)
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
    const controlsRef = useRef<OrbitControls | null>(null)
    const lightsRef = useRef<{
      ambient: THREE.AmbientLight
      key: THREE.DirectionalLight
      fill: THREE.DirectionalLight
      rim: THREE.DirectionalLight
    } | null>(null)

    const torsoCanvasRef = useRef<HTMLCanvasElement | null>(null)
    const torsoTexRef = useRef<THREE.CanvasTexture | null>(null)
    const sleeveCanvasRef = useRef<HTMLCanvasElement | null>(null)
    const sleeveTexRef = useRef<THREE.CanvasTexture | null>(null)
    const baseMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
    const trimMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
    const torsoMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
    const sleeveMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
    const interactiveMeshesRef = useRef<THREE.Mesh[]>([])

    const animTargetRef = useRef<{
      pos: THREE.Vector3
      look: THREE.Vector3
      active: boolean
    }>({ pos: new THREE.Vector3(0, 0.18, 3.35), look: new THREE.Vector3(0, -0.05, 0), active: false })

    const [autoRotate, setAutoRotate] = useState(false)
    const [texTick, setTexTick] = useState(0)
    const autoRotateRef = useRef(autoRotate)
    autoRotateRef.current = autoRotate

    const stateRef = useRef({
      kind,
      baseColor,
      trimColor,
      fabric,
      location,
      printArea,
      layers,
      selectedId,
      showZones,
      onSelect,
      onUpdateLayer,
    })
    stateRef.current = {
      kind,
      baseColor,
      trimColor,
      fabric,
      location,
      printArea,
      layers,
      selectedId,
      showZones,
      onSelect,
      onUpdateLayer,
    }

    const paintTextures = (hideGuides = false) => {
      const s = stateRef.current
      const onImg = () => setTexTick((t) => t + 1)

      if (s.kind === 'cap' || s.kind === 'hat' || s.kind === 'bag') {
        const c1 = torsoCanvasRef.current
        const t1 = torsoTexRef.current
        if (c1 && t1) {
          const ctx = c1.getContext('2d')!
          ctx.fillStyle = s.baseColor
          ctx.fillRect(0, 0, c1.width, c1.height)
          const frontLayers = s.layers.filter((l) => l.location === 'front')
          if (s.showZones && !hideGuides && s.location === 'front') {
            drawZoneGuide(ctx, s.printArea, { x: 0, y: 0, w: c1.width, h: c1.height })
          }
          drawLayersOnRegion(
            ctx,
            frontLayers,
            { x: 0, y: 0, w: c1.width, h: c1.height },
            hideGuides ? null : s.selectedId,
            onImg
          )
          t1.needsUpdate = true
        }
        const c2 = sleeveCanvasRef.current
        const t2 = sleeveTexRef.current
        if (c2 && t2) {
          const ctx = c2.getContext('2d')!
          ctx.fillStyle = s.baseColor
          ctx.fillRect(0, 0, c2.width, c2.height)
          const backLayers = s.layers.filter((l) => l.location === 'back')
          if (s.showZones && !hideGuides && s.location === 'back') {
            drawZoneGuide(ctx, s.printArea, { x: 0, y: 0, w: c2.width, h: c2.height })
          }
          drawLayersOnRegion(
            ctx,
            backLayers,
            { x: 0, y: 0, w: c2.width, h: c2.height },
            hideGuides ? null : s.selectedId,
            onImg
          )
          t2.needsUpdate = true
        }
        return
      }

      // Apparel torso canvas (1024x512): front at x=256..768, back at x=768..1024 / -256..256
      const tc = torsoCanvasRef.current
      const tt = torsoTexRef.current
      if (tc && tt) {
        const ctx = tc.getContext('2d')!
        ctx.fillStyle = s.baseColor
        ctx.fillRect(0, 0, tc.width, tc.height)

        const frontRegion = { x: 256, y: 20, w: 512, h: 472 }
        const backRegionA = { x: 768, y: 20, w: 512, h: 472 }
        const backRegionB = { x: -256, y: 20, w: 512, h: 472 }

        if (s.showZones && !hideGuides) {
          if (s.location === 'front' || s.location === 'leftChest' || s.location === 'rightChest') {
            drawZoneGuide(ctx, s.printArea, frontRegion)
          } else if (s.location === 'back') {
            drawZoneGuide(ctx, s.printArea, backRegionA)
            drawZoneGuide(ctx, s.printArea, backRegionB)
          }
        }

        const frontLayers = s.layers.filter(
          (l) => l.location === 'front' || l.location === 'leftChest' || l.location === 'rightChest'
        )
        const backLayers = s.layers.filter((l) => l.location === 'back')
        drawLayersOnRegion(ctx, frontLayers, frontRegion, hideGuides ? null : s.selectedId, onImg)
        drawLayersOnRegion(ctx, backLayers, backRegionA, hideGuides ? null : s.selectedId, onImg)
        drawLayersOnRegion(ctx, backLayers, backRegionB, hideGuides ? null : s.selectedId, onImg)
        tt.needsUpdate = true
      }

      // Sleeve canvas (512x512)
      const sc = sleeveCanvasRef.current
      const st = sleeveTexRef.current
      if (sc && st) {
        const ctx = sc.getContext('2d')!
        ctx.fillStyle = s.baseColor
        ctx.fillRect(0, 0, sc.width, sc.height)
        const sleeveRegion = { x: 0, y: 0, w: sc.width, h: sc.height }
        if (s.showZones && !hideGuides && s.location === 'sleeve') {
          drawZoneGuide(ctx, s.printArea, sleeveRegion)
        }
        drawLayersOnRegion(
          ctx,
          s.layers.filter((l) => l.location === 'sleeve'),
          sleeveRegion,
          hideGuides ? null : s.selectedId,
          onImg
        )
        st.needsUpdate = true
      }
    }

    // Build Three.js scene when `kind` changes
    useEffect(() => {
      const container = mountRef.current
      if (!container) return

      let alive = true
      const width = container.clientWidth || 520
      const height = container.clientHeight || 520

      const scene = new THREE.Scene()
      sceneRef.current = scene

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100)
      const initCam = cameraTargetForLocation(stateRef.current.location, kind)
      camera.position.set(...initCam.pos)
      cameraRef.current = camera

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(width, height)
      rendererRef.current = renderer
      container.appendChild(renderer.domElement)

      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.07
      controls.enablePan = false
      controls.minDistance = 2.0
      controls.maxDistance = 5.2
      controls.target.set(...initCam.look)
      controls.update()
      controlsRef.current = controls

      const stopCameraAnim = () => {
        animTargetRef.current.active = false
      }
      controls.addEventListener('start', stopCameraAnim)

      const ambient = new THREE.AmbientLight(0xffffff, 0.85)
      const key = new THREE.DirectionalLight(0xfffaf0, 1.35)
      key.position.set(2.5, 4, 3.5)
      const fill = new THREE.DirectionalLight(0xe4ecff, 0.65)
      fill.position.set(-3, 1.5, 2)
      const rim = new THREE.DirectionalLight(0xffffff, 0.7)
      rim.position.set(0, 3, -3.5)
      scene.add(ambient, key, fill, rim)
      lightsRef.current = { ambient, key, fill, rim }

      const shadowGeo = new THREE.CircleGeometry(1.15, 48)
      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.14,
      })
      const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat)
      shadowDisc.rotation.x = -Math.PI / 2
      shadowDisc.position.y = -1.02
      scene.add(shadowDisc)

      const bumpTex = createFabricBumpTexture()

      const torsoCanvas = document.createElement('canvas')
      torsoCanvas.width = kind === 'cap' || kind === 'hat' || kind === 'bag' ? 512 : 1024
      torsoCanvas.height = 512
      torsoCanvasRef.current = torsoCanvas
      const torsoTex = new THREE.CanvasTexture(torsoCanvas)
      torsoTex.colorSpace = THREE.SRGBColorSpace
      torsoTexRef.current = torsoTex

      const sleeveCanvas = document.createElement('canvas')
      sleeveCanvas.width = 512
      sleeveCanvas.height = 512
      sleeveCanvasRef.current = sleeveCanvas
      const sleeveTex = new THREE.CanvasTexture(sleeveCanvas)
      sleeveTex.colorSpace = THREE.SRGBColorSpace
      sleeveTexRef.current = sleeveTex

      const rough = roughnessForFabric(stateRef.current.fabric)
      const baseMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.baseColor),
        roughness: rough,
        bumpMap: bumpTex,
        bumpScale: 0.014,
      })
      const trimMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.trimColor),
        roughness: rough,
        bumpMap: bumpTex,
        bumpScale: 0.012,
      })
      const torsoMat = new THREE.MeshStandardMaterial({
        map: torsoTex,
        roughness: rough,
        bumpMap: bumpTex,
        bumpScale: 0.014,
      })
      const sleeveMat = new THREE.MeshStandardMaterial({
        map: sleeveTex,
        roughness: rough,
        bumpMap: bumpTex,
        bumpScale: 0.014,
      })

      baseMatRef.current = baseMat
      trimMatRef.current = trimMat
      torsoMatRef.current = torsoMat
      sleeveMatRef.current = sleeveMat

      const group = new THREE.Group()
      scene.add(group)
      const geos: THREE.BufferGeometry[] = [shadowGeo]
      const hitMeshes: THREE.Mesh[] = []

      if (kind === 'cap' || kind === 'hat') {
        const crownGeo = new THREE.SphereGeometry(0.68, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.52)
        const crown = new THREE.Mesh(crownGeo, torsoMat)
        crown.position.y = -0.1
        crown.rotation.y = -Math.PI / 2
        crown.userData = { face: 'front' }
        group.add(crown)
        hitMeshes.push(crown)

        const brimGeo = new THREE.CylinderGeometry(
          0.7,
          0.75,
          0.04,
          36,
          1,
          false,
          -Math.PI * 0.35,
          Math.PI * 0.7
        )
        const brim = new THREE.Mesh(brimGeo, trimMat)
        brim.position.set(0, -0.1, 0.38)
        brim.rotation.x = 0.08
        group.add(brim)
        geos.push(crownGeo, brimGeo)
      } else if (kind === 'bag') {
        const bagGeo = new THREE.BoxGeometry(1.05, 1.22, 0.32)
        const bag = new THREE.Mesh(bagGeo, [baseMat, baseMat, baseMat, baseMat, torsoMat, sleeveMat])
        bag.position.y = -0.15
        bag.userData = { face: 'bag' }
        group.add(bag)
        hitMeshes.push(bag)

        const handleGeo = new THREE.TorusGeometry(0.26, 0.032, 12, 32, Math.PI)
        const h1 = new THREE.Mesh(handleGeo, trimMat)
        h1.position.set(0, 0.46, 0.11)
        const h2 = new THREE.Mesh(handleGeo, trimMat)
        h2.position.set(0, 0.46, -0.11)
        group.add(h1, h2)
        geos.push(bagGeo, handleGeo)
      } else {
        // Sculpted 3D Mannequin Body (Men / Women / Kids)
        const torsoGeo = buildAnatomicalTorsoGeometry(bodyForm)
        const torso = new THREE.Mesh(torsoGeo, torsoMat)
        const bodyScaleX = bodyForm === 'women' ? 1.12 : bodyForm === 'kids' ? 1.05 : 1.18
        const bodyScaleZ = bodyForm === 'women' ? 0.66 : bodyForm === 'kids' ? 0.60 : 0.64
        torso.scale.set(bodyScaleX, 1, bodyScaleZ)
        torso.position.y = bodyForm === 'kids' ? -0.14 : -0.06
        torso.userData = { face: 'torso' }
        group.add(torso)
        hitMeshes.push(torso)

        // Mannequin linen neck form + brushed charcoal stand post
        const manMat = new THREE.MeshStandardMaterial({
          color: 0xd6d0c4,
          roughness: 0.78,
        })
        const standMat = new THREE.MeshStandardMaterial({
          color: 0x26262b,
          roughness: 0.35,
          metalness: 0.65,
        })
        const neckY = bodyForm === 'kids' ? 0.44 : 0.66
        const neckGeo = new THREE.CylinderGeometry(
          bodyForm === 'kids' ? 0.10 : 0.125,
          bodyForm === 'kids' ? 0.12 : 0.15,
          bodyForm === 'kids' ? 0.16 : 0.22,
          24
        )
        const neck = new THREE.Mesh(neckGeo, manMat)
        neck.position.set(0, neckY, 0)
        group.add(neck)

        const postGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 16)
        const post = new THREE.Mesh(postGeo, standMat)
        post.position.set(0, -0.84, 0)
        group.add(post)

        const collarGeo = new THREE.TorusGeometry(
          bodyForm === 'kids' ? 0.18 : 0.23,
          0.036,
          14,
          36
        )
        const collar = new THREE.Mesh(collarGeo, trimMat)
        collar.rotation.x = Math.PI / 2
        collar.scale.set(1.05, 0.82, 1)
        collar.position.set(0, bodyForm === 'kids' ? 0.38 : 0.58, 0.01)
        group.add(collar)

        const isLong = kind === 'hoodie' || kind === 'sweatshirt'
        const sleeveLen = (isLong ? 0.88 : 0.42) * (bodyForm === 'kids' ? 0.82 : 1)
        const sleeveR = bodyForm === 'women' ? 0.13 : bodyForm === 'kids' ? 0.115 : 0.15
        const sleeveGeo = new THREE.CylinderGeometry(sleeveR, sleeveR * 0.84, sleeveLen, 24)
        const shoulderX = bodyForm === 'women' ? 0.49 : bodyForm === 'kids' ? 0.42 : 0.55
        const shoulderY = bodyForm === 'kids' ? 0.24 : 0.40

        // Rounded shoulder caps so sleeves join seamlessly with zero sharp corners
        const capGeo = new THREE.SphereGeometry(sleeveR * 1.04, 24, 16)
        const leftCap = new THREE.Mesh(capGeo, baseMat)
        leftCap.position.set(-shoulderX, shoulderY, 0)
        leftCap.scale.set(1, 0.9, 0.85)
        group.add(leftCap)

        const rightCap = new THREE.Mesh(capGeo, baseMat)
        rightCap.position.set(shoulderX, shoulderY, 0)
        rightCap.scale.set(1, 0.9, 0.85)
        group.add(rightCap)

        const angle = isLong ? 0.42 : 0.68
        const dx = Math.sin(angle) * (sleeveLen * 0.46)
        const dy = Math.cos(angle) * (sleeveLen * 0.46)

        const leftSleeve = new THREE.Mesh(sleeveGeo, sleeveMat)
        leftSleeve.position.set(-shoulderX - dx, shoulderY - dy, 0)
        leftSleeve.rotation.z = -angle
        leftSleeve.userData = { face: 'sleeve' }
        group.add(leftSleeve)
        hitMeshes.push(leftSleeve)

        const rightSleeve = new THREE.Mesh(sleeveGeo, baseMat)
        rightSleeve.position.set(shoulderX + dx, shoulderY - dy, 0)
        rightSleeve.rotation.z = angle
        group.add(rightSleeve)

        geos.push(torsoGeo, neckGeo, postGeo, collarGeo, capGeo, sleeveGeo)

        if (kind === 'hoodie') {
          const hoodGeo = new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.65)
          const hood = new THREE.Mesh(hoodGeo, baseMat)
          hood.position.set(0, bodyForm === 'kids' ? 0.48 : 0.66, -0.14)
          hood.rotation.x = -0.45
          group.add(hood)

          const pocketGeo = new THREE.BoxGeometry(0.52, 0.28, 0.12)
          const pocket = new THREE.Mesh(pocketGeo, trimMat)
          pocket.position.set(0, -0.42, 0.27)
          group.add(pocket)
          geos.push(hoodGeo, pocketGeo)
        }
      }

      interactiveMeshesRef.current = hitMeshes
      paintTextures(false)

      // Optional high-detail .glb override (checks {kind}-{bodyForm}.glb then {kind}.glb)
      fetch(
        `/api/customizer/models?kind=${encodeURIComponent(kind)}&bodyForm=${encodeURIComponent(bodyForm)}`
      )
        .then((r) => (r.ok ? r.json() : { exists: false }))
        .then((res: { exists?: boolean; url?: string }) => {
          if (!alive || !res.exists || !res.url) return
          const loader = new GLTFLoader()
          loader.load(res.url, (gltf) => {
            if (!alive) return
            group.clear()
            hitMeshes.length = 0
            const model = gltf.scene
            const box = new THREE.Box3().setFromObject(model)
            const size = box.getSize(new THREE.Vector3())
            const center = box.getCenter(new THREE.Vector3())
            const maxDim = Math.max(size.x, size.y, size.z) || 1
            const scale = 1.65 / maxDim
            model.scale.setScalar(scale)
            model.position.sub(center.multiplyScalar(scale))
            model.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh
                mesh.material = torsoMat
                mesh.userData = { face: 'torso' }
                hitMeshes.push(mesh)
              }
            })
            group.add(model)
            interactiveMeshesRef.current = hitMeshes
          })
        })
        .catch(() => {
          /* keep procedural geometry */
        })

      // Direct 3D Raycast Dragging on Garment Surface
      const raycaster = new THREE.Raycaster()
      const pointer = new THREE.Vector2()
      let draggingLayerId: string | null = null
      let dragOffset = { dx: 0, dy: 0 }

      const hitToCanvasCoords = (hit: THREE.Intersection) => {
        if (!hit.uv) return null
        const face = hit.object.userData?.face
        const u = hit.uv.x
        const v = 1 - hit.uv.y

        if (face === 'torso') {
          if (u >= 0.25 && u <= 0.75) {
            const x = ((u - 0.25) / 0.5) * CANVAS_WIDTH
            const y = ((v * 512 - 20) / 472) * CANVAS_HEIGHT
            return { faceGroup: 'front' as const, x, y }
          } else {
            const normU = u > 0.75 ? u - 0.75 : u + 0.25
            const x = (normU / 0.5) * CANVAS_WIDTH
            const y = ((v * 512 - 20) / 472) * CANVAS_HEIGHT
            return { faceGroup: 'back' as const, x, y }
          }
        }
        if (face === 'sleeve') {
          return { faceGroup: 'sleeve' as const, x: u * CANVAS_WIDTH, y: v * CANVAS_HEIGHT }
        }
        return { faceGroup: 'front' as const, x: u * CANVAS_WIDTH, y: v * CANVAS_HEIGHT }
      }

      const updatePointer = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect()
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      }

      const onPointerDown = (e: PointerEvent) => {
        updatePointer(e)
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObjects(interactiveMeshesRef.current, false)
        if (!hits.length) return
        const coords = hitToCanvasCoords(hits[0])
        if (!coords) return

        const s = stateRef.current
        const candidates = s.layers
          .filter((l) => {
            if (!l.visible || l.locked) return false
            if (coords.faceGroup === 'front') {
              return l.location === 'front' || l.location === 'leftChest' || l.location === 'rightChest'
            }
            return l.location === coords.faceGroup
          })
          .reverse()

        const hitLayer = candidates.find((l) => {
          const w = l.type === 'image' ? (l.width ?? 120) * l.scaleX : Math.max(70, (l.text?.length ?? 5) * 16 * l.scaleX)
          const h = l.type === 'image' ? (l.height ?? 120) * l.scaleY : (l.fontSize ?? 24) * 1.4 * l.scaleY
          return (
            coords.x >= l.x - 24 &&
            coords.x <= l.x + w + 24 &&
            coords.y >= l.y - 20 &&
            coords.y <= l.y + h + 20
          )
        })

        if (hitLayer) {
          draggingLayerId = hitLayer.id
          dragOffset = { dx: coords.x - hitLayer.x, dy: coords.y - hitLayer.y }
          controls.enabled = false
          renderer.domElement.style.cursor = 'move'
          s.onSelect(hitLayer.id)
        }
      }

      const onPointerMove = (e: PointerEvent) => {
        if (!draggingLayerId) return
        updatePointer(e)
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObjects(interactiveMeshesRef.current, false)
        if (!hits.length) return
        const coords = hitToCanvasCoords(hits[0])
        if (!coords) return
        const nx = Math.max(20, Math.min(CANVAS_WIDTH - 40, coords.x - dragOffset.dx))
        const ny = Math.max(20, Math.min(CANVAS_HEIGHT - 40, coords.y - dragOffset.dy))
        stateRef.current.onUpdateLayer(draggingLayerId, { x: nx, y: ny }, false)
      }

      const onPointerUp = () => {
        if (!draggingLayerId) return
        const id = draggingLayerId
        draggingLayerId = null
        controls.enabled = true
        renderer.domElement.style.cursor = 'grab'
        const layer = stateRef.current.layers.find((l) => l.id === id)
        if (layer) {
          stateRef.current.onUpdateLayer(id, { x: layer.x, y: layer.y }, true)
        }
      }

      renderer.domElement.addEventListener('pointerdown', onPointerDown)
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)

      let rafId = 0
      const animate = () => {
        if (!alive) return
        rafId = requestAnimationFrame(animate)

        if (animTargetRef.current.active) {
          camera.position.lerp(animTargetRef.current.pos, 0.1)
          controls.target.lerp(animTargetRef.current.look, 0.1)
          if (camera.position.distanceTo(animTargetRef.current.pos) < 0.02) {
            animTargetRef.current.active = false
          }
        }

        controls.autoRotate = autoRotateRef.current
        controls.update()
        renderer.render(scene, camera)
      }
      animate()

      const ro = new ResizeObserver(() => {
        if (!container || !alive) return
        const w = container.clientWidth || 520
        const h = container.clientHeight || 520
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      })
      ro.observe(container)

      return () => {
        alive = false
        cancelAnimationFrame(rafId)
        ro.disconnect()
        renderer.domElement.removeEventListener('pointerdown', onPointerDown)
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerup', onPointerUp)
        controls.removeEventListener('start', stopCameraAnim)
        controls.dispose()
        geos.forEach((g) => g.dispose())
        bumpTex.dispose()
        torsoTex.dispose()
        sleeveTex.dispose()
        baseMat.dispose()
        trimMat.dispose()
        torsoMat.dispose()
        sleeveMat.dispose()
        shadowMat.dispose()
        renderer.dispose()
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement)
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, bodyForm])

    // Live texture & material updates without rebuilding Three.js scene
    useEffect(() => {
      paintTextures(false)
      const rough = roughnessForFabric(fabric)
      if (baseMatRef.current) {
        baseMatRef.current.color.set(baseColor)
        baseMatRef.current.roughness = rough
      }
      if (trimMatRef.current) {
        trimMatRef.current.color.set(trimColor)
        trimMatRef.current.roughness = rough
      }
      if (torsoMatRef.current) torsoMatRef.current.roughness = rough
      if (sleeveMatRef.current) sleeveMatRef.current.roughness = rough
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [baseColor, trimColor, fabric, layers, selectedId, showZones, location, printArea, texTick])

    // Auto-camera focus when location changes
    useEffect(() => {
      const target = cameraTargetForLocation(location, kind)
      animTargetRef.current = {
        pos: new THREE.Vector3(...target.pos),
        look: new THREE.Vector3(...target.look),
        active: true,
      }
    }, [location, kind])

    // Studio lighting mood updates
    useEffect(() => {
      const l = lightsRef.current
      if (!l) return
      if (lightingMood === 'moody') {
        l.ambient.intensity = 0.45
        l.key.color.setHex(0xe8edff)
        l.key.intensity = 1.6
        l.fill.intensity = 0.35
        l.rim.intensity = 1.15
      } else if (lightingMood === 'warm') {
        l.ambient.intensity = 0.8
        l.key.color.setHex(0xffe7c2)
        l.key.intensity = 1.45
        l.fill.intensity = 0.55
        l.rim.intensity = 0.85
      } else {
        l.ambient.intensity = 0.85
        l.key.color.setHex(0xfffaf0)
        l.key.intensity = 1.35
        l.fill.intensity = 0.65
        l.rim.intensity = 0.7
      }
    }, [lightingMood])

    useImperativeHandle(ref, () => ({
      exportPng: () => {
        const renderer = rendererRef.current
        const scene = sceneRef.current
        const camera = cameraRef.current
        if (!renderer || !scene || !camera) return null
        paintTextures(true)
        renderer.render(scene, camera)
        const url = renderer.domElement.toDataURL('image/png')
        paintTextures(false)
        renderer.render(scene, camera)
        return url
      },
    }))

    const focusPreset = (preset: 'front' | 'back' | 'left' | 'right') => {
      const map: Record<typeof preset, [number, number, number]> = {
        front: [0, 0.18, 3.35],
        back: [0, 0.18, -3.35],
        left: [-3.25, 0.22, 0.35],
        right: [3.25, 0.22, 0.35],
      }
      animTargetRef.current = {
        pos: new THREE.Vector3(...map[preset]),
        look: new THREE.Vector3(0, -0.05, 0),
        active: true,
      }
    }

    return (
      <div className="relative w-full">
        <div
          ref={mountRef}
          className="w-full h-[460px] sm:h-[520px] cursor-grab active:cursor-grabbing rounded-xl"
          aria-label="Interactive 3D Customization Studio"
        />

        {/* Camera Presets & Orbit Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 px-1">
          <div className="flex flex-wrap items-center gap-1">
            {(['front', 'back', 'left', 'right'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => focusPreset(p)}
                className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase border border-black/15 bg-white/55 text-[#18181B] hover:bg-white transition-colors"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono border transition-colors ${
                autoRotate
                  ? 'bg-[#18181B] text-[#F2EFE9] border-[#18181B]'
                  : 'bg-white/55 text-[#18181B] border-black/15 hover:bg-white'
              }`}
            >
              <RotateCw size={10} />
              Spin
            </button>
            <button
              type="button"
              onClick={() => focusPreset('front')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono border border-black/15 bg-white/55 text-[#18181B] hover:bg-white transition-colors"
            >
              <RotateCcw size={10} />
              Reset
            </button>
          </div>
        </div>
      </div>
    )
  }
)

export default Garment3DStudio
