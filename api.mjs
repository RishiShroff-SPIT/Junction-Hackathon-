const uuid=()=>crypto.randomUUID(),enc=new TextEncoder()
const hex=buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')
const hash=async x=>hex(await crypto.subtle.digest('SHA-256',enc.encode(x)))
async function derive(password,salt){
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 let bits=enc.encode(password)
 for(let i=0;i<6;i++){
   const k=i?await crypto.subtle.importKey('raw',bits,'PBKDF2',false,['deriveBits']):key
   bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt+'-'+i),iterations:100000},k,256)
 }
 return hex(bits)
}
function check(ok,message='Permission denied',status=403){if(!ok)throw Object.assign(Error(message),{status})}
function str(v,n=90,optional=false){check(typeof v==='string'&&v.length<=n&&(optional||v.trim()),'Check the text fields.',400);return v.trim()}
function num(v,min=1,max=1000000){check(typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max,'Check quantities, prices and selection fields.',400);return v}
function item(f,company){
 check(f&&typeof f.km==='number'&&f.km>=0&&f.km<=50,'Enter a distance from 0 to 50 km.',400)
 return {name:str(f.name),code:str(f.code),shop:company,spec:str(f.spec,90,true),zone:num(f.zone,0,2),cat:num(f.cat,0,7),type:num(f.type,0,2),mins:num(f.mins),price:num(f.price),km:f.km}
}
const reserved='COALESCE((SELECT SUM(qty) FROM orders WHERE part=stock.id AND state IN (2,3,4)),0)'
const availability='total-'+reserved
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
export async function api(req,DB,host){
 try{
 check(host,'Sign in to access PartRelay.',401)
 check(req.method==='POST'&&req.headers.get('content-type')==='application/json','JSON POST required',400)
 const raw=await req.text();check(raw.length<90000,'Request too large',413)
 const f=JSON.parse(raw),a=f.action,now=Date.now()
 const sql=(s,...v)=>v.length?DB.prepare(s).bind(...v):DB.prepare(s)
 const first=(...args)=>sql(...args).first()
 const run=(...args)=>sql(...args).run()
 const change=async(...args)=>check((await run(...args)).meta.changes===1,'Stock or request changed. Refresh and try again.',409)
 if(a==='register'||a==='login'){
   const login=str(f.login,40).toLowerCase(),role=f.role
   check(/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login),'Username must be 3–40 letters, digits, dots, dashes or underscores.',400)
   check(['buyer','supplier'].includes(role)&&typeof f.password==='string'&&f.password.length>=4&&f.password.length<=128,'Password must be at least 4 characters.',400)
   const key=await hash(host+':'+login)
   const limit=await first('INSERT INTO attempts(key,n,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN until<? THEN 1 ELSE n+1 END, until=CASE WHEN until<? THEN excluded.until ELSE until END RETURNING n',key,now+300000,now,now)
   check(limit.n<=10,'Too many attempts. Wait five minutes.',429)
   let u=await first('SELECT * FROM accounts WHERE login=?',login)
   const salt=u?.salt||uuid(),secret=await derive(f.password,salt)
   if(a==='register'){
     check(!u,'Username already taken.',409)
     u={id:uuid()}
     check((await run('INSERT OR IGNORE INTO accounts(id,login,role,company,salt,secret,host) VALUES(?,?,?,?,?,?,?)',u.id,login,role,str(f.company,60),salt,secret,host)).meta.changes,'Username already taken.',409)
   }else{
     check(u&&u.host===host,'No account found for that username. Create an account first.',401)
     check(u.role===role,`This account is registered as a ${u.role}. Switch role above.`,401)
     let diff=0;for(let i=0;i<secret.length;i++)diff|=secret.charCodeAt(i)^(u.secret||salt).charCodeAt(i)
     check(!diff,'Incorrect password. Please try again.',401)
   }
   const token=uuid()+uuid()
   await DB.batch([sql('DELETE FROM attempts WHERE key=? OR until<?',key,now),sql('DELETE FROM sessions WHERE expires<?',now),sql('INSERT INTO sessions(token,account,expires) VALUES(?,?,?)',await hash(token),u.id,now+43200000)])
   return reply({token})
 }
 const token=await hash(req.headers.get('x-relay-session')||'')
 const me=await first('SELECT id,login,role,company,seen FROM accounts JOIN sessions ON account=id WHERE token=? AND expires>? AND host=?',token,now,host)
 check(me,'Sign in again to continue.',401)
 const uid=me.id,seller=me.role==='supplier'
 if(a==='logout'){await run('DELETE FROM sessions WHERE token=?',token);return reply({})}
 if(a==='read')await run('UPDATE accounts SET seen=max(seen,?) WHERE id=?',Math.min(num(f.until,0,Number.MAX_SAFE_INTEGER),now),uid)
 else if(a==='save'){
   const key=uid+':'+str(f.id)
   if(f.on)await run('INSERT OR IGNORE INTO bookmarks(key,account,part) SELECT ?,?,id FROM stock WHERE id=?',key,uid,f.id)
   else await run('DELETE FROM bookmarks WHERE key=?',key)
 }else if(a==='list'){
   check(seller)
   check(Array.isArray(f.items)&&f.items.length>0&&f.items.length<=75,'Import 1–75 rows at a time.',400)
   const batch=f.items.map(p=>sql('INSERT INTO stock(id,owner,data,total,revision) VALUES(?,?,?,?,1)',uuid(),uid,JSON.stringify(item(p,me.company)),num(p.qty,0)))
   await DB.batch(batch)
 }else if(a==='edit'){
   check(seller)
   const p=f.item
   await change('UPDATE stock SET data=?,total=?+'+reserved+',revision=revision+1 WHERE id=? AND owner=? AND revision=? AND '+availability+'=?',JSON.stringify(item(p,me.company)),num(p.qty,0),str(p.id),uid,num(p.revision),num(p.previous,0))
 }else if(a==='pickup'||a==='urgent'){
   check(!seller)
   let part=null,owner=null,data={name:str(f.name),code:str(f.code,90,true),zone:num(f.zone,0,2),time:now,company:me.company},qty=num(f.qty)
   if(a==='pickup'){
     const p=await first('SELECT *, '+availability+' AS qty FROM stock WHERE id=?',str(f.id))
     check(p&&p.qty>=qty&&p.revision===f.revision,'The listing changed. Check availability again.',409)
     const d=JSON.parse(p.data);part=p.id;owner=p.owner
     Object.assign(data,{name:d.name,code:d.code,shop:d.shop,price:d.price,mins:d.mins,revision:p.revision})
   }else data.deadline=num(f.deadline,0,3)
   await run('INSERT INTO orders(key,buyer,seller,part,state,qty,data,updated,actor) VALUES(?,?,?,?,?,?,?,?,?)',uuid(),uid,owner,part,part?1:0,qty,JSON.stringify(data),now,uid)
 }else if(a==='offer'){
   check(seller)
   const o=await first('SELECT * FROM orders WHERE key=? AND (state=0 OR (state=1 AND seller=?))',str(f.key),uid)
   check(o,'This request is no longer available.',409)
   const d=JSON.parse(o.data)
   Object.assign(d,{shop:me.company,point:str(f.point),mins:num(f.mins),price:o.part?d.price:num(f.price)})
   let cond='',params=[]
   if(o.part){
     cond=' AND EXISTS(SELECT 1 FROM stock WHERE id=? AND owner=? AND revision=? AND '+availability+'>=?)'
     params=[o.part,uid,d.revision,o.qty]
   }
   await change('UPDATE orders SET state=2,data=?,seller=?,updated=?,actor=? WHERE key=? AND state=?'+cond,JSON.stringify(d),uid,now,uid,o.key,o.state,...params)
 }else if(a==='advance'){
   const s=f.state
   const allowed=seller?{4:'3',5:'1,2,3'}:{3:'2',4:'3',5:'0,1,2,3'}
   check(Number.isInteger(s)&&allowed[s])
   await change('UPDATE orders SET state=?,updated=?,actor=? WHERE key=? AND '+(seller?'seller':'buyer')+'=? AND state IN ('+allowed[s]+')',s,now,uid,str(f.key),uid)
 }else check(a==='state','Unknown action',400)
 const data=await DB.batch([
   sql('SELECT id,owner,data,revision,'+availability+' AS qty FROM stock'),
   sql('SELECT * FROM orders WHERE '+(seller?'state=0 OR seller=?':'buyer=?')+' ORDER BY updated DESC',uid),
   sql('SELECT part FROM bookmarks WHERE account=?',uid),
   sql('SELECT seen FROM accounts WHERE id=?',uid)
 ])
 const parts=data[0].results.map(p=>({...JSON.parse(p.data),id:p.id,revision:p.revision,qty:p.qty,mine:p.owner===uid}))
 const orders=data[1].results.map(o=>({...JSON.parse(o.data),key:o.key,id:o.part,state:o.state,qty:o.qty,updated:o.updated,incoming:o.actor!==uid}))
 me.seen=data[3].results[0].seen
 return reply({me,parts,orders,saved:data[2].results.map(s=>s.part)})
 }catch(e){
  if(!e.status)console.error('PartRelay API error',e.message)
  return reply({error:e.status?e.message:'Could not process this request. Try again.'},e.status||500)
 }
}

