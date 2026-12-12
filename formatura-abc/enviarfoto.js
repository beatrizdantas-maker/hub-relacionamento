(function(){
const {festa:F, criancas:K} = window.SITE;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const SB = F.supabase && F.supabase.url && F.supabase.anonKey ? F.supabase : null;
const sel = new Set(); let paraTelao = true, prontas = [], lendo = false, busca = '', msg = '', erro = '', enviando = false, ultimo = 0;

function paraJpeg(src,w,h){ return new Promise((ok,no)=>{ const s=Math.min(1,1600/Math.max(w,h)), cv=document.createElement('canvas'); cv.width=Math.max(1,Math.round(w*s)); cv.height=Math.max(1,Math.round(h*s));
  const cx=cv.getContext('2d'); if(!cx) return no(new Error('canvas')); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(src,0,0,cv.width,cv.height);
  let q=.82; const tenta=()=>cv.toBlob(b=>{ if(!b) return no(new Error('blob')); if(b.size>1400000&&q>.45){ q-=.12; tenta(); } else { const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>no(new Error('leitura')); r.readAsDataURL(b); } },'image/jpeg',q); tenta(); }); }
async function reduzir(file){
  if(window.createImageBitmap){ try{ const bm=await createImageBitmap(file,{imageOrientation:'from-image'}); const r=await paraJpeg(bm,bm.width,bm.height); if(bm.close) bm.close(); return r; }catch(e){} }
  return new Promise((ok,no)=>{ const img=new Image(), u=URL.createObjectURL(file);
    img.onload=()=>{ URL.revokeObjectURL(u); paraJpeg(img,img.naturalWidth||img.width,img.naturalHeight||img.height).then(ok,no); };
    img.onerror=()=>{ URL.revokeObjectURL(u); no(new Error('formato')); }; img.src=u; }); }

function statusFotos(){
  if(lendo) return '<p class="priv">Preparando as fotos… aguarde um instante.</p>';
  if(prontas.length) return '<p class="priv">'+prontas.length+' foto(s) pronta(s) para enviar:</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">'+prontas.map(u=>'<img src="'+u+'" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px">').join('')+'</div>';
  return '<p class="priv">Até 5 fotos por vez.</p>'; }
function atualizarStatus(){ const f=$('#fst'); if(f) f.innerHTML=statusFotos(); const e=$('.err'); if(e) e.textContent=erro; const m=$('.okmsg'); if(m) m.textContent=msg; }
async function lerFotos(lista){
  erro=''; msg=''; prontas=[]; lendo=true; atualizarStatus();
  const fl=lista.slice(0,5); if(lista.length>5) erro='Vou usar só as 5 primeiras fotos.';
  for(const f of fl){ try{ prontas.push(await reduzir(f)); }catch(e){ erro='Não consegui ler a foto '+(f.name||'')+'. Tente de novo ou escolha outra (JPG ou PNG).'; } }
  lendo=false; atualizarStatus(); }
async function enviar(){
  erro=''; msg='';
  if(!sel.size){ erro='Escolha pelo menos uma criança que aparece na foto.'; return desenhar(); }
  if(lendo){ erro='Aguarde: ainda estou preparando as fotos.'; return desenhar(); }
  if(!prontas.length){ erro='Escolha pelo menos uma foto.'; return desenhar(); }
  if(Date.now()-ultimo<8000){ erro='Aguarde alguns segundos para enviar de novo.'; return desenhar(); }
  enviando=true; desenhar();
  try{
    const fotos=prontas.slice(0,5);
    const r=await fetch(`${SB.url}/functions/v1/enviar-foto`,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB.anonKey,Authorization:'Bearer '+SB.anonKey},body:JSON.stringify({ano:F.ano,criancas:[...sel],autor:($('#autor')||{}).value||'',telao:paraTelao,fotos})});
    const j=await r.json().catch(()=>({}));
    if(r.ok && j.status==='publicada'){ msg=j.mensagem||'Foto enviada!'; prontas=[]; ultimo=Date.now(); }
    else erro=j.mensagem||('Não consegui enviar agora (erro '+(j.erro||r.status)+'). Tente de novo em instantes.');
  }catch(e){ erro=String(e&&e.message).startsWith('foto:')?'Não consegui ler a foto '+String(e.message).slice(5)+'. Tente escolher de novo ou use outra foto (JPG ou PNG).':'Não consegui enviar agora ('+((e&&e.message)||'sem conexão')+'). Confira a internet e tente de novo.'; }
  enviando=false; desenhar();
}

function desenhar(){
  const lista=K.filter(c=>!busca||norm(c.nome).includes(norm(busca)));
  const autorAtual=($('#autor')||{}).value||'';
  $('#app').innerHTML=`<header class="fhead"><span class="tag">Fotos da festa</span><h1>${esc(F.subtitulo||'Doutores do ABC')}</h1>
    <p class="sub" style="margin-top:10px">Tirou uma foto com os formandos? Envie aqui e ela aparece no álbum de cada criança.</p></header>
  <div class="wrap"><section class="card">
    <h2 style="font-size:1.1rem">1. Quem aparece na foto?</h2>
    ${sel.size?`<p class="chips">${[...sel].map(s=>`<button type="button" class="chip" data-x="${esc(s)}">${esc((K.find(c=>c.slug===s)||{}).nome||s)} ✕</button>`).join('')}</p>`:''}
    <label class="sr" for="bq">Buscar criança</label><input id="bq" type="search" placeholder="Buscar pelo nome" value="${esc(busca)}">
    <div class="faces">${lista.map(c=>`<button type="button" class="face ${sel.has(c.slug)?'on':''}" data-s="${esc(c.slug)}" aria-pressed="${sel.has(c.slug)}">${c.foto?`<img src="${esc(c.foto)}" alt="" loading="lazy">`:`<span class="em">${esc(c.emoji||'★')}</span>`}<b>${esc(c.nome)}</b></button>`).join('')||'<p class="priv">Nenhuma criança encontrada.</p>'}</div>
    <h2 style="font-size:1.1rem;margin-top:20px">2. Escolha a(s) foto(s)</h2>
    <input id="arq" type="file" accept="image/*" multiple>
    <div id="fst">${statusFotos()}</div>
    <h2 style="font-size:1.1rem;margin-top:20px">3. Seu nome (opcional)</h2>
    <input id="autor" maxlength="80" autocomplete="name" placeholder="Ex.: Tia Ana" value="${esc(autorAtual)}">
    <label style="display:flex;gap:10px;align-items:center;margin-top:18px;font-weight:800;cursor:pointer"><input type="checkbox" id="tel" ${paraTelao?'checked':''} style="width:22px;height:22px;flex:none"> 📺 Mostrar esta foto no telão da festa</label>
    <p class="err" role="alert">${esc(erro)}</p><p class="okmsg" role="status">${esc(msg)}</p>
    <div class="row" style="justify-content:flex-start"><button class="btn" id="env" type="button" ${enviando||!SB?'disabled':''}>${enviando?'Enviando…':'Enviar foto'}</button></div>
    <p class="priv">${SB?'A foto aparece no álbum na hora; no telão só se a caixa acima estiver marcada. Por favor, envie só fotos da festa. A escola pode ocultar qualquer foto.':'Modo demonstração: o envio só funciona com o banco de dados ligado.'}</p>
  </section></div>`;
  const bq=$('#bq'); bq.oninput=()=>{busca=bq.value;const p=bq.selectionStart;desenhar();const n=$('#bq');n.focus();n.setSelectionRange(p,p);};
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ const s=b.dataset.s; sel.has(s)?sel.delete(s):sel.add(s); erro=''; msg=''; const y=scrollY; desenhar(); scrollTo(0,y); });
  document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{ sel.delete(b.dataset.x); desenhar(); });
  $('#arq').onchange=e=>{ const l=[...e.target.files]; if(l.length) lerFotos(l); };
  $('#tel').onchange=e=>{ paraTelao=e.target.checked; };
  $('#env').onclick=enviar;
}
desenhar();
})();
