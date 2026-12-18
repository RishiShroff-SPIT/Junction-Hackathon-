const $=id=>document.getElementById(id),dlg=document.querySelector('dialog')
const paths={search:'M21 21l-5-5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',down:'m6 9 6 6 6-6',save:'M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5z',box:'m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5',requests:'M9 4H5v18h14V4h-4M9 2h6v5H9zM9 12h6M9 16h4',radio:'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 7a6.5 6.5 0 0 0 0 10M16 7a6.5 6.5 0 0 1 0 10M5 4a11 11 0 0 0 0 16M19 4a11 11 0 0 1 0 16',filter:'M3 7h7m4 0h7M3 17h3m4 0h11M10 5h4v4h-4zM6 15h4v4H6z',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',x:'M6 6l12 12M18 6 6 18',check:'M12 2l3 2 4 .5.5 4L22 12l-2.5 3.5-.5 4-4 .5-3 2-3-2-4-.5-.5-4L2 12l2.5-3.5.5-4L9 4zM8 12l3 3 5-6',shop:'M3 21V4h11v17M14 10h7v11H2M7 8h3M7 12h3M7 16h3M17 14h1M17 17h1'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const zones=['Hingna MIDC','MIHAN','Butibori MIDC'],cats=['Bearings','Sensors','Belts','Valves','Other'],types=['Dealer','Factory','Repair shop'],tabs=['Find parts','Requests','Inventory','Saved']
let db={parts:[],orders:[],saved:[],zone:0},tab=0,q='',sort=0,cat=-1,radius=10,type=-1,timer,supplier=false,token=sessionStorage.getItem('relaySession'),busy=false,polling=false,epoch=0,last='',notified=new Set()
const statusNames=['Seeking stock','Awaiting supplier','Pickup offered','Reserved','Collected','Cancelled']
function notify(msg){$('notice').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',4800)}
const brand=`<button class="logo" onclick="db.me?go(0):loginScreen()"><svg viewBox="0 0 40 40" fill="#ff5c12"><path d="M20 1 37 10.5v19L20 39l-7-4 17-9.6V14.6L20 9 10 14.6v11L3 30V10.5Z"/><path d="m20 13 7 4v7L13 32v-8l7-4-7-4Z"/></svg>PartRelay</button>`
async function call(action,data={}){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Relay-Session':token||''},body:JSON.stringify({...data,action}),signal:AbortSignal.timeout(15000)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Connection interrupted. Reload to sign in.')
 const result=await r.json()
 if(!r.ok){if(r.status===401&&token)reset();throw Error(result.error)}
 return result
}
function reset(){epoch++;sessionStorage.removeItem('relaySession');token=null;last='';notified.clear();dlg.close();db={parts:[],orders:[],saved:[],zone:0};tab=0;q='';cat=type=-1;radius=10;sort=0;document.title='PartRelay';loginScreen()}
async function logout(){if(busy)return;try{await call('logout');reset()}catch(e){notify(e.message)}}
function loginScreen(role='buyer',register=false){
 $('bar').innerHTML=brand+'<span class="muted">Nagpur industrial network</span>'
 $('main').innerHTML=`<section class="access"><div class="intro"><h1>Find spare parts. <em>Fast.</em></h1><p>Connect with nearby factories, dealers and repair shops.</p></div>
 <form class="accessForm"><h2>${register?'Create account':'Sign in'}</h2><div class="roles">${['buyer','supplier'].map(r=>`<button type="button" class="${role===r?'chosen':''}" onclick="loginScreen('${r}',${register})">${icon(r==='buyer'?'search':'box')}${r==='buyer'?'Buyer':'Supplier'}</button>`).join('')}</div>
 <p class="muted">${role==='buyer'?'Search stock, post urgent requests and arrange pickup.':'Manage inventory and respond to urgent requests.'}</p>
 ${register?field('Company or shop','company','','required maxlength="60"'):''}
 ${field('Username','login','','autocomplete="username" required minlength="3" maxlength="40"')}
 <label>Password<input type="password" name="password" required minlength="10" maxlength="128" autocomplete="${register?'new-password':'current-password'}" placeholder="At least 10 characters"></label>
 <p role="alert" class="err" id="authErr"></p>
 <button class="primary">${register?'Create':'Sign in to'} ${role} account</button>
 <button type="button" class="switch" onclick="loginScreen('${role}',${!register})">${register?'Already registered? Sign in':'Create a '+role+' account'}</button></form></section>`
 document.querySelector('.accessForm').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const form=e.target,fields=Object.fromEntries(new FormData(form));form.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{const res=await call(register?'register':'login',{...fields,role});token=res.token;sessionStorage.setItem('relaySession',token);apply(await call('state'),true)}
 catch(e){if($('authErr'))$('authErr').textContent=e.message;form.querySelectorAll('button').forEach(b=>b.disabled=false)}finally{busy=false}}
}
function apply(next,initial=false,force=false){
 const sig=JSON.stringify(next)
 if(!initial&&!force&&last===sig){connection(true);return}
 last=sig;const old=db;db={...next,zone:initial?Number(localStorage.getItem('area-'+next.me.id)||0):old.zone}
 supplier=db.me.role==='supplier'
 if(initial){tab=supplier?2:0;render()}else if(force)render();else results()
 const unread=db.orders.filter(o=>o.incoming&&o.updated>db.me.seen)
 const fresh=unread.filter(o=>!notified.has(o.key+o.updated))
 if(fresh.length){
  const o=fresh[0],msg=(o.state===0?'Urgent request':statusNames[o.state])+' · '+o.name+' × '+o.qty
  notify(msg);fresh.forEach(o=>notified.add(o.key+o.updated))
  if(!initial&&document.hidden&&'Notification' in window&&Notification.permission==='granted'){try{const n=new Notification('PartRelay',{body:msg,tag:o.key});n.onclick=()=>{window.focus();go(1)}}catch{}}
 }
 document.title=(unread.length?'('+unread.length+') ':'')+'PartRelay'
 if($('alerts'))$('alerts').textContent=unread.length||''
 connection(true)
}
function connection(ok){if($('live')){$('live').textContent=ok?'Live':'Reconnecting';$('live').className=ok?'online':'err'}}
async function sync(){
 if(!token||busy||polling)return
 polling=true;let turn=epoch
 try{const data=await call('state');if(turn===epoch)apply(data,!db.me)}
 catch(e){connection(false);if(!db.me){loginScreen();$('authErr').textContent=e.message}}
 finally{polling=false}
}
async function change(action,data,msg,page){
 if(busy)return;busy=true;epoch++
 if($('formErr'))$('formErr').textContent=''
 try{const next=await call(action,data);dlg.close();if(page!=null){tab=page;scrollTo(0,0)}apply(next,false,true);notify(msg)}
 catch(e){if(dlg.open&&$('formErr'))$('formErr').textContent=e.message;else notify(e.message)}
 finally{busy=false}
}
function account(){show('Your account','<p>'+esc(db.me.company)+' · '+esc(db.me.login)+'</p><span class="tag">'+(supplier?'Supplier':'Buyer')+'</span><p>Live alerts appear in Requests while PartRelay is open. Keep this tab open for updates.</p><button class="line" onclick="desktopAlerts()">Enable desktop alerts</button><p id="permission"></p><button class="dark" onclick="logout()">Sign out</button>')}
async function desktopAlerts(){let p='unsupported';try{if('Notification' in window)p=await Notification.requestPermission()}catch{}$('permission').textContent=p==='granted'?'Enabled for background tabs.':'Desktop alerts unavailable. In-app alerts are active.'}
function go(t){tab=t;q='';cat=type=-1;radius=t===3?50:10;sort=0;render();scrollTo(0,0)}
const km=p=>+(p.km+[[0,12,24],[12,0,15],[24,15,0]][db.zone][p.zone]).toFixed(1)
const eta=p=>p.mins+Math.round((km(p)-p.km)*2)
const opts=(arr,v)=>arr.map((s,i)=>`<option value="${i}" ${i==v?'selected':''}>${s}</option>`).join('')
function render(){
$('bar').innerHTML=`${brand}<nav>${tabs.map((t,i)=>i===2&&!supplier?"":`<button class="${i==tab?'active':''}" onclick="go(${i})">${icon(['search','requests','box','save'][i])}${t}${i===1?'<b id="alerts"></b>':""}</button>`).join('')}</nav><button class="location" onclick="area()">${icon('pin')}${zones[db.zone]}${icon('down')}</button>${supplier?'':'<button class="primary" onclick="broadcast()">'+icon('radio')+'Urgent request</button>'}<button class="avatar" aria-label="Account and sign out" onclick="account()">${esc(db.me.company.slice(0,2).toUpperCase())}</button>`
$('main').innerHTML=(tab===0?`<section class="hero"><h1>Find spare parts. <em>Fast.</em></h1><p>Search nearby factories, dealers and repair shops in Nagpur.</p><form class="search" onsubmit="event.preventDefault();searchPart(this.term.value)">${icon('search')}<input type="search" aria-label="Search spare parts" name="term" value="${esc(q)}" placeholder="Search by part name, number or brand…" onsearch="if(!value)searchPart('')"><button class="primary">Search</button></form><div class="popular flex"><span>Popular</span>${cats.slice(0,4).map(c=>`<button onclick="searchPart('${c}')">${c}</button>`).join('')}</div></section>`:'')+'<div id="results"></div>'
results();$('alerts').textContent=db.orders.filter(o=>o.incoming&&o.updated>db.me.seen).length||''}
function searchPart(v){q=v.trim();document.querySelector('.search input').value=q;results()}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function near(a,b){if(a.length<4||/\d/.test(a+b)||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]==b[j]){i++;j++}else{if(++d>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}}return true}
function matches(p){let s=[p.name,p.code,p.shop,cats[p.cat],p.spec].join(' ').toLowerCase(),words=s.split(/[^a-z0-9]+/);return !q||norm(s).includes(norm(q))&&!!norm(q)||q.toLowerCase().split(/\s+/).every(w=>{let t=norm(w);return t&&(norm(s).includes(t)||words.some(x=>near(t,x)))})}
function results(){
if(tab===1)return requests()
let list=db.parts.filter(p=>tab===2?p.mine:tab===3?db.saved.includes(p.id):p.qty&&km(p)<=radius&&(cat<0||cat===p.cat)&&(type<0||type===p.type)&&matches(p))
list.sort((a,b)=>[km(a)-km(b)||eta(a)-eta(b),eta(a)-eta(b),a.price-b.price][sort])
let filtered=cat>=0||type>=0||radius!==10
$('results').innerHTML=`<div class="tools flex"><h2 class="flex">${tab===2?'My inventory':tab===3?'Saved parts':q?'Search results':'Nearby parts'} <span class="count">${list.length}</span></h2><div class="flex">${tab===2?'<button class="line" onclick="bulk()">Paste stock</button><button class="primary" onclick="edit()">+ Add part</button>':tab===0?`${q||filtered?'<button onclick="go(0)">Clear</button>':''}<button class="line" onclick="filters()">${icon('filter')} Filters${filtered?' •':''}</button><select aria-label="Sort parts" onchange="sort=+this.value;results()">${opts(['Nearest first','Fastest pickup','Lowest price'],sort)}</select>`:''}</div></div>
${list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<div class="panel empty"><h3>${tab===2?'List your first spare':tab===3?'No saved parts yet':'No matching stock nearby'}</h3><p>${tab===2?'Add a part from your register or paste spreadsheet rows.':tab===3?'Use the bookmark on a part to save it here.':'Try a wider radius or check for new listings.'}</p><button class="dark" onclick="${tab===2?'edit()':tab===3?'go(0)':supplier?"go(2)":"broadcast()"}">${tab===2?'Add part':tab===3?'Find parts':supplier?'Manage inventory':'Post urgent request'}</button></div>`}`
}
function photo(p,save=false){let on=db.saved.includes(p.id);return `<div class="photo">${p.cat===4?icon('box'):`<div class="part" style="background-position:${p.cat%2*100}% ${p.cat>1?100:0}%"></div>`}<span class="tag ${!p.qty?'warning':''}">${p.qty?'In stock':'Out of stock'}</span>${save?`<button aria-label="Save ${esc(p.name)}" aria-pressed="${on}" class="save ${on?'active':''}" onclick="event.stopPropagation();toggle('${p.id}')">${icon('save')}</button>`:''}</div>`}
function toggle(id){let on=!db.saved.includes(id);change('save',{id,on},on?'Part saved':'Removed from saved parts')}
const info=p=>`<div class="meta">${icon('shop')}${esc(p.shop)} </div><div class="meta">${icon('pin')}${km(p)} km &nbsp; · &nbsp; ${icon('clock')}Pickup in ${eta(p)} min</div>`
function card(p){return `<article class="card" onclick="${tab===2?'edit':'details'}('${p.id}')">${photo(p,true)}<div class="body"><h3>${esc(p.name)}</h3><div class="code">${esc(p.code)}</div>${info(p)}<div class="bottom flex"><span><strong>₹${p.price}</strong> <small>/ unit</small></span><button class="line">${tab===2?'Edit · '+p.qty+' left':'View details'}</button></div></div></article>`}
function show(title,html,submit,label='Apply'){ $('modal').innerHTML=`<div class="flex"><h2>${title}</h2><button aria-label="Close" class="close" onclick="dlg.close()">${icon('x')}</button></div>`+(submit?`<form>${html}<p class="err" role="alert" id="formErr"></p><button class="primary">${label}</button></form>`:html);if(submit)$('modal').querySelector('form').onsubmit=e=>{e.preventDefault();submit(Object.fromEntries(new FormData(e.target)))};dlg.showModal()}
const field=(label,k,v='',attr='required pattern=".*\\S.*"')=>`<label>${label}<input name="${k}" value="${esc(v)}" maxlength="90" ${attr}></label>`
const num=(l,k,v,min=1,max=1000000)=>field(l,k,v,`type="number" required min="${min}" max="${max}"`)
const select=(label,k,a,v)=>`<label>${label}<select name="${k}">${opts(a,v)}</select></label>`
function area(){show('Search location',select('Industrial area','z',zones,db.zone)+'<p class="muted">Distances and pickup times are estimates based on supplier input and approximate cluster distances.</p>',f=>{db.zone=+f.z;localStorage.setItem('area-'+db.me.id,f.z);dlg.close();render()})}
function filters(){let distances=[2,5,10,25,50];show('Filter parts',select('Within','r',distances.map(x=>x+' km'),distances.indexOf(radius))+select('Category','c',['All categories',...cats],cat+1)+select('Supplier','t',['All suppliers',...types],type+1),f=>{cat=f.c-1;type=f.t-1;radius=distances[f.r];dlg.close();results()},'Show parts')}

function details(id){
 const p=db.parts.find(x=>x.id===id)
 show('Part details',photo(p)+`<h3>${esc(p.name)}</h3><p>${esc(p.code)} · ${esc(p.spec)}</p>${info(p)}<p>${zones[p.zone]} · ${types[p.type]} · ${p.qty} available</p><strong>₹${p.price} / unit</strong><p class="muted">Illustrative photo. Check the part code and dimensions before collection.</p>`+(p.qty&&!supplier?num('Quantity','qty',1,1,p.qty):''),p.qty&&!supplier?f=>change('pickup',{id,name:p.name,code:p.code,zone:db.zone,revision:p.revision,qty:+f.qty},'Sent to supplier',1):null,'Request pickup')
}
function broadcast(){show('Urgent request','<p class="muted">All suppliers in this network will see your company, location and request details.</p>'+field('Part name or number','name',q)+field('Specifications or machine model','code','','placeholder="Optional"')+num('Quantity','qty',1)+select('Needed within','deadline',['30 minutes','1 hour','2 hours','Today'],0)+select('Location','zone',zones,db.zone),f=>change('urgent',{...f,qty:+f.qty,zone:+f.zone,deadline:+f.deadline},'Urgent request posted',1),'Post request')}
function requests(){
 const unread=db.orders.filter(o=>o.incoming&&o.updated>db.me.seen)
 $('results').innerHTML=`<div class="tools flex"><h2>Requests</h2>${unread.length?`<button class="line" onclick="change('read',{until:${Math.max(...unread.map(o=>o.updated))}},'Alerts cleared')">Mark all as read</button>`:''}</div><p class="muted">${supplier?'Urgent requests from the network and direct requests for your stock.':'Track your requests and confirm pickup offers here.'}</p>`+(db.orders.length?db.orders.map(o=>{
 const s=o.state,p=db.parts.find(x=>x.id===o.id),cost=o.price?' · ₹'+(o.price*o.qty).toLocaleString('en-IN')+' total · '+o.mins+' min':''
 const fresh=unread.includes(o)
 return `<div class="panel ${fresh?'new':''}"><div class="flex"><h3>${fresh?'● ':''}${esc(o.name)} × ${o.qty}</h3><span class="tag ${s<2||s===5?'warning':''}">${s===0?'Urgent request':statusNames[s]}</span></div><p>${esc(o.code)} · ${zones[o.zone]} · ${new Date(o.time).toLocaleString()}${o.deadline!=null?' · Needed within '+['30 min','60 min','120 min','the day'][o.deadline]:''}</p><p>${esc(supplier?o.company:o.shop||'Local network')}${cost}</p>${s>=2&&s<=4?`<p>Collect from ${esc(o.point)} · Ref PR-${o.key.slice(0,8)}</p>`:''}<div class="flex">
 ${supplier&&s<2?(p&&(p.qty<o.qty||p.revision!==o.revision)?'Insufficient stock or listing changed. Cancel and request a new order.':`<button class="primary" onclick="offer('${o.key}')">${p?'Confirm stock':'Offer stock'}</button>`):''}
 ${!supplier&&s===2?`<button class="primary" onclick="advance('${o.key}',3)">Accept pickup</button>`:''}
 ${s===3?`<button class="dark" onclick="advance('${o.key}',4)">Mark collected</button>`:''}
 ${s<4&&(!supplier||s!==0)?`<button class="line" onclick="advance('${o.key}',5)">Cancel request</button>`:''}</div></div>`}).join(''):`<div class="panel empty"><h3>No requests yet</h3><p>${supplier?'New requests will appear here automatically.':'Request a listed part or ask the network for help.'}</p>${supplier?'':'<button class="primary" onclick="broadcast()">Urgent request</button>'}</div>`)
}
function advance(key,state){change('advance',{key,state},statusNames[state])}
function offer(key){const o=db.orders.find(o=>o.key===key);show('Confirm pickup','<p>'+esc(o.name)+' × '+o.qty+' · '+esc(o.code)+'</p>'+(o.id?'<p>₹'+o.price+' per unit</p>':num('Unit price in ₹','price',350))+field('Pickup point and contact','point','')+num('Ready in minutes','mins',o.mins||15),f=>change('offer',{key,price:+f.price,point:f.point,mins:+f.mins},'Offer sent to buyer'),'Hold stock and offer pickup')}
function edit(id){let p=db.parts.find(x=>x.id===id)||{name:'',code:'',shop:'',spec:'',cat:0,type:1,zone:db.zone,qty:1,mins:15,km:1}
show(id==null?'Add spare part':'Edit spare part',field('Part name','name',p.name)+field('Part number or brand','code',p.code)+field('Specifications','spec',p.spec,'placeholder="Optional"')+'<div class="row">'+select('Category','cat',cats,p.cat)+select('Supplier type','type',types,p.type)+'</div>'+select('Area','zone',zones,p.zone)+'<div class="row">'+num('Available units','qty',p.qty,0)+num('Unit price in ₹','price',p.price)+'</div><div class="row">'+num('Pickup minutes','mins',p.mins)+field('Local distance (km)','km',p.km,'type="number" min="0" max="50" step="0.1" required')+'</div>',f=>{for(let k of ['zone','cat','type','qty','price','km','mins'])f[k]=+f[k];if(id)change('edit',{item:{...f,id,revision:p.revision,previous:p.qty}},'Inventory updated');else change('list',{items:[f]},'Listing added')},'Save part')}
function bulk(){show('Paste stock',select('Area','zone',zones,db.zone)+`<p>Paste four columns without a header. Use tabs or commas between name, code, available units and unit price in ₹.</p><label>Stock rows<textarea name="rows" rows="6" required placeholder="Bearing, SKF 6206, 5, 410"></textarea></label><small>Defaults to factory, 1 km and 15 minutes. Edit each listing to refine estimates.</small><p id="err" role="alert"></p>`,f=>{
let items=[];for(let line of f.rows.trim().split(/\r?\n/)){if(!line.trim())continue;let cols=line.split(/[\t,]/).map(x=>x.trim()),[name,code,qty,price]=cols
if(cols.length!==4||!name||!code||![qty,price].every(x=>Number.isInteger(+x)&&+x>0&&+x<=1000000))return $('err').textContent='Check row '+(items.length+1)+'. Use four columns and positive whole numbers.'
let cat=cats.slice(0,4).findIndex(c=>name.toLowerCase().includes(c.slice(0,-1).toLowerCase()))
items.push({name,code,qty:+qty,price:+price,cat:cat<0?4:cat,type:1,zone:+f.zone,km:1,mins:15,spec:'',shop:f.shop,mine:true,id:db.parts.length+items.length})}
if(!items.length)return $('err').textContent='Enter at least one row.'
change('list',{items},items.length+' listings added')},'Import rows')}
function about(){show('Nagpur network','<p>Begin with five factories, two dealers and a repair shop in Hingna MIDC. Enter spare stock or paste spreadsheet rows. Check business identity and specifications before pickup.</p><p>Expand to MIHAN and Butibori using the location menu. Prices and pickup times come from suppliers. Distances are estimates.</p><p>Open tabs check for changes every three seconds. Use your account menu to enable desktop notifications.</p>')}
if(token)sync();else loginScreen()
setInterval(sync,3000)
window.addEventListener('focus',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})

