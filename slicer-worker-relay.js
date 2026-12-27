// Worker-compatible subset used by Kiri's minion pool. Native nested workers
// are deliberately not used on Android. Transfer lists retain zero-copy data.
const report=message=>self.postMessage({__morphsSlicer:'error',message});
const base=self.location.href;
self.addEventListener('unhandledrejection',event=>{
 event.preventDefault();
 report(`Android slicer worker: ${event.reason?.message||String(event.reason)}`);
});
self.Worker=class extends EventTarget{
 constructor(url){
  super();
  const channel=new MessageChannel();
  this.port=channel.port1;
  this.closed=false;
  this.timer=setTimeout(()=>report('Android slicer minion did not start within 30 seconds'),30000);
  this.port.onmessage=event=>{
   if(event.data?.__morphsMinion==='ready'){clearTimeout(this.timer);return}
   if(event.data?.__morphsMinion==='error'){
    clearTimeout(this.timer);report(event.data.message);return;
   }
   const message=new MessageEvent('message',{data:event.data});
   this.onmessage?.(message);
   this.dispatchEvent(message);
  };
  this.port.onmessageerror=()=>report('Android slicer minion returned an unreadable message');
  self.postMessage({__morphsSlicer:'spawn',url:new URL(url,base).href,port:channel.port2},[channel.port2]);
 }
 postMessage(data,transfer){
  if(!this.closed)this.port.postMessage(data,transfer);
 }
 terminate(){this.closed=true;clearTimeout(this.timer);this.port.close()}
};
