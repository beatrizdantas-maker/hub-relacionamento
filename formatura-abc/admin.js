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
  try{ const f=await fetch(`${SB.url}/rest/v1/letras_musica?select=crianca_slug,nome,professora,titulo,estilo,letra,editado,atualizado_em&ano=eq.${F.ano}&order=nome.asc`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); letrasDb=f.ok?await f.json():[]; }catch(e){ letrasDb=[]; }
  try{ const f=await fetch(`${SB.url}/rest/v1/prof_links?select=token,professora&ano=eq.${F.ano}`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); linksDb=f.ok?await f.json():[]; }catch(e){ linksDb=[]; }
  try{ const m=await fetch(`${SB.url}/rest/v1/mensagens_crianca?select=id,crianca_slug,nome,texto,aprovada,status,motivo,criado_em&ano=eq.${F.ano}&order=criado_em.desc`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); msgs=m.ok?await m.json():[]; }catch(e){ msgs=[]; }
  return true;
}
async function acaoMsg(id,metodo,corpo){
  const tk=ss.get('abc-admin-token'); if(!tk||!SB) return;
  try{ await fetch(`${SB.url}/rest/v1/mensagens_crianca?id=eq.${encodeURIComponent(id)}`,{method:metodo,headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk,'Content-Type':'application/json',Prefer:'return=minimal'},body:corpo?JSON.stringify(corpo):undefined}); }catch(e){}
  await carregar(); view();
}
const nomeDe = slug => (K.find(c=>c.slug===slug)||{}).nome || slug;
const abas = () => { const todas=[['respostas','Respostas dos pais'],['mensagens','Mensagens'+(msgs.length?` (${msgs.length})`:'')],['album','Álbum'],['qr','QR da festa'],['plaq','Impressões'],['cartas','Palavras da professora'],['letras','Letras das músicas'],['virada','Virada do site']];
  const lista = papel==='fotos' ? todas.filter(([k])=>k==='album'||k==='qr') : todas;
  const sel = ANOS.length>1 ? `<div class="filt" style="align-items:center"><label for="selAno" class="priv" style="margin:0 8px 0 0">Edição:</label><select id="selAno">${ANOS.map(y=>`<option value="${y}"${y===anoSel?' selected':''}>${y} · ${esc(EDS[y].festa.tema||EDS[y].festa.titulo||'')}</option>`).join('')}</select></div>` : '';
  return sel+`<div class="filt" role="tablist" aria-label="Seção">${lista.map(([k,l])=>`<button type="button" role="tab" data-aba="${k}" class="${aba===k?'on':''}">${l}</button>`).join('')}</div>`; };
document.addEventListener('change',e=>{ if(e.target&&e.target.id==='selAno'){ try{localStorage.setItem('abc-ano',e.target.value)}catch(x){} location.href=location.pathname+'?ano='+e.target.value; } });
let papel='admin', virada=null, msgVirada='', fila=[], abrirFila=-1, qrMsg='', fotosDb=[], cartasDb={}, letrasDb=[], linksDb=[], msgLetras='', letrasAuto=false, selSlug='', msgAlb='', msgCarta='';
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
    <p class="priv" style="margin-top:14px"><b>Fotos ao vivo (convidados):</b> <a href="${base}fotos-ao-vivo/" target="_blank">${esc(base)}fotos-ao-vivo/</a><br><b>Telão da festa (tela cheia):</b> <a href="${base}fotos-ao-vivo/?telao=1" target="_blank">${esc(base)}fotos-ao-vivo/?telao=1</a></p>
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
const PROFS=['nilsiene','silvana','jailsa'];
async function sbAdmin(path,opt){ const tk=ss.get('abc-admin-token'); return fetch(`${SB.url}/rest/v1/${path}`,Object.assign({},opt,{headers:Object.assign({apikey:SB.anonKey,Authorization:'Bearer '+tk,'Content-Type':'application/json'},(opt||{}).headers)})); }
async function importarLetras(){
  const [seed,mp,lista]=await Promise.all(['letras-seed.json','impressoes/certificado/professoras.json','nomes-manuscritos/lista.json'].map(f=>fetch(`../${F.ano}/${f}`).then(r=>r.ok?r.json():(f==='letras-seed.json'?[]:{}))));
  const sd={}; seed.forEach(x=>sd[x.slug]=x);
  const linhas=K.filter(c=>mp[c.slug]).map(c=>{ const x=sd[c.slug]; return {ano:F.ano,crianca_slug:c.slug,nome:(x&&x.nome)||(lista[c.slug]||{}).completo||c.nome,professora:mp[c.slug],titulo:x?x.titulo:'',estilo:x?x.estilo:'',letra:x?x.letra:'',letra_original:x?x.letra:'',prompt_suno:x?x.prompt:''}; });
  // só cria o que não existe; letras já importadas (e editadas pelas professoras) nunca são sobrescritas. Se uma criança já existe sem letra e agora há letra no arquivo, preenche.
  const r=await sbAdmin('letras_musica?on_conflict=ano,crianca_slug',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(linhas)}); if(!r.ok) return false;
  for(const x of seed){ const ex=letrasDb.find(l=>l.crianca_slug===x.slug); if(ex&&!ex.letra.trim()) await sbAdmin(`letras_musica?ano=eq.${F.ano}&crianca_slug=eq.${x.slug}&letra=eq.`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({titulo:x.titulo,estilo:x.estilo,letra:x.letra,letra_original:x.letra,prompt_suno:x.prompt})}); }
  return true;
}
async function gerarLink(p){ await sbAdmin(`prof_links?ano=eq.${F.ano}&professora=eq.${p}`,{method:'DELETE'}); const r=await sbAdmin('prof_links',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({ano:F.ano,professora:p})}); return r.ok; }
function viewLetras(){
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1), url=p=>{ const l=linksDb.find(x=>x.professora===p); return l?`${location.origin}/${F.ano}/letras/?t=${l.token}`:''; };
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Letras das músicas</h1></header>
  <div class="wrap">${abas()}
  ${SB?'':'<p class="card demo">Modo demonstração: precisa do banco de dados ligado.</p>'}
  <section class="card sum"><p class="priv">Cada professora recebe um link só dela, onde lê (e pode editar) as letras das crianças da turma dela. O link não pede senha: só envie para a própria professora. Se o link vazar, toque em "Gerar novo link" e o antigo para de funcionar.</p>
  <div class="row" style="justify-content:flex-start;margin:10px 0"><button class="btn alt" id="lim" type="button" ${SB?'':'disabled'}>Carregar letras novas</button><span class="okmsg" id="lm" role="status">${esc(msgLetras)}</span></div>
  ${PROFS.map(p=>{ const L=letrasDb.filter(l=>l.professora===p), pr=L.filter(l=>l.letra.trim()).length, ed=L.filter(l=>l.editado).length, u=url(p);
    return `<div class="card" style="margin:12px 0"><b style="font-size:1.1rem">Professora ${cap(p)}</b><p class="priv" style="margin:4px 0">${L.length} crianças · ${pr} letra${pr===1?'':'s'} pronta${pr===1?'':'s'} · ${ed} editada${ed===1?'':'s'} por ela</p>
    ${u?`<input type="text" readonly value="${esc(u)}" style="width:100%" onclick="this.select()"><div class="row" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-cp="${p}" type="button">Copiar link</button><a class="btn alt" href="${esc(u)}" target="_blank" rel="noopener">Abrir</a><button class="btn alt" data-tx="${p}" type="button">Baixar letras (.txt)</button><button class="btn alt" data-nv="${p}" type="button">Gerar novo link</button></div>`
      :`<div class="row" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-nv="${p}" type="button" ${SB?'':'disabled'}>Gerar link</button></div>`}</div>`; }).join('')}
  </section></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;msgAlb='';msgCarta='';msgLetras='';view();});
  $('#lim').onclick=async()=>{ msgLetras='Carregando…'; viewLetras(); const ok=await importarLetras(); await carregar(); msgLetras=ok?'Letras carregadas. Nada que as professoras já editaram foi apagado.':'Não consegui carregar. Entre novamente e tente de novo.'; viewLetras(); };
  document.querySelectorAll('[data-nv]').forEach(b=>b.onclick=async()=>{ if(linksDb.some(x=>x.professora===b.dataset.nv)&&!confirm('Gerar um novo link? O link antigo deixa de funcionar.')) return; const ok=await gerarLink(b.dataset.nv); await carregar(); msgLetras=ok?'Link gerado.':'Não consegui gerar o link.'; viewLetras(); });
  document.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{ try{ await navigator.clipboard.writeText(url(b.dataset.cp)); b.textContent='Copiado!'; }catch(e){ b.textContent='Selecione e copie'; } });
  document.querySelectorAll('[data-tx]').forEach(b=>b.onclick=()=>{ const t=letrasDb.filter(l=>l.professora===b.dataset.tx&&l.letra.trim()).map(l=>`=== ${l.nome} · ${l.titulo||''} ===\nEstilo: ${l.estilo||''}\n\n${l.letra}\n`).join('\n\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'})); a.download=`letras-${b.dataset.tx}.txt`; a.click(); });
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
// ---------- Impressoes por tamanho (cada formato: <ano>/impressoes/<formato>/ com moldura.webp + config.json) ----------
const FORMATOS=[
  {id:'18x18',titulo:'18 × 18 cm · Plaquinha do formando',desc:'Foto, QR Code do vídeo da criança e nome, sobre a moldura fixa. O QR leva para a página da criança, na seção Cinema do parque.'},
  {id:'18x26',titulo:'18 × 26 cm · Moldura vertical',desc:'Foto da criança no círculo e o nome na faixa azul, sobre a moldura fixa.'},
  {id:'53x65',titulo:'53 × 65 cm · Arte grande do parque',desc:'Criança de farda (fundo removido) à frente do parque e atrás da plaquinha dourada, com o nome em Fredoka Bold. Arte-mãe fixa em 4 camadas; 6260 × 7677 px, 300 dpi. Gere no computador (arquivo grande).',comp:true},
  {id:'medalha',titulo:'Medalha · Doutores do ABC 2026',desc:'Criança de beca (fundo removido) na janela do parque, com o logo da escola e o nome na plaquinha. PNG com fundo transparente no contorno da medalha, 300 dpi.',comp:true},
  {id:'mesa15',titulo:'Mesa 15 cm · Peça 1 · Foto de beca',semNome:true,desc:'Círculo de mesa só com a foto: criança de beca (fundo removido) sobre o parque desfocado, com aro dourado. Fundo externo transparente; PNG de 15 cm de diâmetro (1772 × 1772 px), 300 dpi.',comp:true},
  {id:'mesa15-nome',titulo:'Mesa 15 cm · Peça 2 · Nome',desc:'Círculo de mesa com o logo UNICA Master, Doutores do ABC 2026 e o nome da criança na placa. Fundo externo transparente; PNG de 15 cm de diâmetro (1772 × 1772 px), 300 dpi.',comp:true},
  {id:'aula-saudade',titulo:'A4 · Aula da Saudade',desc:'Criança de farda (fundo removido) sobre a arte-mãe, sem o emblema, com o nome na faixa azul. A4 (21 × 29,7 cm), 2480 × 3508 px, 300 dpi.',comp:true},
  {id:'sousplat',titulo:'Sousplat redondo · Desenho da criança',semNome:true,desc:'O desenho e o nome escritos pela própria criança (extraídos da folha fotografada) dentro da arte Dreams Park. Formato circular, fundo externo transparente e fundo interno branco; PNG de 35 cm de diâmetro (4134 × 4134 px), 300 dpi.',comp:true},
  {id:'certificado',titulo:'A5 · Certificado Doutor do ABC',desc:'Certificado A5 (14,8 × 21 cm, 1748 × 2480 px, 300 dpi): foto de beca da criança acima da fita, nome completo em letra cursiva, assinatura da criança (da lista de nomes manuscritos) em Aluno e assinatura da professora da turma em Professora.',comp:true},
  {id:'beca-inteira',titulo:'Banner · Doutores do ABC (criança de beca inteira)',desc:'Banner vertical 1:3 (60 × 180 cm, 2001 × 6000 px): a criança de beca inteira (fundo removido) em pé, centralizada, sobre a arte "Doutores do ABC UNICA Master 2026". Sem nome na arte. Ajuste horizontal, vertical e tamanho por criança.',comp:true},
  {id:'menu',titulo:'A4 · Menu Portal das Memórias',desc:'Folheto/cardápio A4 paisagem (29,7 × 21 cm, 3508 × 2480 px, 300 dpi): foto da criança de farda na nuvem, site da criança na barra e QR para os convidados enviarem fotos no quadrado.',comp:true},
  {id:'telao',titulo:'Telão · 1920 × 1080 (16:9)',nomeCompleto:true,desc:'Arte-mãe do telão ("Minha História no Dreams Park"): criança de farda (fundo removido) dentro da janela dourada, com o NOME COMPLETO na placa creme. 1920 × 1080 px.',comp:true},
  {id:'placa-turmas',unico:true,titulo:'Placa · Assinaturas por turma (Turma A, B e C)',desc:'Arte-mãe da placa com as assinaturas manuscritas das crianças, em ordem alfabética, dentro do quadro de cada turma. Uma peça só, 2896 × 2172 px.'},
  {id:'capa-livro',titulo:'A4 · Capa de livro',nomeCompleto:true,desc:'Criança em busto sobre a janela dourada, com o NOME COMPLETO na placa creme. A4 (21 × 29,7 cm), 2480 × 3508 px, 300 dpi.',comp:true}
];
const loadImg=src=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error('imagem '+src)); i.src=src; });
const crcT=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
const crc32=(u8,c=0xFFFFFFFF)=>{ for(let i=0;i<u8.length;i++) c=crcT[(c^u8[i])&255]^(c>>>8); return c; };
const u32=n=>new Uint8Array([n>>>24&255,n>>>16&255,n>>>8&255,n&255]);
const le32=n=>new Uint8Array([n&255,n>>>8&255,n>>>16&255,n>>>24&255]);
const le16=n=>new Uint8Array([n&255,n>>>8&255]);
const cat=parts=>{ let n=0; parts.forEach(p=>n+=p.length); const o=new Uint8Array(n); let k=0; parts.forEach(p=>{o.set(p,k);k+=p.length;}); return o; };
let PQ={}, pqBusy=false, PQCERT=null;
const pqDir=f=>`../${F.ano}/impressoes/${f}/`;
async function pqLoad(f){
  if(PQ[f]&&PQ[f].ano===F.ano) return PQ[f];
  const base=pqDir(f), cfg=await (await fetch(base+'config.json',{cache:'no-store'})).json();
  let ros={}; try{ ros=await (await fetch(`../${F.ano}/impressoes/rosto.json`)).json(); }catch(e){}
  if(cfg.composicao){ // arte grande em camadas: fundo, recorte da crianca, primeiro plano, nome
    try{ await document.fonts.load('700 100px Fredoka','ÁÃÂÉÊÍÓÔÕÚÇabc'); }catch(e){}
    const vq='?v='+(cfg.versao||1), [fundo,pp,jan,logo,meta]=await Promise.all([loadImg(base+cfg.fundo+vq),cfg.primeiroPlano?loadImg(base+cfg.primeiroPlano+vq):null,cfg.janela?loadImg(base+cfg.janela+vq):null,cfg.logo?loadImg(base+cfg.logo.arquivo+vq):null,fetch(base+'criancas.json',{cache:'no-store'}).then(r=>r.json())]);
    let cert=null;
    if(cfg.certificado||cfg.nomesLista){ // certificado: fonte cursiva, lista de nomes completos, assinaturas das professoras
      try{ if(!document.getElementById('pqfont2')){ const l=document.createElement('link'); l.id='pqfont2'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Lobster+Two:ital,wght@1,700&display=swap'; document.head.appendChild(l); } await document.fonts.load('italic 700 100px "Lobster Two"','Ááãç'); }catch(e){}
      const lista=await fetch(`../${F.ano}/nomes-manuscritos/lista.json`).then(r=>r.json()).catch(()=>({})), profs=cfg.certificado?await fetch(base+cfg.certificado.profs).then(r=>r.json()).catch(()=>({})):{};
      cert={lista,profs,sig:{},ass:{}}; PQCERT=cert;
    }
    return PQ[f]={ano:F.ano,id:f,cfg,fundo,pp,jan,logo,meta,cert,fotos:{},nomes:{},W:cfg.tamanhoPx[0],H:cfg.tamanhoPx[1],cm:cfg.tamanhoCm};
  }
  const frame=await loadImg(base+'moldura.webp');
  try{ if(!document.getElementById('pqfont')){ const l=document.createElement('link'); l.id='pqfont'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Playfair+Display:wght@800;900&display=swap'; document.head.appendChild(l); } await document.fonts.load('900 100px "Playfair Display"'); }catch(e){}
  const tp=cfg.tamanhoPx, dim=Array.isArray(tp)?tp:[tp,tp];
  return PQ[f]={ano:F.ano,id:f,cfg,ros,frame,fotos:PQ.__fotos||(PQ.__fotos={}),qrs:{},W:dim[0],H:dim[1],cm:cfg.tamanhoCm||[18,18]};
}
const pqUrl=(P,c)=>`${P.cfg.urlBase}/${F.ano}/${c.slug}/${P.cfg.sufixoVideo||''}`;
const lsGet=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k))||d; }catch(e){ return d; } };
const lsSet=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
const pqLogoAj=f=>Object.assign({dx:0,dy:0,esc:1},(lsGet('abc-pq-logo',{}))[f]||{});
const pqAj=slug=>Object.assign({dx:0,dy:0,esc:1,ne:1,ndx:0,ndy:0,cs:1,cx:0,cy:0},(lsGet('abc-pq-aj',{}))[slug]||{});
const pqNK=full=>pqFmt==='certificado'?'abc-pq-nomes-cert':pqFmt==='telao'?'abc-pq-nomes-telao':full?'abc-pq-nomes-livro':'abc-pq-nomes';
const pqTitulo=t=>String(t).trim().toLocaleLowerCase('pt-BR').split(/\s+/).map((w,i)=>i>0&&/^(d[aeo]s?|e)$/.test(w)?w:w.charAt(0).toLocaleUpperCase('pt-BR')+w.slice(1)).join(' '); // só a 1ª letra de cada nome em maiúscula
const fmNC=()=>!!(FORMATOS.find(f=>f.id===pqFmt)||{}).nomeCompleto;
const pqNomeComp=(c,full)=>{ if(pqFmt==='telao'){ const o=(lsGet(pqNK(true),{}))[c.slug]; return String(o||((PQCERT&&PQCERT.lista[c.slug]||{}).completo)||c.nome).trim().toLocaleUpperCase('pt-BR'); } if(pqFmt==='certificado'){ const o=(lsGet(pqNK(true),{}))[c.slug]; return pqTitulo(o||((PQCERT&&PQCERT.lista[c.slug]||{}).completo)||c.nome); } return ((lsGet(pqNK(full),{}))[c.slug]??(full?String(c.nome).trim():nomeImp(c.nome))).toLocaleUpperCase('pt-BR'); }; // padrão: primeiro nome (+ segundo); formatos com nomeCompleto (capa de livro) usam o nome completo
// Arte grande: CAMADA 1 fundo fixo · 2 recorte da crianca · 3 primeiro plano fixo (plaquinha, estrela, fitas, base) · 4 nome
async function pqComp(P,c,canvas,escala){
  if(P.cfg.sousplat) return pqSous(P,c,canvas,escala);
  const cfg=P.cfg, e=escala||1, W=Math.round(P.W*e), H=Math.round(P.H*e); canvas.width=W; canvas.height=H;
  const x=canvas.getContext('2d'); x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high';
  x.drawImage(P.fundo,0,0,W,H);
  const m=P.meta[c.slug];
  if(m&&!cfg.semFoto){
    const img=P.fotos[c.slug]||(P.fotos[c.slug]=await loadImg(`${pqDir(P.id)}${cfg.recortes||'recortes/'}${c.slug}.webp?v=${cfg.versao||1}`)), aj=pqAj(c.slug), ax=cfg.ancora[0], ay=cfg.ancora[1];
    const nx=ax+(m.x-ax)*aj.esc+aj.dx, ny=ay+(m.y-ay)*aj.esc+aj.dy, nw=m.w*aj.esc, nh=m.h*aj.esc;
    if(P.jan){ const t=document.createElement('canvas'); t.width=W; t.height=H; const q=t.getContext('2d'); q.imageSmoothingQuality='high'; q.drawImage(img,nx*W,ny*H,nw*W,nh*H); q.globalCompositeOperation='destination-in'; q.drawImage(P.jan,0,0,W,H); x.drawImage(t,0,0); } // medalha: crianca so aparece dentro da janela
    else x.drawImage(img,nx*W,ny*H,nw*W,nh*H);
  }
  if(P.pp) x.drawImage(P.pp,0,Math.round(cfg.primeiroPlanoY*H),W,H-Math.round(cfg.primeiroPlanoY*H));
  if(P.logo){ const L=cfg.logo, la=pqLogoAj(P.id), lw=L.w*la.esc*W, lh=lw*P.logo.naturalHeight/P.logo.naturalWidth; x.drawImage(P.logo,(L.cx+la.dx)*W-lw/2,(L.cy+la.dy)*H-lh/2,lw,lh); }
  if(cfg.certificado) return pqCert(P,c,x,W,H);
  if(cfg.menu) return pqMenu(P,c,x,W,H);
  if(cfg.semNome) return;
  // CAMADA 4: nome, Fredoka Bold 700, maiusculas, centralizado pelos limites reais das letras (com acentos)
  const nome=pqNomeComp(c,cfg.nomeCompleto), fam='Fredoka, sans-serif';
  const pts=nome.split(/\s+/); let linhas=[nome];
  if(cfg.nomeCompleto&&nome.length>20&&pts.length>1){ let b=1,bd=1e9; for(let k=1;k<pts.length;k++){ const d=Math.abs(pts.slice(0,k).join(' ').length-pts.slice(k).join(' ').length); if(d<bd){bd=d;b=k;} } linhas=[pts.slice(0,b).join(' '),pts.slice(b).join(' ')]; }
  const nl=linhas.length, nc=(nl>1&&cfg.nomeCampo2)||cfg.nomeCampo, cx=nc[0]*W, cy=nc[1]*H, bw=nc[2]*W, bh=nc[3]*H; let fs=H*cfg.nomeFonte; x.textAlign='left'; x.textBaseline='alphabetic';
  for(let i=0;i<60;i++){ x.font=`700 ${fs}px ${fam}`; let ok=fs*0.8*nl+(nl-1)*fs*0.22<=bh; for(const l of linhas){ const t=x.measureText(l); if(t.actualBoundingBoxLeft+t.actualBoundingBoxRight>bw) ok=false; } if(ok) break; fs*=0.97; }
  linhas.forEach((ln,li)=>{ const cyl=cy+(li-(nl-1)/2)*fs*1.02, tm=x.measureText(ln);
    const X=cx-(tm.actualBoundingBoxRight-tm.actualBoundingBoxLeft)/2, Y=cyl+(tm.actualBoundingBoxAscent-tm.actualBoundingBoxDescent)/2;
    x.lineJoin='round'; x.miterLimit=2;
    if(cfg.nomeEstilo==='claro'){ // faixa azul escura: letras douradas com contorno azul-marinho
      x.save(); x.shadowColor='rgba(0,10,40,.55)'; x.shadowBlur=fs*0.06; x.shadowOffsetY=fs*0.05; x.lineWidth=fs*0.16; x.strokeStyle='#00265E'; x.strokeText(ln,X,Y); x.restore();
      const g2=x.createLinearGradient(0,Y-tm.actualBoundingBoxAscent,0,Y+tm.actualBoundingBoxDescent); g2.addColorStop(0,'#FFF6D6'); g2.addColorStop(0.5,'#FFD75E'); g2.addColorStop(1,'#E0A526');
      x.fillStyle=g2; x.fillText(ln,X,Y); return;
    }
    x.save(); x.shadowColor='rgba(0,16,60,.45)'; x.shadowBlur=fs*0.05; x.shadowOffsetY=fs*0.05; x.lineWidth=fs*0.17; x.strokeStyle='#FFF2CE'; x.strokeText(ln,X,Y); x.restore();
    x.lineWidth=fs*0.09; x.strokeStyle='#DDA52D'; x.strokeText(ln,X,Y);
    const g=x.createLinearGradient(0,Y-tm.actualBoundingBoxAscent,0,Y+tm.actualBoundingBoxDescent); g.addColorStop(0,'#164C9A'); g.addColorStop(0.55,'#00265E'); g.addColorStop(1,'#001B50');
    x.fillStyle=g; x.fillText(ln,X,Y);
  });
}
// Menu do Portal das Memorias: foto na nuvem (ja desenhada), QR para os convidados enviarem fotos no quadrado e o site da crianca na barra
async function pqMenu(P,c,x,W,H){
  const K=P.cfg.menu;
  try{ const q=P.qrs&&P.qrs[c.slug]||((P.qrs=P.qrs||{})[c.slug]=await loadImg(`../${F.ano}/qr/${c.slug}.svg`)), bx=K.qr[0]*W, by=K.qr[1]*H, bw=K.qr[2]*W, bh=K.qr[3]*H, s=Math.min(bw,bh)*0.97;
    x.fillStyle='#fff'; x.fillRect(bx,by,bw,bh); x.drawImage(q,bx+(bw-s)/2,by+(bh-s)/2,s,s); }catch(e){}
  const txt=K.prefixo+c.slug, bx=K.url[0]*W, by=K.url[1]*H, bw=K.url[2]*W, bh=K.url[3]*H; let fs=bh*0.62;
  for(let i=0;i<60;i++){ x.font=`700 ${fs}px Fredoka, sans-serif`; if(x.measureText(txt).width<=bw*0.98) break; fs*=0.97; }
  x.fillStyle='#0B2A6B'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,bx+bw/2,by+bh/2+fs*0.04);
}
// Certificado: nome cursivo, assinatura do aluno (lista de nomes manuscritos) e da professora da turma
async function pqCert(P,c,x,W,H){
  const K=P.cfg.certificado, ce=P.cert, nome=pqNomeComp(c,true);
  const aj=pqAj(c.slug); let fs=H*(K.nome.max||0.062); x.textAlign='left'; x.textBaseline='alphabetic'; const bw=K.nome.w*W; // começa grande e encolhe só até caber na largura entre os raios dourados
  for(let i=0;i<80;i++){ x.font=`italic 700 ${fs}px "${K.fonte}", cursive`; const t=x.measureText(nome); if(t.actualBoundingBoxLeft+t.actualBoundingBoxRight<=bw) break; fs*=0.97; }
  fs*=aj.cs; x.font=`italic 700 ${fs}px "${K.fonte}", cursive`;
  const tm=x.measureText(nome); x.fillStyle='#0F1E6E';
  x.fillText(nome,(K.nome.cx+aj.cx)*W-(tm.actualBoundingBoxRight-tm.actualBoundingBoxLeft)/2+tm.actualBoundingBoxLeft,(K.nome.cy+aj.cy)*H+(tm.actualBoundingBoxAscent-tm.actualBoundingBoxDescent)/2);
  const base=pqDir(P.id), vq='?v='+(P.cfg.versao||1);
  const fit=(img,B,aj)=>{ aj=aj||{ne:1,ndx:0,ndy:0}; const bwp=B.w*W, bhp=B.h*H, r=Math.min(bwp/img.naturalWidth,bhp/img.naturalHeight)*aj.ne, w=img.naturalWidth*r, h=img.naturalHeight*r; x.drawImage(img,B.x*W+(bwp-w)/2+aj.ndx*W,B.y*H+bhp-h+aj.ndy*H,w,h); }; // contido na caixa, apoiado na linha
  try{ const a=ce.ass[c.slug]||(ce.ass[c.slug]=await loadImg(`../${F.ano}/nomes-manuscritos/${c.slug}.webp${vq}`)); fit(a,K.aluno,pqAj(c.slug)); }catch(e){}
  const pn=ce.profs[c.slug]; if(pn){ try{ const s=ce.sig[pn]||(ce.sig[pn]=await loadImg(`${base}${K.profDir}${pn}.png${vq}`)); fit(s,K.prof); }catch(e){} }
}
// Sousplat: 1 branco circular · 2 desenho da crianca (recortado da folha) · 3 arte-mae fixa (janela vazada) · 4 nome manuscrito (multiplicado sobre a placa creme)
async function pqSous(P,c,canvas,escala){
  const cfg=P.cfg, e=escala||1, W=Math.round(P.W*e), H=Math.round(P.H*e); canvas.width=W; canvas.height=H;
  const x=canvas.getContext('2d'); x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.clearRect(0,0,W,H);
  x.fillStyle='#fff'; x.beginPath(); x.arc(W/2,H/2,cfg.brancoRaio*W,0,Math.PI*2); x.fill();
  const m=P.meta[c.slug], dir=pqDir(P.id), vq='?v='+(cfg.versao||1); let nome=null, aj=pqAj(c.slug);
  if(m){
    const k=c.slug, img=P.fotos[k]||(P.fotos[k]=await loadImg(`${dir}${cfg.recortes}${k}.webp${vq}`));
    nome=P.nomes[k]||(P.nomes[k]=await loadImg(`${dir}${cfg.nomesDir}${k}.webp${vq}`));
    const w=m.w*aj.esc, h=m.h*aj.esc, cx=m.x+m.w/2+aj.dx, cy=m.y+m.h/2+aj.dy;
    x.drawImage(img,(cx-w/2)*W,(cy-h/2)*H,w*W,h*H);
  }
  x.drawImage(P.fundo,0,0,W,H);
  if(nome){ x.save(); x.globalCompositeOperation='multiply'; const nw=m.nw*aj.ne, nh=m.nh*aj.ne, ncx=m.nx+m.nw/2+aj.ndx, ncy=m.ny+m.nh/2+aj.ndy; x.drawImage(nome,(ncx-nw/2)*W,(ncy-nh/2)*H,nw*W,nh*H); x.restore(); }
}
const pqAviso=(P,c)=>{ const m=P.meta&&P.meta[c.slug]; if(!P.cfg.composicao) return ''; if(!m) return '⚠ sem foto de '+(P.cfg.fotoRotulo||'farda'); if(P.cfg.sousplat) return m.revisar?'⚠ conferir o nome escrito: a letra pode estar cortada ou com restos da moldura':''; return m.upscale>1.5?`⚠ foto de baixa resolução (ampliada ${m.upscale.toFixed(1)}×)`:(m.revisar?'⚠ conferir enquadramento':''); };
async function pqDesenhar(P,c,canvas,escala){
  if(P.cfg.composicao) return pqComp(P,c,canvas,escala);
  const cfg=P.cfg, e=escala||1, W=Math.round(P.W*e), H=Math.round(P.H*e); canvas.width=W; canvas.height=H;
  const x=canvas.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.imageSmoothingQuality='high';
  // 1) fotografia (atras da moldura): do peito para cima, rosto centralizado, sem esticar
  const [fx,fy,fw,fh]=[cfg.fotoJanela[0]*W,cfg.fotoJanela[1]*H,cfg.fotoJanela[2]*W,cfg.fotoJanela[3]*H], asp=fw/fh, pad=W*0.004;
  if(c.foto){
    const img=P.fotos[c.slug]||(P.fotos[c.slug]=await loadImg(c.foto)); const nw=img.naturalWidth, nh=img.naturalHeight;
    const r=P.ros[c.slug]||{x:.5,y:.3,w:.27}, k=cfg.qrJanela?3.0:3.4;
    const cw=Math.min(nw,k*r.w*nw,nh*asp), ch=cw/asp;
    const sx=Math.max(0,Math.min(nw-cw,r.x*nw-cw/2)), sy=Math.max(0,Math.min(nh-ch,r.y*nh-0.45*ch));
    x.drawImage(img,sx,sy,cw,ch,fx-pad,fy-pad,fw+2*pad,fh+2*pad);
  } else { x.fillStyle='#e8e0f5'; x.fillRect(fx,fy,fw,fh); }
  // 2) moldura fixa
  x.drawImage(P.frame,0,0,W,H);
  // 3) QR Code (se a moldura tiver): preto sobre branco, margem de 4 modulos ja inclusa no SVG, centralizado, sem efeitos
  if(cfg.qrJanela){
    const [qx,qy,qw,qh]=[cfg.qrJanela[0]*W,cfg.qrJanela[1]*H,cfg.qrJanela[2]*W,cfg.qrJanela[3]*H], qs0=Math.min(qw,qh)*0.96, qc=P.qrs[c.slug]||(P.qrs[c.slug]=await loadImg(pqDir(P.id)+'qr/'+c.slug+'.svg'));
    const mod=Math.floor(qs0/qc.naturalWidth)||1, qs=mod>=3?mod*qc.naturalWidth:qs0; // modulos de tamanho inteiro (nitidez)
    x.fillStyle='#fff'; x.fillRect(qx,qy,qw,qh); x.imageSmoothingEnabled=false; x.drawImage(qc,qx+(qw-qs)/2,qy+(qh-qs)/2,qs,qs); x.imageSmoothingEnabled=true;
  }
  // 4) nome na faixa
  const [nx,ny,nw2,nh2]=[cfg.nomeFaixa[0]*W,cfg.nomeFaixa[1]*H,cfg.nomeFaixa[2]*W,cfg.nomeFaixa[3]*H]; let fs2=nh2*0.82; const fam='"Playfair Display", Georgia, "Times New Roman", serif';
  x.font=`900 ${fs2}px ${fam}`; const nm=nomeImp(c.nome); while(x.measureText(nm).width>nw2*0.84&&fs2>8){ fs2-=1; x.font=`900 ${fs2}px ${fam}`; }
  x.textAlign='center'; x.textBaseline='middle'; x.shadowColor='rgba(45,0,0,.65)'; x.shadowBlur=W*0.004; x.shadowOffsetY=W*0.0025;
  x.fillStyle='#fff6dc'; x.fillText(nm,nx+nw2/2,ny+nh2/2+fs2*0.04); x.shadowColor='transparent';
}
// nome impresso: primeiro e segundo nome apenas (sem "de/da/do..."), como nas demais artes
const nomeImp=n=>String(n).trim().split(/\s+/).filter(p=>!/^(de|da|do|das|dos|e)$/i.test(p)).slice(0,2).join(' ');
const canvasBlob=(cv,tipo,q)=>new Promise(ok=>cv.toBlob(ok,tipo,q));
async function pngComDpi(cv){ // PNG com 300 dpi gravado (chunk pHYs)
  const b=new Uint8Array(await (await canvasBlob(cv,'image/png')).arrayBuffer()), tipo=new TextEncoder().encode('pHYs');
  const dados=cat([u32(11811),u32(11811),new Uint8Array([1])]), crc=(crc32(cat([tipo,dados]))^0xFFFFFFFF)>>>0;
  return cat([b.slice(0,33),u32(9),tipo,dados,u32(crc),b.slice(33)]);
}
function zipar(arqs){ // ZIP sem compressao: [{nome,dados}]
  const enc=new TextEncoder(), loc=[], cen=[]; let off=0; const d=new Date(), dt=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate()), tm=(d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1);
  arqs.forEach(a=>{ const n=enc.encode(a.nome), crc=a.crc!==undefined?a.crc:(crc32(a.dados)^0xFFFFFFFF)>>>0, sz=a.size!==undefined?a.size:a.dados.length;
    const h=cat([le32(0x04034b50),le16(20),le16(0x0800),le16(0),le16(tm),le16(dt),le32(crc),le32(sz),le32(sz),le16(n.length),le16(0),n]);
    loc.push(h,a.blob||a.dados); cen.push(cat([le32(0x02014b50),le16(20),le16(20),le16(0x0800),le16(0),le16(tm),le16(dt),le32(crc),le32(sz),le32(sz),le16(n.length),le16(0),le16(0),le16(0),le16(0),le32(0),le32(off),n])); off+=h.length+sz; });
  const cd=cat(cen), fim=cat([le32(0x06054b50),le16(0),le16(0),le16(arqs.length),le16(arqs.length),le32(cd.length),le32(off),le16(0)]);
  return new Blob([...loc,cd,fim],{type:'application/zip'});
}
function pdfar(jpegs,wpx,hpx,cm){ // 1 pagina por arte, no tamanho real em cm
  const enc=new TextEncoder(), pw=(cm[0]/2.54*72).toFixed(3), ph=(cm[1]/2.54*72).toFixed(3), partes=[], offs=[]; let pos=0;
  const add=p=>{ const u=typeof p==='string'?enc.encode(p):p; partes.push(u); pos+=u.length; };
  const obj=(n,fn)=>{ offs[n]=pos; add(`${n} 0 obj\n`); fn(); add('\nendobj\n'); };
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); const n=jpegs.length;
  obj(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>add(`<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`));
  jpegs.forEach((j,i)=>{ const p=3+i*3, c=p+1, im=p+2;
    obj(p,()=>add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${c} 0 R >>`));
    const cs=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`; obj(c,()=>add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(im,()=>{ add(`<< /Type /XObject /Subtype /Image /Width ${wpx} /Height ${hpx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`); add(j); add('\nendstream'); }); });
  const total=3+n*3, xr=pos; add(`xref\n0 ${total}\n0000000000 65535 f \n`); for(let i=1;i<total;i++) add(String(offs[i]).padStart(10,'0')+' 00000 n \n');
  add(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`); return new Blob(partes,{type:'application/pdf'});
}
const baixar=(blob,nome)=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); };
const slugArq=(f,c)=>`impressao-${f}-${F.ano}-${c.slug}`;
async function pqConferirQr(P,c,cv){ try{ if(!P.cfg.qrJanela||!('BarcodeDetector' in window)) return ''; const r=await new BarcodeDetector({formats:['qr_code']}).detect(cv); return r&&r[0]&&r[0].rawValue===pqUrl(P,c)?'✓ QR conferido':'⚠ QR não conferiu'; }catch(e){ return ''; } }
async function pqTodas(f,tipo){
  if(pqBusy) return; pqBusy=true; const st=$('#pqst-'+f), cv=document.createElement('canvas');
  try{ const P=await pqLoad(f), arqs=[], jpegs=[];
    for(let i=0;i<K.length;i++){ const c=K[i]; st.textContent=`Gerando ${i+1} de ${K.length}: ${c.nome}…`; await pqDesenhar(P,c,cv);
      if(tipo==='zip'&&P.cfg.composicao){ const u=await pngComDpi(cv); arqs.push({nome:slugArq(f,c)+'.png',blob:new Blob([u]),crc:(crc32(u)^0xFFFFFFFF)>>>0,size:u.length}); }
      else if(tipo==='zip') arqs.push({nome:slugArq(f,c)+'.png',dados:await pngComDpi(cv)}); else jpegs.push(await pqJpegBranco(cv)); }
    st.textContent='Montando o arquivo…';
    if(tipo==='zip') baixar(zipar(arqs),`impressoes-${f}-${F.ano}.zip`); else baixar(pdfar(jpegs,P.W,P.H,P.cm),`impressoes-${f}-${F.ano}-${P.cm[0]}x${P.cm[1]}cm.pdf`);
    st.textContent=`Pronto: ${K.length} artes.`;
  }catch(e){ st.textContent='Não foi possível gerar agora. Atualize a página e tente de novo.'; }
  pqBusy=false;
}
async function pqJpegBranco(cv){ const t=document.createElement('canvas'); t.width=cv.width; t.height=cv.height; const q=t.getContext('2d'); q.fillStyle='#fff'; q.fillRect(0,0,t.width,t.height); q.drawImage(cv,0,0); return new Uint8Array(await (await canvasBlob(t,'image/jpeg',0.95)).arrayBuffer()); }
async function pqPdf(f,slug){ const c=K.find(k=>k.slug===slug), P=await pqLoad(f), cv=document.createElement('canvas'); await pqDesenhar(P,c,cv); baixar(pdfar([await pqJpegBranco(cv)],P.W,P.H,P.cm),slugArq(f,c)+'.pdf'); }
async function pqPng(f,slug){ const c=K.find(k=>k.slug===slug), P=await pqLoad(f), cv=document.createElement('canvas'); await pqDesenhar(P,c,cv); baixar(new Blob([await pngComDpi(cv)],{type:'image/png'}),slugArq(f,c)+'.png'); }
async function pqVer(f,slug){
  const c=K.find(k=>k.slug===slug), P=await pqLoad(f), m=document.createElement('div'); m.className='modal';
  m.innerHTML=`<button class="mx" type="button" aria-label="Fechar">✕</button><div style="display:grid;gap:10px;justify-items:center"><canvas style="width:min(94vw,calc(80vh*${P.W}/${P.H}),640px);height:auto;border-radius:10px;background:#fff"></canvas><p class="priv" id="pqchk" style="margin:0"></p>${P.cfg.composicao?`<div class="pqaj">${(P.cfg.sousplat||P.cfg.semNome)?'':`<label>Nome<input id="pqnm" class="pqnm" value="${esc(pqNomeComp(c,P.cfg.nomeCompleto))}"></label>`}<label>Horizontal<input id="pqdx" type="range" min="-0.12" max="0.12" step="0.001"></label><label>Vertical<input id="pqdy" type="range" min="-0.08" max="0.08" step="0.001"></label>${P.cfg.logo?`<label>Logo · horizontal<input id="pqlx" type="range" min="-1" max="1" step="0.002"></label><label>Logo · vertical<input id="pqly" type="range" min="-0.6" max="0.7" step="0.002"></label><label>Logo · tamanho<input id="pqls" type="range" min="0.4" max="3" step="0.01"></label><button class="btn alt" type="button" id="pqlr">Restaurar logo</button><p class="priv" style="margin:0">A logo vale para todas as medalhas.</p>`:''}<label>${P.cfg.sousplat?'Desenho · tamanho':'Tamanho'}<input id="pqes" type="range" min="0.7" max="${P.cfg.escMax||1.2}" step="0.005"></label>${(P.cfg.sousplat||P.cfg.certificado)?`<label>${P.cfg.certificado?'Assinatura do aluno · tamanho':'Nome · tamanho'}<input id="pqne" type="range" min="0.5" max="${P.cfg.certificado?3:2.2}" step="0.01"></label><label>${P.cfg.certificado?'Assinatura':'Nome'} · horizontal<input id="pqndx" type="range" min="-0.2" max="0.2" step="0.001"></label><label>${P.cfg.certificado?'Assinatura':'Nome'} · vertical<input id="pqndy" type="range" min="-0.08" max="0.08" step="0.001"></label>`:''}${P.cfg.certificado?'<label>Nome · tamanho<input id="pqcs" type="range" min="0.5" max="1.4" step="0.01"></label><label>Nome · horizontal<input id="pqcx" type="range" min="-0.1" max="0.1" step="0.001"></label><label>Nome · vertical<input id="pqcy" type="range" min="-0.04" max="0.04" step="0.001"></label>':''}<button class="btn alt" type="button" id="pqrs">Restaurar enquadramento</button><button class="btn" type="button" id="pqsv">💾 Salvar ajustes</button><p class="priv" id="pqsvm" role="status" style="margin:0">Os ajustes ficam salvos neste navegador.</p></div>`:''}<div class="row"><button class="btn" type="button" id="pqpng">Baixar PNG (${P.W}×${P.H})</button><button class="btn alt" type="button" id="pqpdf">Baixar PDF</button></div></div>`;
  document.body.appendChild(m); document.body.style.overflow='hidden';
  const cv=m.querySelector('canvas'); const fechar=()=>{ m.remove(); document.body.style.overflow=''; }; m.querySelector('.mx').onclick=fechar; m.onclick=e=>{ if(e.target===m) fechar(); };
  const pe=P.cfg.composicao?900/P.W:1; await pqDesenhar(P,c,cv,pe); $('#pqchk').textContent=P.cfg.composicao?pqAviso(P,c):((await pqConferirQr(P,c,cv))||(P.cfg.qrJanela?'Link do QR: '+pqUrl(P,c):''));
const pqLerAj=()=>{ const o={dx:+$('#pqdx').value,dy:+$('#pqdy').value,esc:+$('#pqes').value}; if($('#pqne')){ o.ne=+$('#pqne').value; o.ndx=+$('#pqndx').value; o.ndy=+$('#pqndy').value; } if($('#pqcs')){ o.cs=+$('#pqcs').value; o.cx=+$('#pqcx').value; o.cy=+$('#pqcy').value; } return o; };
  if(P.cfg.composicao){ const aj=pqAj(slug), redes=()=>pqDesenhar(P,c,cv,pe);
    const sv=()=>{ const t=lsGet('abc-pq-aj',{}); t[slug]=pqLerAj(); lsSet('abc-pq-aj',t); redes(); };
    $('#pqdx').value=aj.dx; $('#pqdy').value=aj.dy; $('#pqes').value=aj.esc; if($('#pqne')){ $('#pqne').value=aj.ne; $('#pqndx').value=aj.ndx; $('#pqndy').value=aj.ndy; } if($('#pqcs')){ $('#pqcs').value=aj.cs; $('#pqcx').value=aj.cx; $('#pqcy').value=aj.cy; }
    ['pqdx','pqdy','pqes','pqne','pqndx','pqndy','pqcs','pqcx','pqcy'].forEach(i=>{ if($('#'+i)) $('#'+i).oninput=sv; });
    $('#pqrs').onclick=()=>{ $('#pqdx').value=0; $('#pqdy').value=0; $('#pqes').value=1; if($('#pqne')){ $('#pqne').value=1; $('#pqndx').value=0; $('#pqndy').value=0; } if($('#pqcs')){ $('#pqcs').value=1; $('#pqcx').value=0; $('#pqcy').value=0; } sv(); };
    if(P.cfg.logo){ const la=pqLogoAj(P.id); $('#pqlx').value=la.dx; $('#pqly').value=la.dy; $('#pqls').value=la.esc;
      const lsv=()=>{ const t=lsGet('abc-pq-logo',{}); t[P.id]={dx:+$('#pqlx').value,dy:+$('#pqly').value,esc:+$('#pqls').value}; lsSet('abc-pq-logo',t); redes(); };
      ['pqlx','pqly','pqls'].forEach(i=>$('#'+i).oninput=lsv); $('#pqlr').onclick=()=>{ $('#pqlx').value=0; $('#pqly').value=0; $('#pqls').value=1; lsv(); }; }
    if($('#pqnm')) $('#pqnm').onchange=()=>{ const nm=lsGet(pqNK(P.cfg.nomeCompleto),{}); nm[slug]=$('#pqnm').value.trim(); lsSet(pqNK(P.cfg.nomeCompleto),nm); $('#pqnm').value=pqNomeComp(c,P.cfg.nomeCompleto); redes(); }; }
  $('#pqpng').onclick=()=>pqPng(f,slug); $('#pqpdf').onclick=()=>pqPdf(f,slug);
  if(P.cfg.composicao) $('#pqsv').onclick=async()=>{
    const t=lsGet('abc-pq-aj',{}); t[slug]=pqLerAj(); lsSet('abc-pq-aj',t);
    if($('#pqnm')){ const nm=lsGet(pqNK(P.cfg.nomeCompleto),{}); nm[slug]=$('#pqnm').value.trim(); lsSet(pqNK(P.cfg.nomeCompleto),nm); }
    $('#pqsvm').textContent='✓ Salvo!';
    const g=document.querySelector(`canvas[data-pc="${f}:${slug}"]`), gi=document.querySelector(`[data-pn="${slug}"]`);
    if(gi) gi.value=pqNomeComp(c,P.cfg.nomeCompleto); if(g) await pqDesenhar(P,c,g,360/P.W);
    if(P.cfg.logo) for(const gc of document.querySelectorAll(`canvas[data-pc^="${f}:"]`)){ const sl=gc.dataset.pc.split(':')[1], ck=K.find(k=>k.slug===sl); if(ck&&sl!==slug) pqDesenhar(P,ck,gc,360/P.W); }
    setTimeout(fechar,500); };
}
let pqFmt=null;
async function viewPlaq(){
  if(!pqFmt){
    $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
    <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Impressões ${F.ano}</h1></header>
    <div class="wrap">${abas()}<p class="priv" style="text-align:center">Escolha o tamanho:</p>
    ${FORMATOS.map(fm=>`<section class="card sum"><h2 style="margin:0 0 6px;font-size:1.1rem">${fm.titulo}</h2><p class="priv">${fm.desc}</p><button class="btn" type="button" data-esc="${fm.id}">Abrir este tamanho</button></section>`).join('')}</div>`;
    document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;view();});
    document.querySelectorAll('[data-esc]').forEach(b=>b.onclick=()=>{pqFmt=b.dataset.esc;viewPlaq();});
    return;
  }
  if(pqFmt==='placa-turmas') return viewPlacaTurmas();
  const FM=FORMATOS.filter(f=>f.id===pqFmt);
  $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Área administrativa</span><h1>Impressões ${F.ano}</h1></header>
  <div class="wrap">${abas()}<button class="btn alt" type="button" id="pqvolta">← Escolher outro tamanho</button>
  ${FM.map(fm=>`<section class="card sum" data-fmt="${fm.id}"><h2 style="margin:0 0 6px;font-size:1.1rem">${fm.titulo}</h2><p class="priv">${fm.desc} Exportação em 300 dpi, no tamanho real de impressão.</p>
    <div class="row" style="justify-content:flex-start"><button class="btn" type="button" data-pz="${fm.id}">Baixar todas (ZIP de PNG)</button><button class="btn alt" type="button" data-pp="${fm.id}">Baixar todas em PDF (1 página por criança)</button></div>${fm.comp?'<p class="priv">Dica: para a gráfica, baixe os PNG um a um ou o ZIP (leva vários minutos e usa muita memória; se falhar, baixe um por vez). O PNG sai com 300 dpi gravado. Confira o nome e o enquadramento em “Visualizar”.</p>':''}
    <p class="priv" id="pqst-${fm.id}" role="status"></p>
    <div class="pqg">${K.map(c=>`<figure class="pqc"><canvas data-pc="${fm.id}:${esc(c.slug)}" width="10" height="10"></canvas><figcaption><b>${esc(c.nome)}</b>${fm.comp?`${fm.semNome?'':`<input class="pqnm" data-pn="${esc(c.slug)}" value="${esc(pqNomeComp(c,fm.nomeCompleto))}" aria-label="Nome na arte de ${esc(c.nome)}">`}<span class="pqwarn" data-pw="${esc(c.slug)}"></span>`:''}<br><button class="btn alt" type="button" data-pv="${fm.id}:${esc(c.slug)}">Visualizar</button> <button class="btn alt" type="button" data-pd="${fm.id}:${esc(c.slug)}">PNG</button> <button class="btn alt" type="button" data-pf="${fm.id}:${esc(c.slug)}">PDF</button></figcaption></figure>`).join('')}</div></section>`).join('')}</div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;if(aba!=='plaq')pqFmt=null;view();});
  $('#pqvolta').onclick=()=>{pqFmt=null;viewPlaq();};
  document.querySelectorAll('[data-pz]').forEach(b=>b.onclick=()=>pqTodas(b.dataset.pz,'zip'));
  document.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>pqTodas(b.dataset.pp,'pdf'));
  document.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{ const [f,s]=b.dataset.pv.split(':'); pqVer(f,s); });
  document.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{ const [f,s]=b.dataset.pf.split(':'); pqPdf(f,s); });
  document.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{ const [f,s]=b.dataset.pd.split(':'); pqPng(f,s); });
  document.querySelectorAll('[data-pn]').forEach(i=>i.onchange=async()=>{ const nm=lsGet(pqNK(fmNC()),{}); nm[i.dataset.pn]=i.value.trim(); lsSet(pqNK(fmNC()),nm); i.value=pqNomeComp({slug:i.dataset.pn,nome:i.value},fmNC()); const P=await pqLoad(pqFmt), cv=document.querySelector(`canvas[data-pc="${pqFmt}:${i.dataset.pn}"]`); pqDesenhar(P,K.find(k=>k.slug===i.dataset.pn),cv,360/P.W); });
  for(const fm of FM){ try{ const P=await pqLoad(fm.id); if(fm.comp) document.querySelectorAll('[data-pw]').forEach(w=>{ w.textContent=pqAviso(P,K.find(k=>k.slug===w.dataset.pw)); }); for(const cv of document.querySelectorAll(`canvas[data-pc^="${fm.id}:"]`)){ if(aba!=='plaq') return; await pqDesenhar(P,K.find(k=>k.slug===cv.dataset.pc.split(':')[1]),cv,360/P.W); } }catch(e){ const s=$('#pqst-'+fm.id); if(s) s.textContent='Moldura deste formato não encontrada para esta edição.'; } }
}
const PTP=[['nilsiene','Nilsiene'],['jailsa','Jailsa'],['silvana','Silvana']];
function placaAparar(im){ // recorta as margens vazias da assinatura (pela tinta)
  const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; const q=c.getContext('2d'); q.drawImage(im,0,0); const d=q.getImageData(0,0,c.width,c.height).data; let x0=c.width,y0=c.height,x1=0,y1=0;
  for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++) if(d[(y*c.width+x)*4+3]>40){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  if(x1<=x0||y1<=y0) return c; const o=document.createElement('canvas'); o.width=x1-x0+1; o.height=y1-y0+1; o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height); return o;
}
const PTCOR=[['#FFD3E6','#A3125A'],['#CFE6FF','#0A4AA6'],['#FFEBA8','#8A4B00'],['#D2F2C2','#1E6E12'],['#E3D6FF','#512AA8']];
async function placaDesenhar(cv,cfg,fundo,profs,sigs,map){
  const W=cfg.tamanhoPx[0],H=cfg.tamanhoPx[1]; cv.width=W; cv.height=H; const x=cv.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(fundo,0,0,W,H);
  cfg.turmas.forEach((t,ti)=>{ const prof=map[ti]||t.prof, kids=K.filter(k=>profs[k.slug]===prof).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')); if(!kids.length) return;
    const [bx,by,bw,bh]=t.box, cols=cfg.cols||2, rows=Math.ceil(kids.length/cols), cw=bw*W/cols, ch=bh*H/rows;
    kids.forEach((k,i)=>{ const im=sigs[k.slug]; if(!im) return; const col=Math.floor(i/rows), row=i%rows, cx=bx*W+col*cw, cy=by*H+row*ch, mw=cw*0.94, mh=ch*0.86; const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, pi=(i+col*2)%PTCOR.length, pc=PTCOR[pi]; // etiqueta colorida por nome, com a tinta da mesma cor
      const pw=cw*0.95, ph=ch*0.86, px=cx+(cw-pw)/2, py=cy+(ch-ph)/2; x.save(); x.beginPath(); x.roundRect(px,py,pw,ph,ph*0.5); x.fillStyle=pc[0]; x.fill(); x.lineWidth=ph*0.07; x.strokeStyle='#fff'; x.stroke(); x.restore();
      const t=document.createElement('canvas'); t.width=iw; t.height=ih; const q=t.getContext('2d'); q.drawImage(im,0,0); q.globalCompositeOperation='source-in'; q.fillStyle=pc[1]; q.fillRect(0,0,iw,ih);
      const mw2=pw*0.9, mh2=ph*0.74; let w=mw2, h=w*ih/iw; if(h>mh2){ h=mh2; w=h*iw/ih; } x.drawImage(t,cx+(cw-w)/2,cy+(ch-h)/2,w,h); }); });
}
async function viewPlacaTurmas(){
  const base=pqDir('placa-turmas'); $('#app').innerHTML=`<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div><span class="tag" style="margin-top:14px">Área administrativa</span><h1>Impressões ${F.ano}</h1></header><div class="wrap">${abas()}<button class="btn alt" type="button" id="pqvolta">← Escolher outro tamanho</button><section class="card sum"><h2 style="margin:0 0 6px;font-size:1.1rem">Placa · Assinaturas por turma</h2><p class="priv">Escolha a professora de cada quadro. As assinaturas (nome e segundo nome, como "Maria de Fátima") entram em ordem alfabética. Exportação em 300 dpi.</p><div id="ptsel" class="row" style="justify-content:flex-start"></div><div class="row" style="justify-content:flex-start"><button class="btn" type="button" id="ptpng">Baixar PNG</button><button class="btn alt" type="button" id="ptpdf">Baixar PDF (alta qualidade)</button></div><p class="priv" id="ptst" role="status">Montando…</p><canvas id="ptcv" style="width:100%;max-width:760px;height:auto;border-radius:10px;background:#fff"></canvas></section></div>`;
  document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;if(aba!=='plaq')pqFmt=null;view();}); $('#pqvolta').onclick=()=>{pqFmt=null;viewPlaq();};
  try{
    const cfg=await (await fetch(base+'config.json',{cache:'no-store'})).json(), vq='?v='+cfg.versao, profs=await (await fetch(`../${F.ano}/impressoes/certificado/professoras.json`)).json(), fundo=await loadImg(base+cfg.fundo+vq), sigs={};
    await Promise.all(K.map(async k=>{ try{ sigs[k.slug]=placaAparar(await loadImg(`../${F.ano}/impressoes/sousplat/nomes/${k.slug}.webp`)); }catch(e){} }));
    const map=lsGet('abc-pq-placa-map2',[]).length?lsGet('abc-pq-placa-map2',[]):cfg.turmas.map(t=>t.prof), cv=$('#ptcv');
    $('#ptsel').innerHTML=cfg.turmas.map((t,i)=>`<label class="priv">${t.rotulo}: <select data-pti="${i}">${PTP.map(p=>`<option value="${p[0]}"${map[i]===p[0]?' selected':''}>${p[1]}</option>`).join('')}</select></label>`).join(' ');
    const rd=async()=>{ await placaDesenhar(cv,cfg,fundo,profs,sigs,map); const sem=K.filter(k=>!sigs[k.slug]).length; $('#ptst').textContent=sem?`${sem} criança(s) sem assinatura na lista.`:'Pronto.'; };
    document.querySelectorAll('[data-pti]').forEach(s=>s.onchange=async()=>{ map[+s.dataset.pti]=s.value; lsSet('abc-pq-placa-map2',map); await rd(); });
    $('#ptpng').onclick=async()=>{ await rd(); baixar(new Blob([await pngComDpi(cv)],{type:'image/png'}),`placa-turmas-${F.ano}.png`); };
    $('#ptpdf').onclick=async()=>{ await rd(); const W=cv.width,H=cv.height, t=document.createElement('canvas'); t.width=W; t.height=H; const q=t.getContext('2d'); q.fillStyle='#fff'; q.fillRect(0,0,W,H); q.drawImage(cv,0,0); const jp=new Uint8Array(await (await canvasBlob(t,'image/jpeg',0.99)).arrayBuffer()); baixar(pdfar([jp],W,H,[W/300*2.54,H/300*2.54]),`placa-turmas-${F.ano}.pdf`); };
    await rd();
  }catch(e){ $('#ptst').textContent='Erro: '+e.message; }
}
function view(){
  if(aba==='mensagens') return viewMsgs();
  if(aba==='virada') return viewVirada();
  if(aba==='album') return viewAlbum();
  if(aba==='qr') return viewQr();
  if(aba==='plaq'&&papel!=='fotos') return viewPlaq();
  if(aba==='cartas'&&papel!=='fotos') return viewCartas();
  if(aba==='letras'&&papel!=='fotos'){ if(SB&&!letrasAuto){ letrasAuto=true; msgLetras='Carregando as letras…'; importarLetras().then(async ok=>{ await carregar(); msgLetras=ok?'':'Não consegui carregar as letras novas. Toque em "Carregar letras novas".'; if(aba==='letras') viewLetras(); }); } return viewLetras(); }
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
