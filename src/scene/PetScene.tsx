import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, RoundedBox, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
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
import { FallbackPetView, SceneErrorBoundary } from './FallbackPetView'
import type { PetRendererProps } from './PetRenderer'

const CARE_ACTIONS = new Set<CareAction>(['feed', 'play', 'wash', 'rest', 'medicine', 'cuddle', 'explore'])
interface ActionSpec {
  duration: number
  anticipateEnd: number
  contactEnd: number
  holdEnd: number
}

const ACTION_SPEC: Record<CareAction, ActionSpec> = {
  feed: { duration: 2.35, anticipateEnd: 0.16, contactEnd: 0.52, holdEnd: 0.78 },
  play: { duration: 2.45, anticipateEnd: 0.18, contactEnd: 0.63, holdEnd: 0.8 },
  wash: { duration: 2.5, anticipateEnd: 0.16, contactEnd: 0.58, holdEnd: 0.78 },
  rest: { duration: 3.2, anticipateEnd: 0.22, contactEnd: 0.42, holdEnd: 0.84 },
  medicine: { duration: 2.4, anticipateEnd: 0.18, contactEnd: 0.55, holdEnd: 0.8 },
  cuddle: { duration: 3, anticipateEnd: 0.18, contactEnd: 0.48, holdEnd: 0.83 },
  explore: { duration: 2.7, anticipateEnd: 0.16, contactEnd: 0.62, holdEnd: 0.8 },
}

const smoothRange = (value: number, start: number, end: number) => {
  const progress = THREE.MathUtils.clamp((value - start) / Math.max(0.001, end - start), 0, 1)
  return progress * progress * (3 - 2 * progress)
}

const ARM_POSES: Record<CareAction | 'idle', {
  left: [number, number, number]
  right: [number, number, number]
  leftRotation: number
  rightRotation: number
}> = {
  idle: { left: [-0.68, -0.06, 0.28], right: [0.68, -0.06, 0.28], leftRotation: -0.35, rightRotation: 0.35 },
  feed: { left: [-0.3, 0.02, 0.7], right: [0.3, 0.02, 0.7], leftRotation: -0.88, rightRotation: 0.88 },
  play: { left: [-0.67, 0.45, 0.3], right: [0.67, 0.45, 0.3], leftRotation: 1.05, rightRotation: -1.05 },
  wash: { left: [-0.78, 0.2, 0.32], right: [0.78, 0.2, 0.32], leftRotation: -1.1, rightRotation: 1.1 },
  rest: { left: [-0.4, -0.24, 0.58], right: [0.4, -0.24, 0.58], leftRotation: -0.72, rightRotation: 0.72 },
  medicine: { left: [-0.36, 0.06, 0.68], right: [0.36, 0.06, 0.68], leftRotation: -0.62, rightRotation: 0.62 },
  cuddle: { left: [-0.24, -0.02, 0.75], right: [0.24, -0.02, 0.78], leftRotation: -1.15, rightRotation: 1.15 },
  explore: { left: [-0.65, -0.04, 0.3], right: [0.72, 0.32, 0.42], leftRotation: -0.28, rightRotation: -1.12 },
}

const EAR_POSES: Record<CareAction | 'idle', [number, number]> = {
  idle: [-0.35, 0.35],
  feed: [-0.28, 0.28],
  play: [-0.08, 0.08],
  wash: [-0.48, 0.48],
  rest: [-0.72, 0.72],
  medicine: [-0.42, 0.42],
  cuddle: [-0.62, 0.62],
  explore: [-0.08, 0.08],
}

const POOP_POSITIONS: readonly [number, number, number][] = [
  [-1.35, -0.78, 0.55],
  [1.35, -0.78, 0.42],
  [-1.8, -0.78, -0.15],
  [1.75, -0.78, -0.22],
]

function isCareAction(action: ActionSignal): action is CareAction {
  return action !== null && CARE_ACTIONS.has(action as CareAction)
}

function Heart({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale} rotation={[0, 0, Math.PI]}>
      <mesh position={[-0.09, 0, 0]}><sphereGeometry args={[0.13, 12, 10]} /><meshBasicMaterial color="#ff7897" /></mesh>
      <mesh position={[0.09, 0, 0]}><sphereGeometry args={[0.13, 12, 10]} /><meshBasicMaterial color="#ff7897" /></mesh>
      <mesh position={[0, 0.12, 0]}><coneGeometry args={[0.2, 0.34, 4]} /><meshBasicMaterial color="#ff7897" /></mesh>
    </group>
  )
}

function PoopPile({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} scale={0.78}>
      <mesh castShadow position={[0, 0, 0]}>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#7a4c2e" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0, 0.16, 0]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color="#875534" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0, 0.3, 0]}>
        <coneGeometry args={[0.09, 0.18, 10]} />
        <meshStandardMaterial color="#6e4328" roughness={0.85} />
      </mesh>
    </group>
  )
}

function EggMesh({ accent, reducedMotion, onPlay }: { accent: string; reducedMotion: boolean; onPlay: () => void }) {
  const eggRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!eggRef.current) return
    const t = state.clock.elapsedTime
    eggRef.current.rotation.z = reducedMotion ? 0 : Math.sin(t * 2.2) * 0.08 + Math.sin(t * 5.7) * 0.025
    eggRef.current.position.y = reducedMotion ? -0.05 : -0.05 + Math.abs(Math.sin(t * 1.9)) * 0.05
  })

  return (
    <group
      ref={eggRef}
      position={[0, -0.05, 0.4]}
      onClick={(event) => { event.stopPropagation(); onPlay() }}
      onPointerEnter={() => { document.body.style.cursor = 'pointer' }}
      onPointerLeave={() => { document.body.style.cursor = 'default' }}
    >
      <mesh castShadow scale={[0.92, 1.24, 0.92]}>
        <sphereGeometry args={[0.72, 28, 22]} />
        <meshStandardMaterial color="#fff8ea" roughness={0.42} />
      </mesh>
      <mesh position={[-0.24, 0.2, 0.56]} scale={[1.1, 0.9, 0.5]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
      <mesh position={[0.22, -0.15, 0.6]} scale={[0.9, 1.1, 0.5]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
      <mesh position={[0.04, 0.48, 0.46]} scale={[1, 0.85, 0.5]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
    </group>
  )
}

function SleepZzz({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!group.current || reducedMotion) return
    const t = state.clock.elapsedTime
    group.current.position.y = 1.1 + Math.sin(t * 1.4) * 0.14
  })
  return (
    <group ref={group} position={[0.75, 1.1, 0.45]}>
      {[0, 0.24, 0.48].map((offset, idx) => (
        <mesh key={offset} position={[offset * 0.7, offset, 0]}>
          <sphereGeometry args={[0.08 + idx * 0.03, 10, 8]} />
          <meshBasicMaterial color="#fff4b8" transparent opacity={0.85 - idx * 0.15} />
        </mesh>
      ))}
    </group>
  )
}

function SickRing({ reducedMotion }: { reducedMotion: boolean }) {
  const ring = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (!ring.current || reducedMotion) return
    ring.current.rotation.z = state.clock.elapsedTime * 1.8
    ring.current.position.y = 1.2 + Math.sin(state.clock.elapsedTime * 3) * 0.06
  })
  return (
    <mesh ref={ring} position={[0, 1.2, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.42, 0.045, 8, 24]} />
      <meshStandardMaterial color="#8fd67b" emissive="#6ab857" emissiveIntensity={0.5} />
    </mesh>
  )
}

function PersonalityMark({ personality, stage }: { personality: PersonalityId; stage: GrowthStageId }) {
  const scale = stage === 'luminary' ? 1.18 : stage === 'bloom' ? 1 : 0.82
  if (personality === 'gentle') return <Heart position={[0, -0.16, 0.79]} scale={0.42 * scale} />
  if (personality === 'playful') {
    return (
      <mesh position={[0, -0.12, 0.82]} rotation={[0.3, 0.2, Math.PI / 4]} scale={scale}>
        <octahedronGeometry args={[0.13]} />
        <meshStandardMaterial color="#fff0a8" emissive="#ffcf70" emissiveIntensity={0.25} />
      </mesh>
    )
  }
  return (
    <group position={[0, 0.96, 0]} scale={scale}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.28, 8]} />
        <meshStandardMaterial color="#4c2933" />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color="#bff7ff" emissive="#8de8ff" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

function Wearable({ itemId }: { itemId: KeepsakeId | null }) {
  if (itemId === 'star-ribbon') {
    return (
      <group position={[-0.52, 0.66, 0.62]} rotation={[0, 0.15, -0.18]}>
        <mesh position={[-0.13, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.14, 0.28, 4]} />
          <meshStandardMaterial color="#ff7897" />
        </mesh>
        <mesh position={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.14, 0.28, 4]} />
          <meshStandardMaterial color="#ff7897" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color="#fff0a8" />
        </mesh>
      </group>
    )
  }
  if (itemId === 'sprout-crown') {
    return (
      <group position={[0, 1.05, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.035, 0.05, 0.3, 8]} />
          <meshStandardMaterial color="#537c59" />
        </mesh>
        <mesh position={[-0.12, 0.24, 0]} rotation={[0, 0, 0.8]} scale={[1.5, 0.65, 1]}>
          <sphereGeometry args={[0.12, 12, 8]} />
          <meshStandardMaterial color="#79b16f" />
        </mesh>
        <mesh position={[0.12, 0.27, 0]} rotation={[0, 0, -0.8]} scale={[1.5, 0.65, 1]}>
          <sphereGeometry args={[0.12, 12, 8]} />
          <meshStandardMaterial color="#a5d27d" />
        </mesh>
      </group>
    )
  }
  if (itemId === 'moon-charm') {
    return (
      <group position={[0.42, -0.22, 0.78]} scale={0.45}>
        <mesh rotation={[0, 0, 0.45]}>
          <torusGeometry args={[0.22, 0.055, 8, 20, Math.PI * 1.5]} />
          <meshStandardMaterial color="#fff0a8" emissive="#ffe59a" emissiveIntensity={0.3} />
        </mesh>
      </group>
    )
  }
  return null
}

function RoomKeepsake({ itemId, accent }: { itemId: KeepsakeId | null; accent: string }) {
  if (itemId === 'memory-lantern') {
    return (
      <group position={[1.75, -0.55, -0.5]}>
        <mesh>
          <boxGeometry args={[0.42, 0.62, 0.38]} />
          <meshStandardMaterial color="#fff0a8" emissive="#ffd66f" emissiveIntensity={0.55} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <torusGeometry args={[0.16, 0.035, 8, 18, Math.PI]} />
          <meshStandardMaterial color="#4c2933" />
        </mesh>
      </group>
    )
  }

  if (itemId === 'tiny-garden') {
    return (
      <group position={[1.7, -0.72, -0.45]}>
        {[-0.24, 0, 0.24].map((x, index) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.025, 0.035, 0.42, 7]} />
              <meshStandardMaterial color="#537c59" />
            </mesh>
            <mesh position={[0, 0.25, 0]}>
              <sphereGeometry args={[0.11, 10, 7]} />
              <meshStandardMaterial color={index === 1 ? accent : '#ff9ca4'} />
            </mesh>
          </group>
        ))}
      </group>
    )
  }

  if (itemId === 'dream-mobile') {
    return (
      <group position={[1.65, 1.05, -0.65]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.38, 0.025, 6, 24]} />
          <meshStandardMaterial color={accent} />
        </mesh>
        {[-0.25, 0, 0.25].map((x, index) => (
          <group key={x} position={[x, -0.3 - index * 0.08, 0]}>
            <mesh>
              <cylinderGeometry args={[0.008, 0.008, 0.42, 5]} />
              <meshBasicMaterial color="#4c2933" />
            </mesh>
            <mesh position={[0, -0.26, 0]}>
              <octahedronGeometry args={[0.08]} />
              <meshStandardMaterial color="#fff0a8" />
            </mesh>
          </group>
        ))}
      </group>
    )
  }

  return null
}

function IncidentSignal({ incidentId }: { incidentId: IncidentId | null }) {
  if (incidentId === 'static-cloud') {
    return (
      <group position={[-1.15, 1.25, 0]}>
        {[-0.22, 0, 0.22].map((x) => (
          <mesh key={x} position={[x, Math.abs(x), 0]}>
            <sphereGeometry args={[0.22, 10, 8]} />
            <meshStandardMaterial color="#a59bb8" transparent opacity={0.82} />
          </mesh>
        ))}
      </group>
    )
  }
  if (incidentId === 'tangled-sprout') {
    return (
      <mesh position={[0, -0.7, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.74, 0.04, 7, 30]} />
        <meshStandardMaterial color="#83b679" />
      </mesh>
    )
  }
  if (incidentId === 'wandering-signal') {
    return (
      <group position={[1.2, 0.75, 0]}>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.2]} />
          <meshStandardMaterial color="#bff7ff" emissive="#76dfff" emissiveIntensity={0.5} />
        </mesh>
      </group>
    )
  }
  return null
}

function ActionEffects({ action, color, reducedMotion }: { action: CareAction; color: string; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null)
  const effectItems = useRef<Array<THREE.Group | null>>([])
  const elapsed = useRef(0)

  useFrame((_, delta) => {
    if (!group.current) return
    elapsed.current += delta
    const spec = ACTION_SPEC[action]
    const progress = Math.min(1, elapsed.current / spec.duration)
    const anticipation = smoothRange(progress, 0, spec.anticipateEnd)
    const contact = smoothRange(progress, spec.anticipateEnd, spec.contactEnd)
    const hold = smoothRange(progress, spec.contactEnd, spec.holdEnd)
    const recovery = smoothRange(progress, spec.holdEnd, 1)
    const contactPulse = Math.sin(contact * Math.PI)
    const holdPulse = Math.sin(hold * Math.PI)
    const travel = reducedMotion ? 0 : 1
    let y = 0
    let rotateY = 0
    let rotateZ = 0
    let scale = 1.02 + anticipation * 0.08 + contactPulse * 0.14 + holdPulse * 0.07 - recovery * 0.08

    if (action === 'play') {
      y = 0.24 * contactPulse * travel
      rotateY = 0.6 * contactPulse * travel
      scale += 0.12 * contactPulse
    } else if (action === 'wash') {
      y = 0.06 * holdPulse * travel
      rotateZ = Math.sin(contact * Math.PI * 5) * 0.14 * (1 - recovery) * travel
    } else if (action === 'medicine') {
      y = 0.18 * holdPulse * travel
      rotateY = contact * 0.5 * travel
    } else if (action === 'rest') {
      y = -0.08 * anticipation * (1 - recovery) * travel
    } else if (action === 'explore') {
      rotateY = 0.4 * contactPulse * travel
    }

    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, y, 12, delta)
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, rotateY, 12, delta)
    group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, rotateZ, 12, delta)
    group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, scale, 12, delta))

    for (let index = 0; index < effectItems.current.length; index += 1) {
      const item = effectItems.current[index]
      if (!item) continue
      const stagger = smoothRange(progress, spec.anticipateEnd + index * 0.025, Math.min(spec.holdEnd, spec.contactEnd + 0.24 + index * 0.035))
      const pulse = Math.sin(stagger * Math.PI)
      item.position.y = THREE.MathUtils.damp(item.position.y, pulse * (0.12 + index * 0.025) * travel, 14, delta)
    }
  })

  const bubblePositions: [number, number, number][] = [[-0.7, 0.2, 0.6], [-0.45, 0.9, 0.4], [0.62, 0.45, 0.6], [0.4, 1.1, 0.2], [0, 1.35, 0.1]]
  const starPositions: [number, number, number][] = [[-0.9, 0.9, 0.4], [0.9, 0.7, 0.2], [-0.55, 1.45, 0], [0.45, 1.55, 0.2]]

  return (
    <group ref={group} position={[0, 0, 0.5]}>
      {action === 'feed' && (
        <group>
          <group ref={(node) => { effectItems.current[0] = node }}>
            <mesh position={[0.52, 0.14, 0.7]}><sphereGeometry args={[0.18, 14, 10]} /><meshStandardMaterial color="#e68a45" /></mesh>
          </group>
        </group>
      )}
      {action === 'play' && starPositions.map((position, index) => (
        <group key={index} position={position}>
          <group ref={(node) => { effectItems.current[index] = node }}>
            <mesh rotation={[0.4, 0.3, index]}>
              <octahedronGeometry args={[0.16]} />
              <meshStandardMaterial color={index % 2 ? color : '#fff4a8'} emissive={color} emissiveIntensity={0.3} />
            </mesh>
          </group>
        </group>
      ))}
      {action === 'wash' && bubblePositions.map((position, index) => (
        <group key={index} position={position}>
          <group ref={(node) => { effectItems.current[index] = node }}>
            <mesh><sphereGeometry args={[0.11 + index * 0.018, 14, 10]} /><meshStandardMaterial color="#bff7ff" transparent opacity={0.58} roughness={0.18} /></mesh>
          </group>
        </group>
      ))}
      {action === 'medicine' && (
        <group>
          {[-0.45, 0, 0.45].map((x, index) => (
            <group key={x} position={[x, 0.75 + index * 0.18, 0.45]}>
              <group ref={(node) => { effectItems.current[index] = node }}>
                <mesh><boxGeometry args={[0.07, 0.24, 0.06]} /><meshStandardMaterial color="#83e89c" emissive="#5ad679" emissiveIntensity={0.5} /></mesh>
                <mesh><boxGeometry args={[0.24, 0.07, 0.06]} /><meshStandardMaterial color="#83e89c" emissive="#5ad679" emissiveIntensity={0.5} /></mesh>
              </group>
            </group>
          ))}
        </group>
      )}
      {action === 'rest' && (
        <group position={[0.75, 1.25, 0.2]}>
          <group ref={(node) => { effectItems.current[0] = node }}>
            <mesh rotation={[0, 0, 0.5]}><torusGeometry args={[0.3, 0.065, 10, 24, Math.PI * 1.45]} /><meshBasicMaterial color="#fff0a8" /></mesh>
          </group>
        </group>
      )}
      {action === 'cuddle' && (
        <group>
          <group position={[-0.38, 0.78, 0.4]}><group ref={(node) => { effectItems.current[0] = node }}><Heart position={[0, 0, 0]} scale={0.82} /></group></group>
          <group position={[0.38, 0.93, 0.3]}><group ref={(node) => { effectItems.current[1] = node }}><Heart position={[0, 0, 0]} scale={0.7} /></group></group>
          <group position={[0, 1.38, 0.1]}><group ref={(node) => { effectItems.current[2] = node }}><Heart position={[0, 0, 0]} scale={0.58} /></group></group>
        </group>
      )}
      {action === 'explore' && (
        <group position={[0, 0.85, 0.25]}>
          <group ref={(node) => { effectItems.current[0] = node }}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.75, 0.035, 8, 38]} /><meshBasicMaterial color={color} /></mesh>
          </group>
        </group>
      )}
    </group>
  )
}

interface PetProps {
  mood: PetMood
  accent: string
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

function Pet({
  mood,
  accent,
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
}: PetProps) {
  const rig = useRef<THREE.Group>(null)
  const leftArm = useRef<THREE.Mesh>(null)
  const rightArm = useRef<THREE.Mesh>(null)
  const leftEar = useRef<THREE.Mesh>(null)
  const rightEar = useRef<THREE.Mesh>(null)
  const leftEye = useRef<THREE.Mesh>(null)
  const rightEye = useRef<THREE.Mesh>(null)
  const actionElapsed = useRef(10)
  const [activeAction, setActiveAction] = useState<CareAction | null>(null)

  useEffect(() => {
    if (!isCareAction(lastAction) || isDead) {
      setActiveAction(null)
      return
    }
    actionElapsed.current = 0
    setActiveAction(lastAction)
    const timer = window.setTimeout(() => setActiveAction(null), ACTION_SPEC[lastAction].duration * 1_000)
    return () => window.clearTimeout(timer)
  }, [actionNonce, lastAction, isDead])

  useFrame((state, delta) => {
    if (!rig.current) return
    const time = state.clock.elapsedTime
    actionElapsed.current += delta

    const spec = activeAction ? ACTION_SPEC[activeAction] : null
    const progress = spec ? Math.min(1, actionElapsed.current / spec.duration) : 0
    const contact = spec ? smoothRange(progress, spec.anticipateEnd, spec.contactEnd) : 0
    const idleMotion = reducedMotion || isDead ? 0 : 1
    const stageScale = growthStage === 'luminary' ? 1.1 : growthStage === 'bloom' ? 1.03 : 0.92

    let y = isDead
      ? 0.25 + (reducedMotion ? 0 : Math.sin(time * 1.1) * 0.1)
      : isSleeping
        ? -0.22 + (Math.sin(time * 1.15) * 0.018) * idleMotion
        : Math.sin(time * 1.35) * 0.04 * idleMotion
    let rotateY = 0
    let rotateZ = isSleeping ? -0.1 : Math.sin(time * 0.7) * 0.025 * idleMotion
    let scaleX = stageScale
    let scaleY = stageScale + (Math.sin(time * 1.7) * 0.016) * idleMotion
    const scaleZ = stageScale

    if (activeAction === 'play') {
      y += Math.sin(contact * Math.PI) * 0.6 * (reducedMotion ? 0.1 : 1)
      rotateY = Math.sin(contact * Math.PI) * 0.55 * (reducedMotion ? 0.1 : 1)
    } else if (activeAction === 'wash') {
      rotateZ += Math.sin(contact * Math.PI * 6) * 0.15 * (reducedMotion ? 0.1 : 1)
    } else if (activeAction === 'cuddle') {
      scaleX += Math.sin(contact * Math.PI) * 0.1
      scaleY -= Math.sin(contact * Math.PI) * 0.06
    }

    rig.current.position.y = THREE.MathUtils.damp(rig.current.position.y, y, 12, delta)
    rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, rotateY, 12, delta)
    rig.current.rotation.z = THREE.MathUtils.damp(rig.current.rotation.z, rotateZ, 12, delta)
    rig.current.scale.set(
      THREE.MathUtils.damp(rig.current.scale.x, scaleX, 12, delta),
      THREE.MathUtils.damp(rig.current.scale.y, scaleY, 12, delta),
      THREE.MathUtils.damp(rig.current.scale.z, scaleZ, 12, delta),
    )

    const eyesClosed = isSleeping || isDead || mood === 'sleepy' || mood === 'unwell'
    const eyeScale = eyesClosed ? 0.12 : mood === 'sick' ? 0.4 : mood === 'radiant' ? 1.16 : 1
    if (leftEye.current && rightEye.current) {
      leftEye.current.scale.y = THREE.MathUtils.damp(leftEye.current.scale.y, eyeScale, 16, delta)
      rightEye.current.scale.y = THREE.MathUtils.damp(rightEye.current.scale.y, eyeScale, 16, delta)
    }

    const pose = activeAction ? ARM_POSES[activeAction] : isSleeping ? ARM_POSES.rest : ARM_POSES.idle
    if (leftArm.current && rightArm.current) {
      leftArm.current.position.set(...pose.left)
      rightArm.current.position.set(...pose.right)
      leftArm.current.rotation.z = pose.leftRotation
      rightArm.current.rotation.z = pose.rightRotation
    }

    const ears = activeAction ? EAR_POSES[activeAction] : isSleeping ? EAR_POSES.rest : EAR_POSES.idle
    if (leftEar.current && rightEar.current) {
      leftEar.current.rotation.z = THREE.MathUtils.damp(leftEar.current.rotation.z, ears[0], 10, delta)
      rightEar.current.rotation.z = THREE.MathUtils.damp(rightEar.current.rotation.z, ears[1], 10, delta)
    }
  })

  const bodyColor = isDead ? '#dbe3ee' : isSick ? '#b9d49d' : accent
  const smiling = !isDead && !isSick && (mood === 'happy' || mood === 'radiant' || isSleeping)

  return (
    <group
      position={[0, 0, 0.4]}
      onClick={(event) => { event.stopPropagation(); onPlay() }}
      onPointerEnter={() => { document.body.style.cursor = 'pointer' }}
      onPointerLeave={() => { document.body.style.cursor = 'default' }}
    >
      <group ref={rig}>
        <mesh ref={leftEar} castShadow position={[-0.48, 0.76, -0.02]} rotation={[0, 0, EAR_POSES.idle[0]]}>
          <coneGeometry args={[0.28, 0.7, 5]} />
          <meshStandardMaterial color={bodyColor} roughness={0.72} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh ref={rightEar} castShadow position={[0.48, 0.76, -0.02]} rotation={[0, 0, EAR_POSES.idle[1]]}>
          <coneGeometry args={[0.28, 0.7, 5]} />
          <meshStandardMaterial color={bodyColor} roughness={0.72} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh castShadow position={[0, 0.18, 0]} scale={[1, 1.08, 0.85]}>
          <sphereGeometry args={[0.82, 32, 24]} />
          <meshStandardMaterial color={bodyColor} roughness={0.67} transparent={isDead} opacity={isDead ? 0.72 : 1} />
        </mesh>
        <mesh ref={leftArm} castShadow position={ARM_POSES.idle.left} rotation={[0, 0, ARM_POSES.idle.leftRotation]} scale={[0.62, 1.18, 0.72]}>
          <sphereGeometry args={[0.22, 18, 14]} />
          <meshStandardMaterial color={bodyColor} roughness={0.68} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh ref={rightArm} castShadow position={ARM_POSES.idle.right} rotation={[0, 0, ARM_POSES.idle.rightRotation]} scale={[0.62, 1.18, 0.72]}>
          <sphereGeometry args={[0.22, 18, 14]} />
          <meshStandardMaterial color={bodyColor} roughness={0.68} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh castShadow position={[-0.48, -0.62, 0.08]} scale={[1.2, 0.65, 1.2]}>
          <sphereGeometry args={[0.28, 20, 16]} />
          <meshStandardMaterial color={bodyColor} roughness={0.7} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh castShadow position={[0.48, -0.62, 0.08]} scale={[1.2, 0.65, 1.2]}>
          <sphereGeometry args={[0.28, 20, 16]} />
          <meshStandardMaterial color={bodyColor} roughness={0.7} transparent={isDead} opacity={isDead ? 0.7 : 1} />
        </mesh>
        <mesh ref={leftEye} position={[-0.27, 0.25, 0.7]} scale={[1, 1, 0.55]}>
          <sphereGeometry args={[0.105, 16, 12]} />
          <meshStandardMaterial color="#211a2a" roughness={0.25} />
        </mesh>
        <mesh ref={rightEye} position={[0.27, 0.25, 0.7]} scale={[1, 1, 0.55]}>
          <sphereGeometry args={[0.105, 16, 12]} />
          <meshStandardMaterial color="#211a2a" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.01, 0.76]} rotation={[0, 0, smiling ? 0 : Math.PI]} scale={[smiling ? 1.2 : 1, 1, 1]}>
          <torusGeometry args={[0.105, 0.022, 8, 18, Math.PI]} />
          <meshBasicMaterial color="#4c2933" />
        </mesh>
        <mesh position={[-0.49, 0.04, 0.65]} scale={[1.4, 0.62, 0.5]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshBasicMaterial color="#ef7f89" transparent opacity={isDead ? 0.2 : isSick ? 0.25 : 0.62} />
        </mesh>
        <mesh position={[0.49, 0.04, 0.65]} scale={[1.4, 0.62, 0.5]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshBasicMaterial color="#ef7f89" transparent opacity={isDead ? 0.2 : isSick ? 0.25 : 0.62} />
        </mesh>
        {growthStage !== 'seedling' && growthStage !== 'egg' && (
          <mesh position={[0, 0.17, -0.73]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[growthStage === 'luminary' ? 0.62 : 0.5, 0.035, 8, 28]} />
            <meshStandardMaterial color="#fff0a8" emissive="#ffe59a" emissiveIntensity={growthStage === 'luminary' ? 0.45 : 0.15} />
          </mesh>
        )}
        {isDead && (
          <mesh position={[0, 1.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.38, 0.04, 8, 28]} />
            <meshStandardMaterial color="#fff4b8" emissive="#ffe68c" emissiveIntensity={0.8} />
          </mesh>
        )}
        {!isDead && <PersonalityMark personality={personality} stage={growthStage} />}
        {!isDead && <Wearable itemId={wearableId} />}
      </group>
      {isSleeping && !isDead && <SleepZzz reducedMotion={reducedMotion} />}
      {isSick && !isDead && <SickRing reducedMotion={reducedMotion} />}
      {activeAction && !isDead && (
        <group scale={1.35} position={[0, -0.08, 0.05]}>
          <ActionEffects key={`${activeAction}-${actionNonce}`} action={activeAction} color={effectColor} reducedMotion={reducedMotion} />
        </group>
      )}
    </group>
  )
}

function ThemeDecor({ theme }: { theme: ThemeDefinition }) {
  if (theme.id === 'cyber') {
    return (
      <group position={[0, -0.7, -1.25]}>
        {[-2.2, -1.45, 1.45, 2.2].map((x, index) => (
          <RoundedBox key={x} args={[0.38, 1 + (index % 2) * 0.45, 0.35]} radius={0.06} position={[x, 0, 0]}>
            <meshStandardMaterial color={theme.shellDark} emissive={theme.glow} emissiveIntensity={0.55} />
          </RoundedBox>
        ))}
      </group>
    )
  }
  if (theme.id === 'moss') {
    return (
      <group position={[0, -0.78, -1]}>
        {[-2, -1.45, 1.55, 2.1].map((x, index) => (
          <group key={x} position={[x, 0, (index % 2) * 0.2]} scale={0.7 + index * 0.08}>
            <mesh castShadow><cylinderGeometry args={[0.08, 0.12, 0.55, 8]} /><meshStandardMaterial color="#f2dfb5" /></mesh>
            <mesh castShadow position={[0, 0.3, 0]}><sphereGeometry args={[0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={index % 2 ? '#d6755f' : theme.accent} /></mesh>
          </group>
        ))}
      </group>
    )
  }
  if (theme.id === 'moon') {
    return (
      <group position={[1.9, 1.1, -1.4]}>
        <mesh><sphereGeometry args={[0.62, 24, 18]} /><meshStandardMaterial color={theme.glow} emissive={theme.glow} emissiveIntensity={0.35} roughness={0.9} /></mesh>
        <mesh rotation={[Math.PI / 2.8, 0.2, 0]}><torusGeometry args={[0.85, 0.06, 10, 36]} /><meshStandardMaterial color={theme.accent} /></mesh>
      </group>
    )
  }
  return (
    <group position={[-1.9, -0.5, -1.2]}>
      <mesh castShadow position={[0, 0.55, 0]}><cylinderGeometry args={[0.13, 0.2, 1.5, 8]} /><meshStandardMaterial color="#6e4d3c" /></mesh>
      {[[0, 1.35], [-0.45, 1.05], [0.42, 1.05], [-0.22, 1.62], [0.28, 1.58]].map(([x, y], index) => (
        <mesh castShadow key={index} position={[x, y, 0]}><sphereGeometry args={[0.37, 14, 10]} /><meshStandardMaterial color={index % 2 ? '#ff9ca4' : '#ffc5bd'} /></mesh>
      ))}
    </group>
  )
}

function World(props: Omit<PetRendererProps, 'active' | 'petName'>) {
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
  const skyColor = isSleeping ? '#252645' : isDead ? '#6f7c94' : theme.sky
  const lightIntensity = isSleeping ? 0.65 : isDead ? 1.15 : 2.2

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 8, 16]} />
      <hemisphereLight args={[theme.glow, theme.ground, isSleeping ? 0.6 : 1.8]} />
      <directionalLight castShadow position={[3, 6, 4]} intensity={lightIntensity} color={theme.glow} shadow-mapSize={[shadowSize, shadowSize]} />
      <pointLight position={[-3, 1.8, 2]} intensity={isSleeping ? 4 : 12} distance={7} color={theme.particle} />
      <mesh receiveShadow position={[0, -1.05, -0.1]}>
        <cylinderGeometry args={[3.8, 3.35, 0.38, 48]} />
        <meshStandardMaterial color={theme.ground} roughness={0.86} />
      </mesh>
      <RoundedBox args={[6.8, 4.1, 0.28]} radius={0.5} position={[0, 0.45, -2.1]}>
        <meshStandardMaterial color={isSleeping ? '#181d38' : theme.screen} roughness={0.9} />
      </RoundedBox>
      <ThemeDecor theme={theme} />
      <RoomKeepsake itemId={roomItemId} accent={theme.accent} />
      {hatched && !isDead && <IncidentSignal incidentId={incidentId} />}
      {!hatched ? (
        <EggMesh accent={theme.accent} reducedMotion={reducedMotion} onPlay={onPlay} />
      ) : (
        <Pet
          mood={mood}
          accent={theme.accent}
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
      {poopCount > 0 && POOP_POSITIONS.slice(0, poopCount).map((pos, index) => (
        <PoopPile key={index} position={pos} />
      ))}
      <Sparkles
        count={reducedMotion ? 8 : compact ? 16 : 30}
        scale={[6.4, 3.4, 3]}
        size={2.2}
        speed={reducedMotion || isSleeping ? 0 : 0.35}
        color={theme.particle}
      />
      <ContactShadows position={[0, -1.03, 0.4]} opacity={0.32} scale={5} blur={2.4} far={3.5} resolution={compact ? 256 : 512} />
    </>
  )
}

export function PetScene(props: PetRendererProps) {
  const { active, compact } = props
  const fallback = <FallbackPetView {...props} />

  return (
    <SceneErrorBoundary fallback={fallback}>
      <Canvas
        shadows="soft"
        frameloop={active ? 'always' : 'never'}
        dpr={compact ? [1, 1.35] : [1, 1.75]}
        camera={{ position: [0, 1.05, 7.4], fov: 38, near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: false, powerPreference: compact ? 'low-power' : 'high-performance' }}
        fallback={fallback}
      >
        <World {...props} />
      </Canvas>
    </SceneErrorBoundary>
  )
}
