"use client";
import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { modelById } from "@/data/models";
import { BEARDS, COLOURS, STYLES, type BeardId } from "@/data/styles";
import { capeOf } from "./cape";
import { beardMask, buildSkull, growBeard, growHair, hairDepthMaterial, hairMaterial, lengthAt, onFace, scalpMask, scatter, strandGeometry, strandTexture, type Cut, type Roots, type Skull } from "./hair";

const HEAD = "/models/head/LeePerrySmith.glb";
const MAPS = ["/models/head/Map-COL.jpg", "/models/head/Infinite-Level_02_Tangent_SmoothUV.jpg", "/models/head/Map-SPEC.jpg"];

export type BustProps = {
  slug: string | null;
  beard?: BeardId;
  colour?: string;
  length?: number;
  /** Key light direction in degrees around the head. */
  light?: number;
  quality?: "high" | "low";
  onReady?: () => void;
  shadows?: boolean;
  model?: string;
  /** Draws hair and beard only. The head still hides what is behind it, so hair sits on a photo. */
  hairOnly?: boolean;
};

type Prepared = { geo: THREE.BufferGeometry; cape: THREE.BufferGeometry; skull: Skull; roots: Roots; beardRoots: Roots };
const prepared = new Map<string, Prepared>();
const grown = new Map<string, THREE.DataTexture>();

function prepare(source: THREE.BufferGeometry, quality: "high" | "low"): Prepared {
  const hit = prepared.get(quality);
  if (hit) return hit;
  const geo = source.clone();
  geo.setAttribute("shadeA", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
  geo.setAttribute("shadeB", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
  const skull = buildSkull(geo);
  const high = quality === "high";
  const out = {
    geo, skull, cape: capeOf(source),
    roots: scatter(geo, high ? 30000 : 11000, (u, v) => scalpMask(u, 1 - v), 7, 900, onFace),
    beardRoots: scatter(geo, high ? 9000 : 4000, (u, v) => beardMask(u, 1 - v, "full"), 21, 260),
  };
  prepared.set(quality, out);
  return out;
}

const BALD: Cut = { top: { len: 0, dir: [0, 0, 1], lift: 0.4 }, side: { len: 0, dir: [0, -1, 0], lift: 0.4 } };
const cutOf = (slug: string | null) => STYLES.find((s) => s.slug === slug)?.cut ?? BALD;

function hairFor(pre: Prepared, slug: string | null, length: number, quality: string) {
  const key = `${quality}|${slug}|${length.toFixed(2)}`;
  let t = grown.get(key);
  if (!t) {
    t = strandTexture(growHair(pre.roots, pre.skull, cutOf(slug), length));
    grown.set(key, t);
    if (grown.size > 60) {
      const first = grown.keys().next().value as string;
      grown.delete(first);
    }
  }
  return t;
}
function beardFor(pre: Prepared, id: BeardId, quality: string) {
  const key = `${quality}|beard|${id}`;
  let t = grown.get(key);
  if (!t) {
    const cut = BEARDS[id].cut;
    const nearest = pre.beardRoots;
    const uv = pre.geo.attributes.uv, pos = pre.geo.attributes.position;
    // Root UVs are recovered from the closest vertex; the mesh is dense enough around the mouth.
    const keep = new Float32Array(nearest.count);
    if (cut) {
      const cand: number[] = [];
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 1.9 && pos.getY(i) > -1.4 && pos.getZ(i) > -0.8) cand.push(i);
      for (let i = 0; i < nearest.count; i++) {
        let best = 1e9, bi = 0;
        for (const c of cand) {
          const d = (pos.getX(c) - nearest.pos[i * 3]) ** 2 + (pos.getY(c) - nearest.pos[i * 3 + 1]) ** 2 + (pos.getZ(c) - nearest.pos[i * 3 + 2]) ** 2;
          if (d < best) { best = d; bi = c; }
        }
        keep[i] = cut.region === "full" ? 1 : beardMask(uv.getX(bi), 1 - uv.getY(bi), cut.region) > 0.35 ? 1 : 0;
      }
    }
    t = strandTexture(growBeard(nearest, pre.skull, (i) => keep[i], cut));
    grown.set(key, t);
  }
  return t;
}
function shade(pre: Prepared, attr: "shadeA" | "shadeB", cut: Cut) {
  const p = pre.geo.attributes.position, uv = pre.geo.attributes.uv, a = pre.geo.attributes[attr] as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const m = onFace(p.getY(i), p.getZ(i)) ? 0 : scalpMask(uv.getX(i), 1 - uv.getY(i));
    let v = 0;
    if (m > 0 && cut !== BALD) {
      const { len } = lengthAt(cut, p.getX(i), p.getY(i), p.getZ(i));
      const k = Math.min(1, Math.max(0, len / 0.1));
      v = m * (0.1 + 0.85 * Math.sqrt(k) * (len > 0.013 ? 1 : 0.3));
    }
    a.setX(i, v);
  }
  a.needsUpdate = true;
}

export function Bust({ slug, beard = "stubble", colour = "espresso", length = 1, light = 38, quality = "high", onReady, shadows = true, model, hairOnly = false }: BustProps) {
  const { nodes } = useGLTF(HEAD) as unknown as { nodes: Record<string, THREE.Mesh> };
  const [map, normal, spec] = useTexture(MAPS);
  const gl = useThree((s) => s.gl);
  const pre = useMemo(() => prepare(nodes.LeePerrySmith.geometry, quality), [nodes, quality]);
  const mixU = useRef({ value: 1 });
  const morph = useRef(1);
  const beardMorph = useRef(1);
  const last = useRef<{ slug: string | null; length: number } | null>(null);

  const skin = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, normal, spec]) { t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true; }
    const m = new THREE.MeshPhysicalMaterial({ map, normalMap: normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.6, clearcoat: 0.08, clearcoatRoughness: 0.45, envMapIntensity: 0.55 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uMix = mixU.current;
      s.uniforms.uSpec = { value: spec };
      s.uniforms.uHair = hairUniform.current;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float shadeA; attribute float shadeB; uniform float uMix; varying float vShade; varying vec2 vU;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShade = mix(shadeA, shadeB, smoothstep(0.,1.,uMix)); vU = uv;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vShade; varying vec2 vU; uniform sampler2D uSpec; uniform vec3 uHair; float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}")
        .replace("#include <map_fragment>", `#include <map_fragment>
          float dots = hsh(floor(vU*vec2(620.,620.)));
          float st = clamp(vShade * (0.72 + 0.5*dots), 0., 0.96);
          diffuseColor.rgb = mix(diffuseColor.rgb, uHair*0.8 + 0.012, st);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.74, 0.4, texture2D(uSpec, vU).g) + st*0.25;");
    };
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, normal, spec, gl]);

  const look = modelById(model);
  const tone = useMemo(() => new THREE.Color(...look.tone), [look]);
  const mask = useMemo(() => new THREE.MeshBasicMaterial({ colorWrite: false }), []);
  const hairUniform = useRef({ value: new THREE.Color() });
  const hair = useMemo(() => hairMaterial(), []);
  const beardMat = useMemo(() => hairMaterial(), []);
  const depth = useMemo(() => hairDepthMaterial(hair), [hair]);
  const geo = useMemo(() => strandGeometry(pre.roots.count), [pre]);
  const beardGeo = useMemo(() => strandGeometry(pre.beardRoots.count), [pre]);
  const cape = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#08080a", roughness: 0.42, sheen: 1, sheenColor: new THREE.Color("#3a3d44"), sheenRoughness: 0.35, side: THREE.DoubleSide }), []);

  useEffect(() => {
    const next = hairFor(pre, slug, length, quality);
    const u = hair.uniforms;
    const w = quality === "high" ? 0.0105 : 0.018;
    u.uWidth.value = w;
    beardMat.uniforms.uWidth.value = w * 0.72;
    const prev = last.current;
    if (!prev || prev.slug === slug) {
      u.uA.value = next; u.uB.value = next; morph.current = 1;
      shade(pre, "shadeA", cutOf(slug)); shade(pre, "shadeB", cutOf(slug));
    } else {
      u.uA.value = u.uB.value; u.uB.value = next; morph.current = 0;
      shade(pre, "shadeA", cutOf(prev.slug)); shade(pre, "shadeB", cutOf(slug));
    }
    last.current = { slug, length };
    onReady?.();
  }, [pre, slug, length, quality, hair, beardMat, onReady]);

  useEffect(() => {
    const next = beardFor(pre, beard, quality);
    const u = beardMat.uniforms;
    u.uA.value = u.uB.value ?? next; u.uB.value = next; beardMorph.current = 0;
  }, [pre, beard, quality, beardMat]);

  const target = useMemo(() => {
    const c = COLOURS.find((x) => x.id === colour) ?? COLOURS[1];
    return { root: new THREE.Color(c.root), tip: new THREE.Color(c.tip) };
  }, [colour]);
  useEffect(() => {
    for (const m of [hair, beardMat]) if (!m.userData.set) { m.uniforms.uColor.value.copy(target.root); m.uniforms.uTip.value.copy(target.tip); m.userData.set = true; }
  }, [hair, beardMat, target]);

  const group = useRef<THREE.Group>(null);
  const shapeV = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useEffect(() => () => { geo.dispose(); beardGeo.dispose(); hair.dispose(); beardMat.dispose(); depth.dispose(); skin.dispose(); cape.dispose(); }, [geo, beardGeo, hair, beardMat, depth, skin, cape]);
  const key = useRef<THREE.DirectionalLight>(null);
  const angle = useRef(light);
  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05);
    morph.current = Math.min(1, morph.current + step / 1.15);
    beardMorph.current = Math.min(1, beardMorph.current + step / 0.8);
    mixU.current.value = morph.current;
    hair.uniforms.uMix.value = morph.current;
    beardMat.uniforms.uMix.value = beardMorph.current;
    hair.uniforms.uTime.value = state.clock.elapsedTime;
    const k = 1 - Math.exp(-step * 5);
    for (const m of [hair, beardMat]) { m.uniforms.uColor.value.lerp(target.root, k); m.uniforms.uTip.value.lerp(target.tip, k); }
    hairUniform.current.value.copy(hair.uniforms.uColor.value);
    skin.color.lerp(tone, k);
    group.current?.scale.lerp(shapeV.set(...look.shape), k);
    angle.current += (light - angle.current) * k;
    const a = (angle.current * Math.PI) / 180;
    const cam = state.camera as THREE.PerspectiveCamera;
    const px = (2 * Math.tan((cam.fov * Math.PI) / 360)) / state.size.height / state.gl.getPixelRatio();
    for (const m of [hair, beardMat]) {
      m.uniforms.uKey.value.set(Math.sin(a), 0.55, Math.cos(a));
      m.uniforms.uRim.value.set(-Math.sin(a) * 0.9, 0.5, -Math.abs(Math.cos(a)) - 0.25);
      m.uniforms.uPixel.value = px;
    }
    key.current?.position.set(Math.sin(a) * 5, 3.2, Math.cos(a) * 5);
  });

  return (
    <group>
      <directionalLight ref={key} intensity={3.1} color="#ffe9cf" castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={5}
        shadow-camera-left={-2.2} shadow-camera-right={2.2} shadow-camera-top={2.2} shadow-camera-bottom={-2.2} shadow-camera-near={1} shadow-camera-far={12} />
      <group ref={group}><group scale={0.42} position={[0.03, -0.55, 0]}>
        <mesh geometry={pre.geo} material={hairOnly ? mask : skin} receiveShadow castShadow renderOrder={-1} />
        {!hairOnly && <mesh geometry={pre.cape} material={cape} receiveShadow castShadow />}
        <mesh geometry={geo} material={hair} frustumCulled={false} castShadow={shadows} customDepthMaterial={depth} />
        <mesh geometry={beardGeo} material={beardMat} frustumCulled={false} />
      </group></group>
    </group>
  );
}
useGLTF.preload(HEAD);
