const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg;
async function api(path,data){const r=await fetch('/api/'+path,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});const j=await r.json();if(!r.ok)throw Error(j.error);return j}
function status(s){$('status').textContent=s}
const fields={whatsapp:'WhatsApp com DDI',email:'E-mail',location:'Localização',hours:'Horário',instagram:'Instagram (URL)',facebook:'Facebook (URL)',youtube:'YouTube (URL)'};
function drawProducts(){ $('products').innerHTML=cfg.products.map((p,i)=>'<div class="product" data-i="'+i+'"><div class="grid"><label>Nome<input data-k="0" value="'+esc(p[0])+'"></label><label>Preço em reais<input data-k="1" type="number" min="0" step=".01" value="'+(p[1]==null?'':p[1]/100)+'"></label><label>Categoria<input data-k="4" value="'+esc(p[4])+'"></label><label>Trocar fotografia<input type="file" accept="image/png,image/jpeg,image/webp" data-photo="'+i+'"></label></div><label>Descrição<textarea data-k="3">'+esc(p[3])+'</textarea></label><img alt="Prévia do produto" src="'+esc(p[2].startsWith('data:')?p[2]:'/assets/'+p[2]+'.webp')+'"><button class="outline" data-remove="'+i+'">Remover produto</button></div>').join('')}
function drawSlides(){
 $('slides').innerHTML=(cfg.heroSlides||[]).map((p,i)=>'<div class="product" data-slide="'+i+'"><label>Legenda<input data-slide-title value="'+esc(p[0])+'"></label><img alt="Capa" src="'+esc(p[1].startsWith('data:')?p[1]:'/assets/'+p[1]+'.webp')+'"><label>Substituir imagem<input type="file" data-slide-photo="'+i+'" accept="image/png,image/jpeg,image/webp"></label><button class="outline" data-remove-slide="'+i+'">Remover</button></div>').join('');
}
function draw(){for(const k of ['heroTitle','heroText','paymentLink'])$(k).value=cfg[k]||'';$('shipping').value=cfg.shippingCents==null?'':cfg.shippingCents/100;
 $('contact').innerHTML=Object.entries(fields).map(([k,v])=>'<label>'+v+'<input data-contact="'+k+'" value="'+esc(cfg.contact?.[k]||'')+'"></label>').join('');drawProducts();drawSlides();$('colors').innerHTML=Object.entries(cfg.colors||{}).map(([k,v])=>'<label>'+esc(k)+'<input type="color" data-color="'+esc(k)+'" value="'+esc(v)+'"></label>').join('');$('affiliates').value=JSON.stringify(cfg.affiliates||{},null,2)}
async function load(){const r=await api('admin');cfg=r.draft||r.config;$('login').hidden=true;$('editor').hidden=false;draw();
 $('orders').innerHTML=r.orders.length?r.orders.map(o=>'<p>'+esc(o.id)+' · '+esc(o.name)+' · '+esc(o.status)+' · '+(o.total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'</p>').join(''):'Sem pedidos.';
 $('quotes').innerHTML=r.quotes.length?r.quotes.map(q=>'<p>'+esc(q.name)+' · '+esc(q.phone)+'<br>'+esc(q.description)+'</p>'+(q.image&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(q.image)?'<img alt="Referência enviada" src="'+esc(q.image)+'">':'')).join(''):'Sem orçamentos.'}
$('login-form').onsubmit=async e=>{e.preventDefault();try{await api('admin-login',Object.fromEntries(new FormData(e.target)));await load();status('Sessão iniciada.')}catch(x){status(x.message)}};
function collect(){
 document.querySelectorAll('[data-slide]').forEach(row=>cfg.heroSlides[+row.dataset.slide][0]=row.querySelector('[data-slide-title]').value);
 document.querySelectorAll('[data-color]').forEach(e=>cfg.colors[e.dataset.color]=e.value);
 cfg.affiliates=JSON.parse($('affiliates').value||'{}');
 for(const k of ['heroTitle','heroText','paymentLink'])cfg[k]=$(k).value;cfg.shippingCents=$('shipping').value===''?null:Math.round(+$('shipping').value*100);cfg.contact={};document.querySelectorAll('[data-contact]').forEach(e=>cfg.contact[e.dataset.contact]=e.value.trim());document.querySelectorAll('.product').forEach(row=>row.querySelectorAll('[data-k]').forEach(e=>{const k=+e.dataset.k;cfg.products[+row.dataset.i][k]=k===1?(e.value===''?null:Math.round(+e.value*100)):e.value}));return cfg}
function read(f){return new Promise((resolve,reject)=>{if(f.size>1400000)return reject(Error('Imagem acima de 1,4 MB.'));const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})}
$('products').onchange=async e=>{if(e.target.dataset.photo!==undefined&&e.target.files[0])try{collect();const i=+e.target.dataset.photo;cfg.products[i][2]=await read(e.target.files[0]);drawProducts();status('Imagem atualizada no rascunho.')}catch(x){status(x.message)}};
$('logo').onchange=async e=>{if(e.target.files[0])try{cfg.logo=await read(e.target.files[0]);status('Logo atualizado no rascunho.')}catch(x){status(x.message)}};
$('products').onclick=e=>{if(e.target.dataset.remove!==undefined){collect();cfg.products.splice(+e.target.dataset.remove,1);drawProducts()}};
$('new-product').onclick=()=>{collect();cfg.products.push(['Novo produto',null,'moveis','','Móveis']);drawProducts()};
function action(id,fn){$(id).onclick=async()=>{try{await fn()}catch(e){status(e.message)}}}
action('draft',async()=>{await api('admin-draft',{config:collect()});status('Rascunho salvo.')});
action('preview',async()=>{localStorage.setItem('joca-preview',JSON.stringify(collect()));window.open('/?preview=1','_blank','noopener')});
action('publish',async()=>{if(!confirm('Publicar as alterações na loja?'))return;await api('admin-config',{config:collect()});await api('admin-draft',{config:cfg});status('Alterações publicadas no servidor local.')});
action('restore',async()=>{if(!confirm('Restaurar a versão anterior?'))return;await api('admin-restore',{});const r=await api('admin');cfg=r.config;await api('admin-draft',{config:cfg});draw();status('Versão anterior restaurada.')});
action('logout',async()=>{await api('logout',{});location.reload()});
load().catch(()=>{});

$('slides').onchange=async e=>{if(e.target.dataset.slidePhoto!==undefined&&e.target.files[0])try{collect();cfg.heroSlides[+e.target.dataset.slidePhoto][1]=await read(e.target.files[0]);drawSlides()}catch(x){status(x.message)}};
$('slides').onclick=e=>{if(e.target.dataset.removeSlide!==undefined&&cfg.heroSlides.length>1){try{collect();cfg.heroSlides.splice(+e.target.dataset.removeSlide,1);drawSlides()}catch(x){status(x.message)}}};
$('add-slide').onclick=()=>{try{collect();if(cfg.heroSlides.length<10){cfg.heroSlides.push(['Nova foto','hero']);drawSlides()}}catch(x){status(x.message)}};
