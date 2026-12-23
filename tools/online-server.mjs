// Lokaler Nachbau der benutzten Supabase-Schnittstelle auf echtem Postgres (PGlite) mit der echten Migration
import http from 'http';import fs from 'fs';import {PGlite} from '@electric-sql/pglite';import crypto from 'crypto';
const pg=new PGlite();
await pg.exec(`create role anon nologin;create role authenticated nologin;create schema auth;create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid',true),'')::uuid $$;
grant usage on schema auth,public to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;alter default privileges in schema public grant all on tables to anon,authenticated;`);
await pg.exec(fs.readFileSync(process.argv[2],'utf8'));
const U={'familie@test.de':'11111111-1111-1111-1111-111111111111','fremd@test.de':'22222222-2222-2222-2222-222222222222'};
for(const[e,i]of Object.entries(U))await pg.query('insert into auth.users values($1,$2)',[i,e]);
const tok=new Map(),ref=new Map();let modus='',log=[];
const gib=(uid)=>{const a=crypto.randomUUID(),r=crypto.randomUUID();tok.set(a,uid);ref.set(r,uid);return{access_token:a,refresh_token:r,expires_in:3600,user:{id:uid}}};
let kette=Promise.resolve();
http.createServer((q,s)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{kette=kette.then(()=>tu(q,s,b)).catch(e=>{s.writeHead(400);s.end(JSON.stringify({m:String(e)}))})})}).listen(8200);
async function tu(q,s,b){
 const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*, authorization, apikey, content-type, prefer','Access-Control-Allow-Methods':'*, PATCH','Content-Type':'application/json'};
 const out=(c,j)=>{s.writeHead(c,h);s.end(j===undefined?'':JSON.stringify(j))};
 if(q.method==='OPTIONS')return out(204);const u=new URL(q.url,'http://x');
 if(u.pathname==='/_modus'){modus=u.searchParams.get('m');return out(200,{})}
 if(u.pathname==='/_ablauf'){tok.clear();return out(200,{})}
 if(u.pathname==='/_sql'){return out(200,(await pg.query(b)).rows)}
 if(modus==='aus'){return q.socket.destroy()}
 const j=b?JSON.parse(b):{};
 if(u.pathname==='/auth/v1/token'){if(u.searchParams.get('grant_type')==='password')return U[j.email]&&j.password==='geheim'?out(200,gib(U[j.email])):out(400,{});const id=ref.get(j.refresh_token);ref.delete(j.refresh_token);return id?out(200,gib(id)):out(400,{})}
 if(u.pathname==='/auth/v1/logout')return out(204);
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.slice(9);const a=(q.headers.authorization||'').slice(7);const uid=tok.get(a);if(a&&!uid)return out(401,{});
  try{const r=await pg.transaction(async x=>{await x.query("select set_config('request.uid',$1,true)",[uid||'']);await x.exec('set local role '+(uid?'authenticated':'anon'));
   if(q.method==='GET')return(await x.query(`select ${u.searchParams.get('select')} from public.${t}`)).rows.map(r=>({...r,fassung:Number(r.fassung)}));
   if(q.method==='POST')return(await x.query('insert into public.staende(bereich,daten,schub) values($1,$2,$3) returning fassung',[j.bereich,JSON.stringify(j.daten),j.schub])).rows.map(r=>({fassung:Number(r.fassung)}));
   return(await x.query('update public.staende set daten=$1,schub=$2 where bereich=$3 and fassung=$4 returning fassung',[JSON.stringify(j.daten),j.schub,u.searchParams.get('bereich').slice(3),u.searchParams.get('fassung').slice(3)])).rows.map(r=>({fassung:Number(r.fassung)}));});
   if(modus==='verschluckt'&&q.method!=='GET')return q.socket.destroy();
   out(q.method==='POST'?201:200,r)}catch(e){out(/duplicate/.test(e)?409:403,{m:String(e)})}
  return}
 out(404,{})}
console.log('bereit');
