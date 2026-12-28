"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Rotate3D } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Region } from "@/lib/storage-layout";
import type { Size } from "@/lib/dimensions";

export type Block = Size & {
  x: number;
  y: number;
  z: number;
  color: string;
  key?: string;
  shape?: "desk" | "chair" | "bed" | "mattress" | "box";
  rotation?: number;
};

function model(size: Size, blocks: Block[], room: boolean) {
  const { width: w, depth: d, height: h } = size;
  const unit = Math.max(w, d, h) / 180;
  const parts: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
  function slab(
    x: number,
    y: number,
    z: number,
    width: number,
    depth: number,
    height: number,
    color: string,
  ) {
    const matrix = new THREE.Matrix4().makeScale(width, height, depth);
    matrix.setPosition(
      x + width / 2 - w / 2,
      z + height / 2 - h / 2,
      y + depth / 2 - d / 2,
    );
    parts.push({ matrix, color: new THREE.Color(color) });
  }
  slab(0, 0, -unit * 2, w, d, unit * 2, "#e1cfb0");
  if (room) {
    const step = Math.max(30, unit * 10);
    for (let x = step; x < w; x += step)
      slab(x, 0, 0, unit / 6, d, unit / 10, "#ac976f");
    for (let y = step; y < d; y += step)
      slab(0, y, 0, w, unit / 6, unit / 10, "#ac976f");
  }
  for (const b of blocks) {
    const { x, y, z, width, depth, height, color, rotation = 0 } = b;
    const leg = Math.min(width, depth) * 0.07;
    const inset = Math.min(width, depth, height) * 0.025;
    function back() {
      if (rotation % 180 === 0)
        slab(
          x,
          rotation === 0 ? y : y + depth - leg,
          z,
          width,
          leg,
          height,
          color,
        );
      else
        slab(
          rotation === 90 ? x + width - leg : x,
          y,
          z,
          leg,
          depth,
          height,
          color,
        );
    }
    if (b.shape === "desk" || b.shape === "chair") {
      const top = b.shape === "desk" ? height : height * 0.52;
      for (const a of [x + leg, x + width - 2 * leg])
        for (const c of [y + leg, y + depth - 2 * leg])
          slab(a, c, z, leg, leg, top, "#735c47");
      slab(x, y, z + top - height * 0.09, width, depth, height * 0.09, color);
      if (b.shape === "chair") back();
    } else if (b.shape === "bed") {
      const foot = Math.min(leg, height * 0.22);
      for (const a of [x + leg, x + width - 2 * leg])
        for (const c of [y + leg, y + depth - 2 * leg])
          slab(a, c, z, leg, leg, foot, "#735c47");
      slab(x, y, z + foot, width, depth, height * 0.6 - foot, color);
      slab(
        x + inset,
        y + inset,
        z + height * 0.6,
        width - 2 * inset,
        depth - 2 * inset,
        height * 0.39,
        "#fff9ec",
      );
      const horizontal = rotation % 180 !== 0;
      const blanketWidth = horizontal ? width * 0.68 : width;
      const blanketDepth = horizontal ? depth : depth * 0.68;
      slab(
        x + (rotation === 270 ? width - blanketWidth : 0),
        y + (rotation === 0 ? depth - blanketDepth : 0),
        z + height * 0.72,
        blanketWidth,
        blanketDepth,
        height * 0.28,
        color,
      );
    } else if (!room) {
      slab(
        x + inset,
        y + inset,
        z,
        width - inset * 2,
        depth - inset * 2,
        height * 0.9,
        color,
      );
      slab(
        x + inset / 2,
        y + inset / 2,
        z + height * 0.9,
        width - inset,
        depth - inset,
        height * 0.085,
        color,
      );
      slab(
        x + width * 0.37,
        y + depth - inset * 1.2,
        z + height * 0.65,
        width * 0.26,
        inset,
        height * 0.08,
        "#385c50",
      );
    } else {
      slab(x, y, z, width, depth, height, color);
    }
  }
  const geometry = new THREE.BoxGeometry();
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({ roughness: 0.86 }),
    parts.length,
  );
  parts.forEach(({ matrix, color }, index) => {
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, color);
  });
  return mesh;
}

const viewpoints = { home: "기본", top: "위", front: "정면" };
type Viewpoint = keyof typeof viewpoints;
type Editor = {
  boxes: Region[];
  select: (index: number) => void;
  floor: (x: number, y: number) => void;
  move: (
    index: number,
    x: number,
    y: number,
    done: boolean,
    origin: Region,
  ) => void;
  cancel: () => void;
};

export default function SpaceView({
  onNudge,
  placement,
  editor,
  ghost,
  size,
  blocks,
  room = false,
}: {
  size: Size;
  blocks: Block[];
  room?: boolean;
  placement?: ReactNode;
  onNudge?: (dx: number, dy: number) => void;
  editor?: Editor;
  ghost?: Region & { color: string };
}) {
  const editing = useEffectEvent(() => editor);
  const [explored, setExplored] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const scene = useRef<THREE.Scene | null>(null);
  const redraw = useRef<() => void>(() => {});
  const pointCamera = useRef<(view: Viewpoint) => void>(() => {});
  const { width, depth, height } = size;

  useEffect(() => {
    const host = container.current!;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      antialias: true,
      alpha: true,
    });
    if (!context) {
      host.textContent = "이 브라우저에서는 3D 보기를 지원하지 않아요.";
      return;
    }
    const renderer = new THREE.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.append(canvas);
    const world = new THREE.Scene();
    scene.current = world;
    const sun = new THREE.DirectionalLight(0xfff6e8, 2.15);
    sun.position.set(-3, 7, 4);
    world.add(sun, new THREE.HemisphereLight(0xfffdf8, 0xdce4ec, 1.95));
    const camera = new THREE.OrthographicCamera();
    const radius = Math.hypot(width, depth, height) / 2;
    camera.near = radius * 0.05;
    camera.far = radius * 9;
    const directions: Record<Viewpoint, [number, number, number]> = {
      home: [0.7, room ? 1.05 : 0.6, 1.25],
      top: [0, 1, 0.00001],
      front: [0, 0, 1],
    };
    camera.position.set(...directions.home).setLength(radius * 4);
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.maxPolarAngle = Math.PI / 2;
    pointCamera.current = (view) => {
      camera.position.set(...directions[view]).setLength(radius * 4);
      controls.update();
    };
    const walls: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>[] =
      [];
    if (room) {
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ color: "#f6eddb" }),
      );
      back.position.z = -depth / 2;
      const left = new THREE.Mesh(
        new THREE.PlaneGeometry(depth, height),
        new THREE.MeshStandardMaterial({ color: "#fffbef" }),
      );
      left.rotation.y = Math.PI / 2;
      left.position.x = -width / 2;
      walls.push(back, left);
      world.add(...walls);
    }
    const pointer = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    function rayAt(e: PointerEvent) {
      const bounds = canvas.getBoundingClientRect();
      pointer.set(
        ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
        1 - ((e.clientY - bounds.top) / bounds.height) * 2,
      );
      ray.setFromCamera(pointer, camera);
      return ray.ray;
    }
    let drag:
      | {
          id: number;
          index: number;
          start: THREE.Vector3;
          box: Region;
          clientX: number;
          clientY: number;
        }
      | undefined;
    let floorStart: PointerEvent | undefined;
    function down(e: PointerEvent) {
      const state = editing();
      if (drag) {
        e.stopImmediatePropagation();
        return;
      }
      if (!state || !e.isPrimary || e.button !== 0) return;
      const line = rayAt(e);
      let closest = Infinity;
      for (const [index, box] of state.boxes.entries()) {
        const min = new THREE.Vector3(
          box.x - width / 2,
          box.z - height / 2,
          box.y - depth / 2,
        );
        const max = min
          .clone()
          .add(new THREE.Vector3(box.width, box.height, box.depth));
        const hit = line.intersectBox(
          new THREE.Box3(min, max),
          new THREE.Vector3(),
        );
        if (hit && line.origin.distanceTo(hit) < closest) {
          closest = line.origin.distanceTo(hit);
          drag = {
            id: e.pointerId,
            index,
            start: hit,
            box,
            clientX: e.clientX,
            clientY: e.clientY,
          };
        }
      }
      if (drag) {
        e.stopImmediatePropagation();
        canvas.setPointerCapture(e.pointerId);
        state.select(drag.index);
      } else floorStart = e;
    }
    function track(e: PointerEvent) {
      if (
        floorStart?.pointerId === e.pointerId &&
        Math.hypot(
          e.clientX - floorStart.clientX,
          e.clientY - floorStart.clientY,
        ) >= 4
      )
        floorStart = undefined;
      if (!drag || drag.id !== e.pointerId) return;
      e.stopImmediatePropagation();
      const { start, box, index, clientX, clientY } = drag;
      if (Math.hypot(e.clientX - clientX, e.clientY - clientY) < 3) {
        editing()?.cancel();
        return;
      }
      const normal = camera.getWorldDirection(new THREE.Vector3());
      if (Math.abs(normal.y) < 0.1) normal.setY(0).normalize();
      else normal.set(0, 1, 0);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
        normal,
        start,
      );
      const dest = rayAt(e).intersectPlane(plane, new THREE.Vector3());
      if (dest)
        editing()?.move(
          index,
          box.x + dest.x - start.x,
          box.y + dest.z - start.z,
          e.type === "pointerup",
          box,
        );
    }
    function end(e: PointerEvent) {
      if (drag?.id === e.pointerId) {
        if (e.type === "pointerup") track(e);
        else editing()?.cancel();
        drag = undefined;
      } else if (
        floorStart?.pointerId === e.pointerId &&
        e.type === "pointerup" &&
        Math.hypot(
          e.clientX - floorStart.clientX,
          e.clientY - floorStart.clientY,
        ) < 4
      ) {
        const hit = rayAt(e).intersectPlane(
          new THREE.Plane(new THREE.Vector3(0, 1, 0), height / 2),
          new THREE.Vector3(),
        );
        if (hit) editing()?.floor(hit.x + width / 2, hit.z + depth / 2);
      }
      floorStart = undefined;
    }
    canvas.addEventListener("pointerdown", down, true);
    canvas.addEventListener("pointermove", track, true);
    canvas.addEventListener("pointerup", end, true);
    canvas.addEventListener("pointercancel", end, true);
    canvas.addEventListener("lostpointercapture", end, true);
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, depth)),
      new THREE.LineBasicMaterial({
        color: 0x56735f,
        transparent: true,
        opacity: room ? 0.14 : 0.5,
      }),
    );
    world.add(frame);
    const draw = () => renderer.render(world, camera);
    redraw.current = draw;
    controls.addEventListener("change", draw);
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      const extent = radius * 1.06;
      camera.right = extent * Math.max(1, w / h);
      camera.left = -camera.right;
      camera.top = extent * Math.max(1, h / w);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      draw();
    });
    observer.observe(host);
    return () => {
      redraw.current = () => {};
      canvas.removeEventListener("pointerdown", down, true);
      canvas.removeEventListener("pointermove", track, true);
      canvas.removeEventListener("pointerup", end, true);
      canvas.removeEventListener("pointercancel", end, true);
      canvas.removeEventListener("lostpointercapture", end, true);
      observer.disconnect();
      pointCamera.current = () => {};
      for (const wall of walls) {
        wall.geometry.dispose();
        wall.material.dispose();
      }
      controls.dispose();
      frame.geometry.dispose();
      frame.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      scene.current = null;
    };
  }, [width, depth, height, room]);

  useEffect(() => {
    const world = scene.current;
    if (!world) return;
    const mesh = model({ width, depth, height }, blocks, room);
    world.add(mesh);
    redraw.current();
    return () => {
      world.remove(mesh);
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    };
  }, [blocks, width, depth, height, room]);

  useEffect(() => {
    const world = scene.current;
    if (!ghost || !world) return;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(ghost.width, ghost.height, ghost.depth),
      new THREE.MeshBasicMaterial({
        color: ghost.color,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        depthTest: false,
      }),
    );
    mesh.position.set(
      ghost.x + (ghost.width - width) / 2,
      ghost.z + (ghost.height - height) / 2,
      ghost.y + (ghost.depth - depth) / 2,
    );
    world.add(mesh);
    redraw.current();
    return () => {
      world.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      redraw.current();
    };
  }, [ghost, width, depth, height, room]);

  return (
    <div className="relative h-full min-h-60 overflow-hidden rounded-2xl bg-[#efeee2]">
      <div
        ref={container}
        onPointerDownCapture={() => setExplored(true)}
        role="img"
        tabIndex={onNudge ? 0 : undefined}
        onKeyDown={(e) => {
          if (!onNudge) return;
          const step = e.shiftKey ? 10 : 1;
          const dx =
            e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
          const dy =
            e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
          if (dx || dy) {
            e.preventDefault();
            onNudge(dx, dy);
          }
        }}
        aria-label={room ? "방 입체도" : "수납 공간 입체도"}
        className="peer absolute inset-x-0 top-8 bottom-4 grid cursor-grab focus-visible:-outline-offset-4 place-items-center text-sm active:cursor-grabbing"
      />
      <div
        className="absolute top-2 left-3 flex"
        role="group"
        aria-label="시점 이동"
      >
        {(Object.keys(viewpoints) as Viewpoint[]).map((view) => (
          <button
            type="button"
            key={view}
            onClick={() => pointCamera.current(view)}
            className="min-h-11 min-w-11 cursor-pointer rounded-full px-2 text-sm font-medium text-primary hover:bg-primary/8 sm:px-3"
          >
            {viewpoints[view]}
          </button>
        ))}
      </div>
      {placement && <div className="absolute bottom-2 left-3">{placement}</div>}
      {onNudge && (
        <span className="pointer-events-none absolute bottom-3 right-3 left-28 hidden text-right text-xs peer-focus-visible:block">
          방향키로 이동 · Shift와 함께 10 cm
        </span>
      )}
      {!explored && (
        <span className="pointer-events-none peer-focus-visible:hidden absolute right-4 bottom-5 flex items-center gap-1 text-xs text-muted-foreground">
          <Rotate3D size={15} />
          {editor ? "끌어서 옮기기" : "끌어서 둘러보기"}
        </span>
      )}
    </div>
  );
}
