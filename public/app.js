const icons={
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 account:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-8 16-8 16 0"/>',
 cart:'<path d="M2 3h3l3 13h11l3-10H6M9 20h.01M18 20h.01"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
 craft:'<path d="m3 5 4-3 15 17-4 3zM3 19l4 3L22 5l-4-3zM8 14l3 3M15 8l3 3"/>',
 truck:'<path d="M2 5h13v13H2zM15 9h4l3 5v4h-7"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
 chat:'<path d="M4 18 2 22l6-2a9 9 0 1 0-4-2z"/><path d="M8 7c-2 3 5 10 8 8l1-3-3-1-1 2-4-4 1-1z"/>',
 shield:'<path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6zM8 12l3 3 5-6"/>',
 arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>'
};
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>';
document.querySelectorAll('.icon').forEach((b,i)=>b.insertAdjacentHTML('afterbegin',svg(['search','account','cart'][i])));
const categories=[
 ['Móveis','Sofás, poltronas e conjuntos.','moveis'],['Jardineiras','Vasos e suportes em madeira.','jardineiras'],['Casinhas','Casinhas para pets com muito estilo.','casinhas'],['Mesas de Centro','Peças versáteis que valorizam a sua decoração.','mesas']
];
const products=[
 ['Mesa de Centro Vermelha',149000,'vermelha','Design rústico e cheio de personalidade para ambientes modernos e descontraídos.','Mesas de Centro'],
 ['Cama de Palete com Iluminação',399000,'cama','Conforto, estilo e um visual único para o seu quarto.','Móveis'],
 ['Conjunto de Jardim em Palete',449000,'jardim','Ideal para áreas externas, unindo conforto, robustez e beleza natural.','Móveis'],
 ['Mesa de Centro Rústica',189000,'Rustica','Mesa de madeira com acabamento rústico.','Mesas de Centro'],
 ['Mesa de Centro Colorida',129000,'colorida','Uma mesa de palete com detalhes coloridos.','Mesas de Centro'],
 ['Conjunto Modular em Palete',549000,'modular','Conjunto modular com assentos estofados.','Móveis'],
 ['Sofá Rústico em Palete',349000,'sofa','Sofá artesanal com estrutura de palete.','Móveis'],
 ['Jardineira de Madeira',null,'jardineiras','Suporte de madeira para vasos e plantas.','Jardineiras'],
 ['Casinha de Madeira',null,'casinhas','Casinha artesanal para pets.','Casinhas'],
 ['Poltrona de Palete',null,'moveis','Poltrona de madeira com almofadas.','Móveis']
];
const money=c=>c==null?'Sob consulta':(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const asset=n=>String(n).startsWith('data:image/')?n:'/assets/'+n+'.webp';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let signedIn=false;
let settings={contact:{},shippingCents:null}, cart=JSON.parse(localStorage.getItem('joca-cart')||'{}'), current=0, gallery=0;
const galleryList=Array.from({length:15},(_,i)=>['Criação Joca '+String(i+1).padStart(2,'0'),'joca-'+String(i+1).padStart(2,'0')]);
let heroList=[['Ambiente de jardim','hero'],['Conjunto de Jardim em Palete','jardim'],['Sofá Rústico em Palete','sofa']];
function toast(t){const el=document.querySelector('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2300)}
const dotHtml=(n,i,fn)=>Array.from({length:n},(_,j)=>'<button aria-label="Ir para foto '+(j+1)+'" class="'+(i===j?'selected':'')+'" data-'+fn+'="'+j+'"></button>').join('');
function renderHero(){
 const frames=document.querySelector('#hero-frames');
 if(frames.dataset.signature!==JSON.stringify(heroList)){frames.dataset.signature=JSON.stringify(heroList);frames.innerHTML=heroList.map(p=>'<div class="hero-frame" role="img" aria-label="'+esc(p[0])+'" style="background-image:url(&quot;'+asset(p[1])+'&quot;)"></div>').join('');}
 [...frames.children].forEach((el,i)=>el.classList.toggle('current',i===current));
 document.querySelector('#hero-dots').innerHTML=dotHtml(heroList.length,current,'hero');
}
function changeHero(n){current=(n+heroList.length)%heroList.length;renderHero()}
document.querySelector('#hero-prev').onclick=()=>changeHero(current-1);
document.querySelector('#hero-next').onclick=()=>changeHero(current+1);
document.querySelector('#hero-dots').onclick=e=>{if(e.target.dataset.hero!==undefined)changeHero(+e.target.dataset.hero)};
function renderGallery(){
 const count=galleryList.length, stage=document.querySelector('#gallery-stage');
 if(stage.children.length!==count||stage.dataset.signature!==JSON.stringify(galleryList)){
  stage.dataset.signature=JSON.stringify(galleryList);
  stage.innerHTML=galleryList.map((p,i)=>'<button class="gallery-item" data-gallery-index="'+i+'" aria-label="'+esc(p[0])+'"><img src="'+asset(p[1])+'" alt="'+esc(p[0])+'"></button>').join('');
 }
 const w=matchMedia('(max-width:650px)').matches?64:47;
 [...stage.children].forEach((el,i)=>{
  let pos=(i-gallery+count)%count;if(pos>count/2)pos-=count;
  el.dataset.pos=String(pos);
  el.style.transform='translate(calc(-50% + '+(pos*w*.34)+'vw),-50%) scale('+Math.max(.6,1-Math.abs(pos)*.12)+')';
  el.style.opacity=Math.abs(pos)>2?'0':String(1-Math.abs(pos)*.09);
  el.style.visibility=Math.abs(pos)>2?'hidden':'visible';
  el.tabIndex=Math.abs(pos)<=2?0:-1;
 });
 document.querySelector('#gallery-caption').textContent=galleryList[gallery][0];
 document.querySelector('#gallery-dots').innerHTML=dotHtml(count,gallery,'gallery');
}
function changeGallery(n){gallery=(n+galleryList.length)%galleryList.length;renderGallery()}
document.querySelector('#gallery-prev').onclick=()=>changeGallery(gallery-1);
document.querySelector('#gallery-next').onclick=()=>changeGallery(gallery+1);
document.querySelector('#gallery-dots').onclick=e=>{if(e.target.dataset.gallery!==undefined)changeGallery(+e.target.dataset.gallery)};
document.querySelector('#gallery-stage').onclick=e=>{const b=e.target.closest('[data-gallery-index]');if(!b)return;const i=+b.dataset.galleryIndex;if(i===gallery){const p=galleryList[i];open('photo',p)}else changeGallery(i)};
function swipe(el,fn){let start=null;el.addEventListener('touchstart',e=>start=e.changedTouches[0].clientX,{passive:true});el.addEventListener('touchend',e=>{if(start===null)return;const d=e.changedTouches[0].clientX-start;if(Math.abs(d)>45)fn(d<0?1:-1);start=null},{passive:true})}
swipe(document.querySelector('.hero-visual'),d=>changeHero(current+d));swipe(document.querySelector('#gallery-stage'),d=>changeGallery(gallery+d));
window.addEventListener('resize',()=>renderGallery());
document.querySelector('#benefits').innerHTML=[['craft','Produção Artesanal','Peças únicas e exclusivas'],['truck','Entrega para todo o Brasil','Com segurança e agilidade'],['chat','Atendimento no WhatsApp','Tire suas dúvidas e receba um orçamento rápido'],['shield','Madeira de Qualidade','Selecionada, tratada e de alta durabilidade']].map(b=>'<div class="benefit"><span class="benefit-icon">'+svg(b[0])+'</span><div><strong>'+b[1]+'</strong><p>'+b[2]+'</p></div></div>').join('');
function categoryHtml(c,i){return '<article class="card"><button class="card-photo" data-category="'+i+'"><img src="'+asset(c[2])+'" alt="'+esc(c[0])+'"></button><div class="card-body"><button class="card-title" data-category="'+i+'">'+esc(c[0])+'</button><p>'+esc(c[1])+'</p><button class="card-action" data-category="'+i+'" aria-label="Ver '+esc(c[0])+'">'+svg('arrow')+'</button></div></article>'}
function productHtml(p,i){return '<article class="card"><button class="card-photo" data-product="'+i+'"><img loading="lazy" src="'+asset(p[2])+'" alt="'+esc(p[0])+'"></button><div class="card-body"><button class="card-title" data-product="'+i+'">'+esc(p[0])+'</button><p class="product-description">'+esc(p[3])+'</p><div class="price">'+money(p[1])+'</div><button class="card-action" data-add="'+i+'" aria-label="Adicionar '+esc(p[0])+' ao carrinho">'+svg('cart')+'</button></div></article>'}
function renderProducts(){document.querySelector('#categories').innerHTML=categories.map(categoryHtml).join('');document.querySelector('#featured').innerHTML=products.slice(0,3).map(productHtml).join('');document.querySelector('#collection').innerHTML=products.slice(3,7).map((p,i)=>productHtml(p,i+3)).join('');updateCount()}
function updateCount(){document.querySelector('#count').textContent=Object.values(cart).reduce((a,b)=>a+Number(b),0);localStorage.setItem('joca-cart',JSON.stringify(cart))}
function add(i){if(products[i][1]==null){open('quote');return}cart[i]=(cart[i]||0)+1;updateCount();toast('Produto adicionado ao carrinho')}
function showResults(cat){const root=document.querySelector('#catalog-results');root.hidden=false;root.className='results';root.innerHTML='<h3>'+esc(cat||'Catálogo completo')+'</h3><div class="collection">'+products.map((p,i)=>!cat||p[4]===cat?productHtml(p,i):'').join('')+'</div>';root.scrollIntoView({behavior:'smooth'})}
document.querySelector('#all-categories').onclick=()=>{document.querySelector('#more-categories').hidden=!document.querySelector('#more-categories').hidden;if(!document.querySelector('#more-categories').hidden)document.querySelector('#more-categories').innerHTML='<div class="category-list">'+[...new Set(products.map(p=>p[4]))].map(c=>'<button class="outline" data-category-name="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div>'};
document.querySelector('#all-products').onclick=()=>showResults();
const menu=document.querySelector('#menu'), nav=document.querySelector('#nav'), drop=document.querySelector('#dropdown');
menu.onclick=()=>{nav.classList.toggle('open');menu.setAttribute('aria-expanded',nav.classList.contains('open'))};
document.querySelector('#products-menu').onclick=()=>{drop.hidden=!drop.hidden;drop.innerHTML=categories.map((c,i)=>'<button data-category="'+i+'">'+esc(c[0])+'</button>').join('')};
nav.querySelectorAll('a').forEach(a=>a.onclick=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');drop.hidden=true});
const dialog=document.querySelector('#dialog'), content=document.querySelector('#dialog-content');
document.querySelector('#close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
async function api(path,body){if(location.protocol==='file:'||window.JOCA_DEMO)throw Error('Disponível somente com o servidor ativo.');const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Servidor comercial indisponível nesta prévia.');const j=await r.json();if(!r.ok)throw Error(j.error||'Não foi possível concluir.');return j}
function field(label,name,type='text',extra=''){return '<label>'+label+'<input name="'+name+'" type="'+type+'" '+extra+'></label>'}
function whatsapp(text){const n=String(settings.contact?.whatsapp||'').replace(/\D/g,'');return n?'https://wa.me/'+n+'?text='+encodeURIComponent(text):''}
function open(type,arg){
 if(type==='photo'){content.innerHTML='<h2>'+esc(arg[0])+'</h2><img src="'+asset(arg[1])+'" alt="'+esc(arg[0])+'">'}
 if(type==='product'){const p=products[arg];let wa=whatsapp('Olá! Gostaria de saber sobre '+p[0]);content.innerHTML='<h2>'+esc(p[0])+'</h2><img src="'+asset(p[2])+'" alt="'+esc(p[0])+'"><p>'+esc(p[3])+'</p><p class="price">'+money(p[1])+'</p><p class="note">Medidas, peso e acabamento disponíveis mediante confirmação.</p><div class="dialog-actions"><button class="primary" data-add="'+arg+'">Adicionar ao carrinho</button>'+(wa?'<a class="outline" href="'+wa+'" target="_blank" rel="noopener">WhatsApp</a>':'<button class="outline" data-dialog="quote">Solicitar orçamento</button>')+'</div>'}
 if(type==='search'){content.innerHTML='<h2>Pesquisar no catálogo</h2><label>Nome do produto<input id="search-input" placeholder="Ex. mesa"></label><div id="search-results"></div>';const input=content.querySelector('input');input.oninput=()=>{const q=input.value.toLocaleLowerCase('pt-BR');content.querySelector('#search-results').innerHTML=products.map((p,i)=>p[0].toLocaleLowerCase('pt-BR').includes(q)?'<div class="cart-row"><button class="text-link" data-product="'+i+'">'+esc(p[0])+'</button></div>':'').join('')};input.oninput()}
 if(type==='cart'){const rows=Object.entries(cart).filter(([i,n])=>products[i]&&n>0);let sum=rows.reduce((s,[i,n])=>s+products[i][1]*n,0);content.innerHTML='<h2>Seu carrinho</h2>'+(rows.length?rows.map(([i,n])=>'<div class="cart-row"><span>'+esc(products[i][0])+'<br>'+money(products[i][1]*n)+'</span><span><button data-qty="'+i+'" data-delta="-1" aria-label="Diminuir">−</button> '+n+' <button data-qty="'+i+'" data-delta="1" aria-label="Aumentar">+</button></span></div>').join('')+'<p class="price">Subtotal '+money(sum)+'</p>'+(signedIn?'<p>Desconto de cliente (10%): '+money(Math.round(sum*.1))+'</p>':'')+'<button class="primary" data-dialog="checkout">Continuar pedido</button>':'<p>Seu carrinho está vazio.</p>')}
 if(type==='account'){content.innerHTML='<h2>Conta do cliente</h2><div class="dialog-actions"><button class="outline" data-dialog="login">Entrar</button><button class="outline" data-dialog="register">Cadastrar</button><button class="outline" data-dialog="orders">Meus pedidos</button></div>'}
 if(type==='login'||type==='register'){content.innerHTML='<h2>'+(type==='login'?'Entrar':'Criar conta')+'</h2><form data-form="'+type+'">'+(type==='register'?field('Nome','name','text','required'):'')+field('E-mail','email','email','required')+field('Senha','password','password','required minlength="8"')+'<button class="primary">Continuar</button><p class="note">A conta requer o servidor comercial.</p></form>'}
 if(type==='orders'){content.innerHTML='<h2>Meus pedidos</h2><div id="order-list">Carregando…</div>';api('orders').then(r=>{content.querySelector('#order-list').innerHTML=r.orders.length?r.orders.map(o=>'<p>Pedido '+esc(o.id)+' · '+esc(o.status)+' · '+money(o.total)+'</p>').join(''):'Nenhum pedido encontrado.'}).catch(e=>{content.querySelector('#order-list').textContent=e.message})}
 if(type==='quote'){content.innerHTML='<h2>Peça um orçamento</h2><form data-form="quote">'+field('Seu nome','name','text','required')+field('Seu WhatsApp','phone','tel','required')+'<label>Conte sobre o projeto<textarea name="description" required rows="4"></textarea></label><label>Imagem de referência (opcional)<input name="image" type="file" accept="image/*"></label><button class="primary">Enviar solicitação</button><p class="note">O envio é registrado no servidor da loja.</p></form>'}
 if(type==='checkout'){content.innerHTML='<h2>Finalizar pedido</h2><form data-form="checkout">'+field('Nome','name','text','required')+field('E-mail','email','email','required')+field('CEP','cep','text','required pattern="[0-9]{5}-?[0-9]{3}"')+'<button class="outline" type="button" id="shipping">Consultar frete</button><p id="shipping-result" class="note"></p><button class="primary">Registrar pedido</button><p class="note">O valor final é calculado no servidor. Pagamento depende de configuração.</p></form>';content.querySelector('#shipping').onclick=async()=>{try{const r=await api('shipping',{cep:content.querySelector('[name=cep]').value});content.querySelector('#shipping-result').textContent=r.cents==null?'Frete sob consulta':money(r.cents)}catch(e){content.querySelector('#shipping-result').textContent=e.message}}}
 if(!dialog.open)dialog.showModal();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.dialog)open(b.dataset.dialog);
 if(b.dataset.product!==undefined)open('product',+b.dataset.product);
 if(b.dataset.add!==undefined){add(+b.dataset.add);if(dialog.open)dialog.close()}
 if(b.dataset.categoryName!==undefined)showResults(b.dataset.categoryName);
 if(b.dataset.category!==undefined){drop.hidden=true;nav.classList.remove('open');showResults(categories[+b.dataset.category][0])}
 if(b.dataset.qty!==undefined){let i=b.dataset.qty;cart[i]=Math.min(99,Math.max(0,(cart[i]||0)+Number(b.dataset.delta)));if(!cart[i])delete cart[i];updateCount();open('cart')}
});
function fileData(f){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.dataset.form)return;e.preventDefault();const type=f.dataset.form, data=Object.fromEntries(new FormData(f));const submit=f.querySelector('button:last-of-type');submit.disabled=true;
 try{
  if(type==='quote'){if(data.image?.size>1500000)throw Error('Imagem deve ter até 1,5 MB.');data.image=data.image?.size?await fileData(data.image):null}
  if(type==='checkout'){data.items=cart;data.ref=new URLSearchParams(location.search).get('ref')||'';}
  const r=await api(type,data);
  if(type==='checkout'){cart={};updateCount();content.innerHTML='<h2>Pedido registrado</h2><p>Pedido '+esc(r.id)+'</p>'+(r.paymentUrl?'<a class="primary" href="'+esc(r.paymentUrl)+'" target="_blank" rel="noopener">Pagar no Mercado Pago</a>':'<p>Pagamento a combinar com a loja.</p>')}
  else if(type==='quote'){content.innerHTML='<h2>Solicitação enviada</h2><p>Seu orçamento foi registrado.</p>'}
  else{signedIn=true;dialog.close();toast(type==='register'?'Conta criada':'Sessão iniciada')}
 }catch(err){toast(err.message)}finally{submit.disabled=false}
});
if(matchMedia('(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 let x=0,y=0,px=0,py=0,visible=false,light=document.querySelector('#light');
 document.addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;visible=true},{passive:true});
 document.addEventListener('pointerleave',()=>{visible=false;light.style.opacity=0});
 function tick(){if(visible){px+=(x-px)*.18;py+=(y-py)*.18;light.style.left=px+'px';light.style.top=py+'px';light.style.opacity=.75}requestAnimationFrame(tick)}requestAnimationFrame(tick);
}
function applySettings(s){settings=s||settings;
 if(Array.isArray(s.heroSlides)&&s.heroSlides.length){heroList=s.heroSlides;current=0;renderHero()}
 if(s.colors)for(const k of ['bg','sand','card','brown'])if(/^#[0-9a-fA-F]{6}$/.test(s.colors[k]||''))document.documentElement.style.setProperty('--'+k,s.colors[k]);
 if(s.heroTitle)document.querySelector('.hero h1').textContent=s.heroTitle;
 if(s.heroText)document.querySelector('.hero-copy>p:not(.eyebrow)').textContent=s.heroText;
 if(s.logo?.startsWith('data:image/'))document.querySelectorAll('.brand').forEach(b=>{b.innerHTML='<img class="brand-image" alt="Joca Criações" src="'+esc(s.logo)+'">'});
 const c=settings.contact||{};document.querySelector('#contact-details').innerHTML=[c.email,c.location,c.hours].filter(Boolean).map(x=>'<p>'+esc(x)+'</p>').join('')+(whatsapp('Olá! Gostaria de um orçamento.')?'<a href="'+whatsapp('Olá! Gostaria de um orçamento.')+'" target="_blank" rel="noopener">WhatsApp</a>':'');document.querySelector('#socials').innerHTML=['instagram','facebook','youtube'].filter(k=>/^https:\/\//.test(c[k]||'')).map(k=>'<a href="'+esc(c[k])+'" target="_blank" rel="noopener">'+k+'</a>').join('')+(whatsapp('Olá!')?'<a href="'+whatsapp('Olá!')+'">WhatsApp</a>':'');}
renderHero();renderGallery();renderProducts();applySettings(settings);
function useConfig(s){if(Array.isArray(s.products)&&s.products.length){products.splice(0,products.length,...s.products);
 const names=[...new Set(products.map(p=>p[4]))];
 const originals=[...categories];
 categories.splice(0,categories.length,...names.sort((a,b)=>{
  const ai=originals.findIndex(c=>c[0]===a),bi=originals.findIndex(c=>c[0]===b);
  return (ai<0?999:ai)-(bi<0?999:bi);
 }).map(n=>originals.find(c=>c[0]===n)||[n,'Explore esta categoria.',products.find(p=>p[4]===n)[2]]));
 gallery=0;renderProducts();renderGallery()}applySettings(s)}
if(new URLSearchParams(location.search).has('preview')){try{useConfig(JSON.parse(localStorage.getItem('joca-preview')))}catch{}}
else api('config').then(useConfig).catch(()=>{});

api('session').then(s=>signedIn=s.customer).catch(()=>{});
if('IntersectionObserver' in window&&matchMedia('(prefers-reduced-motion:no-preference)').matches){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entering');observer.unobserve(e.target)}}),{threshold:.08});
 document.querySelectorAll('main > .section').forEach(el=>observer.observe(el));
}
