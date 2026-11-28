'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import Konva from 'konva'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config'
import type { CustomLayer, PrintArea } from './types'

export interface StudioCanvasHandle {
  exportPng: () => string | null
}

interface StudioCanvasProps {
  mockupSrc: string
  baseColor: string
  printArea: PrintArea
  layers: CustomLayer[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onUpdateLayer: (id: string, patch: Partial<CustomLayer>, recordHistory?: boolean) => void
}

function useLoadedImage(src?: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    let alive = true
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      if (alive) setImg(image)
    }
    image.onerror = () => {
      if (alive) setImg(null)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img
}

/**
 * Tints a backgroundless garment mockup using a two-pass mask + multiply shading approach:
 * 1. Fill only the garment silhouette (source-in) with `baseColor`
 * 2. Overlay the original mockup with `multiply` so folds, seams, and shadows remain natural
 */
function useTintedMockup(mockupImg: HTMLImageElement | null, baseColor: string) {
  const [tinted, setTinted] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!mockupImg) {
      setTinted(null)
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = CANVAS_WIDTH
    canvas.height = CANVAS_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.drawImage(mockupImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Pass 1: Mask base color strictly to garment silhouette
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = baseColor
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Pass 2: Multiply original shading/folds over the colored silhouette
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.72
    ctx.drawImage(mockupImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Pass 3: Re-clip to silhouette alpha
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mockupImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.globalCompositeOperation = 'source-over'

    setTinted(canvas)
  }, [mockupImg, baseColor])

  return tinted
}

/** Builds a faint vertical-flipped floor reflection masked with a fade-out gradient. */
function useFloorReflection(tintedMockup: HTMLCanvasElement | null) {
  const [reflection, setReflection] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!tintedMockup) {
      setReflection(null)
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = CANVAS_WIDTH
    canvas.height = CANVAS_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.save()
    ctx.translate(0, CANVAS_HEIGHT)
    ctx.scale(1, -1)
    ctx.drawImage(tintedMockup, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.restore()

    ctx.globalCompositeOperation = 'destination-in'
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
    grad.addColorStop(0, 'rgba(0,0,0,0.22)')
    grad.addColorStop(0.28, 'rgba(0,0,0,0)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.globalCompositeOperation = 'source-over'

    setReflection(canvas)
  }, [tintedMockup])

  return reflection
}

const StudioCanvas = forwardRef<StudioCanvasHandle, StudioCanvasProps>(function StudioCanvas(
  { mockupSrc, baseColor, printArea, layers, selectedId, onSelect, onUpdateLayer },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stageHostRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage | null>(null)
  const mockupNodeRef = useRef<Konva.Image | null>(null)
  const reflectionNodeRef = useRef<Konva.Image | null>(null)
  const guideRef = useRef<Konva.Rect | null>(null)
  const snapVRef = useRef<Konva.Line | null>(null)
  const snapHRef = useRef<Konva.Line | null>(null)
  const clipGroupRef = useRef<Konva.Group | null>(null)
  const printAreaRef = useRef<PrintArea>(printArea)
  printAreaRef.current = printArea
  const transformerRef = useRef<Konva.Transformer | null>(null)
  const nodeMapRef = useRef<Map<string, Konva.Shape>>(new Map())
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map())

  const onSelectRef = useRef(onSelect)
  const onUpdateLayerRef = useRef(onUpdateLayer)
  onSelectRef.current = onSelect
  onUpdateLayerRef.current = onUpdateLayer

  const [scale, setScale] = useState(1)
  const [imageTick, setImageTick] = useState(0)

  const mockupImg = useLoadedImage(mockupSrc)
  const tintedMockup = useTintedMockup(mockupImg, baseColor)
  const floorReflection = useFloorReflection(tintedMockup)

  // Responsive scaling inside center panel
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateScale = () => {
      const w = el.clientWidth
      if (!w) return
      const next = Math.min(1, w / CANVAS_WIDTH)
      setScale(next)
    }
    updateScale()
    const observer = new ResizeObserver(updateScale)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Initialize imperative Konva Stage once
  useEffect(() => {
    const host = stageHostRef.current
    if (!host) return

    const stage = new Konva.Stage({
      container: host,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
    })

    const layer = new Konva.Layer()
    stage.add(layer)

    const bgHit = new Konva.Rect({
      name: 'bg-hit',
      x: 0,
      y: 0,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      fill: 'transparent',
    })
    layer.add(bgHit)

    const reflectionNode = new Konva.Image({
      name: 'bg-hit',
      image: undefined,
      x: 0,
      y: CANVAS_HEIGHT * 0.78,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      listening: false,
    })
    layer.add(reflectionNode)

    const mockupNode = new Konva.Image({
      name: 'bg-hit',
      image: undefined,
      x: 0,
      y: 0,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      shadowColor: 'rgba(0, 0, 0, 0.28)',
      shadowBlur: 22,
      shadowOffsetY: 10,
    })
    layer.add(mockupNode)

    const guide = new Konva.Rect({
      name: 'bg-hit',
      x: printArea.x,
      y: printArea.y,
      width: printArea.width,
      height: printArea.height,
      stroke: 'rgba(224, 62, 54, 0.65)',
      strokeWidth: 1.5,
      dash: [6, 5],
      cornerRadius: 6,
    })
    layer.add(guide)

    const clipGroup = new Konva.Group({
      clipX: printArea.x,
      clipY: printArea.y,
      clipWidth: printArea.width,
      clipHeight: printArea.height,
    })
    layer.add(clipGroup)

    const snapV = new Konva.Line({
      points: [printArea.x + printArea.width / 2, printArea.y, printArea.x + printArea.width / 2, printArea.y + printArea.height],
      stroke: '#E03E36',
      strokeWidth: 1,
      dash: [4, 3],
      visible: false,
      listening: false,
    })
    const snapH = new Konva.Line({
      points: [printArea.x, printArea.y + printArea.height / 2, printArea.x + printArea.width, printArea.y + printArea.height / 2],
      stroke: '#E03E36',
      strokeWidth: 1,
      dash: [4, 3],
      visible: false,
      listening: false,
    })
    layer.add(snapV)
    layer.add(snapH)

    const transformer = new Konva.Transformer({
      anchorStroke: '#E2C15A',
      anchorFill: '#0B0B0E',
      anchorSize: 8,
      borderStroke: '#E2C15A',
      borderDash: [4, 3],
      rotateAnchorOffset: 24,
      keepRatio: false,
      boundBoxFunc: (oldBox, newBox) => {
        if (newBox.width < 16 || newBox.height < 16) return oldBox
        return newBox
      },
    })
    layer.add(transformer)

    const handleDeselect = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (e.target === stage || e.target.name() === 'bg-hit') {
        onSelectRef.current(null)
      }
    }
    stage.on('mousedown touchstart', handleDeselect)

    stageRef.current = stage
    reflectionNodeRef.current = reflectionNode
    mockupNodeRef.current = mockupNode
    guideRef.current = guide
    snapVRef.current = snapV
    snapHRef.current = snapH
    clipGroupRef.current = clipGroup
    transformerRef.current = transformer

    return () => {
      stage.destroy()
      stageRef.current = null
      reflectionNodeRef.current = null
      mockupNodeRef.current = null
      guideRef.current = null
      snapVRef.current = null
      snapHRef.current = null
      clipGroupRef.current = null
      transformerRef.current = null
      nodeMapRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync stage dimensions & scale
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    stage.width(CANVAS_WIDTH * scale)
    stage.height(CANVAS_HEIGHT * scale)
    stage.scale({ x: scale, y: scale })
    stage.batchDraw()
  }, [scale])

  // Sync tinted mockup image + floor reflection
  useEffect(() => {
    const mockupNode = mockupNodeRef.current
    const reflNode = reflectionNodeRef.current
    if (mockupNode) {
      mockupNode.image(tintedMockup ?? undefined)
    }
    if (reflNode) {
      reflNode.image(floorReflection ?? undefined)
    }
    mockupNode?.getLayer()?.batchDraw()
  }, [tintedMockup, floorReflection])

  // Sync print area guide & clip bounds
  useEffect(() => {
    const guide = guideRef.current
    const clipGroup = clipGroupRef.current
    if (!guide || !clipGroup) return
    guide.setAttrs({
      x: printArea.x,
      y: printArea.y,
      width: printArea.width,
      height: printArea.height,
    })
    clipGroup.clip({
      x: printArea.x,
      y: printArea.y,
      width: printArea.width,
      height: printArea.height,
    })
    guide.getLayer()?.batchDraw()
  }, [printArea])

  // Preload artwork images for visible image layers
  useEffect(() => {
    let alive = true
    layers.forEach((layer) => {
      if (layer.type !== 'image' || !layer.src) return
      if (imageCacheRef.current.has(layer.src)) return
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (!alive) return
        imageCacheRef.current.set(layer.src!, img)
        setImageTick((t) => t + 1)
      }
      img.src = layer.src
    })
    return () => {
      alive = false
    }
  }, [layers])

  // Sync custom layers inside clipped group
  useEffect(() => {
    const clipGroup = clipGroupRef.current
    const transformer = transformerRef.current
    if (!clipGroup) return

    clipGroup.destroyChildren()
    nodeMapRef.current.clear()

    const visibleLayers = layers.filter((l) => l.visible)
    visibleLayers.forEach((item) => {
      let node: Konva.Shape | null = null

      if (item.type === 'text') {
        const styleParts = [
          item.fontWeight === 'bold' || !item.fontWeight ? 'bold' : '',
          item.fontStyle === 'italic' ? 'italic' : '',
        ].filter(Boolean)
        node = new Konva.Text({
          text: item.text || 'TEXT',
          x: item.x,
          y: item.y,
          fontFamily: item.fontFamily || 'Space Grotesk',
          fontSize: item.fontSize || 24,
          fontStyle: styleParts.join(' ') || 'normal',
          fill: item.fill || '#F2EFE9',
          scaleX: item.scaleX,
          scaleY: item.scaleY,
          rotation: item.rotation,
          draggable: !item.locked,
        })
      } else if (item.type === 'image' && item.src) {
        const img = imageCacheRef.current.get(item.src)
        if (img) {
          node = new Konva.Image({
            image: img,
            x: item.x,
            y: item.y,
            width: item.width || 120,
            height: item.height || 120,
            scaleX: item.scaleX,
            scaleY: item.scaleY,
            rotation: item.rotation,
            draggable: !item.locked,
          })
        }
      }

      if (!node) return

      node.on('click tap', () => {
        onSelectRef.current(item.id)
      })
      node.on('dragmove', () => {
        const pa = printAreaRef.current
        const box = node!.getClientRect({ relativeTo: clipGroup })
        const cx = box.x + box.width / 2
        const cy = box.y + box.height / 2
        const paCx = pa.x + pa.width / 2
        const paCy = pa.y + pa.height / 2
        const snapThresh = 7

        const snapV = snapVRef.current
        const snapH = snapHRef.current

        if (Math.abs(cx - paCx) < snapThresh) {
          node!.x(node!.x() + (paCx - cx))
          if (snapV) {
            snapV.points([paCx, pa.y, paCx, pa.y + pa.height])
            snapV.visible(true)
          }
        } else {
          snapV?.visible(false)
        }

        if (Math.abs(cy - paCy) < snapThresh) {
          node!.y(node!.y() + (paCy - cy))
          if (snapH) {
            snapH.points([pa.x, paCy, pa.x + pa.width, paCy])
            snapH.visible(true)
          }
        } else {
          snapH?.visible(false)
        }
      })
      node.on('dragend', () => {
        snapVRef.current?.visible(false)
        snapHRef.current?.visible(false)
        onUpdateLayerRef.current(item.id, { x: node!.x(), y: node!.y() }, true)
      })
      node.on('transformend', () => {
        onUpdateLayerRef.current(
          item.id,
          {
            x: node!.x(),
            y: node!.y(),
            scaleX: node!.scaleX(),
            scaleY: node!.scaleY(),
            rotation: node!.rotation(),
          },
          true
        )
      })

      clipGroup.add(node)
      nodeMapRef.current.set(item.id, node)
    })

    if (transformer) {
      const selectedItem = visibleLayers.find((l) => l.id === selectedId)
      const selectedNode =
        selectedId && selectedItem && !selectedItem.locked ? nodeMapRef.current.get(selectedId) : undefined
      transformer.nodes(selectedNode ? [selectedNode] : [])
    }

    clipGroup.getLayer()?.batchDraw()
  }, [layers, selectedId, imageTick])

  useImperativeHandle(ref, () => ({
    exportPng: () => {
      const stage = stageRef.current
      if (!stage) return null
      const guide = guideRef.current
      const tr = transformerRef.current
      const refl = reflectionNodeRef.current
      const prevGuide = guide?.visible() ?? true
      const prevTr = tr?.visible() ?? true
      const prevRefl = refl?.visible() ?? true
      guide?.visible(false)
      tr?.visible(false)
      refl?.visible(false)
      stage.draw()
      const dataUrl = stage.toDataURL({ pixelRatio: 1.5, mimeType: 'image/png' })
      guide?.visible(prevGuide)
      tr?.visible(prevTr)
      refl?.visible(prevRefl)
      stage.draw()
      return dataUrl
    },
  }))

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div
        ref={stageHostRef}
        style={{ width: CANVAS_WIDTH * scale, height: CANVAS_HEIGHT * scale }}
      />
    </div>
  )
})

export default StudioCanvas
