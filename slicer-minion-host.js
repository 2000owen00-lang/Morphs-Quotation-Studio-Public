// This is a page-owned worker, not a worker created inside another worker.
// Its MessagePort connects directly to the slicer, without routing mesh data
// through the UI thread.
const notify=self.postMessage.bind(self);
self.onmessage=async event=>{
 const {port,url}=event.data||{};
 const expected=new URL('./lib/kiri/run/minion.js',self.location.href).href;
 if(!(port instanceof MessagePort)||url!==expected)throw Error('Invalid minion bootstrap');
 const pending=[];
 let dispatch=null;
 const fail=error=>{
  const message=`Android slicer minion: ${error?.message||String(error)}`;
  port.postMessage({__morphsMinion:'error',message});
  notify({__morphsSlicer:'error',message});
 };
 self.addEventListener('unhandledrejection',e=>{e.preventDefault();fail(e.reason)});
 self.postMessage=(data,transfer)=>port.postMessage(data,transfer);
 self.onmessage=e=>pending.push(e);
 port.onmessage=e=>{
  if(dispatch){try{dispatch.call(self,e)}catch(error){fail(error)}}
  else pending.push(e);
 };
 port.onmessageerror=()=>fail(Error('Unreadable minion request'));
 try{
  await import(url);
  dispatch=self.onmessage;
  if(typeof dispatch!=='function')throw Error('Minion handler did not initialise');
  // Kiri normally catches command exceptions and only logs them. Forward these
  // before that catch, otherwise the parent can wait forever for a reply.
  for(const [name,handler] of Object.entries(self.minion||{})){
   if(typeof handler!=='function')continue;
   self.minion[name]=function(...args){
    try{return handler.apply(this,args)}catch(error){fail(error);throw error}
   };
  }
  port.postMessage({__morphsMinion:'ready'});
  notify({__morphsSlicer:'ready'});
  for(const queued of pending)dispatch.call(self,queued);
 }catch(error){fail(error)}
};
