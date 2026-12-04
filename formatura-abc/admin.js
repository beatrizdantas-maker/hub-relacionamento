(function(){
const {festa:F, criancas:K} = window.SITE; const STEPS = window.PERGUNTAS;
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
  try{ const m=await fetch(`${SB.url}/rest/v1/mensagens_crianca?select=id,crianca_slug,nome,texto,aprovada,status,motivo,criado_em&ano=eq.${F.ano}&order=criado_em.desc`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk}}); msgs=m.ok?await m.json():[]; }catch(e){ msgs=[]; }
  return true;
}
async function acaoMsg(id,metodo,corpo){
  const tk=ss.get('abc-admin-token'); if(!tk||!SB) return;
  try{ await fetch(`${SB.url}/rest/v1/mensagens_crianca?id=eq.${encodeURIComponent(id)}`,{method:metodo,headers:{apikey:SB.anonKey,Authorization:'Bearer '+tk,'Content-Type':'application/json',Prefer:'return=minimal'},body:corpo?JSON.stringify(corpo):undefined}); }catch(e){}
  await carregar(); view();
}
const nomeDe = slug => (K.find(c=>c.slug===slug)||{}).nome || slug;
const abas = () => { const pend=msgs.filter(m=>m.status==='revisao').length;
  return `<div class="filt" role="tablist" aria-label="Seção">${[['respostas','Respostas dos pais'],['mensagens','Mensagens'+(msgs.length?` (${msgs.length})`:'')],['virada','Virada do site']].map(([k,l])=>`<button type="button" role="tab" data-aba="${k}" class="${aba===k?'on':''}">${l}</button>`).join('')}</div>`; };
let virada=null, msgVirada='';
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
