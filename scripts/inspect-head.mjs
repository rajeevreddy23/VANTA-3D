// Prints the head scan's bounds, landmarks and profile so the hairline can be fitted to it.
import fs from "node:fs";
const b=fs.readFileSync("public/models/head/LeePerrySmith.glb");
const jl=b.readUInt32LE(12); const j=JSON.parse(b.subarray(20,20+jl)); const bin=b.subarray(28+jl);
console.log(JSON.stringify({ext:j.extensionsUsed,nodes:j.nodes,meshes:j.meshes,mats:j.materials,acc:j.accessors.map(a=>[a.type,a.componentType,a.count,a.min,a.max])}));
const p=j.meshes[0].primitives[0]; const a=j.accessors[p.attributes.POSITION]; const v=j.bufferViews[a.bufferView];
const off=(v.byteOffset||0)+(a.byteOffset||0), st=v.byteStride||12; const P=[];
for(let i=0;i<a.count;i++)P.push([0,1,2].map(k=>bin.readFloatLE(off+i*st+k*4)));
const f=x=>x.toFixed(2);
// midline profile and width by height
for(let y=-4;y<4.4;y+=0.25){const s=P.filter(q=>Math.abs(q[1]-y)<0.13);if(!s.length)continue;const m=s.filter(q=>Math.abs(q[0])<0.25);
console.log(f(y),"zmid",m.length?f(Math.min(...m.map(q=>q[2])))+".."+f(Math.max(...m.map(q=>q[2]))):"-","x",f(Math.min(...s.map(q=>q[0]))),f(Math.max(...s.map(q=>q[0]))),"z@xmax",f(s.reduce((m,q)=>q[0]>m[0]?q:m)[2]));}
