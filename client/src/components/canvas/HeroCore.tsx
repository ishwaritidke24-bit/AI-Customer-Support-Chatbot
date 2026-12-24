import { useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface CoreMeshProps {
  scrollProgressRef: MutableRefObject<number>
  reducedMotion: boolean
}

function SignalPolyhedron({ scrollProgressRef, reducedMotion }: CoreMeshProps) {
  const groupRef = useRef<THREE.Group>(null)
  const innerRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const pointsRef = useRef<THREE.Points>(null)

  const particlePositions = useMemo(() => {
    const count = 240
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const radius = 2.15 + (i % 5) * 0.14
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = radius * Math.cos(phi)
    }
    return positions
  }, [])

  useFrame((state, delta) => {
    if (reducedMotion) return

    const t = state.clock.getElapsedTime()
    const pointerX = state.pointer.x * 0.35
    const pointerY = state.pointer.y * 0.35
    const scrollProgress = scrollProgressRef.current

    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.18
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        pointerY + scrollProgress * 1.4,
        0.05
      )
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        -pointerX * 0.5,
        0.05
      )
      const targetScale = 1 + scrollProgress * 0.25
      groupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.08)
      )
    }

    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.32
      innerRef.current.rotation.x = Math.sin(t * 0.6) * 0.25
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.15
      ringRef.current.rotation.x = Math.PI / 2.6 + Math.cos(t * 0.4) * 0.12
    }

    if (pointsRef.current) {
      pointsRef.current.rotation.y -= delta * 0.08
    }
  })

  return (
    <group ref={groupRef}>
      {/* Outer architectural wireframe */}
      <mesh>
        <icosahedronGeometry args={[1.65, 1]} />
        <meshBasicMaterial color="#F4F3EF" wireframe transparent opacity={0.18} />
      </mesh>

      {/* Inner signal core */}
      <mesh ref={innerRef}>
        <octahedronGeometry args={[0.92, 0]} />
        <meshBasicMaterial color="#FF4D1C" wireframe transparent opacity={0.85} />
      </mesh>

      {/* Solid obsidian core */}
      <mesh>
        <octahedronGeometry args={[0.68, 0]} />
        <meshBasicMaterial color="#09090B" />
      </mesh>

      {/* Orbital triage ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[2.1, 0.012, 8, 96]} />
        <meshBasicMaterial color="#FF4D1C" transparent opacity={0.55} />
      </mesh>

      {/* Distributed knowledge nodes */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#F4F3EF" size={0.032} transparent opacity={0.65} sizeAttenuation />
      </points>
    </group>
  )
}

export interface HeroCoreProps {
  scrollProgressRef: MutableRefObject<number>
  isVisible: boolean
  reducedMotion: boolean
}

export function HeroCore({ scrollProgressRef, isVisible, reducedMotion }: HeroCoreProps) {
  return (
    <div className="h-full w-full pointer-events-auto" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={isVisible && !reducedMotion ? 'always' : 'demand'}
        camera={{ position: [0, 0, 5.4], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <SignalPolyhedron scrollProgressRef={scrollProgressRef} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  )
}

export default HeroCore
