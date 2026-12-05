import { useRef } from 'react'
import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import { TextureLoader } from 'three'

function Earth() {
  const meshRef = useRef()

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.002
    }
  })

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[2, 64, 64]} />
      <meshStandardMaterial
        color="#0EA5E9"
        emissive="#0EA5E9"
        emissiveIntensity={0.2}
        roughness={0.7}
        metalness={0.3}
      />
      {/* Green landmasses effect */}
      <mesh>
        <sphereGeometry args={[2.01, 32, 32]} />
        <meshStandardMaterial color="#22C55E" transparent opacity={0.3} roughness={0.9} />
      </mesh>
    </mesh>
  )
}

function Atmosphere() {
  const meshRef = useRef()

  useFrame(state => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.1
    }
  })

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[2.3, 64, 64]} />
      <meshStandardMaterial color="#2D6A4F" transparent opacity={0.18} roughness={1} wireframe />
    </mesh>
  )
}

const EarthAnimation = () => {
  return (
    <div className="w-full h-[600px] relative">
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <color attach="background" args={['#EADBC8']} />

        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 5, 5]} intensity={1} color="#FAF4EC" />
        <pointLight position={[-5, -5, -5]} intensity={0.5} color="#40916C" />

        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={0.5} />

        <Earth />
        <Atmosphere />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.5}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI - Math.PI / 3}
        />
      </Canvas>

      <div className="absolute top-8 left-1/2 -translate-x-1/2 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-[#2C1B10] mb-2">
          Protect Our <span className="text-primary">Planet</span>
        </h2>
        <p className="text-textLight/70">Every action counts in fighting climate change</p>
      </div>
    </div>
  )
}

export default EarthAnimation
