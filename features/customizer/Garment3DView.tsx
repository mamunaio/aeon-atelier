'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RotateCw, RotateCcw, Box } from 'lucide-react'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config'
import type { GarmentKind } from '../../types'
import type { CustomLayer, CustomizerLocation, PrintArea } from './types'

interface Garment3DViewProps {
  kind: GarmentKind
  baseColor: string
  layers: CustomLayer[]
  printAreas: Partial<Record<CustomizerLocation, PrintArea>>
  stageTone: string
  onBackTo2D: () => void
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function drawLayersToRegion(
  ctx: CanvasRenderingContext2D,
  layers: CustomLayer[],
  region: { x: number; y: number; w: number; h: number }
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
      ctx.fillText(l.text || 'TEXT', 0, 0)
    } else if (l.type === 'image' && l.src) {
      const img = await loadImage(l.src)
      if (img) {
        ctx.drawImage(img, 0, 0, l.width ?? 120, l.height ?? 120)
      }
    }
    ctx.restore()
  }
}

async function buildTorsoTexture(
  baseColor: string,
  layers: CustomLayer[]
): Promise<THREE.CanvasTexture> {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 1024, 512)

  // Subtle fabric weave shading
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, 'rgba(255,255,255,0.06)')
  grad.addColorStop(0.5, 'rgba(0,0,0,0)')
  grad.addColorStop(1, 'rgba(0,0,0,0.08)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 512)

  // CylinderGeometry U=0.25..0.75 faces +Z (front), U=0..0.25 & 0.75..1 faces -Z (back)
  const frontLayers = layers.filter(
    (l) => l.location === 'front' || l.location === 'leftChest' || l.location === 'rightChest'
  )
  const backLayers = layers.filter((l) => l.location === 'back')

  await drawLayersToRegion(ctx, frontLayers, { x: 256, y: 20, w: 512, h: 472 })
  // Draw back split or centered on U=0.0..0.25 / 0.75..1.0 (centered at x=0/1024)
  await drawLayersToRegion(ctx, backLayers, { x: -256, y: 20, w: 512, h: 472 })
  await drawLayersToRegion(ctx, backLayers, { x: 768, y: 20, w: 512, h: 472 })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

async function buildSingleFaceTexture(
  baseColor: string,
  layers: CustomLayer[],
  loc: CustomizerLocation
): Promise<THREE.CanvasTexture> {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 512, 512)
  await drawLayersToRegion(
    ctx,
    layers.filter((l) => l.location === loc),
    { x: 0, y: 0, w: 512, h: 512 }
  )
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export default function Garment3DView({
  kind,
  baseColor,
  layers,
  stageTone,
  onBackTo2D,
}: Garment3DViewProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const [autoRotate, setAutoRotate] = useState(true)
  const autoRotateRef = useRef(autoRotate)
  autoRotateRef.current = autoRotate

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let alive = true
    const width = container.clientWidth || 500
    const height = container.clientHeight || 520

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100)
    camera.position.set(0, 0.25, 3.6)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.minDistance = 2.1
    controls.maxDistance = 5.4
    controls.autoRotate = autoRotateRef.current
    controls.autoRotateSpeed = 1.3
    controlsRef.current = controls

    // Studio 3-point lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.85)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.35)
    keyLight.position.set(2.5, 4, 3.5)
    keyLight.castShadow = true
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xe4ecff, 0.65)
    fillLight.position.set(-3, 1.5, 2)
    scene.add(fillLight)

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.7)
    rimLight.position.set(0, 3, -3.5)
    scene.add(rimLight)

    // Soft studio floor shadow disc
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

    const group = new THREE.Group()
    scene.add(group)

    const createdTextures: THREE.Texture[] = []
    const createdGeos: THREE.BufferGeometry[] = []
    const createdMats: THREE.Material[] = []

    const buildMesh = async () => {
      if (!alive) return

      if (kind === 'cap' || kind === 'hat') {
        const frontTex = await buildSingleFaceTexture(baseColor, layers, 'front')
        if (!alive) {
          frontTex.dispose()
          return
        }
        createdTextures.push(frontTex)
        const crownGeo = new THREE.SphereGeometry(0.68, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.52)
        const crownMat = new THREE.MeshStandardMaterial({
          map: frontTex,
          roughness: 0.82,
          metalness: 0.04,
        })
        const crown = new THREE.Mesh(crownGeo, crownMat)
        crown.position.y = -0.1
        crown.rotation.y = -Math.PI / 2
        group.add(crown)

        const brimGeo = new THREE.CylinderGeometry(0.7, 0.75, 0.04, 36, 1, false, -Math.PI * 0.35, Math.PI * 0.7)
        const brimMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(baseColor),
          roughness: 0.78,
        })
        const brim = new THREE.Mesh(brimGeo, brimMat)
        brim.position.set(0, -0.1, 0.38)
        brim.rotation.x = 0.08
        group.add(brim)
        createdGeos.push(crownGeo, brimGeo)
        createdMats.push(crownMat, brimMat)
      } else if (kind === 'bag') {
        const frontTex = await buildSingleFaceTexture(baseColor, layers, 'front')
        const backTex = await buildSingleFaceTexture(baseColor, layers, 'back')
        if (!alive) {
          frontTex.dispose()
          backTex.dispose()
          return
        }
        createdTextures.push(frontTex, backTex)
        const sideMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(baseColor),
          roughness: 0.75,
        })
        const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.75 })
        const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.75 })
        const bagGeo = new THREE.BoxGeometry(1.05, 1.22, 0.32)
        const bag = new THREE.Mesh(bagGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, backMat])
        bag.position.y = -0.15
        group.add(bag)

        const handleGeo = new THREE.TorusGeometry(0.26, 0.032, 12, 32, Math.PI)
        const handle1 = new THREE.Mesh(handleGeo, sideMat)
        handle1.position.set(0, 0.46, 0.11)
        const handle2 = new THREE.Mesh(handleGeo, sideMat)
        handle2.position.set(0, 0.46, -0.11)
        group.add(handle1, handle2)
        createdGeos.push(bagGeo, handleGeo)
        createdMats.push(sideMat, frontMat, backMat)
      } else {
        // Sculpted 3D Apparel (T-Shirt / Polo / Hoodie / Sweatshirt)
        const torsoTex = await buildTorsoTexture(baseColor, layers)
        const sleeveTex = await buildSingleFaceTexture(baseColor, layers, 'sleeve')
        if (!alive) {
          torsoTex.dispose()
          sleeveTex.dispose()
          return
        }
        createdTextures.push(torsoTex, sleeveTex)

        const baseMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(baseColor),
          roughness: 0.85,
          metalness: 0.03,
        })
        const torsoMat = new THREE.MeshStandardMaterial({
          map: torsoTex,
          roughness: 0.85,
          metalness: 0.03,
        })
        const sleeveMat = new THREE.MeshStandardMaterial({
          map: sleeveTex,
          roughness: 0.85,
          metalness: 0.03,
        })

        // Torso
        const torsoGeo = new THREE.CylinderGeometry(0.5, 0.46, 1.35, 48, 8, false)
        const torso = new THREE.Mesh(torsoGeo, [torsoMat, baseMat, baseMat])
        torso.scale.set(1.18, 1, 0.62)
        torso.position.y = -0.08
        group.add(torso)

        // Collar ring
        const collarGeo = new THREE.TorusGeometry(0.24, 0.04, 14, 36)
        const collar = new THREE.Mesh(collarGeo, baseMat)
        collar.rotation.x = Math.PI / 2
        collar.scale.set(1.05, 0.82, 1)
        collar.position.set(0, 0.59, 0.01)
        group.add(collar)

        // Left & Right sleeves
        const isLong = kind === 'hoodie' || kind === 'sweatshirt'
        const sleeveLen = isLong ? 0.92 : 0.48
        const sleeveGeo = new THREE.CylinderGeometry(0.16, 0.13, sleeveLen, 24)

        const leftSleeve = new THREE.Mesh(sleeveGeo, sleeveMat)
        leftSleeve.position.set(isLong ? -0.78 : -0.66, isLong ? 0.14 : 0.34, 0)
        leftSleeve.rotation.z = isLong ? -0.46 : -0.78
        group.add(leftSleeve)

        const rightSleeve = new THREE.Mesh(sleeveGeo, baseMat)
        rightSleeve.position.set(isLong ? 0.78 : 0.66, isLong ? 0.14 : 0.34, 0)
        rightSleeve.rotation.z = isLong ? 0.46 : 0.78
        group.add(rightSleeve)

        createdGeos.push(torsoGeo, collarGeo, sleeveGeo)
        createdMats.push(baseMat, torsoMat, sleeveMat)

        if (kind === 'hoodie') {
          const hoodGeo = new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.65)
          const hood = new THREE.Mesh(hoodGeo, baseMat)
          hood.position.set(0, 0.66, -0.14)
          hood.rotation.x = -0.45
          group.add(hood)

          const pocketGeo = new THREE.BoxGeometry(0.56, 0.3, 0.12)
          const pocket = new THREE.Mesh(pocketGeo, baseMat)
          pocket.position.set(0, -0.42, 0.27)
          group.add(pocket)
          createdGeos.push(hoodGeo, pocketGeo)
        }
      }
    }

    buildMesh()

    let rafId = 0
    const animate = () => {
      if (!alive) return
      rafId = requestAnimationFrame(animate)
      controls.autoRotate = autoRotateRef.current
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!container || !alive) return
      const w = container.clientWidth || 500
      const h = container.clientHeight || 520
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const observer = new ResizeObserver(handleResize)
    observer.observe(container)

    return () => {
      alive = false
      cancelAnimationFrame(rafId)
      observer.disconnect()
      controls.dispose()
      createdTextures.forEach((t) => t.dispose())
      createdGeos.forEach((g) => g.dispose())
      createdMats.forEach((m) => m.dispose())
      shadowGeo.dispose()
      shadowMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [kind, baseColor, layers])

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 0.25, 3.6)
      controlsRef.current.target.set(0, 0, 0)
      controlsRef.current.update()
    }
  }

  return (
    <div className="relative w-full">
      <div
        ref={mountRef}
        className="w-full h-[460px] sm:h-[520px] cursor-grab active:cursor-grabbing rounded-xl"
        style={{ backgroundColor: 'transparent' }}
        aria-label="Interactive 3D Garment Viewer"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 px-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border transition-colors ${
              autoRotate
                ? 'bg-[#18181B] text-[#F2EFE9] border-[#18181B]'
                : 'bg-white/55 text-[#18181B] border-black/15 hover:bg-white'
            }`}
          >
            <RotateCw size={11} />
            Auto-Rotate
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border border-black/15 bg-white/55 text-[#18181B] hover:bg-white transition-colors"
          >
            <RotateCcw size={11} />
            Reset View
          </button>
        </div>

        <button
          type="button"
          onClick={onBackTo2D}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#E03E36] text-white hover:bg-[#c8322b] transition-colors"
        >
          <Box size={11} />
          Back to 2D Studio
        </button>
      </div>
      <div className="sr-only">{stageTone}</div>
    </div>
  )
}
