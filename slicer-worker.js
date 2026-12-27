// Limit the offline worker pool to 4 cores (Windows and Android). Values below 4 make Kiri 4.7.3 start no
// minion pool, and slicing then never completes, so the app never requests them.
const requestedCores=Number(new URL(self.location.href).searchParams.get('cores'));
Object.defineProperty(navigator,'hardwareConcurrency',{value:requestedCores>=1&&requestedCores<=4?requestedCores:4,configurable:true});
const pending=[];
self.onmessage=event=>pending.push(event);
if(new URL(self.location.href).searchParams.get('relay')==='1')
 await import('./slicer-worker-relay.js');
await import('./lib/kiri/run/worker.js');
const dispatch=self.onmessage;
function applyQuotationSpeeds(){
 const print=self.kiri_worker.current.print,cfg=print?.settings?.process?.morphs;
 if(!cfg||print.morphsConverted)return;
 const widgets=Object.values(self.kiri_worker.cache),key=p=>`${Math.round(p.x*10000)},${Math.round(p.y*10000)}`;
 for(const layer of print.output){
  const shellMap=new Map();
  function record(poly,outer){for(const p of poly.points||[])shellMap.set(key(p),outer);for(const hole of poly.inner||[])record(hole,outer)}
  for(const widget of widgets){const slice=widget.slices?.[layer.layer];for(const top of slice?.tops||[])for(let i=0;i<top.shells.length;i++)record(top.shells[i],i===0)}
  let type='',outer=true,previous=null,seconds=0;
  for(const out of layer){
   if(out.type)type=out.type;
   if(type==='shells'&&!out.emit&&out.point){if(shellMap.has(key(out.point)))outer=shellMap.get(key(out.point));out.type=outer?'outer walls':'inner walls'}
   if(out.emit){
    let speed=type==='shells'?(outer?cfg.outer:cfg.inner):type==='sparse infill'?cfg.infill:type==='solid fill'?cfg.solid:out.speed;
    if(layer.layer===0)speed=cfg.first;
    out.speed=Math.min(speed,cfg.flow/(cfg.layer*cfg.width));
   }
   if(previous&&out.point)seconds+=Math.hypot(out.point.x-previous.x,out.point.y-previous.y,out.point.z-previous.z)/Math.max(out.speed,.01);
   if(out.point)previous=out.point;
  }
  if(seconds>0&&seconds<cfg.minTime){
   const factor=seconds/cfg.minTime;
   for(const out of layer)if(out.emit)out.speed=Math.min(out.speed,Math.max(cfg.minSpeed,out.speed*factor));
  }
 }
 print.morphsConverted=true;
}
self.onmessage=event=>{if(event.data?.task==='export')applyQuotationSpeeds();dispatch(event)};
if(new URL(self.location.href).searchParams.get('relay')==='1')
 self.postMessage({__morphsSlicer:'ready'});
for(const event of pending)self.onmessage(event);
