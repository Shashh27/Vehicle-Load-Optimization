import { useMemo, useRef, useState } from 'react'
import { Card, Typography, Empty, Space, Tag, Switch } from 'antd'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

const SCALE = 0.01 // convert mm -> scene units (1 unit = 1 cm)

// Modern Truck Model
function TruckModel({ containerDimensions, showTransparent }) {
  const [W, D, H] = containerDimensions
  const sW = W * SCALE
  const sD = D * SCALE
  const sH = H * SCALE
  
  const chassisHeight = 3
  
  return (
    <group>
      {/* Ground shadow plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sW / 2, -0.5, sD / 2]} receiveShadow>
        <planeGeometry args={[sW * 3, sD * 3]} />
        <shadowMaterial opacity={0.3} />
      </mesh>
      
      {/* Transparent Container Box */}
      <group position={[sW / 2, sH / 2 + chassisHeight, sD / 2]}>
        {/* Main container - transparent when viewing boxes */}
        <mesh>
          <boxGeometry args={[sW, sH, sD]} />
          <meshStandardMaterial 
            color={showTransparent ? "#ff6b35" : "#D85A28"}
            transparent={true}
            opacity={showTransparent ? 0.15 : 0.85}
            metalness={0.3}
            roughness={0.7}
            side={THREE.DoubleSide}
            depthWrite={!showTransparent}
          />
        </mesh>
        
        {/* Container frame edges - always visible */}
        <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(sW, sH, sD)]} />
          <lineBasicMaterial color="#cc4422" linewidth={2} />
        </lineSegments>
        
        {/* Corrugated vertical lines - only when opaque */}
        {!showTransparent && Array.from({ length: 20 }).map((_, i) => {
          const spacing = sW / 19
          const x = -sW/2 + (i * spacing)
          return (
            <group key={`corrugate-${i}`}>
              <mesh position={[x, 0, sD/2 + 0.05]}>
                <boxGeometry args={[0.3, sH, 0.1]} />
                <meshStandardMaterial color="#B84B20" />
              </mesh>
              <mesh position={[x, 0, -sD/2 - 0.05]}>
                <boxGeometry args={[0.3, sH, 0.1]} />
                <meshStandardMaterial color="#B84B20" />
              </mesh>
            </group>
          )
        })}
      </group>
    </group>
  )
}

const ProductBox = ({ boxData, productColor, chassisHeight }) => {
  const meshRef = useRef()
  const [hovered, setHovered] = useState(false)
  
  // FIXED: Correct position calculation
  const { centerPosition, boxDimensions, originalDims } = useMemo(() => {
    // Backend gives us: position (corner) and dimensions (actual w, d, h used)
    const [cornerX, cornerY, cornerZ] = boxData.position  // mm
    const [actualW, actualD, actualH] = boxData.dimensions  // mm (after rotation)
    
    // Convert to scene units (cm)
    const w = actualW * SCALE
    const d = actualD * SCALE
    const h = actualH * SCALE
    
    // Convert corner position to scene units
    const x = cornerX * SCALE
    const y = cornerY * SCALE
    const z = cornerZ * SCALE
    
    // Calculate center position for Three.js
    // Backend coordinate system: X=width, Y=depth, Z=height
    // Three.js: X=width, Y=height, Z=depth
    // So we need to swap Y and Z
    const centerX = x + w / 2
    const centerY = z + h / 2 + chassisHeight  // Z becomes Y (height)
    const centerZ = y + d / 2  // Y becomes Z (depth)
    
    return {
      centerPosition: [centerX, centerY, centerZ],
      boxDimensions: [w, h, d],  // Swap to match Three.js: [width, height, depth]
      originalDims: [actualW, actualD, actualH]
    }
  }, [boxData.position, boxData.dimensions, chassisHeight])
  
  return (
    <group position={centerPosition}>
      <mesh 
        ref={meshRef} 
        castShadow
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          setHovered(false)
          document.body.style.cursor = 'default'
        }}
      >
        <boxGeometry args={boxDimensions} />
        <meshStandardMaterial 
          color={hovered ? '#ffffff' : productColor}
          opacity={0.9} 
          transparent 
          metalness={0.3}
          roughness={0.5}
        />
      </mesh>
      
      {/* Box edges */}
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(...boxDimensions)]} />
        <lineBasicMaterial color="#000" opacity={0.4} transparent linewidth={1} />
      </lineSegments>
      
      {/* Hover label */}
      {hovered && (
        <Html distanceFactor={10}>
          <div style={{
            background: 'rgba(0, 0, 0, 0.95)',
            color: 'white',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            boxShadow: '0 4px 16px rgba(0,0,0,0.6)',
            border: `2px solid ${productColor}`,
            transform: 'translate(-50%, -120%)'
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '6px', fontSize: '14px' }}>
              {boxData.product}
            </div>
            <div style={{ fontSize: '11px', opacity: 0.9 }}>
              {originalDims[0]} × {originalDims[1]} × {originalDims[2]} mm
            </div>
            <div style={{ fontSize: '10px', opacity: 0.7, marginTop: '4px' }}>
              Weight: {boxData.weight} kg
            </div>
          </div>
        </Html>
      )}
    </group>
  )
}

// Import Html from drei
import { Html } from '@react-three/drei'

function Scene({ vehicle, packed, productColors, showTransparent }) {
  const bounds = vehicle?.dimensions || [6000, 2400, 2600]
  const [W, D, H] = bounds
  const sW = W * SCALE
  const sD = D * SCALE
  const sH = H * SCALE
  const chassisHeight = 3
  
  // Memoize packed items
  const stablePackedItems = useMemo(() => {
    return packed || []
  }, [packed])
  
  return (
    <>
      <color attach="background" args={['#0a0a0a']} />
      <fog attach="fog" args={['#0a0a0a', 100, 500]} />
      
      <ambientLight intensity={0.6} />
      <directionalLight 
        position={[100, 150, 100]} 
        intensity={1.2} 
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={500}
        shadow-camera-left={-150}
        shadow-camera-right={150}
        shadow-camera-top={150}
        shadow-camera-bottom={-150}
      />
      <directionalLight position={[-100, 100, -100]} intensity={0.5} />
      <hemisphereLight skyColor="#4a5f7f" groundColor="#1a1a1a" intensity={0.4} />
      <pointLight position={[0, 80, 0]} intensity={0.3} distance={200} />
      
      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sW / 2, -0.1, sD / 2]} receiveShadow>
        <planeGeometry args={[sW * 4, sD * 4]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.9} metalness={0.1} />
      </mesh>
      
      {/* Grid helper for reference */}
      <gridHelper 
        args={[Math.max(sW, sD) * 2, 20, '#333333', '#222222']} 
        position={[sW / 2, 0, sD / 2]} 
      />
      
      {/* Main scene group */}
      <group name="SceneRoot">
        {/* Truck Model */}
        <TruckModel containerDimensions={bounds} showTransparent={showTransparent} />
        
        {/* Packed Items */}
        {stablePackedItems.map((item, idx) => (
          <ProductBox 
            key={`${item.product}-${idx}-${item.position.join('-')}`}
            boxData={item}
            productColor={productColors[item.product] || '#999'}
            chassisHeight={chassisHeight}
          />
        ))}
      </group>
      
      <OrbitControls 
        makeDefault 
        minDistance={50}
        maxDistance={400}
        enablePan={true}
        maxPolarAngle={Math.PI / 2 - 0.1}
        minPolarAngle={0.2}
        enableDamping={true}
        dampingFactor={0.05}
        target={[sW / 2, sH / 2, sD / 2]}
      />
    </>
  )
}

export default function TruckViewer({ vehicle, packedItems }) {
  const [showTransparent, setShowTransparent] = useState(true)
  
  // Calculate volume utilization
  const stats = useMemo(() => {
    if (!vehicle || !packedItems || packedItems.length === 0) return null
    
    const [W, D, H] = vehicle.dimensions
    const totalVolume = W * D * H
    const usedVolume = packedItems.reduce((sum, item) => {
      const [w, d, h] = item.dimensions
      return sum + (w * d * h)
    }, 0)
    
    const utilization = ((usedVolume / totalVolume) * 100).toFixed(1)
    const remainingVolume = totalVolume - usedVolume
    
    // Group items by product for summary
    const productSummary = {}
    packedItems.forEach(item => {
      if (!productSummary[item.product]) {
        productSummary[item.product] = {
          count: 0,
          totalWeight: 0,
          totalVolume: 0
        }
      }
      productSummary[item.product].count++
      productSummary[item.product].totalWeight += item.weight
      const [w, d, h] = item.dimensions
      productSummary[item.product].totalVolume += (w * d * h)
    })
    
    return {
      totalBoxes: packedItems.length,
      utilization,
      usedVolume: (usedVolume / 1000000).toFixed(2),
      remainingVolume: (remainingVolume / 1000000).toFixed(2),
      totalVolume: (totalVolume / 1000000).toFixed(2),
      productSummary
    }
  }, [vehicle, packedItems])
  
  // Assign colors based on product name
  const productColors = useMemo(() => {
    if (!packedItems || packedItems.length === 0) return {}
    
    const colors = [
      '#1890ff', '#52c41a', '#faad14', '#f5222d', 
      '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16',
      '#2ecc71', '#e74c3c', '#9b59b6', '#f39c12',
      '#3498db', '#1abc9c', '#e67e22', '#c0392b'
    ]
    
    const uniqueProducts = [...new Set(packedItems.map(item => item.product))]
    const colorMap = {}
    uniqueProducts.forEach((product, idx) => {
      colorMap[product] = colors[idx % colors.length]
    })
    return colorMap
  }, [packedItems])
  
  // Count products
  const productCounts = useMemo(() => {
    if (!packedItems || packedItems.length === 0) return {}
    
    const counts = {}
    packedItems.forEach(item => {
      counts[item.product] = (counts[item.product] || 0) + 1
    })
    return counts
  }, [packedItems])

  return (
    <Card 
      size="small" 
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Typography.Text strong style={{ fontSize: 16 }}>🚛 Container Loading Visualization</Typography.Text>
          <Space>
            <span style={{ fontSize: 12, color: '#888' }}>Container View:</span>
            <Switch 
              checked={showTransparent} 
              onChange={setShowTransparent}
              checkedChildren="Transparent"
              unCheckedChildren="Solid"
            />
          </Space>
        </div>
      }
      styles={{ body: { padding: 0, height: '100%' } }}
      style={{ width: '100%', height: '100%' }}
    >
      {!vehicle || !packedItems || packedItems.length === 0 ? (
        <div style={{ height: '100%', minHeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Empty 
            description="No packing data available. Please optimize first." 
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      ) : (
        <div style={{ height: 'calc(100vh - 64px - 32px)', position: 'relative' }}>
          <Canvas 
            dpr={[1, 2]} 
            shadows 
            camera={{ position: [150, 120, 150], fov: 40 }}
            gl={{ 
              preserveDrawingBuffer: true,
              antialias: true,
              alpha: false
            }}
          >
            <Scene 
              vehicle={vehicle} 
              packed={packedItems}
              productColors={productColors}
              showTransparent={showTransparent}
            />
          </Canvas>
          
          {/* Statistics Panel */}
          {stats && (
            <div style={{
              position: 'absolute',
              top: 16,
              right: 16,
              background: 'rgba(0,0,0,0.9)',
              padding: '20px',
              borderRadius: '12px',
              minWidth: '260px',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <Typography.Text strong style={{ color: '#fff', fontSize: 15, display: 'block', marginBottom: 16 }}>
                📦 Loading Statistics
              </Typography.Text>
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.1)'
                }}>
                  <Typography.Text style={{ color: '#aaa', fontSize: 12 }}>Total Boxes:</Typography.Text>
                  <Typography.Text strong style={{ color: '#fff', fontSize: 18 }}>
                    {stats.totalBoxes}
                  </Typography.Text>
                </div>
                
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '8px 0'
                }}>
                  <Typography.Text style={{ color: '#aaa', fontSize: 12 }}>Space Utilization:</Typography.Text>
                  <Tag 
                    color={stats.utilization >= 80 ? 'success' : stats.utilization >= 60 ? 'warning' : 'error'} 
                    style={{ margin: 0, fontWeight: 'bold', fontSize: '14px', padding: '4px 12px' }}
                  >
                    {stats.utilization}%
                  </Tag>
                </div>
                
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ marginBottom: 8 }}>
                    <Typography.Text style={{ color: '#52c41a', fontSize: 11, display: 'block' }}>
                      ✓ Used Volume: {stats.usedVolume} m³
                    </Typography.Text>
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <Typography.Text style={{ color: '#faad14', fontSize: 11, display: 'block' }}>
                      ○ Remaining: {stats.remainingVolume} m³
                    </Typography.Text>
                  </div>
                  <div>
                    <Typography.Text style={{ color: '#888', fontSize: 11, display: 'block' }}>
                      ∑ Total Capacity: {stats.totalVolume} m³
                    </Typography.Text>
                  </div>
                </div>
              </Space>
            </div>
          )}
          
          {/* Color Legend */}
          <div style={{
            position: 'absolute',
            top: 16,
            left: 16,
            background: 'rgba(0,0,0,0.9)',
            padding: '16px',
            borderRadius: '12px',
            maxHeight: '400px',
            maxWidth: '280px',
            overflowY: 'auto',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <Typography.Text strong style={{ color: '#fff', fontSize: 14, display: 'block', marginBottom: 14 }}>
              🎨 Products Legend
            </Typography.Text>
            <Space direction="vertical" size={10} style={{ width: '100%' }}>
              {Object.entries(productColors)
                .sort((a, b) => (productCounts[b[0]] || 0) - (productCounts[a[0]] || 0))
                .map(([product, color]) => {
                  const count = productCounts[product] || 0
                  return (
                    <div 
                      key={product} 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: 10,
                        padding: '6px 8px',
                        borderRadius: '6px',
                        background: 'rgba(255,255,255,0.03)',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                    >
                      <div style={{ 
                        width: 24, 
                        height: 24, 
                        background: color, 
                        borderRadius: 4,
                        boxShadow: `0 0 8px ${color}40`,
                        flexShrink: 0
                      }} />
                      <Typography.Text 
                        style={{ 
                          color: '#fff', 
                          fontSize: 12, 
                          flex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                        title={product}
                      >
                        {product}
                      </Typography.Text>
                      <Tag 
                        color={color} 
                        style={{ 
                          margin: 0, 
                          fontSize: 11, 
                          fontWeight: 'bold',
                          minWidth: '32px',
                          textAlign: 'center'
                        }}
                      >
                        {count}
                      </Tag>
                    </div>
                  )
                })}
            </Space>
          </div>
          
          {/* Controls Instruction */}
          <div style={{
            position: 'absolute',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.85)',
            padding: '12px 20px',
            borderRadius: '8px',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <Space size={16}>
              <Typography.Text style={{ color: '#fff', fontSize: 12 }}>
                💡 <strong>Hover</strong> boxes for details
              </Typography.Text>
              <Typography.Text style={{ color: '#888', fontSize: 11 }}>|</Typography.Text>
              <Typography.Text style={{ color: '#fff', fontSize: 12 }}>
                🖱️ <strong>Drag</strong> to rotate
              </Typography.Text>
              <Typography.Text style={{ color: '#888', fontSize: 11 }}>|</Typography.Text>
              <Typography.Text style={{ color: '#fff', fontSize: 12 }}>
                🔍 <strong>Scroll</strong> to zoom
              </Typography.Text>
            </Space>
          </div>
        </div>
      )}
    </Card>
  )
}