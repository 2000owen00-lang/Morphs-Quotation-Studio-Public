/* Local, replaceable LGPL OCCT runtime. No model leaves this worker. */
importScripts('lib/occt/occt-import-js.js');
self.onmessage=async event=>{
 try{
  const occt=await occtimportjs({locateFile:name=>new URL('lib/occt/'+name,self.location.href).href});
  const result=occt.ReadStepFile(new Uint8Array(event.data),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.1,angularDeflection:.5});
  if(!result.success||!result.meshes?.length)throw Error('STEP contains no usable mesh / STEP 沒有可用網格');
  const total=result.meshes.reduce((n,m)=>n+m.index.array.length,0);
  if(total>600000)throw Error('STEP exceeds 200,000 triangles; simplify the CAD model. / STEP 超過 200,000 個三角形，請簡化 CAD 模型。');
  const values=new Float32Array(total*3);let at=0;
  for(const mesh of result.meshes)for(const index of mesh.index.array){const p=mesh.attributes.position.array;values[at++]=p[index*3];values[at++]=p[index*3+1];values[at++]=p[index*3+2]}
  postMessage({values:values.buffer},[values.buffer]);
 }catch(error){postMessage({error:String(error.message||error)})}
};
