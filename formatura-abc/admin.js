(function(){
const STEPS = window.PERGUNTAS;
// Admin unico (/admin/): cada edicao (ano/tema/turma) e uma pasta em formatura-abc/<ano>/; o seletor escolhe qual administrar.
const EDS = window.SITE.edicoes || {[window.SITE.festa.ano]:{festa:window.SITE.festa,criancas:window.SITE.criancas}};
const ANOS = Object.keys(EDS).sort();
let anoSel=null; try{ anoSel=new URLSearchParams(location.search).get('ano')||localStorage.getItem('abc-ano'); }catch(e){}
if(!EDS[anoSel]) anoSel=ANOS[ANOS.length-1];
try{ localStorage.setItem('abc-ano',anoSel); }catch(e){}
const F=EDS[anoSel].festa, K=EDS[anoSel].criancas.map(c=>({...c,foto:c.foto&&window.SITE.edicoes?c.foto.replace('../','../'+anoSel+'/'):c.foto}));
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const SB = F.supabase && F.supabase.url && F.supabase.anonKey ? F.supabase : null;
const P='abc'+F.ano+':';
const ss={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
let rows=[], msgs=[], aba='respostas', filtro='todos', busca='', erro='';
const fmt = d => new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

async function carregar(){
  if(!SB){ try{ rows=JSON.parse(localStorage.getItem(P+'fichas'))||[]; }catch(e){ rows=[]; } return true; }
  const tk=ss.get('abc-admin-token'); if(!tk) return false;
  const r=await fetch(`${SB.url}/rest/v1/fichas_respostas?select=id,crianca_slug,crianca_nome,respondente,respostas,criado_em&ano=eq.${F.ano}&order=criado_em.desc`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}});
  if(r.status===401||r.status===403){ ss.del('abc-admin-token'); erro='Sessão expirada ou sem permissão. Entre novamente.'; return false; }
  if(!r.ok){ erro='Não foi possível carregar as respostas ('+r.status+').'; return false; }
  rows=await r.json();
  try{ const c=await fetch(`${SB.url}/rest/v1/configuracao_site?select=virada&ano=eq.${F.ano}`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); const cj=c.ok?await c.json():[]; virada=cj[0]?cj[0].virada:null; }catch(e){ virada=null; }
  try{ const pr=await fetch(`${SB.url}/rest/v1/admins?select=papel`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); const pj=pr.ok?await pr.json():[]; papel=(pj[0]&&pj[0].papel)||'admin'; if(papel==='fotos'&&aba==='respostas') aba='album'; }catch(e){ papel='admin'; }
  try{ const f=await fetch(`${SB.url}/rest/v1/album_fotos?select=id,crianca_slug,caminho,origem,autor,oculta,criado_em&ano=eq.${F.ano}&order=criado_em.asc`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); fotosDb=f.ok?await f.json():[]; }catch(e){ fotosDb=[]; }
  try{ const f=await fetch(`${SB.url}/rest/v1/cartas_professora?select=crianca_slug,texto&ano=eq.${F.ano}`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); const cj=f.ok?await f.json():[]; cartasDb={}; cj.forEach(x=>cartasDb[x.crianca_slug]=x.texto); }catch(e){ cartasDb={}; }
  try{ const m=await fetch(`${SB.url}/rest/v1/mensagens_crianca?select=id,crianca_slug,nome,texto,aprovada,status,motivo,criado_em&ano=eq.${F.ano}&order=criado_em.desc`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); msgs=m.ok?await m.json():[]; }catch(e){ msgs=[]; }
  return true;
}
async function acaoMsg(id,metodo,corpo){
  const tk=ss.get('abc-admin-token'); if(!tk||!SB) return;
  try{ await fetch(`${SB.url}/rest/v1/mensagens_crianca?id=eq.${encodeURIComponent(id)}`,{method:metodo,headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk,'Content-Type':'application/json',Prefer:'return=minimal'},body:corpo?JSON.stringify(corpo):undefined}); }catch(e){}
  await carregar(); view();
}
const nomeDe = slug => (K.find(c=>c.slug===slug)||{}).nome || slug;
const abas = () => { const todas=[['respostas','Respostas dos pais'],['mensagens','Mensagens'+(msgs.length?` (${msgs.length})`:'')],['album','Álbum'],['qr','QR da festa'],['cartas','Palavras da professora'],['virada','Virada do site']];
  const lista = papel==='fotos' ? todas.filter(([k])=>k==='album'||k==='qr') : todas;
  const sel = ANOS.length>1 ? `<div class="filt" style="align-items:center"><label for="selAno" class="priv" style="margin:0 8px 0 0">Edição:</label><select id="selAno">${ANOS.map(y=>`<option value="${y}"${y===anoSel?' selected':''}>${y} · ${esc(EDS[y].festa.tema||EDS[y].festa.titulo||'')}</option>`).join('')}</select></div>` : '';
  return sel+`<div class="filt" role="tablist" aria-label="Seção">${lista.map(([k,l])=>`<button type="button" role="tab" data-aba="${k}" class="${aba===k?'on':''}">${l}</button>`).join('')}</div>`; };
document.addEventListener('change',e=>{ if(e.target&&e.target.id==='selAno'){ try{localStorage.setItem('abc-ano',e.target.value)}catch(x){} location.href=location.pathname+'?ano='+e.target.value; } });
let papel='admin', virada=null, msgVirada='', fila=[], abrirFila=-1, qrMsg='', fotosDb=[], cartasDb={}, selSlug='', msgAlb='', msgCarta='';
const TK=()=>ss.get('abc-admin-token');
const H=(extra)=>({apikey:SB.anonKey,Authorization:'Bearer '+TK(),...(extra||{})});
const slugSel=()=>selSlug&&K.some(c=>c.slug===selSlug)?selSlug:(K[0]||{}).slug;
const optsCriancas=()=>K.map(c=>`<option value="${esc(c.slug)}" ${c.slug===slugSel()?'selected':''}>${esc(c.nome)}</option>`).join('');
const urlFoto=p=>`${SB.url}/storage/v1/object/public/album/${p}`;
function reduzir(file){ return new Promise((ok,no)=>{ const img=new Image(), u=URL.createObjectURL(file);
  img.onload=()=>{ const s=Math.min(1,1600/Math.max(img.width,img.height)), cv=document.createElement('canvas'); cv.width=Math.round(img.width*s); cv.height=Math.round(img.height*s);
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); URL.revokeObjectURL(u); cv.toBlob(b=>b?ok(b):no(),'image/jpeg',.85); };
  img.onerror=()=>{ URL.revokeObjectURL(u); no(); }; img.src=u; }); }
const norm2 = s => ' '+norm(s).replace(/[^a-z0-9]+/g,' ').trim()+' ';
function acharPorNome(arquivo){
  const nm=norm2(arquivo.replace(/\.[^.]+$/,'')), achou=new Set();
  K.forEach(c=>{ const t=norm(c.nome).replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean); if(!t.length) return;
    const cand=[t.join(' ')]; if(t.length>2) cand.push(t.slice(0,2).join(' '));
    if(cand.some(x=>nm.includes(' '+x+' '))) achou.add(c.slug); });
  // se um nome curto casar com varias criancas de nome mais longo, mantem so as de nome mais especifico
  return achou;
}
function adicionarArquivos(fs){
  fs.filter(f=>/^image\/(jpeg|png|webp)$/.test(f.type)).forEach(f=>fila.push({file:f,url:URL.createObjectURL(f),slugs:acharPorNome(f.name),busca:''}));
  const rej=fs.length-fs.filter(f=>/^image\/(jpeg|png|webp)$/.test(f.type)).length;
  msgAlb=rej?`${rej} arquivo(s) ignorado(s): use fotos JPG, PNG ou WEBP.`:''; viewAlbum();
}
async function publicarFila(){
  let n=0, falhas=0; const feitas=[];
  for(let i=0;i<fila.length;i++){ const it=fila[i]; if(!it.slugs.size) continue;
    try{ const blob=await reduzir(it.file), id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)), caminho=`${F.ano}/${[...it.slugs][0]}/${id}.jpg`;
      const r=await fetch(`${SB.url}/storage/v1/object/album/${caminho}`,{method:'POST',headers:H({'Content-Type':'image/jpeg'}),body:blob}); if(!r.ok) throw 0;
      const r2=await fetch(`${SB.url}/rest/v1/album_fotos`,{method:'POST',headers:H({'Content-Type':'application/json',Prefer:'return=representation'}),body:JSON.stringify([...it.slugs].map(s=>({ano:F.ano,crianca_slug:s,caminho,origem:'escola'})))}); if(!r2.ok) throw 0;
      (await r2.json()).forEach(x=>fotosDb.push({id:x.id,crianca_slug:x.crianca_slug,caminho,origem:'escola',autor:null,oculta:false,criado_em:x.criado_em})); n++; feitas.push(i);
    }catch(e){ falhas++; } }
  fila=fila.filter((_,i)=>!feitas.includes(i));
  msgAlb=`${n} foto(s) publicada(s)`+(falhas?`; ${falhas} não consegui enviar (ficaram na fila).`:'.'); viewAlbum();
}
async function apagarFoto(id){ const f=fotosDb.find(x=>x.id===id); if(!f) return;
  try{ await fetch(`${SB.url}/rest/v1/album_fotos?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:H()}); fotosDb=fotosDb.filter(x=>x.id!==id);
    if(!fotosDb.some(x=>x.caminho===f.caminho)) await fetch(`${SB.url}/storage/v1/object/album/${f.caminho}`,{method:'DELETE',headers:H()});
    msgAlb='Foto apagada.'; }catch(e){ msgAlb='Não consegui apagar.'; } viewAlbum(); }
async function ocultarFoto(id,oculta){ try{ const r=await fetch(`${SB.url}/rest/v1/album_fotos?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',headers:H({'Content-Type':'application/json',Prefer:'return=minimal'}),body:JSON.stringify({oculta})}); if(r.ok){ const f=fotosDb.find(x=>x.id===id); if(f) f.oculta=oculta; msgAlb=oculta?'Foto ocultada.':'Foto visível de novo.'; } else msgAlb='Não consegui alterar.'; }catch(e){ msgAlb='Não consegui alterar.'; } viewAlbum(); }
const faceBtn=(c,on)=>`<button type="button" class="face ${on?'on':''}" data-fs="${esc(c.slug)}" aria-pressed="${on}">${c.foto?`<img src="${esc(c.foto)}" alt="" loading="lazy">`:`<span class="em">${esc(c.emoji||'★')}</span>`}<b>${esc(c.nome)}</b></button>`;
function viewAlbum(){
  const slug=slugSel(), minhas=fotosDb.filter(f=>f.crianca_slug===slug), com=new Set(fotosDb.map(f=>f.crianca_slug)).size;
  const conv=Object.values(fotosDb.filter(f=>f.origem==='convidado').reduce((m,f)=>{ (m[f.caminho]=m[f.caminho]||{...f,slugs:[],ids:[]}).slugs.push(f.crianca_slug); m[f.caminho].ids.push(f.id); return m; },{}));
  const prontas=fila.length&&fila.every(i=>i.slugs.size);
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Álbum</h1></header>
  <div class="wrap">${abas()}
  ${SB?'':'<p class="card demo">Modo demonstração: o álbum só funciona com o banco de dados ligado.</p>'}
  <section class="card sum"><div class="big"><b>${com}</b> de ${K.length} crianças com fotos no álbum</div>
    <p class="priv">As fotos aparecem na seção Álbum da página da criança depois da virada do site.</p>
    <label for="af" style="display:block;margin-top:12px;font-weight:800">1. Escolha as fotos (várias de uma vez)</label>
    <input id="af" type="file" accept="image/jpeg,image/png,image/webp" multiple ${SB?'':'disabled'}>
    <p class="priv">Dica: se o nome do arquivo tiver o nome da criança (ex.: "Bettina 01.jpg" ou "Denis e Ruy.jpg"), eu já marco quem aparece. Foto com várias crianças entra no álbum de todas.</p>
    <p class="okmsg" id="am" role="status">${esc(msgAlb)}</p></section>
  ${fila.length?`<h3 style="margin:18px 0 8px">2. Marque quem aparece em cada foto</h3>
  <ul class="alist fila">${fila.map((it,i)=>`<li class="msgitem"><div class="fitem"><img src="${esc(it.url)}" alt="" class="fthumb"><div class="fbody"><p class="priv" style="margin:0">${esc(it.file.name)}</p>
    <p class="chips">${[...it.slugs].map(s=>`<button type="button" class="chip" data-fx="${i}:${esc(s)}">${esc(nomeDe(s))} ✕</button>`).join('')||'<span class="pill">Ninguém marcado</span>'}</p>
    <div class="row" style="justify-content:flex-start"><button class="btn alt" type="button" data-fm="${i}">${abrirFila===i?'Fechar':'Marcar crianças'}</button>${i>0&&it.slugs.size===0&&fila[0].slugs.size?`<button class="btn alt" type="button" data-fc="${i}">Copiar da 1ª foto</button>`:''}<button class="btn alt" type="button" data-fr="${i}">Tirar da fila</button></div></div></div>
    ${abrirFila===i?`<input type="search" class="fq" data-fi="${i}" placeholder="Buscar criança" value="${esc(it.busca||'')}"><div class="faces">${K.filter(c=>!it.busca||norm(c.nome).includes(norm(it.busca))).map(c=>faceBtn(c,it.slugs.has(c.slug)).replace('data-fs="','data-fs="'+i+':')).join('')}</div>`:''}</li>`).join('')}</ul>
  <div class="row" style="justify-content:flex-start;margin-top:12px"><button class="btn" id="apub" type="button" ${prontas&&SB?'':'disabled'}>Publicar ${fila.length} foto(s) no álbum</button>${prontas?'':'<span class="priv">Marque pelo menos uma criança em cada foto.</span>'}</div>`:''}
  <h3 style="margin:22px 0 8px">Fotos de ${esc(nomeDe(slug))} (${minhas.length})</h3>
  <label for="as" class="sr">Criança</label><select id="as">${optsCriancas()}</select>
  <div class="agrid" style="margin-top:10px">${minhas.map(f=>`<figure><img src="${esc(urlFoto(f.caminho))}" alt="" loading="lazy" ${f.oculta?'style="opacity:.35"':''}><button class="btn alt" type="button" data-df="${esc(f.id)}">Apagar</button></figure>`).join('')||'<p class="priv">Nenhuma foto ainda.</p>'}</div>
  <h3 style="margin:22px 0 8px">Enviadas por convidados (${conv.length})</h3>
  <div class="agrid">${conv.map(f=>`<figure><img src="${esc(urlFoto(f.caminho))}" alt="" loading="lazy" ${f.oculta?'style="opacity:.35"':''}><p class="priv" style="margin:4px 0">${esc(f.slugs.map(nomeDe).join(', '))}${f.autor?' · por '+esc(f.autor):''}</p>
    <button class="btn alt" type="button" data-ho="${esc(f.ids.join(','))}" data-v="${f.oculta?'0':'1'}">${f.oculta?'Mostrar':'Ocultar'}</button><button class="btn alt" type="button" data-dg="${esc(f.ids.join(','))}">Apagar</button></figure>`).join('')||'<p class="priv">Nenhuma foto de convidado ainda.</p>'}</div></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;msgAlb='';msgCarta='';view();});
  $('#as').onchange=e=>{selSlug=e.target.value;msgAlb='';viewAlbum();};
  $('#af').onchange=e=>{ const fs=[...e.target.files]; if(fs.length) adicionarArquivos(fs); };
  document.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.fm; abrirFila=abrirFila===i?-1:i; viewAlbum(); });
  document.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>{ const [i,s]=b.dataset.fx.split(':'); fila[+i].slugs.delete(s); viewAlbum(); });
  document.querySelectorAll('[data-fc]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.fc; fila[i].slugs=new Set(fila[0].slugs); viewAlbum(); });
  document.querySelectorAll('[data-fr]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.fr; URL.revokeObjectURL(fila[i].url); fila.splice(i,1); abrirFila=-1; viewAlbum(); });
  document.querySelectorAll('[data-fs]').forEach(b=>b.onclick=()=>{ const [i,s]=b.dataset.fs.split(':'); const it=fila[+i]; it.slugs.has(s)?it.slugs.delete(s):it.slugs.add(s); const y=scrollY; viewAlbum(); scrollTo(0,y); });
  document.querySelectorAll('.fq').forEach(q=>q.oninput=()=>{ fila[+q.dataset.fi].busca=q.value; const p=q.selectionStart; viewAlbum(); const n=document.querySelector('.fq'); if(n){ n.focus(); n.setSelectionRange(p,p); } });
  if($('#apub')) $('#apub').onclick=()=>{ $('#apub').disabled=true; $('#apub').textContent='Publicando…'; publicarFila(); };
  document.querySelectorAll('[data-df]').forEach(b=>b.onclick=()=>{ if(b.dataset.sure) apagarFoto(b.dataset.df); else { b.dataset.sure='1'; b.textContent='Confirmar: apagar'; } });
  document.querySelectorAll('[data-ho]').forEach(b=>b.onclick=async()=>{ for(const id of b.dataset.ho.split(',')) await ocultarFoto(id,b.dataset.v==='1'); });
  document.querySelectorAll('[data-dg]').forEach(b=>b.onclick=async()=>{ if(!b.dataset.sure){ b.dataset.sure='1'; b.textContent='Confirmar: apagar'; return; } for(const id of b.dataset.dg.split(',')) await apagarFoto(id); });
}
function viewQr(){
  const base=location.origin+location.pathname.replace(/admin\/?$/,'')+F.ano+'/';
  const link=s=>`${base}enviar-foto/${s?'?c='+s:''}`;
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>QR da festa</h1></header>
  <div class="wrap">${abas()}
  <section class="card sum"><p class="priv">Quem escanear abre a página para enviar fotos da festa. A foto entra no álbum de cada criança marcada, na hora. Imprima o QR geral para cartazes e o QR de cada criança para o ingresso ou o convite.</p>
    <div class="qrg"><figure class="qrc"><img src="../${F.ano}/qr/geral.svg" alt="QR geral"><figcaption><b>QR geral (cartaz)</b><br><span class="priv">${esc(link(''))}</span><br><a href="../${F.ano}/qr/geral.svg" download="qr-geral.svg">Baixar</a></figcaption></figure></div>
    <div class="row" style="justify-content:flex-start"><button class="btn alt" type="button" id="qimp">Imprimir esta página</button></div></section>
  <h3 style="margin:18px 0 8px">QR de cada criança</h3>
  <div class="qrg">${K.map(c=>`<figure class="qrc"><img src="../${F.ano}/qr/${esc(c.slug)}.svg" alt="QR de ${esc(c.nome)}" loading="lazy"><figcaption><b>${esc(c.nome)}</b><br><a href="../${F.ano}/qr/${esc(c.slug)}.svg" download="qr-${esc(c.slug)}.svg">Baixar</a></figcaption></figure>`).join('')}</div></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;view();});
  $('#qimp').onclick=()=>window.print();
}
async function salvarCarta(slug,texto){
  try{ const r = texto.trim()
    ? await fetch(`${SB.url}/rest/v1/cartas_professora?on_conflict=ano,crianca_slug`,{method:'POST',headers:H({'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'}),body:JSON.stringify({ano:F.ano,crianca_slug:slug,texto:texto.trim(),atualizado_em:new Date().toISOString()})})
    : await fetch(`${SB.url}/rest/v1/cartas_professora?ano=eq.${F.ano}&crianca_slug=eq.${encodeURIComponent(slug)}`,{method:'DELETE',headers:H()});
    if(!r.ok) return false; if(texto.trim()) cartasDb[slug]=texto.trim(); else delete cartasDb[slug]; return true; }catch(e){ return false; }
}
function viewCartas(){
  const slug=slugSel(), n=K.filter(c=>cartasDb[c.slug]).length;
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Palavras da professora</h1></header>
  <div class="wrap">${abas()}
  ${SB?'':'<p class="card demo">Modo demonstração: as cartas só funcionam com o banco de dados ligado.</p>'}
  <section class="card sum"><div class="big"><b>${n}</b> de ${K.length} cartas escritas</div>
    <p class="priv">A carta aparece na página da criança, na seção "Palavras da professora", depois da virada do site.</p>
    <label for="cs" style="display:block;margin-top:12px;font-weight:800">Criança</label><select id="cs">${K.map(c=>`<option value="${esc(c.slug)}" ${c.slug===slug?'selected':''}>${cartasDb[c.slug]?'✓ ':''}${esc(c.nome)}</option>`).join('')}</select>
    <label for="ct" style="display:block;margin-top:12px;font-weight:800">Carta</label>
    <textarea id="ct" rows="9" maxlength="4000" ${SB?'':'disabled'}>${esc(cartasDb[slug]||'')}</textarea>
    <div class="row" style="justify-content:flex-start;margin-top:10px"><button class="btn" id="cb" type="button" ${SB?'':'disabled'}>Salvar carta</button></div>
    <p class="okmsg" id="cm" role="status">${esc(msgCarta)}</p></section></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;msgAlb='';msgCarta='';view();});
  $('#cs').onchange=e=>{selSlug=e.target.value;msgCarta='';viewCartas();};
  $('#cb').onclick=async()=>{ const ok=await salvarCarta(slug,$('#ct').value); msgCarta=ok?'Carta salva!':'Não consegui salvar. Entre novamente e tente de novo.'; viewCartas(); };
}
const padraoVirada=()=>{ const x=new Date(F.data); x.setDate(x.getDate()+1); x.setHours(0,0,0,0); return x; };
const paraInput=dt=>{ const p=n=>String(n).padStart(2,'0'); return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}`; };
const fmtLongo=dt=>dt.toLocaleString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
async function salvarVirada(valor){
  const tk=ss.get('abc-admin-token'); if(!tk||!SB) return false;
  try{
    const r = valor
      ? await fetch(`${SB.url}/rest/v1/configuracao_site?on_conflict=ano`,{method:'POST',headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({ano:F.ano,virada:valor,atualizado_em:new Date().toISOString()})})
      : await fetch(`${SB.url}/rest/v1/configuracao_site?ano=eq.${F.ano}`,{method:'DELETE',headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}});
    return r.ok;
  }catch(e){ return false; }
}
function viewVirada(){
  const atual=virada?new Date(virada):padraoVirada(), custom=!!virada, passou=new Date()>=atual;
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Virada do site</h1></header>
  <div class="wrap">${abas()}
  ${SB?'':'<p class="card demo">Modo demonstração: a virada só pode ser definida com o banco de dados ligado.</p>'}
  <section class="card sum"><p class="priv">Até o dia e a hora escolhidos, o link de cada criança mostra o <b>convite</b>. Depois, ele vira sozinho o <b>site das recordações</b> (álbum, cartas e mensagens).</p>
    <div class="big" style="margin-top:12px"><span>${passou?'O site já virou em':'O site vira em'}</span><br><b style="font-size:1.35rem">${esc(fmtLongo(atual))}</b></div>
    <p class="priv">${custom?'Data definida por você.':'Data padrão: meia-noite do dia seguinte à festa.'}</p>
    <label for="vd" style="display:block;margin-top:14px;font-weight:800">Novo dia e hora</label>
    <input id="vd" type="datetime-local" value="${paraInput(atual)}" style="max-width:280px">
    <div class="row" style="justify-content:flex-start;margin-top:12px"><button class="btn" id="vs" type="button" ${SB?'':'disabled'}>Salvar</button><button class="btn alt" id="vp" type="button" ${SB&&custom?'':'disabled'}>Voltar ao padrão</button></div>
    <p class="okmsg" id="vm" role="status">${esc(msgVirada)}</p></section></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;msgVirada='';view();});
  $('#vs').onclick=async()=>{ const v=$('#vd').value; if(!v){ $('#vm').textContent='Escolha o dia e a hora.'; return; } const iso=new Date(v).toISOString(); const ok=await salvarVirada(iso); if(ok){ virada=iso; msgVirada='Salvo! As páginas das crianças já passam a usar esse horário.'; } else msgVirada='Não consegui salvar. Entre novamente e tente de novo.'; viewVirada(); };
  $('#vp').onclick=async()=>{ const ok=await salvarVirada(null); if(ok){ virada=null; msgVirada='Voltou ao padrão (dia seguinte à festa, meia-noite).'; } else msgVirada='Não consegui voltar ao padrão.'; viewVirada(); };
}
function viewMsgs(){
  const pend=msgs.filter(m=>m.status==='revisao'), rec=msgs.filter(m=>m.status==='recusada'), ap=msgs.filter(m=>m.status==='publicada');
  const item=m=>`<li class="msgitem"><div class="msgtop"><b>${esc(nomeDe(m.crianca_slug))}</b> <span class="pill ${m.aprovada?'ok':''}">${m.status==='publicada'?'Publicada':'Oculta'}</span> <span class="priv">${fmt(m.criado_em)}</span></div>
    <p class="msgtxt"><b>${esc(m.nome)}:</b> ${esc(m.texto)}</p>${m.motivo&&m.status!=='publicada'?`<p class="priv">Motivo: ${esc(m.motivo)}</p>`:''}
    <div class="row" style="justify-content:flex-start">${m.aprovada?`<button class="btn alt" type="button" data-oc="${esc(m.id)}">Ocultar</button>`:`<button class="btn" type="button" data-ap="${esc(m.id)}">Aprovar</button>`}<button class="btn alt" type="button" data-del="${esc(m.id)}">Apagar</button></div></li>`;
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Mensagens ${F.ano}</h1></header>
  <div class="wrap">${abas()}
  ${SB?'':'<p class="card demo">Modo demonstração: as mensagens só existem com o banco de dados ligado.</p>'}
  <section class="card sum"><div class="big"><b>${ap.length}</b> publicadas <span>(${pend.length+rec.length} ocultas)</span></div>
    <p class="priv">As mensagens aparecem na página da criança assim que são enviadas. Aqui você pode ocultar ou apagar qualquer uma.</p></section>
  <ul class="alist">${msgs.length?[...ap,...pend,...rec].map(item).join(''):'<li class="priv" style="padding:14px">Nenhuma mensagem ainda.</li>'}</ul></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;view();});
  document.querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>acaoMsg(b.dataset.ap,'PATCH',{aprovada:true,status:'publicada'}));
  document.querySelectorAll('[data-oc]').forEach(b=>b.onclick=()=>acaoMsg(b.dataset.oc,'PATCH',{aprovada:false,status:'revisao'}));
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ if(b.dataset.sure){ acaoMsg(b.dataset.del,'DELETE'); } else { b.dataset.sure='1'; b.textContent='Confirmar: apagar'; } });
}
function porCrianca(){ // última resposta de cada criança + contagem
  const m={}; rows.slice().sort((a,b)=>new Date(a.criado_em)-new Date(b.criado_em)).forEach(r=>{ const x=m[r.crianca_slug]||{n:0}; m[r.crianca_slug]={...r,n:x.n+1}; });
  return m;
}
function login(){
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Entrar</h1></header>
  <div class="wrap"><form class="card fstep" id="lf"><label for="em">E-mail</label><input id="em" type="email" autocomplete="username" required>
  <label for="pw">Senha</label><input id="pw" type="password" autocomplete="current-password" required>
  <p class="err" role="alert">${esc(erro)}</p><div class="row"><button class="btn" type="submit">Entrar</button></div></form></div>`;
  $('#lf').onsubmit=async e=>{ e.preventDefault(); erro='';
    try{ const r=await fetch(SB.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:SB.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email:$('#em').value.trim(),password:$('#pw').value})});
      const j=await r.json(); if(!r.ok||!j.access_token) throw 0; ss.set('abc-admin-token',j.access_token); init();
    }catch(x){ erro='E-mail ou senha incorretos.'; login(); } };
}
function csv(){
  const m=porCrianca(); const cols=STEPS.flatMap(s=>s.campos).filter(c=>c.id!=='respondente');
  const q=v=>'"'+String(v??'').replace(/"/g,'""').replace(/\r?\n/g,' ')+'"';
  const head=['Criança (nome no site)','Situação','Data','Respondente',...cols.map(c=>c.q)];
  const lines=[head.map(q).join(';')].concat(K.map(c=>{ const r=m[c.slug]; return [c.nome,r?'Respondido':'Pendente',r?fmt(r.criado_em):'',r?r.respondente:'',...cols.map(k=>r?(r.respostas||{})[k.id]:'')].map(q).join(';'); }));
  const blob=new Blob(['﻿'+lines.join('\n')],{type:'text/csv;charset=utf-8'}); const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=`respostas-${F.ano}.csv`; a.click();
}
async function copiar(txt,btn){ const old=btn.textContent; try{ await navigator.clipboard.writeText(txt); btn.textContent='Copiado!'; }catch(e){ btn.textContent='Selecione e copie abaixo'; $('#copia').hidden=false; $('#copia').value=txt; $('#copia').select(); } setTimeout(()=>btn.textContent=old,2000); }
function view(){
  if(aba==='mensagens') return viewMsgs();
  if(aba==='virada') return viewVirada();
  if(aba==='album') return viewAlbum();
  if(aba==='qr') return viewQr();
  if(aba==='cartas'&&papel!=='fotos') return viewCartas();
  const m=porCrianca(); const ok=K.filter(c=>m[c.slug]).length; const pct=Math.round(ok/K.length*100);
  const pend=K.filter(c=>!m[c.slug]);
  const lista=K.filter(c=>(filtro==='todos'||(filtro==='ok'?m[c.slug]:!m[c.slug]))&&(!busca||norm(c.nome).includes(norm(busca))));
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Passaportes ${F.ano}</h1></header>
  <div class="wrap">${abas()}
  ${SB?'':'<p class="card demo">Modo demonstração: mostra só as respostas dadas neste aparelho. Ligue o banco de dados para ver as de todos os pais.</p>'}
  <section class="card sum"><div class="big"><b>${ok}</b> de ${K.length} responderam <span>(${pct}%)</span></div>
    <div class="bar" role="progressbar" aria-valuenow="${ok}" aria-valuemin="0" aria-valuemax="${K.length}"><i style="width:${pct}%"></i></div>
    <div class="row" style="justify-content:flex-start"><button class="btn alt" id="bcop" type="button" ${pend.length?'':'disabled'}>Copiar quem falta (${pend.length})</button><button class="btn alt" id="bcsv" type="button">Exportar planilha</button>${SB?'<button class="btn alt" id="bsair" type="button">Sair</button>':''}</div>
    <textarea id="copia" rows="4" hidden readonly></textarea></section>
  <div class="filt" role="group" aria-label="Filtro">${[['todos','Todos'],['ok','Responderam'],['falta','Faltam']].map(([k,l])=>`<button type="button" data-f="${k}" class="${filtro===k?'on':''}">${l}</button>`).join('')}</div>
  <label class="sr" for="bq">Buscar criança</label><input id="bq" type="search" placeholder="Buscar criança" value="${esc(busca)}">
  <ul class="alist">${lista.map(c=>{ const r=m[c.slug]; return `<li><details><summary><span class="em">${c.emoji}</span><span class="nm">${esc(c.nome)}</span>
    ${r?`<span class="pill ok">Respondido · ${fmt(r.criado_em)}</span>`:'<span class="pill">Pendente</span>'}</summary>
    ${r?`<div class="ans"><p class="priv">Respondido por <b>${esc(r.respondente||'—')}</b>${r.n>1?` · ${r.n} envios (mostrando o mais recente)`:''}</p>
      ${STEPS.flatMap(s=>s.campos).filter(k=>k.id!=='respondente'&&(r.respostas||{})[k.id]).map(k=>`<h4>${esc(k.q)}</h4><p>${esc(r.respostas[k.id])}</p>`).join('')||'<p class="priv">Sem respostas escritas.</p>'}</div>`:'<div class="ans"><p class="priv">Ainda não respondeu.</p></div>'}
    </details></li>`; }).join('')||'<li class="priv" style="padding:14px">Nenhuma criança encontrada.</li>'}</ul></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;view();});
  $('#bcsv').onclick=csv; $('#bcop').onclick=e=>copiar('Faltam responder o questionário:\n'+pend.map(c=>'• '+c.nome).join('\n'),e.target);
  if($('#bsair')) $('#bsair').onclick=()=>{ss.del('abc-admin-token');init();};
  document.querySelectorAll('.filt[aria-label="Filtro"] button').forEach(b=>b.onclick=()=>{filtro=b.dataset.f;view();});
  const bq=$('#bq'); bq.oninput=()=>{busca=bq.value;const p=bq.selectionStart;view();const n=$('#bq');n.focus();n.setSelectionRange(p,p);};
}

// Nomes completos vêm do banco (não ficam no código público). Sem banco ou se falhar, usa o nome curto.
async function carregarNomes(){
  if(!SB) return;
  try{
    const ac=new AbortController(); const t=setTimeout(()=>ac.abort(),5000);
    const r=await fetch(`${SB.url}/rest/v1/criancas_lista?select=slug,nome_completo&ano=eq.${F.ano}`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+SB.anonKey},signal:ac.signal});
    clearTimeout(t); if(!r.ok) return;
    const m={}; (await r.json()).forEach(x=>m[x.slug]=x.nome_completo);
    K.forEach(c=>{ if(m[c.slug]) c.nome=m[c.slug]; });
  }catch(e){}
}
async function init(){ const ok=await carregar(); if(ok) await carregarNomes(); ok?view():login(); }
init();
})();
