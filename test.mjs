import assert from 'node:assert/strict'
import {once} from 'node:events'
process.env.RELAY_DB=':memory:'
process.env.PORT='0'
let url=process.env.TEST_URL,server
if(!url){
 server=(await import('./server.mjs')).server
 if(!server.listening)await once(server,'listening')
 url='http://127.0.0.1:'+server.address().port
}
const suffix=crypto.randomUUID().slice(0,7)
const password=crypto.randomUUID()
async function call(token,action,data={},status=200){
 const r=await fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json','X-Relay-Session':token,'oai-authenticated-user-id':'local-test'},body:JSON.stringify({...data,action})})
 const response=await r.text();assert.equal(r.status,status,action+' '+r.status+' '+(r.ok?'unexpected success':response.slice(0,160)));return JSON.parse(response)
}
try{
 const signup=async(role,company)=>(await call('','register',{role,login:company+suffix,company,password})).token
 const b=await signup('buyer','buyer'),s=await signup('supplier','supplier'),s2=await signup('supplier','other'),b2=await signup('buyer','second')
 await call('','state',{},401)
 await call('','login',{login:'supplier'+suffix,role:'buyer',password},401)
 await call(b,'list',{items:[]},403)
 await call(s,'urgent',{},403)
 const item={name:'Ball bearing',code:'SKF 6205',zone:0,qty:1,km:2,cat:0,type:1,price:300,spec:'Open',mins:20}
 const res=await call(s,'list',{items:[item]})
 const p=res.parts.find(x=>x.mine)
 assert.equal(p.qty,1)
 await call(s2,'edit',{item:{...p,previous:1,qty:5}},409)
 const state=t=>call(t,'state')
 assert((await state(b)).parts.some(x=>x.id===p.id&&!x.mine))
 const one=await call(b,'pickup',p),two=await call(b2,'pickup',p)
 const k=one.orders[0].key,k2=two.orders[0].key
 assert(!(await state(s2)).orders.some(o=>o.key===k))
 const offer=(t,key,status)=>call(t,'offer',{key,point:'Gate 1',mins:20,price:500},status)
 await offer(s2,k,409)
 await offer(s,k)
 assert.equal((await state(b)).parts.find(x=>x.id===p.id).qty,0)
 await offer(s,k2,409)
 await call(s,'edit',{item:{...p,previous:1,qty:5}},409)
 await call(b2,'advance',{key:k,state:5},409)
 await call(b,'advance',{key:k,state:5})
 assert.equal((await state(s)).parts.find(x=>x.id===p.id).qty,1)
 await offer(s,k2)
 await call(b2,'advance',{key:k2,state:3})
 await call(s,'advance',{key:k2,state:4})
 assert.equal((await state(b2)).parts.find(x=>x.id===p.id).qty,0)
 const u=(await call(b,'urgent',{...item,deadline:0})).orders[0]
 assert((await state(s2)).orders.some(o=>o.key===u.key&&o.incoming))
 assert(!(await state(b2)).orders.some(o=>o.key===u.key))
 await offer(s2,u.key)
 await offer(s,u.key,409)
 assert((await state(b)).orders.some(o=>o.key===u.key&&o.incoming&&o.point==='Gate 1'))
 await call(b,'logout');await call(b,'state',{},401)
 const again=await call('','login',{role:'buyer',login:'buyer'+suffix,password})
 assert.equal((await state(again.token)).orders.length,2)
 console.log('PASS: account roles, session revocation, private orders, shared inventory, last unit, stale edits, cancellation, collection, urgent alerts and offers')
}finally{server?.close()}
