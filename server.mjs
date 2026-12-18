import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {api} from './api.mjs'
import {ensureDatabaseReady} from './lib/seed-db.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const db=new DatabaseSync(process.env.RELAY_DB||'partrelay.sqlite')
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)')
for(const name of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort()){
 if(!db.prepare('SELECT 1 FROM migrations WHERE name=?').get(name)){
 db.exec('BEGIN IMMEDIATE')
 try{db.exec(readFileSync('drizzle/'+name,'utf8'));db.prepare('INSERT INTO migrations VALUES (?)').run(name);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
}
 const batch=(statements)=>{db.exec('BEGIN IMMEDIATE');try{const result=statements.map(x=>x.all());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
const DB={
 prepare(query){
  const stmt=db.prepare(query)
  let args=[]
  return {bind(...a){args=a;return this},first(){return stmt.get(...args)},run(){return {meta:stmt.run(...args)}},all(){return {results:stmt.all(...args)}}}
 },
 batch
}
await ensureDatabaseReady(DB,'local',{seedDemo:process.env.RELAY_DB!==':memory:'})
const files=new Map([['/',['relay.html','text/html; charset=utf-8']],['/style.css',['public/style.css','text/css']],['/app.js',['public/app.js','text/javascript; charset=utf-8']],['/gear.png',['public/gear.png','image/png']],['/parts.png',['public/parts.png','image/png']]])
const port=Number(process.env.PORT||8151)
const server=createServer(async(req,res)=>{
 try{
 const path=req.url.split('?')[0]
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 if(path==='/api'&&req.method==='POST'){
  if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host){res.writeHead(403).end();return}
  let size=0,chunks=[]
  for await(const chunk of req){size+=chunk.length;if(size>100000){res.writeHead(413).end();return}chunks.push(chunk)}
  const request=new Request('http://localhost/api',{method:'POST',headers:{'content-type':req.headers['content-type']||'','x-relay-session':req.headers['x-relay-session']||''},body:Buffer.concat(chunks)})
  const result=await api(request,DB,'local')
  res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()))
 }else if(files.has(path)){
   const [file,type]=files.get(path);res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});res.end(readFileSync(file))
 }else res.writeHead(404).end()
 }catch(e){console.error(e.message);res.writeHead(500).end()}
})
server.listen(port,'127.0.0.1',()=>console.log('PartRelay running at http://127.0.0.1:'+server.address().port))
export {server}

