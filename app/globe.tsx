"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import { Component, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AdditiveBlending, CanvasTexture, SRGBColorSpace } from "three";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "world-atlas/countries-50m.json";

const topology = atlas as unknown as Topology<{ countries: GeometryCollection }>;
const countries = feature(topology, topology.objects.countries).features;
const graticule = geoGraticule10();
const width = 2048;
const height = 1024;
const initialCamera: [number, number, number] = [3.1, 1.05, -1.15];

const atmosphereVertex = `
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const atmosphereFragment = `
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 4.0);
    gl_FragColor = vec4(0.24, 0.53, 0.74, rim * 0.55);
  }
`;

function Earth({ highlighted }: { highlighted: ReadonlySet<string> }) {
  const [texture, setTexture] = useState<CanvasTexture>();
  const [imagery, setImagery] = useState<HTMLImageElement>();
  const textureRef = useRef<CanvasTexture | null>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    textureRef.current = map;
    setTexture(map);
    const image = new Image();
    image.onload = () => setImagery(image);
    image.src = "/blue-marble.webp";
    return () => {
      image.onload = null;
      textureRef.current = null;
      map.dispose();
    };
  }, []);

  useEffect(() => {
    const map = textureRef.current;
    const canvas: HTMLCanvasElement | undefined = map?.image;
    const context = canvas?.getContext("2d");
    if (!map || !context) return;

    const palette = getComputedStyle(document.documentElement);
    const color = (name: string) => palette.getPropertyValue(name).trim();
    const holiday = color("--globe-highlight");
    const land = color("--map-land");
    const border = color("--map-border");
    const holidayBorder = color("--map-holiday-border");
    const projection = geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]);
    const path = geoPath(projection, context);
    context.fillStyle = color("--map-ocean");
    context.fillRect(0, 0, width, height);
    if (imagery) {
      context.drawImage(imagery, 0, 0, width, height);
    } else {
      context.beginPath();
      path(graticule);
      context.strokeStyle = color("--map-grid");
      context.lineWidth = 1;
      context.stroke();
    }

    for (const country of countries) {
      const active = highlighted.has(String(country.id));
      context.beginPath();
      path(country);
      if (active || !imagery) {
        context.globalAlpha = imagery ? 0.64 : 1;
        context.fillStyle = active ? holiday : land;
        context.fill();
      }
      context.globalAlpha = imagery && !active ? 0.32 : 1;
      context.strokeStyle = active ? (imagery ? holiday : holidayBorder) : border;
      context.lineWidth = active ? 1.55 : 1;
      context.stroke();
    }
    context.globalAlpha = 1;
    map.needsUpdate = true;
    invalidate();
  }, [highlighted, imagery, invalidate]);

  return (
    <>
      <mesh>
        <sphereGeometry args={[1, 96, 64]} />
        <meshPhongMaterial map={texture} shininess={14} specular="#101719" toneMapped={false} />
      </mesh>
      <mesh renderOrder={1}>
        <sphereGeometry args={[1.014, 96, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  );
}

export function GlobeFallback() {
  return <p className="globe-fallback">The 3D globe is unavailable. You can still browse the holiday list.</p>;
}

class GlobeBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <GlobeFallback /> : this.props.children;
  }
}

export default function Globe({ highlighted }: { highlighted: ReadonlySet<string> }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const [ready, setReady] = useState(false);
  const [spinning, setSpinning] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function zoom(factor: number) {
    const orbit = controls.current;
    if (!orbit) return;
    orbit.autoRotate = false;
    setSpinning(false);
    const offset = orbit.object.position.clone().sub(orbit.target);
    const distance = Math.min(orbit.maxDistance, Math.max(orbit.minDistance, offset.length() * factor));
    orbit.object.position.copy(orbit.target).add(offset.setLength(distance));
    orbit.update();
  }

  function turn(radians: number) {
    const orbit = controls.current;
    if (!orbit) return;
    orbit.autoRotate = false;
    setSpinning(false);
    orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + radians);
    orbit.update();
  }

  return (
    <>
      <GlobeBoundary>
        <Canvas
          camera={{ position: initialCamera, fov: 41 }}
          dpr={[1, 1.75]}
          frameloop="demand"
          fallback={<GlobeFallback />}
          onCreated={() => setReady(true)}
        >
          <ambientLight intensity={1.15} />
          <directionalLight position={[3, 5, -2]} intensity={1.65} color="#fff4e2" />
          <Earth highlighted={highlighted} />
          <OrbitControls
            ref={controls}
            autoRotate={spinning}
            autoRotateSpeed={0.65}
            onStart={() => setSpinning(false)}
            enableDamping={false}
            enablePan={false}
            minDistance={2.7}
            maxDistance={6}
          />
        </Canvas>
      </GlobeBoundary>
      {ready && (
        <div className="globe-tools" role="group" aria-label="Globe controls">
          <button type="button" aria-label={spinning ? "Pause globe rotation" : "Play globe rotation"} onClick={() => setSpinning((active) => !active)}>{spinning ? "Ⅱ" : "▷"}</button>
          <button type="button" aria-label="Rotate globe left" onClick={() => turn(-Math.PI / 9)}>←</button>
          <button type="button" aria-label="Rotate globe right" onClick={() => turn(Math.PI / 9)}>→</button>
          <button type="button" aria-label="Zoom in" onClick={() => zoom(0.82)}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoom(1 / 0.82)}>−</button>
          <button type="button" aria-label="Reset globe view" onClick={() => {
            const orbit = controls.current;
            if (!orbit) return;
            orbit.autoRotate = false;
            setSpinning(false);
            orbit.reset();
          }}>↺</button>
        </div>
      )}
    </>
  );
}
