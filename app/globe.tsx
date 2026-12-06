"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { geoArea, geoCentroid, geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import { Component, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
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
const projection = geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]);
const paths = geoPath(projection);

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
  const outlines = useMemo(() => countries.map((country) => ({ id: String(country.id), path: new Path2D(paths(country) ?? "") })), []);
  const gridPath = useMemo(() => new Path2D(paths(graticule) ?? ""), []);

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
    context.fillStyle = color("--map-ocean");
    context.fillRect(0, 0, width, height);
    if (imagery) {
      context.drawImage(imagery, 0, 0, width, height);
    } else {
      context.strokeStyle = color("--map-grid");
      context.lineWidth = 1;
      context.stroke(gridPath);
    }

    for (const outline of outlines) {
      const active = highlighted.has(outline.id);
      if (active || !imagery) {
        context.globalAlpha = imagery ? 0.64 : 1;
        context.fillStyle = active ? holiday : land;
        context.fill(outline.path);
      }
      context.globalAlpha = imagery && !active ? 0.32 : 1;
      context.strokeStyle = active ? (imagery ? holiday : holidayBorder) : border;
      context.lineWidth = active ? 1.55 : 1;
      context.stroke(outline.path);
    }
    context.globalAlpha = 1;
    map.needsUpdate = true;
    invalidate();
  }, [gridPath, highlighted, imagery, invalidate, outlines]);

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

type Focus = { id: string; country: string };

function centerCountry(orbit: ComponentRef<typeof OrbitControls>, id: string) {
  const country = countries.find((item) => String(item.id) === id);
  if (!country) return false;
  const geometry = country.geometry;
  const land = geometry.type === "MultiPolygon"
    ? geometry.coordinates.map((coordinates) => ({ type: "Polygon" as const, coordinates }))
      .reduce((largest, polygon) => geoArea(polygon) > geoArea(largest) ? polygon : largest)
    : geometry;
  const [longitude, latitude] = geoCentroid(land).map((degrees) => degrees * Math.PI / 180);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return false;
  const distance = orbit.getDistance();
  orbit.autoRotate = false;
  orbit.object.position.set(
    distance * Math.cos(latitude) * Math.cos(longitude),
    distance * Math.sin(latitude),
    -distance * Math.cos(latitude) * Math.sin(longitude),
  ).add(orbit.target);
  orbit.update();
  return true;
}

export default function Globe({ highlighted, focus }: { highlighted: ReadonlySet<string>; focus?: Focus }) {
  const [orbit, setOrbit] = useState<ComponentRef<typeof OrbitControls> | null>(null);
  const [spinning, setSpinning] = useState(() => !focus && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!orbit || !focus) return;
    if (centerCountry(orbit, focus.id)) {
      setSpinning(false);
      setStatus(`Globe centered on ${focus.country}.`);
    } else {
      setStatus(`${focus.country} has no outline on this globe.`);
    }
  }, [focus, orbit]);

  function zoom(factor: number) {
    if (!orbit) return;
    orbit.autoRotate = false;
    setSpinning(false);
    const offset = orbit.object.position.clone().sub(orbit.target);
    const distance = Math.min(orbit.maxDistance, Math.max(orbit.minDistance, offset.length() * factor));
    orbit.object.position.copy(orbit.target).add(offset.setLength(distance));
    orbit.update();
  }

  function turn(radians: number) {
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
        >
          <ambientLight intensity={1.15} />
          <directionalLight position={[3, 5, -2]} intensity={1.65} color="#fff4e2" />
          <Earth highlighted={highlighted} />
          <OrbitControls
            ref={setOrbit}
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
      <p className="globe-status" role="status">{status}</p>
      {orbit && (
        <div className="globe-tools" role="group" aria-label="Globe controls">
          <button type="button" aria-label={spinning ? "Pause globe rotation" : "Play globe rotation"} onClick={() => setSpinning((active) => !active)}>{spinning ? "Ⅱ" : "▷"}</button>
          <button type="button" aria-label="Rotate globe left" onClick={() => turn(-Math.PI / 9)}>←</button>
          <button type="button" aria-label="Rotate globe right" onClick={() => turn(Math.PI / 9)}>→</button>
          <button type="button" aria-label="Zoom in" onClick={() => zoom(0.82)}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoom(1 / 0.82)}>−</button>
          <button type="button" aria-label="Reset globe view" onClick={() => {
            orbit.autoRotate = false;
            setSpinning(false);
            orbit.reset();
            setStatus("");
          }}>↺</button>
        </div>
      )}
    </>
  );
}
