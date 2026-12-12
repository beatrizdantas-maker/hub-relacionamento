(function(){
const {festa:F, criancas:K} = window.SITE;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SB = F.supabase && F.supabase.url && F.supabase.anonKey ? F.supabase : null;
const telao = new URLSearchParams(location.search).has('telao');
const nomeDe = s => (K.find(c=>c.slug===s)||{}).nome || s;
const urlFoto = p => `${SB.url}/storage/v1/object/public/album/${p}`;
let fotos = []; // [{caminho, nomes:[], t}] mais nova primeiro

async function buscar(){
  const r = await fetch(`${SB.url}/rest/v1/album_fotos?select=caminho,crianca_slug,criado_em&ano=eq.${F.ano}${telao?'&telao=eq.true':''}&order=criado_em.desc&limit=1000`,{headers:{apikey:SB.anonKey,Authorization:'Bearer '+SB.anonKey}});
  if(!r.ok) throw new Error('http '+r.status);
  const rows = await r.json(), m = new Map();
  for(const x of rows){ const f=m.get(x.caminho)||{caminho:x.caminho,nomes:[],t:x.criado_em}; f.nomes.push(nomeDe(x.crianca_slug)); m.set(x.caminho,f); }
  return [...m.values()];
}

if(!SB){ $('#app').innerHTML='<p class="wrap" style="text-align:center;padding:40px">Álbum ao vivo indisponível.</p>'; return; }

if(!telao){
  // ---------- galeria ao vivo para os convidados ----------
  $('#app').innerHTML=`<header class="fhead"><span class="tag">Ao vivo</span><h1>${esc(F.subtitulo||'Doutores do ABC')}</h1>
    <p class="sub" style="margin-top:10px">As fotos da festa aparecem aqui assim que são enviadas.</p></header>
  <div class="wrap"><p style="text-align:center;margin:0 0 14px"><a class="btn" href="../enviar-foto/">📸 Enviar uma foto</a></p>
  <p id="av-st" class="priv" style="text-align:center"></p><div id="av-g" class="grid"></div></div>`;
  const desenhar = ()=>{ $('#av-st').textContent = fotos.length ? `${fotos.length} foto${fotos.length===1?'':'s'} · atualiza sozinho` : 'Ainda não chegou nenhuma foto. Seja o primeiro a enviar!';
    $('#av-g').innerHTML = fotos.map(f=>`<a class="tile" href="${esc(urlFoto(f.caminho))}" target="_blank" rel="noopener"><img src="${esc(urlFoto(f.caminho))}" alt="Foto da festa" loading="lazy"></a>`).join(''); };
  const ciclo = async()=>{ try{ fotos = await buscar(); desenhar(); }catch(e){} };
  ciclo(); setInterval(ciclo, 10000);
  return;
}

// ---------- modo telão: slideshow em tela cheia ----------
document.body.style.cssText='margin:0;background:#120a2e;overflow:hidden';
document.querySelectorAll('.marca,footer').forEach(e=>e.remove());
$('#app').innerHTML=`<div id="tl" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#2a1670,#120a2e)">
  <img id="tl-a" alt="" style="position:absolute;max-width:86vw;max-height:88vh;border-radius:18px;box-shadow:0 10px 60px #000a;opacity:0;transition:opacity .9s">
  <img id="tl-b" alt="" style="position:absolute;max-width:86vw;max-height:88vh;border-radius:18px;box-shadow:0 10px 60px #000a;opacity:0;transition:opacity .9s">
  <div id="tl-n" style="position:absolute;left:0;right:0;bottom:2.2vh;text-align:center;color:#fff;font:800 clamp(18px,3vh,34px) Nunito,sans-serif;text-shadow:0 2px 8px #000"></div>
  <div id="tl-v" style="text-align:center;color:#fff;font:800 clamp(22px,4vh,44px) Nunito,sans-serif">📸 As fotos da festa vão aparecer aqui!<br><small style="font-weight:600;opacity:.8">Escaneie o QR e envie a sua</small></div></div>`;
const imgs=[$('#tl-a'),$('#tl-b')]; let lado=0, vistas=new Set(), ordem=0, atual=null, pausado=false;
const mostrar=f=>{ const nova=imgs[lado^1], velha=imgs[lado]; nova.onload=()=>{ nova.style.opacity=1; velha.style.opacity=0; lado^=1; };
  atual=f; nova.src=urlFoto(f.caminho); $('#tl-v').style.display='none';
  $('#tl-n').textContent = f.nomes.length>3 ? f.nomes.slice(0,3).join(' · ')+' e mais' : f.nomes.join(' · '); };
const proxima=()=>{ if(pausado||!fotos.length) return;
  const nova=fotos.find(f=>!vistas.has(f.caminho));           // foto recém-chegada passa na frente
  const f = nova || fotos[ordem++ % fotos.length];
  vistas.add(f.caminho); mostrar(f); };
const ciclo=async()=>{ try{ fotos=await buscar(); if(atual&&!fotos.some(x=>x.caminho===atual.caminho)) atual=null;
    if(iniciado&&!pausado&&fotos.some(x=>!vistas.has(x.caminho))) proxima(); }catch(e){} };  // foto nova chegou: mostra logo
let iniciado=false; ciclo().then(()=>{ iniciado=true; proxima(); }); setInterval(ciclo,5000); setInterval(proxima,7000);

// ---------- administrador do telao: tirar ou apagar a foto que esta na tela ----------
// Entrar com o mesmo e-mail/senha do admin (so neste navegador). Abrir o painel: botao discreto no canto ou tecla M.
const TKEY='abc-admin-token'; const getTk=()=>{ try{ return sessionStorage.getItem(TKEY)||''; }catch(e){ return ''; } };
const setTk=v=>{ try{ v?sessionStorage.setItem(TKEY,v):sessionStorage.removeItem(TKEY); }catch(e){} };
const painel=document.createElement('div');
painel.style.cssText='position:fixed;right:14px;bottom:14px;z-index:20;font:700 15px Nunito,sans-serif;color:#fff;text-align:right';
document.body.appendChild(painel);
const ind=document.createElement('div'); ind.style.cssText='position:fixed;left:14px;bottom:12px;z-index:18;font:700 13px Nunito,sans-serif;color:#fff;opacity:.55'; document.body.appendChild(ind);
const atualizaInd=()=>{ ind.textContent=(pausado?'⏸ pausado':'● ao vivo')+' · '+fotos.length+' foto'+(fotos.length===1?'':'s'); };
setInterval(atualizaInd,1000);
let tRetoma=0; const agendaRetoma=()=>{ clearTimeout(tRetoma); if(pausado) tRetoma=setTimeout(()=>{ aberto=false; pausado=false; aviso=''; render(); },45000); }; // se esquecer o painel aberto, volta sozinho
// quadradinho ao lado da foto, sempre visivel: abre as opcoes de tirar/apagar a foto que esta na tela
const quad=document.createElement('button'); quad.type='button'; quad.id='pm-q1'; quad.title='Tirar ou apagar esta foto';
quad.style.cssText='position:fixed;right:2.2vw;top:50%;transform:translateY(-50%);z-index:19;width:clamp(48px,7vh,72px);height:clamp(48px,7vh,72px);border-radius:14px;border:2px solid #fff6;background:#ffffff26;color:#ff6b6b;font:900 clamp(26px,4.5vh,44px)/1 Nunito,sans-serif;cursor:pointer;backdrop-filter:blur(4px)';
quad.textContent='✕'; quad.onclick=()=>{ aberto=true; render(); }; document.body.appendChild(quad);
let aberto=false, aviso='', fase='fechado', senhaErro='';
const btnCss='background:#fff;color:#2a1670;border:0;border-radius:12px;padding:10px 14px;font:800 15px Nunito,sans-serif;cursor:pointer;margin:4px 0 0 6px';
const hdr=()=>({apikey:SB.anonKey,Authorization:'Bearer '+getTk()});
function render(){
  if(!aberto){ painel.innerHTML='<button id="pm-o" title="Administrador do telão (tecla M)" style="background:#0000;color:#fff;border:0;font-size:20px;opacity:.18;cursor:pointer">⚙</button>'; $('#pm-o').onclick=()=>{ aberto=true; render(); }; return; }
  if(!getTk()){
    painel.innerHTML='<form id="pm-f" style="background:#1d1250ee;padding:14px;border-radius:16px;text-align:left;min-width:260px"><b>Administrador do telão</b><br><input id="pm-e" type="email" placeholder="E-mail" required style="width:100%;margin:8px 0 0;padding:9px;border-radius:8px;border:0"><input id="pm-s" type="password" placeholder="Senha" required style="width:100%;margin:6px 0 0;padding:9px;border-radius:8px;border:0"><p style="color:#ffb4b4;margin:6px 0 0">'+esc(senhaErro)+'</p><button type="submit" style="'+btnCss+';margin-left:0">Entrar</button><button type="button" id="pm-x" style="'+btnCss+'">Fechar</button></form>';
    $('#pm-x').onclick=()=>{ aberto=false; senhaErro=''; render(); };
    $('#pm-f').onsubmit=async e=>{ e.preventDefault(); senhaErro='Entrando…'; render0(); try{ const r=await fetch(SB.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:SB.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email:$('#pm-e').value.trim(),password:$('#pm-s').value})}); const j=await r.json(); if(!r.ok||!j.access_token) throw 0; setTk(j.access_token); senhaErro=''; }catch(x){ senhaErro='E-mail ou senha incorretos.'; } render(); };
    return; }
  pausado=true; agendaRetoma();
  const nm=atual?esc((atual.nomes||[]).join(', ')):'';
  painel.innerHTML='<div style="background:#1d1250ee;padding:14px;border-radius:16px;text-align:left;max-width:340px"><b>Administrador do telão</b> <small style="opacity:.8">(slideshow pausado)</small><p style="margin:8px 0 0">'+(atual?'Foto na tela'+(nm?': '+nm:''):'Nenhuma foto na tela agora.')+'</p><p style="color:#ffe27a;margin:6px 0 0;min-height:1.2em">'+esc(aviso)+'</p>'
   +(atual?'<button id="pm-t" style="'+btnCss+'">Tirar do telão</button><button id="pm-d" style="'+btnCss+'">🗑 Apagar de vez</button>':'')
   +'<button id="pm-n" style="'+btnCss+'">Próxima ▶</button><button id="pm-c" style="'+btnCss+'">Fechar e continuar</button><button id="pm-q" style="'+btnCss+'">Sair</button></div>';
  $('#pm-c').onclick=()=>{ aberto=false; pausado=false; aviso=''; render(); };
  $('#pm-n').onclick=()=>{ const p=pausado; pausado=false; proxima(); pausado=p; render(); };
  $('#pm-q').onclick=()=>{ setTk(''); aberto=false; pausado=false; aviso=''; render(); };
  if(atual){ $('#pm-t').onclick=()=>acao('tirar'); $('#pm-d').onclick=function(){ if(this.dataset.s) acao('apagar'); else { this.dataset.s='1'; this.textContent='Confirmar: apagar de vez'; } }; }
}
function render0(){ const p=painel.querySelector('p'); if(p) p.textContent=senhaErro; }
function toast(t){ const d=document.createElement('div'); d.textContent=t; d.style.cssText='position:fixed;left:50%;top:3vh;transform:translateX(-50%);z-index:30;background:#1d1250f0;color:#fff;padding:12px 18px;border-radius:14px;font:800 clamp(16px,2.4vh,26px) Nunito,sans-serif'; document.body.appendChild(d); setTimeout(()=>d.remove(),4000); }
async function acao(tipo){
  const f=atual; if(!f) return; const c=encodeURIComponent(f.caminho);
  try{
    const r = tipo==='tirar'
      ? await fetch(SB.url+'/rest/v1/album_fotos?ano=eq.'+F.ano+'&caminho=eq.'+c,{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=minimal'},hdr()),body:JSON.stringify({telao:false})})
      : await fetch(SB.url+'/rest/v1/album_fotos?ano=eq.'+F.ano+'&caminho=eq.'+c,{method:'DELETE',headers:hdr()});
    if(r.status===401||r.status===403){ setTk(''); aviso='Sessão expirada. Entre de novo.'; return render(); }
    if(!r.ok) throw 0;
    if(tipo==='apagar') await fetch(SB.url+'/storage/v1/object/album/'+f.caminho,{method:'DELETE',headers:hdr()}).catch(()=>{});
    fotos=fotos.filter(x=>x.caminho!==f.caminho); vistas.delete(f.caminho); atual=null;
    aviso=tipo==='tirar'?'Foto tirada do telão (continua no álbum).':'Foto apagada.';
    aberto=false; pausado=false; proxima(); render(); toast(aviso); aviso='';
  }catch(e){ aviso='Não consegui. Tente de novo.'; render(); }
}
document.addEventListener('keydown',e=>{ if(e.key==='m'||e.key==='M'){ if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)) return; aberto=!aberto; if(!aberto){ pausado=false; aviso=''; } render(); } });
render();
})();
