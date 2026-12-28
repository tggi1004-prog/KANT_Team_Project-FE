import type { Size } from "./dimensions";
import type { ProductCard } from "@/types/product";

export type Point = {x:number;y:number;z:number};
export type Region = Size & Point;
export type StorageBox = Region & { productId: number; positioned?: boolean };
export type Measured = ProductCard & Size;

export const limit=120;
const epsilon=1e-6;
const round=(n:number)=>Math.round(n*10)/10;
const endX=(b:Region)=>round(b.x+b.width);
const endY=(b:Region)=>round(b.y+b.depth);
const top=(b:Region)=>round(b.z+b.height);
export const volume=({width,depth,height}:Size)=>width*depth*height;

export function measured(products:ProductCard[]):Measured[]{
  return products.flatMap(p=>p.width_cm && p.depth_cm && p.height_cm && Math.min(p.width_cm,p.depth_cm,p.height_cm)>=0.1
  ? [{...p,width:p.width_cm,depth:p.depth_cm,height:p.height_cm}] : []);
}

function intersection(a:Region,b:Region){
  return Math.max(0,Math.min(endX(a),endX(b))-Math.max(a.x,b.x))*Math.max(0,Math.min(endY(a),endY(b))-Math.max(a.y,b.y));
}

function checkLayout(size: Size, boxes: StorageBox[], requireSupport: boolean) {
  if (boxes.length > limit) return "직접 배치는 120개까지 가능해요.";
  for (const [i, box] of boxes.entries()) {
    const values = [box.x, box.y, box.z, box.width, box.depth, box.height];
    if (
      !values.every(n => Number.isFinite(n) && n >= 0 && Math.abs(round(n) - n) < epsilon) ||
      Math.min(box.width, box.depth, box.height) <= 0 ||
      endX(box) > size.width || endY(box) > size.depth || top(box) > size.height
    ) return "공간을 벗어나거나 높이를 넘었어요.";

    let supported = 0;
    for (const [j, other] of boxes.entries()) {
      if (i === j) continue;
      if (requireSupport && top(other) === box.z) supported += intersection(other, box);
      if (other.z < top(box) && top(other) > box.z && intersection(other, box) > epsilon)
        return "다른 상품과 겹쳐요.";
    }
    if (requireSupport && box.z > 0 && supported + epsilon < box.width * box.depth)
      return "상자가 걸쳐 있어요.";
  }
  return "";
}

export function violation(size: Size, boxes: StorageBox[]) {
  return checkLayout(size, boxes, true);
}

export function settleBoxes(size: Size, boxes: StorageBox[]) {
  const error = checkLayout(size, boxes, false);
  if (error) return { boxes, error };

  const settled = boxes.slice();
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a].z - boxes[b].z);
  const landed: StorageBox[] = [];
  for (const i of order) {
    const box = boxes[i];
    let z = 0;
    for (const base of landed) {
      if (intersection(base, box) > epsilon) z = Math.max(z, top(base));
    }
    if (z !== box.z) settled[i] = { ...box, z };
    landed.push(settled[i]);
  }
  return { boxes: settled, error: violation(size, settled) };
}

export function stackBox(size: Size, boxes: StorageBox[], index: number, target: number) {
  const item = boxes[index];
  const rest = settleBoxes(size, boxes.filter((_, i) => i !== index));
  if (rest.error) return { boxes, error: "이 상자를 빼면 위 상자가 걸쳐요." };
  const base = rest.boxes[target > index ? target - 1 : target];
  const z = top(base);
  if (round(z + item.height) > size.height) return { boxes, error: "쌓으면 공간 높이를 넘어요." };
  const supports = rest.boxes.filter(b => top(b) === z);
  const blockers = rest.boxes.filter(b => b.z < round(z + item.height) && top(b) > z);
  const edges = [...supports, ...blockers];
  let blocked = false;
  for (const [width, depth] of [[item.width, item.depth], [item.depth, item.width]]) {
    const xs = new Set(edges.flatMap(b => [b.x, endX(b), round(b.x - width), round(endX(b) - width)]));
    const ys = new Set(edges.flatMap(b => [b.y, endY(b), round(b.y - depth), round(endY(b) - depth)]));
    let best: StorageBox | undefined;
    let distance = Infinity;
    for (const x of xs) {
      if (x < 0 || round(x + width) > size.width || x >= endX(base) || round(x + width) <= base.x) continue;
      for (const y of ys) {
        if (y < 0 || round(y + depth) > size.depth || y >= endY(base) || round(y + depth) <= base.y) continue;
        const d = (x - base.x) ** 2 + (y - base.y) ** 2;
        if (d >= distance) continue;
        const candidate = { ...item, width, depth, x, y, z, positioned: true };
        const area = supports.reduce((sum, b) => sum + intersection(b, candidate), 0);
        if (area + epsilon < width * depth) continue;
        if (blockers.some(b => intersection(b, candidate) > epsilon)) {
          blocked = true;
          continue;
        }
        best = candidate;
        distance = d;
      }
    }
    if (best) return { boxes: rest.boxes.toSpliced(index, 0, best), error: "" };
    if (width === depth) break;
  }
  return { boxes, error: blocked ? "위에 다른 상자가 있어요." : "아래 상자가 좁아 올릴 수 없어요." };
}

export function resizeBoxes(size: Size, boxes: StorageBox[]) {
  const inside = boxes.filter(b => endX(b) <= size.width && endY(b) <= size.depth && top(b) <= size.height);
  if (inside.length === boxes.length || boxes.length > limit) return inside;

  const kept = new Map<StorageBox, StorageBox>();
  for (const box of inside.toSorted((a, b) => a.z - b.z)) {
    let z = 0, support = 0;
    for (const base of kept.values()) {
      const area = intersection(box, base);
      if (area <= epsilon || top(base) < z) continue;
      if (top(base) > z) support = 0;
      z = top(base);
      support += area;
    }
    if (!z || support + epsilon >= box.width * box.depth)
      kept.set(box, z === box.z ? box : { ...box, z });
  }
  return inside.flatMap(b => kept.get(b) ?? []);
}

export function gaps(size:Size,boxes:StorageBox[]){
  const spaces:Region[]=[];
  const bases:Region[]=[{...size,x:0,y:0,z:0},...boxes.map(b=>({...b,z:top(b),height:round(size.height-top(b))}))];
  for(const base of bases){
    if(base.height<=0)continue;
    let free=[base];
    for(const b of boxes){
      if(b.z!==base.z)continue;
      const next:Region[]=[];
      for(const g of free){
        if(intersection(g,b)<epsilon){next.push(g);continue}
        if(b.x>g.x)next.push({...g,width:round(b.x-g.x)});
        if(endX(b)<endX(g))next.push({...g,x:endX(b),width:round(endX(g)-endX(b))});
        if(b.y>g.y)next.push({...g,depth:round(b.y-g.y)});
        if(endY(b)<endY(g))next.push({...g,y:endY(b),depth:round(endY(g)-endY(b))});
      }
      free=next.filter((r,i)=>!next.some((s,j)=>i!==j&&s.x<=r.x&&s.y<=r.y&&endX(s)>=endX(r)&&endY(s)>=endY(r)&&(j<i||volume(s)>volume(r)))).slice(0,limit);
    }
    spaces.push(...free);
  }
  return spaces.sort((a,b)=>a.z-b.z||volume(b)-volume(a));
}

export function fit(g:Region,p:Measured): StorageBox | undefined{
  if(p.height>g.height)return;
  for(const [width,depth] of [[p.width,p.depth],[p.depth,p.width]]){
    if(width<=g.width&&depth<=g.depth)return {x:g.x,y:g.y,z:g.z,width,depth,height:p.height,productId:p.id};
  }
}

export function fill(size:Size,boxes:StorageBox[],product:Measured,count:number){
  const next=boxes.slice();
  while(next.length<limit&&next.length-boxes.length<count){
    const box=gaps(size,next).map(g=>fit(g,product)).find(Boolean);
    if(!box)break;
    next.push(box);
  }
  return next;
}

export function removeOneIndex(boxes: StorageBox[], productId: number) {
  const candidates = boxes.map((_, i) => i)
    .filter(i => boxes[i].productId === productId)
    .sort((i, j) => Number(!!boxes[i].positioned) - Number(!!boxes[j].positioned) ||
      boxes[j].z - boxes[i].z || j - i);
  return candidates.find(i => !boxes.some(other =>
    top(boxes[i]) === other.z && intersection(boxes[i], other) > epsilon
  )) ?? candidates[0] ?? -1;
}

export function arrangeMixed(size: Size, boxes: StorageBox[], catalog: Map<number, Measured>) {
  const counts = new Map<number, number>();
  for (const b of boxes) counts.set(b.productId, (counts.get(b.productId) ?? 0) + 1);
  const products = Array.from(counts.keys(), id => catalog.get(id)!);
  products.sort((a, b) => b.width * b.depth - a.width * a.depth || b.height - a.height);
  let next: StorageBox[] = [];
  for (const p of products) {
    const count = counts.get(p.id)!;
    const filled = fill(size, next, p, count);
    if (filled.length !== next.length + count) return;
    next = filled;
  }
  return next;
}

function snap(value:number,edges:number[],distance:number){
  let best=round(value);
  for(const edge of edges){
    const delta=Math.abs(value-edge);
    if(delta<distance){distance=delta;best=round(edge)}
  }
  return best;
}

export function moveBox(size:Size,others:StorageBox[],box:StorageBox,x:number,y:number) {
  const threshold=Math.min(2, Math.min(size.width,size.depth)*0.04);
  return {...box,
    x:snap(x,[0,size.width-box.width,...others.flatMap(o=>[endX(o),o.x-box.width,o.x,endX(o)-box.width])],threshold),
    y:snap(y,[0,size.depth-box.depth,...others.flatMap(o=>[endY(o),o.y-box.depth,o.y,endY(o)-box.depth])],threshold),
  };
}
