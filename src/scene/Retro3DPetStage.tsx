import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { CARE_ACTION_CONFIG } from '../config/balance'
import { INCIDENT_BY_ID } from '../config/pets'
import type {
  ActionSignal,
  CareAction,
  GrowthStageId,
  IncidentId,
  KeepsakeId,
  PersonalityId,
  PetMood,
  ThemeDefinition,
} from '../game/types'
import type { PetRendererProps } from './PetRenderer'

const CARE_ACTIONS = new Set<CareAction>([
  'feed',
  'play',
  'wash',
  'rest',
  'medicine',
  'cuddle',
  'explore',
])

const isCareAction = (action: ActionSignal): action is CareAction => (
  action !== null && CARE_ACTIONS.has(action as CareAction)
)

const POOP_POSITIONS: readonly [number, number, number][] = [
  [-1.18, -0.58, 0.56],
  [1.16, -0.58, 0.45],
  [-1.42, -0.58, -0.18],
  [1.38, -0.58, -0.25],
]

/* ---------------- Shared Low-Poly Props ---------------- */

function Heart3D({ position, scale = 1, color = '#ff6b8b' }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale} rotation={[0, 0, Math.PI]}>
      <mesh position={[-0.08, 0, 0]}>
        <icosahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial color={color} flatShading roughness={0.5} />
      </mesh>
      <mesh position={[0.08, 0, 0]}>
        <icosahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial color={color} flatShading roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <coneGeometry args={[0.18, 0.3, 4]} />
        <meshStandardMaterial color={color} flatShading roughness={0.5} />
      </mesh>
    </group>
  )
}

function PoopCoil({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} scale={0.68}>
      <mesh castShadow position={[0, 0.08, 0]}>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#7a4c2e" flatShading roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 0.25, 0]}>
        <dodecahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial color="#8c5a37" flatShading roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 0.4, 0]}>
        <coneGeometry args={[0.1, 0.2, 6]} />
        <meshStandardMaterial color="#6e4328" flatShading roughness={0.8} />
      </mesh>
    </group>
  )
}

function LowPolyEgg({ accent, reducedMotion, onPlay }: { accent: string; reducedMotion: boolean; onPlay: () => void }) {
  const eggRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!eggRef.current || reducedMotion) return
    const t = state.clock.elapsedTime
    eggRef.current.rotation.z = Math.sin(t * 2.1) * 0.09 + Math.sin(t * 5.2) * 0.025
    eggRef.current.position.y = 0.05 + Math.abs(Math.sin(t * 1.8)) * 0.06
  })

  return (
    <group position={[0, -0.58, 0.15]}>
      {/* Woven cozy nest ring */}
      <mesh receiveShadow castShadow position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.15, 6, 10]} />
        <meshStandardMaterial color="#a67547" flatShading roughness={0.9} />
      </mesh>
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.56, 0.58, 0.1, 8]} />
        <meshStandardMaterial color="#8c5f38" flatShading roughness={0.95} />
      </mesh>

      {/* Faceted egg */}
      <group
        ref={eggRef}
        position={[0, 0.05, 0]}
        onClick={(event) => { event.stopPropagation(); onPlay() }}
        onPointerEnter={() => { document.body.style.cursor = 'pointer' }}
        onPointerLeave={() => { document.body.style.cursor = 'default' }}
      >
        <mesh castShadow position={[0, 0.62, 0]} scale={[0.88, 1.18, 0.88]}>
          <icosahedronGeometry args={[0.6, 1]} />
          <meshStandardMaterial color="#fff6e0" flatShading roughness={0.48} />
        </mesh>
        {/* Faceted spots */}
        <mesh position={[-0.22, 0.82, 0.44]} scale={[1.1, 0.9, 0.45]}>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial color={accent} flatShading roughness={0.5} />
        </mesh>
        <mesh position={[0.24, 0.48, 0.46]} scale={[0.95, 1.15, 0.45]}>
          <dodecahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color={accent} flatShading roughness={0.5} />
        </mesh>
        <mesh position={[0.04, 1.06, 0.34]} scale={[1, 0.8, 0.45]}>
          <dodecahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial color={accent} flatShading roughness={0.5} />
        </mesh>
        <mesh position={[-0.3, 0.45, -0.35]} scale={[1, 0.9, 0.45]}>
          <dodecahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color={accent} flatShading roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

function SleepZBlocks({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current || reducedMotion) return
    const t = state.clock.elapsedTime
    ref.current.children.forEach((child, i) => {
      const phase = (t * 0.65 + i * 0.33) % 1
      child.position.y = 0.85 + phase * 1.15
      child.position.x = 0.68 + Math.sin(phase * Math.PI * 2) * 0.14 + i * 0.12
      child.scale.setScalar(0.55 + Math.sin(phase * Math.PI) * 0.45)
    })
  })
  return (
    <group ref={ref}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0.7, 1 + i * 0.35, 0.2]}>
          <mesh>
            <boxGeometry args={[0.2, 0.05, 0.05]} />
            <meshStandardMaterial color="#fff0a8" emissive="#ffd966" emissiveIntensity={0.6} flatShading />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.24, 0.05, 0.05]} />
            <meshStandardMaterial color="#fff0a8" emissive="#ffd966" emissiveIntensity={0.6} flatShading />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[0.2, 0.05, 0.05]} />
            <meshStandardMaterial color="#fff0a8" emissive="#ffd966" emissiveIntensity={0.6} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function SickOrbit({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current || reducedMotion) return
    ref.current.rotation.y = state.clock.elapsedTime * 2.1
    ref.current.position.y = 1.28 + Math.sin(state.clock.elapsedTime * 2.8) * 0.05
  })
  return (
    <group ref={ref} position={[0, 1.28, 0]}>
      {[0, 1, 2].map((i) => {
        const angle = (i * Math.PI * 2) / 3
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.48, 0, Math.sin(angle) * 0.48]} rotation={[0, angle, Math.PI / 4]}>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color="#a6f07e" emissive="#5ec94f" emissiveIntensity={0.6} flatShading />
          </mesh>
        )
      })}
    </group>
  )
}

function Wearable3D({ itemId }: { itemId: KeepsakeId | null }) {
  if (itemId === 'star-ribbon') {
    return (
      <group position={[-0.44, 0.62, 0.56]} rotation={[0, 0.25, -0.2]}>
        <mesh position={[-0.12, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.12, 0.24, 4]} />
          <meshStandardMaterial color="#ff6f91" flatShading />
        </mesh>
        <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.12, 0.24, 4]} />
          <meshStandardMaterial color="#ff6f91" flatShading />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.08, 0]} />
          <meshStandardMaterial color="#ffe484" emissive="#ffcb47" emissiveIntensity={0.35} flatShading />
        </mesh>
      </group>
    )
  }
  if (itemId === 'sprout-crown') {
    return (
      <group position={[0, 0.94, 0]}>
        <mesh position={[0, 0.08, 0]}>
          <torusGeometry args={[0.28, 0.04, 5, 8]} />
          <meshStandardMaterial color="#588f50" flatShading />
        </mesh>
        {[-0.22, 0, 0.22].map((x, idx) => (
          <mesh key={x} position={[x, 0.2, idx === 1 ? 0.14 : 0]} rotation={[0.2, 0, -x * 1.4]}>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color={idx === 1 ? '#ffd86b' : '#8ed175'} flatShading />
          </mesh>
        ))}
      </group>
    )
  }
  if (itemId === 'moon-charm') {
    return (
      <mesh position={[0, -0.18, 0.74]} rotation={[0, 0, 0.45]}>
        <torusGeometry args={[0.14, 0.036, 6, 12, Math.PI * 1.45]} />
        <meshStandardMaterial color="#ffe694" emissive="#ffd15c" emissiveIntensity={0.45} flatShading />
      </mesh>
    )
  }
  return null
}

function RoomKeepsake3D({ itemId, accent }: { itemId: KeepsakeId | null; accent: string }) {
  if (itemId === 'memory-lantern') {
    return (
      <group position={[1.38, -0.35, -0.45]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color="#fff0a8" emissive="#ffc847" emissiveIntensity={0.7} flatShading />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.04, 0.16, 0.16, 6]} />
          <meshStandardMaterial color="#4a3840" flatShading />
        </mesh>
      </group>
    )
  }
  if (itemId === 'tiny-garden') {
    return (
      <group position={[1.35, -0.58, -0.38]}>
        {[-0.2, 0, 0.2].map((x, idx) => (
          <group key={x} position={[x, 0, idx === 1 ? 0.12 : 0]}>
            <mesh castShadow position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.025, 0.035, 0.32, 5]} />
              <meshStandardMaterial color="#5ca35d" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.36, 0]}>
              <dodecahedronGeometry args={[0.11, 0]} />
              <meshStandardMaterial color={idx === 1 ? accent : '#ff9ca4'} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    )
  }
  if (itemId === 'dream-mobile') {
    return (
      <group position={[1.28, 1.08, -0.55]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.025, 5, 10]} />
          <meshStandardMaterial color={accent} flatShading />
        </mesh>
        {[-0.2, 0, 0.2].map((x, idx) => (
          <mesh key={x} position={[x, -0.28 - idx * 0.06, 0]}>
            <octahedronGeometry args={[0.08, 0]} />
            <meshStandardMaterial color="#fff0a8" emissive="#ffd86b" emissiveIntensity={0.45} flatShading />
          </mesh>
        ))}
      </group>
    )
  }
  return null
}

function Incident3D({ incidentId, reducedMotion }: { incidentId: IncidentId | null; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current || reducedMotion) return
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 2.2) * 0.08
  })

  if (!incidentId) return null
  if (incidentId === 'static-cloud') {
    return (
      <group ref={ref} position={[-1.08, 1.15, 0.1]}>
        {[-0.2, 0, 0.2].map((x, idx) => (
          <mesh key={x} position={[x, idx === 1 ? 0.1 : 0, 0]}>
            <icosahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color="#9e93b5" flatShading roughness={0.85} />
          </mesh>
        ))}
      </group>
    )
  }
  if (incidentId === 'tangled-sprout') {
    return (
      <group ref={ref} position={[0, -0.45, 0.55]}>
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.68, 0.045, 5, 12]} />
          <meshStandardMaterial color="#6fa863" flatShading />
        </mesh>
      </group>
    )
  }
  return (
    <group ref={ref} position={[1.05, 0.9, 0.15]}>
      <mesh rotation={[0.4, 0.6, Math.PI / 4]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#9ef6ff" emissive="#5adfff" emissiveIntensity={0.7} flatShading />
      </mesh>
    </group>
  )
}

function ActionBurst3D({ action, color, reducedMotion }: { action: CareAction; color: string; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const elapsed = useRef(0)

  useFrame((_, delta) => {
    if (!ref.current) return
    elapsed.current += delta
    const t = Math.min(1, elapsed.current / 1.5)
    const lift = reducedMotion ? 0.15 : Math.sin(t * Math.PI) * 0.65
    ref.current.position.y = lift
    ref.current.rotation.y += reducedMotion ? 0 : delta * 2.2
    const scale = 0.75 + Math.sin(t * Math.PI) * 0.45
    ref.current.scale.setScalar(scale)
  })

  return (
    <group ref={ref} position={[0, 0.25, 0.45]}>
      {action === 'feed' && (
        <group position={[0.48, 0.22, 0.4]}>
          <mesh castShadow>
            <coneGeometry args={[0.24, 0.34, 3]} />
            <meshStandardMaterial color="#fff8e8" flatShading />
          </mesh>
          <mesh position={[0, -0.1, 0.05]}>
            <boxGeometry args={[0.22, 0.14, 0.22]} />
            <meshStandardMaterial color="#2a3a2d" flatShading />
          </mesh>
        </group>
      )}
      {action === 'play' && [-0.65, 0.65, 0].map((x, idx) => (
        <mesh key={x} position={[x, 0.6 + (idx === 2 ? 0.45 : 0), 0.2]} rotation={[0.4, idx, 0.3]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color={idx === 2 ? '#ffe57a' : color} emissive={color} emissiveIntensity={0.45} flatShading />
        </mesh>
      ))}
      {action === 'wash' && [-0.55, -0.25, 0.45, 0.25].map((x, idx) => (
        <mesh key={idx} position={[x, 0.3 + idx * 0.24, 0.35]}>
          <icosahedronGeometry args={[0.12 + (idx % 2) * 0.04, 1]} />
          <meshStandardMaterial color="#c4f8ff" transparent opacity={0.72} roughness={0.18} />
        </mesh>
      ))}
      {action === 'medicine' && [-0.45, 0, 0.45].map((x, idx) => (
        <group key={x} position={[x, 0.4 + idx * 0.2, 0.25]}>
          <mesh>
            <boxGeometry args={[0.08, 0.26, 0.08]} />
            <meshStandardMaterial color="#7ef29b" emissive="#40c96a" emissiveIntensity={0.6} flatShading />
          </mesh>
          <mesh>
            <boxGeometry args={[0.26, 0.08, 0.08]} />
            <meshStandardMaterial color="#7ef29b" emissive="#40c96a" emissiveIntensity={0.6} flatShading />
          </mesh>
        </group>
      ))}
      {action === 'cuddle' && (
        <>
          <Heart3D position={[-0.4, 0.62, 0.3]} scale={0.78} />
          <Heart3D position={[0.42, 0.78, 0.25]} scale={0.65} />
          <Heart3D position={[0, 1.08, 0.1]} scale={0.55} />
        </>
      )}
      {action === 'explore' && (
        <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.72, 0.04, 5, 16]} />
          <meshStandardMaterial color="#ffe070" emissive="#ffb938" emissiveIntensity={0.4} flatShading />
        </mesh>
      )}
      {action === 'rest' && (
        <mesh position={[0.55, 0.85, 0.2]} rotation={[0, 0, 0.5]}>
          <torusGeometry args={[0.24, 0.06, 6, 14, Math.PI * 1.4]} />
          <meshStandardMaterial color="#fff0a8" emissive="#ffcf54" emissiveIntensity={0.6} flatShading />
        </mesh>
      )}
    </group>
  )
}

/* ---------------- PS1/PS2 Low-Poly Pet Models ---------------- */

interface PetModelProps {
  mood: PetMood
  accent: string
  shellDark: string
  effectColor: string
  lastAction: ActionSignal
  actionNonce: number
  reducedMotion: boolean
  personality: PersonalityId
  growthStage: GrowthStageId
  isSleeping: boolean
  isSick: boolean
  isDead: boolean
  wearableId: KeepsakeId | null
  onPlay: () => void
}

function LowPolyPet({
  mood,
  accent,
  shellDark,
  effectColor,
  lastAction,
  actionNonce,
  reducedMotion,
  personality,
  growthStage,
  isSleeping,
  isSick,
  isDead,
  wearableId,
  onPlay,
}: PetModelProps) {
  const rigRef = useRef<THREE.Group>(null)
  const leftWingRef = useRef<THREE.Mesh>(null)
  const rightWingRef = useRef<THREE.Mesh>(null)
  const sproutRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const leftEyeRef = useRef<THREE.Mesh>(null)
  const rightEyeRef = useRef<THREE.Mesh>(null)
  const actionElapsed = useRef(10)
  const [burstAction, setBurstAction] = useState<CareAction | null>(null)

  useEffect(() => {
    if (!isCareAction(lastAction) || isDead || actionNonce === 0) return
    actionElapsed.current = 0
    setBurstAction(lastAction)
    const timer = window.setTimeout(() => setBurstAction(null), 1_550)
    return () => window.clearTimeout(timer)
  }, [actionNonce, lastAction, isDead])

  useFrame((state, delta) => {
    if (!rigRef.current) return
    const t = state.clock.elapsedTime
    actionElapsed.current += delta

    const stageBaseScale = growthStage === 'luminary' ? 1.06 : growthStage === 'bloom' ? 0.98 : 0.88
    const motion = reducedMotion ? 0 : 1
    const actionT = burstAction ? Math.min(1, actionElapsed.current / 0.85) : 1
    const bounce = burstAction === 'play' || burstAction === 'medicine'
      ? Math.sin(actionT * Math.PI) * 0.55 * motion
      : 0
    const spin = burstAction === 'play' ? actionT * Math.PI * 2 * motion : 0
    const shake = burstAction === 'wash' || burstAction === 'explore'
      ? Math.sin(actionT * Math.PI * 6) * 0.14 * (1 - actionT) * motion
      : 0

    const idleY = isDead
      ? 0.42 + Math.sin(t * 1.4) * 0.12 * motion
      : isSleeping
        ? -0.06 + Math.sin(t * 1.2) * 0.02 * motion
        : 0.14 + Math.abs(Math.sin(t * 2.1)) * 0.07 * motion

    rigRef.current.position.y = THREE.MathUtils.damp(rigRef.current.position.y, idleY + bounce, 12, delta)
    rigRef.current.rotation.y = THREE.MathUtils.damp(
      rigRef.current.rotation.y,
      spin + (isSleeping || isDead ? 0 : Math.sin(t * 0.65) * 0.12 * motion),
      10,
      delta,
    )
    rigRef.current.rotation.z = THREE.MathUtils.damp(
      rigRef.current.rotation.z,
      (isSleeping ? -0.08 : 0) + (isSick ? Math.sin(t * 2.4) * 0.08 * motion : 0) + shake,
      10,
      delta,
    )

    const breath = isSleeping ? Math.sin(t * 1.2) * 0.03 * motion : Math.sin(t * 2.1) * 0.025 * motion
    const squish = burstAction === 'cuddle' ? Math.sin(actionT * Math.PI) * 0.12 : 0
    rigRef.current.scale.set(
      stageBaseScale + squish - breath * 0.5,
      stageBaseScale - squish + breath,
      stageBaseScale + squish * 0.5,
    )

    if (leftWingRef.current && rightWingRef.current) {
      const flap = Math.sin(t * 4.5) * 0.35 * motion
      leftWingRef.current.rotation.y = -0.35 + flap
      rightWingRef.current.rotation.y = 0.35 - flap
    }

    if (sproutRef.current) {
      sproutRef.current.rotation.z = Math.sin(t * 2.6) * 0.16 * motion
    }

    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.7 * motion
      haloRef.current.position.y = 1.18 + Math.sin(t * 2) * 0.05 * motion
    }

    const blink = !isSleeping && !isSick && !isDead && Math.sin(t * 0.9) + Math.sin(t * 0.37) > 1.85
    const eyeY = isSleeping || isDead || blink ? 0.12 : isSick ? 0.45 : mood === 'radiant' ? 1.14 : 1
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.damp(leftEyeRef.current.scale.y, eyeY, 18, delta)
      rightEyeRef.current.scale.y = THREE.MathUtils.damp(rightEyeRef.current.scale.y, eyeY, 18, delta)
    }
  })

  const bodyColor = isDead ? '#dbe4f0' : isSick ? '#9cc282' : accent
  const bellyColor = isDead ? '#eef3fa' : isSick ? '#cae0b8' : '#fff5de'
  const trimColor = isDead ? '#b8c6db' : isSick ? '#719959' : shellDark
  const smiling = !isDead && !isSick && (mood === 'happy' || mood === 'radiant' || isSleeping)

  return (
    <group
      onClick={(event) => { event.stopPropagation(); onPlay() }}
      onPointerEnter={() => { document.body.style.cursor = 'pointer' }}
      onPointerLeave={() => { document.body.style.cursor = 'default' }}
    >
      <group ref={rigRef} position={[0, 0.14, 0]}>
        {/* Main faceted low-poly body (Chao / PS2 silhouette) */}
        <mesh castShadow position={[0, 0.16, 0]} scale={[1.02, 1.06, 0.92]}>
          <icosahedronGeometry args={[0.74, 1]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.55} transparent={isDead} opacity={isDead ? 0.72 : 1} />
        </mesh>

        {/* Soft cream belly patch */}
        <mesh position={[0, -0.04, 0.56]} scale={[0.92, 0.85, 0.35]}>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshStandardMaterial color={bellyColor} flatShading roughness={0.65} transparent={isDead} opacity={isDead ? 0.65 : 1} />
        </mesh>

        {/* Stubby bouncy feet */}
        <mesh castShadow position={[-0.36, -0.56, 0.1]} scale={[1.1, 0.62, 1.28]}>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color={trimColor} flatShading roughness={0.62} transparent={isDead} opacity={isDead ? 0.68 : 1} />
        </mesh>
        <mesh castShadow position={[0.36, -0.56, 0.1]} scale={[1.1, 0.62, 1.28]}>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color={trimColor} flatShading roughness={0.62} transparent={isDead} opacity={isDead ? 0.68 : 1} />
        </mesh>

        {/* Swinging arms */}
        <mesh castShadow position={[-0.72, 0.04, 0.14]} rotation={[0, 0, -0.45]} scale={[0.68, 1.15, 0.7]}>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.55} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh castShadow position={[0.72, 0.04, 0.14]} rotation={[0, 0, 0.45]} scale={[0.68, 1.15, 0.7]}>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.55} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>

        {/* Stage 1: Seedling bobbing 2-leaf sprout */}
        {growthStage === 'seedling' && (
          <group ref={sproutRef} position={[0, 0.88, 0]}>
            <mesh castShadow position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.04, 0.055, 0.3, 5]} />
              <meshStandardMaterial color="#4e8f48" flatShading />
            </mesh>
            <mesh castShadow position={[-0.18, 0.28, 0]} rotation={[0.1, 0, 0.75]} scale={[1.4, 0.42, 0.85]}>
              <dodecahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial color="#6ed169" flatShading />
            </mesh>
            <mesh castShadow position={[0.18, 0.31, 0]} rotation={[0.1, 0, -0.75]} scale={[1.4, 0.42, 0.85]}>
              <dodecahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial color="#8ae077" flatShading />
            </mesh>
          </group>
        )}

        {/* Stage 2 & 3: Sculpted PS2 ears + cute bob-tail */}
        {(growthStage === 'bloom' || growthStage === 'luminary') && (
          <>
            <mesh castShadow position={[-0.46, 0.82, -0.04]} rotation={[0.08, 0.15, 0.34]}>
              <coneGeometry args={[0.25, 0.68, 5]} />
              <meshStandardMaterial color={bodyColor} flatShading roughness={0.55} transparent={isDead} opacity={isDead ? 0.72 : 1} />
            </mesh>
            <mesh position={[-0.44, 0.8, 0.08]} rotation={[0.08, 0.15, 0.34]}>
              <coneGeometry args={[0.12, 0.44, 4]} />
              <meshStandardMaterial color="#ffb0bf" flatShading transparent={isDead} opacity={isDead ? 0.6 : 1} />
            </mesh>
            <mesh castShadow position={[0.46, 0.82, -0.04]} rotation={[0.08, -0.15, -0.34]}>
              <coneGeometry args={[0.25, 0.68, 5]} />
              <meshStandardMaterial color={bodyColor} flatShading roughness={0.55} transparent={isDead} opacity={isDead ? 0.72 : 1} />
            </mesh>
            <mesh position={[0.44, 0.8, 0.08]} rotation={[0.08, -0.15, -0.34]}>
              <coneGeometry args={[0.12, 0.44, 4]} />
              <meshStandardMaterial color="#ffb0bf" flatShading transparent={isDead} opacity={isDead ? 0.6 : 1} />
            </mesh>
            <mesh castShadow position={[0, -0.22, -0.7]}>
              <dodecahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color={bellyColor} flatShading />
            </mesh>
          </>
        )}

        {/* Stage 3: Luminary low-poly wings, halo crown & chest crystal */}
        {growthStage === 'luminary' && !isDead && (
          <>
            <mesh ref={leftWingRef} castShadow position={[-0.64, 0.28, -0.52]} rotation={[0, -0.35, 0.35]} scale={[1.25, 0.8, 0.22]}>
              <octahedronGeometry args={[0.46, 0]} />
              <meshStandardMaterial color="#fff8e0" emissive="#ffe599" emissiveIntensity={0.35} flatShading />
            </mesh>
            <mesh ref={rightWingRef} castShadow position={[0.64, 0.28, -0.52]} rotation={[0, 0.35, -0.35]} scale={[1.25, 0.8, 0.22]}>
              <octahedronGeometry args={[0.46, 0]} />
              <meshStandardMaterial color="#fff8e0" emissive="#ffe599" emissiveIntensity={0.35} flatShading />
            </mesh>
            <mesh ref={haloRef} position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.045, 5, 10]} />
              <meshStandardMaterial color="#ffe47a" emissive="#ffbe3b" emissiveIntensity={0.65} flatShading />
            </mesh>
            <mesh position={[0, -0.14, 0.72]} rotation={[0, 0, Math.PI / 4]}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial
                color={personality === 'curious' ? '#8bf2ff' : personality === 'playful' ? '#ffe066' : '#ff85a2'}
                emissive={personality === 'curious' ? '#40d1ff' : personality === 'playful' ? '#ffb700' : '#ff477e'}
                emissiveIntensity={0.45}
                flatShading
              />
            </mesh>
          </>
        )}

        {/* Classic Mode Passed Angel Halo */}
        {isDead && (
          <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.045, 6, 16]} />
            <meshStandardMaterial color="#fff4bd" emissive="#ffd966" emissiveIntensity={0.85} flatShading />
          </mesh>
        )}

        {/* Expressive Eyes + Highlight Dots */}
        <mesh ref={leftEyeRef} position={[-0.25, 0.28, 0.64]} scale={[1, 1, 0.55]}>
          <dodecahedronGeometry args={[0.115, 0]} />
          <meshStandardMaterial color="#211829" roughness={0.2} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.25, 0.28, 0.64]} scale={[1, 1, 0.55]}>
          <dodecahedronGeometry args={[0.115, 0]} />
          <meshStandardMaterial color="#211829" roughness={0.2} />
        </mesh>
        {!isSleeping && !isDead && (
          <>
            <mesh position={[-0.28, 0.33, 0.71]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0.22, 0.33, 0.71]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </>
        )}

        {/* Mouth */}
        <mesh position={[0, smiling ? 0.16 : 0.08, 0.71]} rotation={[0, 0, smiling ? Math.PI : 0]}>
          <torusGeometry args={[0.085, 0.022, 6, 10, Math.PI]} />
          <meshBasicMaterial color="#3c2330" />
        </mesh>

        {/* Rosy Cheeks */}
        <mesh position={[-0.45, 0.12, 0.56]} scale={[1.3, 0.65, 0.45]}>
          <dodecahedronGeometry args={[0.1, 0]} />
          <meshBasicMaterial color={isSick ? '#93ad80' : '#ff7b93'} transparent opacity={isDead ? 0.2 : 0.68} />
        </mesh>
        <mesh position={[0.45, 0.12, 0.56]} scale={[1.3, 0.65, 0.45]}>
          <dodecahedronGeometry args={[0.1, 0]} />
          <meshBasicMaterial color={isSick ? '#93ad80' : '#ff7b93'} transparent opacity={isDead ? 0.2 : 0.68} />
        </mesh>

        {!isDead && <Wearable3D itemId={wearableId} />}
      </group>

      {isSleeping && !isDead && <SleepZBlocks reducedMotion={reducedMotion} />}
      {isSick && !isDead && <SickOrbit reducedMotion={reducedMotion} />}
      {burstAction && !isDead && (
        <ActionBurst3D key={`${burstAction}-${actionNonce}`} action={burstAction} color={effectColor} reducedMotion={reducedMotion} />
      )}
    </group>
  )
}

/* ---------------- Subtle "Spirit of the Wild" Atmosphere Props ---------------- */

function DistantHills({ skyColor, themeId, isSleeping }: { skyColor: string; themeId: string; isSleeping: boolean }) {
  const hillColor = isSleeping
    ? '#232b45'
    : themeId === 'cyber'
      ? '#231954'
      : themeId === 'moon'
        ? '#586299'
        : themeId === 'sakura'
          ? '#c7b8c9'
          : themeId === 'moss'
            ? '#7fa382'
            : '#7aaea9'

  return (
    <group position={[0, -1.6, -5.6]}>
      {[
        [-4.6, 1.4, -0.8, 2.8, 3.0],
        [-2.2, 1.0, -1.4, 2.4, 2.4],
        [0.4, 1.65, -2.0, 3.2, 3.5],
        [3.1, 1.25, -1.1, 2.6, 2.8],
        [5.2, 0.9, -0.6, 2.2, 2.2],
      ].map(([x, y, z, r, h], idx) => (
        <mesh key={idx} position={[x, y, z]} rotation={[0, idx * 0.6, 0]}>
          <coneGeometry args={[r, h, 5]} />
          <meshStandardMaterial color={hillColor} flatShading roughness={1} fog />
        </mesh>
      ))}
      {/* Subtle misty base band blending horizon into fog */}
      <mesh position={[0, 0.35, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 6]} />
        <meshBasicMaterial color={skyColor} transparent opacity={0.28} />
      </mesh>
    </group>
  )
}

function WindGrass({ grassColor, reducedMotion }: { grassColor: string; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const tufts = useMemo(() => ([
    [-1.72, -0.58, 0.35, 0.85],
    [-1.52, -0.58, 0.95, 0.7],
    [-0.95, -0.58, 1.48, 0.75],
    [-0.18, -0.58, 1.68, 0.62],
    [0.72, -0.58, 1.52, 0.72],
    [1.48, -0.58, 0.98, 0.8],
    [1.76, -0.58, 0.25, 0.68],
    [-1.18, -0.58, -1.12, 0.9],
    [0.12, -0.58, -1.42, 0.85],
    [1.12, -0.58, -1.08, 0.78],
  ] as const), [])

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return
    const t = state.clock.elapsedTime
    groupRef.current.children.forEach((child, i) => {
      // Gentle sweeping meadow breeze wave across the island
      const wave = Math.sin(t * 1.6 + tufts[i][0] * 0.9) * 0.14
      child.rotation.z = wave + 0.04
    })
  })

  return (
    <group ref={groupRef}>
      {tufts.map(([x, y, z, s], idx) => (
        <group key={idx} position={[x, y, z]} scale={s}>
          <mesh position={[-0.06, 0.14, 0]} rotation={[0, 0, 0.2]}>
            <coneGeometry args={[0.045, 0.32, 3]} />
            <meshStandardMaterial color={grassColor} flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0.02, 0.18, 0.02]} rotation={[0.1, 0, -0.05]}>
            <coneGeometry args={[0.05, 0.4, 3]} />
            <meshStandardMaterial color={grassColor} flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0.08, 0.12, -0.02]} rotation={[0, 0, -0.25]}>
            <coneGeometry args={[0.04, 0.26, 3]} />
            <meshStandardMaterial color={grassColor} flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function AncientWaystone({ reducedMotion, isSleeping }: { reducedMotion: boolean; isSleeping: boolean }) {
  const glowRef = useRef<THREE.MeshStandardMaterial>(null)

  useFrame((state) => {
    if (!glowRef.current || reducedMotion) return
    const pulse = 0.45 + Math.sin(state.clock.elapsedTime * 1.35) * 0.28
    glowRef.current.emissiveIntensity = isSleeping ? pulse * 1.35 : pulse
  })

  return (
    <group position={[-1.42, -0.58, -0.78]} rotation={[0, 0.42, -0.04]}>
      {/* Mossy base plinth */}
      <mesh castShadow receiveShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.38, 0.44, 0.2, 6]} />
        <meshStandardMaterial color="#7d847c" flatShading roughness={0.95} />
      </mesh>
      {/* Weathered standing stone body */}
      <mesh castShadow receiveShadow position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.2, 0.28, 0.88, 6]} />
        <meshStandardMaterial color="#919890" flatShading roughness={0.92} />
      </mesh>
      {/* Cap stone */}
      <mesh castShadow position={[0, 1.04, 0]}>
        <coneGeometry args={[0.22, 0.28, 6]} />
        <meshStandardMaterial color="#6e8c67" flatShading roughness={0.9} />
      </mesh>
      {/* Subtle breathing turquoise spirit-line inlay */}
      <mesh position={[0, 0.6, 0.23]}>
        <boxGeometry args={[0.045, 0.42, 0.02]} />
        <meshStandardMaterial ref={glowRef} color="#a6fff0" emissive="#5de3d2" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.72, 0.23]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.11, 0.11, 0.02]} />
        <meshStandardMaterial color="#bafff4" emissive="#6ee7d8" emissiveIntensity={0.75} />
      </mesh>
      {/* Moss patch draped on shoulder */}
      <mesh position={[-0.14, 0.86, 0.08]} scale={[1.1, 0.6, 0.9]}>
        <dodecahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color="#649455" flatShading roughness={0.92} />
      </mesh>
    </group>
  )
}

/* ---------------- Low-Poly Diorama Themes ---------------- */

function DioramaProps({ theme, reducedMotion, isSleeping }: { theme: ThemeDefinition; reducedMotion: boolean; isSleeping: boolean }) {
  if (theme.id === 'wild') {
    return (
      <group>
        <AncientWaystone reducedMotion={reducedMotion} isSleeping={isSleeping} />
        {/* Windswept sunlit meadow tree on the right */}
        <group position={[1.48, -0.58, -0.72]} rotation={[0, -0.25, -0.05]}>
          <mesh castShadow position={[0, 0.52, 0]}>
            <cylinderGeometry args={[0.09, 0.16, 1.04, 6]} />
            <meshStandardMaterial color="#6c523f" flatShading roughness={0.9} />
          </mesh>
          <mesh castShadow position={[0.08, 1.22, 0]}>
            <icosahedronGeometry args={[0.52, 0]} />
            <meshStandardMaterial color="#68a156" flatShading roughness={0.82} />
          </mesh>
          <mesh castShadow position={[-0.28, 1.08, 0.16]}>
            <icosahedronGeometry args={[0.34, 0]} />
            <meshStandardMaterial color="#87b863" flatShading roughness={0.82} />
          </mesh>
          <mesh castShadow position={[0.34, 1.15, -0.1]}>
            <icosahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial color="#588f4c" flatShading roughness={0.82} />
          </mesh>
        </group>
        {/* Subtle wildflowers (sun-gold & sky-blue) */}
        {[
          [-0.88, -0.55, 0.85, '#83d1f0'],
          [-0.72, -0.55, 1.02, '#f5d76e'],
          [0.92, -0.55, 0.92, '#f5d76e'],
          [1.08, -0.55, 0.72, '#83d1f0'],
        ].map(([x, y, z, color], idx) => (
          <group key={idx} position={[Number(x), Number(y), Number(z)]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.12, 4]} />
              <meshStandardMaterial color="#4e7d40" flatShading />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <dodecahedronGeometry args={[0.065, 0]} />
              <meshStandardMaterial color={String(color)} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    )
  }

  if (theme.id === 'cyber') {
    return (
      <group position={[0, -0.58, -1.05]}>
        {[-1.55, -0.95, 0.95, 1.55].map((x, idx) => {
          const h = idx % 2 === 0 ? 1.5 : 1.05
          return (
            <group key={x} position={[x, h / 2, idx % 2 === 0 ? -0.15 : 0.12]}>
              <mesh castShadow>
                <boxGeometry args={[0.4, h, 0.4]} />
                <meshStandardMaterial color="#1f1654" flatShading roughness={0.6} />
              </mesh>
              <mesh position={[0, h * 0.25, 0.21]}>
                <boxGeometry args={[0.26, 0.08, 0.02]} />
                <meshStandardMaterial color="#6dffcb" emissive="#6dffcb" emissiveIntensity={1.1} />
              </mesh>
              <mesh position={[0, -h * 0.1, 0.21]}>
                <boxGeometry args={[0.22, 0.06, 0.02]} />
                <meshStandardMaterial color="#ff61d8" emissive="#ff61d8" emissiveIntensity={1.1} />
              </mesh>
            </group>
          )
        })}
      </group>
    )
  }

  if (theme.id === 'moss') {
    return (
      <group position={[0, -0.58, -0.95]}>
        {/* Low-poly pine trees */}
        {[-1.55, 1.52].map((x, i) => (
          <group key={x} position={[x, 0, i === 0 ? -0.15 : 0.05]}>
            <mesh castShadow position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 0.7, 5]} />
              <meshStandardMaterial color="#6e4b38" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.92, 0]}>
              <coneGeometry args={[0.52, 0.9, 6]} />
              <meshStandardMaterial color="#487d4a" flatShading />
            </mesh>
            <mesh castShadow position={[0, 1.38, 0]}>
              <coneGeometry args={[0.38, 0.72, 6]} />
              <meshStandardMaterial color="#619c5d" flatShading />
            </mesh>
          </group>
        ))}
        {/* Faceted spotted mushrooms */}
        {[-0.96, 1.04].map((x, i) => (
          <group key={x} position={[x, 0, 0.32]} scale={i === 0 ? 0.9 : 0.72}>
            <mesh castShadow position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 0.36, 6]} />
              <meshStandardMaterial color="#f5e7c9" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.36, 0]}>
              <coneGeometry args={[0.32, 0.28, 7]} />
              <meshStandardMaterial color={i === 0 ? '#d96652' : '#edb955'} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    )
  }

  if (theme.id === 'moon') {
    return (
      <group>
        {/* Glowing faceted crescent planet */}
        <group position={[1.25, 1.55, -1.65]}>
          <mesh>
            <icosahedronGeometry args={[0.48, 1]} />
            <meshStandardMaterial color="#fff3c4" emissive="#ffe599" emissiveIntensity={0.55} flatShading />
          </mesh>
          <mesh rotation={[Math.PI / 2.6, 0.22, 0]}>
            <torusGeometry args={[0.72, 0.045, 5, 14]} />
            <meshStandardMaterial color={theme.accent} flatShading />
          </mesh>
        </group>
        {/* Crystal shards on island */}
        {[-1.38, -1.08, 1.24].map((x, idx) => (
          <mesh key={x} castShadow position={[x, -0.35 + idx * 0.04, -0.58]} rotation={[0.1, idx, idx === 1 ? -0.25 : 0.2]}>
            <octahedronGeometry args={[0.2 + (idx === 0 ? 0.08 : 0), 0]} />
            <meshStandardMaterial color="#a6d8ff" emissive="#5d8fe0" emissiveIntensity={0.35} flatShading />
          </mesh>
        ))}
      </group>
    )
  }

  // Sakura diorama
  return (
    <group position={[0, -0.58, -0.85]}>
      {[-1.45, 1.48].map((x, i) => (
        <group key={x} position={[x, 0, i === 0 ? -0.1 : 0.1]} scale={i === 0 ? 1 : 0.82}>
          <mesh castShadow position={[0, 0.52, 0]}>
            <cylinderGeometry args={[0.1, 0.16, 1.05, 6]} />
            <meshStandardMaterial color="#6e4b3c" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.22, 0]}>
            <icosahedronGeometry args={[0.52, 0]} />
            <meshStandardMaterial color="#ff9fad" flatShading />
          </mesh>
          <mesh castShadow position={[-0.32, 1.08, 0.18]}>
            <icosahedronGeometry args={[0.34, 0]} />
            <meshStandardMaterial color="#ffc4cc" flatShading />
          </mesh>
          <mesh castShadow position={[0.32, 1.12, -0.12]}>
            <icosahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial color="#ff8da1" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function DioramaWorld(props: Omit<PetRendererProps, 'active' | 'petName'>) {
  const {
    theme,
    mood,
    lastAction,
    actionNonce,
    reducedMotion,
    compact,
    personality,
    growthStage,
    hatched,
    isSleeping,
    isSick,
    isDead,
    poopCount,
    incidentId,
    wearableId,
    roomItemId,
    onPlay,
  } = props

  const shadowSize = compact ? 512 : 1024
  const skyColor = isSleeping ? '#181e30' : isDead ? '#68748c' : theme.sky
  const grassColor = isSleeping ? '#283d3b' : isDead ? '#798596' : theme.ground
  const rimColor = isSleeping ? '#252c36' : theme.id === 'wild' ? '#8c8370' : '#a89984'
  const bladeColor = isSleeping ? '#3a5751' : theme.id === 'wild' ? '#89b864' : theme.ground

  const pebbles = useMemo(() => ([
    [-0.95, -0.57, 0.92, 0.11],
    [0.88, -0.57, 0.96, 0.09],
    [-0.4, -0.57, 1.28, 0.08],
    [0.45, -0.57, -0.82, 0.1],
  ] as const), [])

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 5.2, 12.2]} />

      {/* Sunlit golden-hour key + cool sky-teal rim lighting */}
      <hemisphereLight args={[theme.glow, grassColor, isSleeping ? 0.6 : 1.75]} />
      <directionalLight
        castShadow
        position={[3.4, 6.2, 4.0]}
        intensity={isSleeping ? 0.55 : isDead ? 1.1 : 2.35}
        color={isSleeping ? '#9ab4ff' : theme.id === 'wild' ? '#fff1cc' : '#fff7e8'}
        shadow-mapSize={[shadowSize, shadowSize]}
      />
      <pointLight
        position={[-3.2, 2.2, -1.6]}
        intensity={isSleeping ? 4 : 11}
        distance={10}
        color={theme.id === 'wild' ? '#8ef0e3' : theme.glow}
      />

      <DistantHills skyColor={skyColor} themeId={theme.id} isSleeping={isSleeping} />

      {/* Faceted floating island diorama */}
      <mesh receiveShadow position={[0, -0.78, 0]}>
        <cylinderGeometry args={[2.15, 1.98, 0.42, 10]} />
        <meshStandardMaterial color={grassColor} flatShading roughness={0.85} />
      </mesh>
      <mesh receiveShadow position={[0, -1.16, 0]}>
        <cylinderGeometry args={[1.95, 1.15, 0.42, 10]} />
        <meshStandardMaterial color={rimColor} flatShading roughness={0.95} />
      </mesh>

      <WindGrass grassColor={bladeColor} reducedMotion={reducedMotion} />

      {pebbles.map(([x, y, z, r], i) => (
        <mesh key={i} receiveShadow position={[x, y, z]} scale={[1.3, 0.55, 1]}>
          <dodecahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#dfd4c0" flatShading roughness={0.9} />
        </mesh>
      ))}

      <DioramaProps theme={theme} reducedMotion={reducedMotion} isSleeping={isSleeping} />
      <RoomKeepsake3D itemId={roomItemId} accent={theme.accent} />
      {hatched && !isDead && <Incident3D incidentId={incidentId} reducedMotion={reducedMotion} />}

      {!hatched ? (
        <LowPolyEgg accent={theme.accent} reducedMotion={reducedMotion} onPlay={onPlay} />
      ) : (
        <LowPolyPet
          mood={mood}
          accent={theme.accent}
          shellDark={theme.shellDark}
          effectColor={theme.particle}
          lastAction={lastAction}
          actionNonce={actionNonce}
          reducedMotion={reducedMotion}
          personality={personality}
          growthStage={growthStage}
          isSleeping={isSleeping}
          isSick={isSick}
          isDead={isDead}
          wearableId={wearableId}
          onPlay={onPlay}
        />
      )}

      {poopCount > 0 && POOP_POSITIONS.slice(0, poopCount).map((pos, i) => (
        <PoopCoil key={i} position={pos} />
      ))}

      <Sparkles
        count={reducedMotion ? 8 : isSleeping ? 18 : 26}
        scale={[4.8, 2.8, 3.2]}
        size={isSleeping ? 2.5 : 3}
        speed={reducedMotion ? 0 : 0.32}
        color={theme.id === 'sakura' && !isSleeping ? '#ffb7c5' : theme.particle}
      />

      <ContactShadows position={[0, -0.56, 0]} opacity={0.34} scale={4.2} blur={2.2} far={2.8} resolution={compact ? 256 : 512} />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minAzimuthAngle={-0.75}
        maxAzimuthAngle={0.75}
        minPolarAngle={Math.PI / 2.8}
        maxPolarAngle={Math.PI / 2.02}
        target={[0, 0.15, 0]}
      />
    </>
  )
}

/* ---------------- Fallback (if WebGL unavailable) ---------------- */

function SmoothFallback({ theme, petName, mood, hatched, onPlay }: PetRendererProps) {
  return (
    <button
      type="button"
      className="stage-fallback-3d"
      style={{ background: `linear-gradient(180deg, ${theme.sky} 0%, ${theme.ground} 100%)` }}
      onClick={onPlay}
    >
      <div className="fallback-orb" style={{ background: theme.accent }}>
        <span>{!hatched ? 'EGG' : mood.toUpperCase()}</span>
      </div>
      <small>Tap {petName} · 3D unavailable on this browser</small>
    </button>
  )
}

class StageErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { /* Fallback renders automatically */ }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/* ---------------- Exported Frameless Stage ---------------- */

export function Retro3DPetStage(props: PetRendererProps & { sparks?: number; bond?: number }) {
  const {
    theme,
    petName,
    mood,
    hatched,
    isSleeping,
    isSick,
    isDead,
    poopCount,
    incidentId,
    lastAction,
    actionNonce,
    active,
    compact,
    sparks = 0,
    bond = 0,
  } = props

  const [pillAction, setPillAction] = useState<CareAction | null>(null)

  useEffect(() => {
    if (!isCareAction(lastAction) || isDead || actionNonce === 0) return
    setPillAction(lastAction)
    const timer = window.setTimeout(() => setPillAction(null), 1_650)
    return () => window.clearTimeout(timer)
  }, [actionNonce, lastAction, isDead])

  const feedback = pillAction ? CARE_ACTION_CONFIG[pillAction].feedback : null
  const incident = incidentId && hatched && !isDead ? INCIDENT_BY_ID[incidentId] : null
  const fallback = <SmoothFallback {...props} />

  return (
    <section
      className={`pet-stage-3d ${isSleeping ? 'is-sleeping' : ''} ${isDead ? 'is-dead' : ''}`}
      style={{ background: isSleeping ? '#1b1d36' : theme.sky }}
      aria-label={`${petName}'s 3D room — ${mood}`}
    >
      <div className="stage-hud">
        <div className="stage-hud-left">
          {isSleeping && !isDead && <span className="hud-chip sleep">ZZZ SLEEP</span>}
          {isSick && !isDead && <span className="hud-chip sick">! SICK</span>}
          {poopCount > 0 && <span className="hud-chip poop">POOP ×{poopCount}</span>}
          {incident && <span className="hud-chip incident">! {incident.title.toUpperCase()}</span>}
        </div>
        {hatched && (
          <div className="stage-hud-right">
            <span className="hud-chip stat">✦ {sparks}</span>
            <span className="hud-chip stat">♥ {Math.round(bond)}%</span>
          </div>
        )}
      </div>

      <StageErrorBoundary fallback={fallback}>
        <Canvas
          shadows="soft"
          frameloop={active ? 'always' : 'never'}
          dpr={compact ? [1, 1.5] : [1, 2]}
          camera={{ position: [0, 1.25, 5.75], fov: 36, near: 0.1, far: 30 }}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
          fallback={fallback}
        >
          <DioramaWorld {...props} />
        </Canvas>
      </StageErrorBoundary>

      <span className="stage-hint" aria-hidden="true">
        {hatched ? 'Drag to rotate · Tap pet' : 'Drag to rotate · Tap egg'}
      </span>

      {feedback && (
        <div key={`pill-${actionNonce}`} className="stage-feedback-pill" role="status" aria-live="polite">
          <strong>{feedback.title}</strong>
          <span>{feedback.detail}</span>
        </div>
      )}
    </section>
  )
}
