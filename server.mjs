import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,existsSync,mkdirSync,statSync} from 'node:fs';
import {resolve,extname,join} from 'node:path';
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
const root=resolve(import.meta.dirname,'public'), dataDir=process.env.DATA_DIR||resolve(import.meta.dirname,'data');
mkdirSync(dataDir,{recursive:true});
const db=new DatabaseSync(join(dataDir,'joca.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER, role TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id INTEGER, value TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS quotes (id INTEGER PRIMARY KEY, value TEXT NOT NULL, created INTEGER NOT NULL);`);
const seed=JSON.parse(readFileSync(new URL('./seed.json',import.meta.url)));
db.prepare('INSERT OR IGNORE INTO settings VALUES (1,?)').run(JSON.stringify(seed));
const config=()=>JSON.parse(db.prepare('SELECT value FROM settings WHERE id=1').get().value);
const hash=p=>{const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex')};
const check=(p,h)=>{try{const [salt,key]=h.split(':');return timingSafeEqual(Buffer.from(key,'hex'),scryptSync(p,salt,64))}catch{return false}};
const token=()=>randomBytes(32).toString('hex');
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const requireText=(v,max=500)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw fail('Verifique os campos informados.');return v.trim()};
const email=v=>{v=requireText(v,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))throw fail('E-mail inválido.');return v};
function session(req){const t=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('joca_session='))?.slice(13);return t?db.prepare('SELECT * FROM sessions WHERE token=? AND expires>?').get(t,Date.now()):null}
function setSession(res,role,user=null){const t=token();db.prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(t,user,role,Date.now()+86400000);res.setHeader('Set-Cookie','joca_session='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'+(process.env.COOKIE_SECURE==='true'?'; Secure':''))}
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
async function body(req){let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>4000000)throw fail('Arquivo muito grande.',413);chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString()||'{}')}catch{throw fail('JSON inválido.')}}
const attempts=new Map();
function rate(req){const ip=req.socket.remoteAddress;const a=attempts.get(ip)||{n:0,t:Date.now()};if(Date.now()-a.t>60000){a.n=0;a.t=Date.now()}a.n++;attempts.set(ip,a);if(a.n>30)throw fail('Aguarde um minuto antes de tentar novamente.',429)}
function admin(req){if(session(req)?.role!=='admin')throw fail('Acesso de gestão necessário.',401)}
function publicConfig(){const c=config();return {products:c.products,contact:c.contact,shippingCents:c.shippingCents,heroTitle:c.heroTitle,heroText:c.heroText,heroSlides:c.heroSlides,colors:c.colors,logo:c.logo,paymentLink:c.paymentLink,discountPercent:c.discountPercent}}
async function api(req,res,path){
 const method=req.method, s=session(req);
 if(method==='POST'&&req.headers.origin){let origin;try{origin=new URL(req.headers.origin)}catch{throw fail('Origem inválida.',403)}if(origin.host!==req.headers.host)throw fail('Origem inválida.',403)}
 if(method==='GET'&&path==='session')return json(res,200,{customer:s?.role==='customer'});
 if(method==='GET'&&path==='config')return json(res,200,publicConfig());
 if(method==='GET'&&path==='admin'){admin(req);return json(res,200,{config:config(),draft:JSON.parse(db.prepare('SELECT value FROM settings WHERE id=2').get()?.value||'null'),orders:db.prepare('SELECT * FROM orders ORDER BY created DESC LIMIT 200').all().map(r=>JSON.parse(r.value)),quotes:db.prepare('SELECT * FROM quotes ORDER BY created DESC LIMIT 200').all().map(r=>({id:r.id,...JSON.parse(r.value)}))})}
 if(method==='GET'&&path==='orders'){if(s?.role!=='customer')throw fail('Entre na sua conta para consultar pedidos.',401);return json(res,200,{orders:db.prepare('SELECT value FROM orders WHERE user_id=? ORDER BY created DESC').all(s.user_id).map(r=>JSON.parse(r.value))})}
 if(method!=='POST')throw fail('Rota não encontrada.',404);
 const b=await body(req);
 if(['login','register','admin-login'].includes(path))rate(req);
 if(path==='admin-login'){if(!process.env.ADMIN_PASSWORD||process.env.ADMIN_PASSWORD.length<12)throw fail('Configure ADMIN_PASSWORD com pelo menos 12 caracteres no servidor.',503);const supplied=String(b.password||'');if(supplied.length>1024||!timingSafeEqual(BufferHash(supplied),BufferHash(process.env.ADMIN_PASSWORD)))throw fail('Senha inválida.',401);setSession(res,'admin');return json(res,200,{ok:true})}
 if(path==='register'){const e=email(b.email),name=requireText(b.name,120),p=requireText(b.password,256);if(p.length<8)throw fail('Use uma senha de pelo menos 8 caracteres.');let id;try{id=db.prepare('INSERT INTO users(email,name,password) VALUES (?,?,?)').run(e,name,hash(p)).lastInsertRowid}catch{throw fail('E-mail já cadastrado.')}setSession(res,'customer',Number(id));return json(res,200,{ok:true})}
 if(path==='login'){const e=email(b.email),p=requireText(b.password,256),u=db.prepare('SELECT * FROM users WHERE email=?').get(e);if(!u||!check(p,u.password))throw fail('E-mail ou senha inválidos.',401);setSession(res,'customer',u.id);return json(res,200,{ok:true})}
 if(path==='logout'){if(s)db.prepare('DELETE FROM sessions WHERE token=?').run(s.token);res.setHeader('Set-Cookie','joca_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return json(res,200,{ok:true})}
 if(path==='shipping'){if(!/^\d{5}-?\d{3}$/.test(String(b.cep)))throw fail('Informe um CEP válido.');return json(res,200,{cents:config().shippingCents})}
 if(path==='quote'){const q={name:requireText(b.name,120),phone:requireText(b.phone,30),description:requireText(b.description,3000),image:null};if(b.image){if(typeof b.image!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(b.image)||b.image.length>2100000)throw fail('Imagem inválida. Use JPG, PNG, WEBP ou GIF até 1,5 MB.');q.image=b.image}db.prepare('INSERT INTO quotes(value,created) VALUES (?,?)').run(JSON.stringify(q),Date.now());return json(res,200,{ok:true})}
 if(path==='checkout'){
  const c=config(), name=requireText(b.name,120),e=email(b.email);if(!/^\d{5}-?\d{3}$/.test(String(b.cep)))throw fail('CEP inválido.');
  if(!b.items||typeof b.items!=='object')throw fail('Carrinho inválido.');
  const items=[];let subtotal=0;
  for(const [k,q] of Object.entries(b.items)){const i=Number(k),p=c.products[i];if(!/^\d+$/.test(k)||!p||!Number.isInteger(q)||q<1||q>99||!Number.isInteger(p[1])||p[1]<0)throw fail('Produto ou quantidade inválidos.');items.push({name:p[0],price:p[1],quantity:q});subtotal+=p[1]*q}
  if(!items.length)throw fail('Carrinho vazio.');
  const discount=s?.role==='customer'?Math.round(subtotal*c.discountPercent/100):0;
  const shipping=c.shippingCents,total=subtotal-discount+(shipping||0),id=randomBytes(5).toString('hex').toUpperCase();
  const ref=typeof b.ref==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(b.ref)?b.ref:'';
  const percent=ref&&Object.hasOwn(c.affiliates||{},ref)?Number(c.affiliates[ref]):0;
  const commission=Math.round((subtotal-discount)*Math.min(100,Math.max(0,percent||0))/100);
  const order={id,name,email:e,cep:b.cep,items,subtotal,discount,shipping,total,ref,commission,status:shipping==null?'Aguardando cotação de frete':'Aguardando pagamento',created:Date.now()};
  db.prepare('INSERT INTO orders VALUES (?,?,?,?)').run(id,s?.role==='customer'?s.user_id:null,JSON.stringify(order),Date.now());
  let paymentUrl=shipping!=null?c.paymentLink:'';
  if(shipping!=null&&process.env.MERCADOPAGO_ACCESS_TOKEN){
   try{
    const response=await fetch('https://api.mercadopago.com/checkout/preferences',{method:'POST',headers:{Authorization:'Bearer '+process.env.MERCADOPAGO_ACCESS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({items:[{id,title:'Pedido Joca '+id,quantity:1,currency_id:'BRL',unit_price:total/100}],external_reference:id,payer:{email:e}}),signal:AbortSignal.timeout(10000)});
    if(response.ok){const result=await response.json();if(typeof result.init_point==='string'&&result.init_point.startsWith('https://'))paymentUrl=result.init_point}
   }catch{}
  }
  return json(res,200,{id,paymentUrl});
 }
 if(path==='admin-draft'){admin(req);if(!b.config||JSON.stringify(b.config).length>3500000)throw fail('Rascunho inválido.');db.prepare('INSERT OR REPLACE INTO settings VALUES (2,?)').run(JSON.stringify(b.config));return json(res,200,{ok:true})}
 if(path==='admin-restore'){admin(req);const old=db.prepare('SELECT value FROM settings WHERE id=3').get();if(!old)throw fail('Nenhuma versão anterior.');db.prepare('UPDATE settings SET value=? WHERE id=1').run(old.value);return json(res,200,{ok:true})}
 if(path==='admin-config'){
  admin(req);const c=b.config;if(!c||!Array.isArray(c.products)||!c.products.length||c.products.length>200)throw fail('Catálogo inválido.');
  for(const p of c.products){if(!Array.isArray(p)||p.length!==5||typeof p[0]!=='string'||p[0].length>150||!(p[1]===null||Number.isSafeInteger(p[1])&&p[1]>=0)||typeof p[2]!=='string'||!(/^[A-Za-z0-9_-]+$/.test(p[2])||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p[2])&&p[2].length<2000000)||typeof p[3]!=='string'||typeof p[4]!=='string')throw fail('Dados de produto inválidos.')}
  if(c.shippingCents!==null&&(!Number.isSafeInteger(c.shippingCents)||c.shippingCents<0))throw fail('Frete inválido.');
  c.discountPercent=10;
  if(c.heroSlides&&(!Array.isArray(c.heroSlides)||c.heroSlides.length<1||c.heroSlides.length>10||c.heroSlides.some(p=>!Array.isArray(p)||p.length!==2||typeof p[0]!=='string'||typeof p[1]!=='string'||!(/^[A-Za-z0-9_-]+$/.test(p[1])||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p[1])))))throw fail('Capa inválida.');
  if(c.logo&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(c.logo))throw fail('Logo inválido.');
  if(c.colors)for(const v of Object.values(c.colors))if(!/^#[0-9a-fA-F]{6}$/.test(v))throw fail('Cor inválida.');
  if(c.affiliates)for(const [k,v] of Object.entries(c.affiliates))if(!/^[a-zA-Z0-9_-]{1,40}$/.test(k)||!Number.isFinite(v)||v<0||v>100)throw fail('Afiliado inválido.');
  if(c.paymentLink&&!/^https:\/\/(www\.)?(mercadopago\.com\.br|mpago\.la)\//.test(c.paymentLink))throw fail('Informe um link HTTPS do Mercado Pago.');
  c.contact=c.contact||{};for(const k of ['instagram','facebook','youtube'])if(c.contact[k]&&!/^https:\/\//.test(c.contact[k]))throw fail('Redes sociais exigem URL HTTPS.');
  db.prepare('INSERT OR REPLACE INTO settings VALUES (3,?)').run(JSON.stringify(config()));db.prepare('UPDATE settings SET value=? WHERE id=1').run(JSON.stringify(c));return json(res,200,{ok:true});
 }
 throw fail('Rota não encontrada.',404);
}
import {createHash} from 'node:crypto';
function BufferHash(s){return createHash('sha256').update(s).digest()}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');
 try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(path.startsWith('/api/'))return await api(req,res,path.slice(5));
 if(req.method!=='GET'&&req.method!=='HEAD')throw fail('Método inválido.',405);
 const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+'/')||!existsSync(file)||!statSync(file).isFile())throw fail('Arquivo não encontrado.',404);
 res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:readFileSync(file));
 }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Erro interno.'});else res.end()}
});
server.listen(Number(process.env.PORT||80),'0.0.0.0',()=>console.log('Joca disponível na porta '+(process.env.PORT||80)));
