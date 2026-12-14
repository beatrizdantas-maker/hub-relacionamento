(async function(){
const {festa:F, crianca:C} = window.SITE;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = C.slug+':';
const store = {
  get(k,d){try{return JSON.parse(localStorage.getItem(KEY+k))??d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}
};
// Momento em que o convite vira o álbum: definido na área admin (banco); sem banco ou sem valor, usa o dia seguinte à festa.
let virada = null;
if(F.supabase && F.supabase.url && F.supabase.anonKey){
  try{ const ac=new AbortController(), t=setTimeout(()=>ac.abort(),2500);
    const r=await fetch(`${F.supabase.url}/rest/v1/configuracao_site?select=virada&ano=eq.${F.ano}`,{headers:{apikey:F.supabase.anonKey,Authorization:'Bearer '+F.supabase.anonKey},signal:ac.signal}); clearTimeout(t);
    if(r.ok){ const j=await r.json(); if(j[0]&&j[0].virada) virada=new Date(j[0].virada); } }catch(e){}
}
function fase(){
  let q = new URLSearchParams(location.search).get('fase');
  if(q==='convite'||q==='recordacoes') return q;
  let fim = virada;
  if(!fim || isNaN(fim)){ fim = new Date(F.data); fim.setDate(fim.getDate()+1); fim.setHours(0,0,0,0); }
  return new Date() >= fim ? 'recordacoes' : 'convite';
}
const f = fase(), rec = f==='recordacoes';
const D = new Date(F.data);
const MESES=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
const parte = s => ({d:+s.slice(8,10), m:MESES[+s.slice(5,7)-1], h:s.slice(11,16).replace(/^0/,'').replace(':','h').replace(/h00$/,'h'), sem:new Date(s.slice(0,10)+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long'}).split('-')[0]});
const PD = parte(F.data);
const dia = PD.d, mes = PD.m, semana = PD.sem, hora = PD.h;
const ano = +F.data.slice(0,4);
const bulbs = (cls='') => `<div class="bulbs ${cls}" aria-hidden="true"></div><div class="bulbs b2 ${cls}" aria-hidden="true"></div>`;

// roda-gigante decorativa
const wheel = (()=>{
  const cols=['#FF4FA3','#FFD23F','#2EE6C5','#5B8CFF']; let sp='',g='';
  for(let i=0;i<12;i++){const a=i*Math.PI/6,x=(100+Math.cos(a)*80).toFixed(1),y=(100+Math.sin(a)*80).toFixed(1);
    sp+=`<line x1="100" y1="100" x2="${x}" y2="${y}"/>`; g+=`<circle cx="${x}" cy="${y}" r="7" fill="${cols[i%4]}"/>`;}
  return `<svg class="wheel" viewBox="0 0 200 240" aria-hidden="true"><g class="spin" stroke-width="2.5"><circle cx="100" cy="100" r="80"/><circle cx="100" cy="100" r="46"/>${sp}${g}</g><path d="M100 100 L62 236 M100 100 L138 236" stroke-width="4"/></svg>`;
})();

// ---------- Hero ----------
const fotos6 = C.fotos.filter(p=>!/-\d-[a-z]/i.test(p)).slice(0,6); // o hero usa só as fotos da criança, não as artes do álbum
const hero = `
<header class="photo-hero" style="--c:${C.cor}">
  <div class="palco" role="img" aria-label="${esc(C.nome)} — ${esc(F.subtitulo||'Doutores do ABC')}">
    <div class="stage">
      <div class="ph">${fotos6.length
        ? fotos6.map((p,i)=>`<div class="slide${i===0?' on':''}" style="background-image:url('${esc(p)}');${i===0&&C.foco!=null?(typeof C.foco==='object'?`background-size:${C.foco.z}% auto;background-position:${C.foco.x}% ${C.foco.y}%`:`background-position:center ${C.foco}%`):''}"></div>`).join('')
        : `<div class="emojiBg">${C.emoji}</div>`}</div>
      <img class="art" src="../../moldura.webp" alt="" aria-hidden="true">
      <div class="nome" style="--n:${Math.max(6,C.nome.length)}"><span>${esc(C.nome)}</span></div>
    </div>
  </div>
  <div class="txt">
    <span class="tag">${rec?'Obrigado por visitar o parque':'Ingresso exclusivo'}</span>
    <p>${rec?'Formou-se no ABC':'vai se formar no ABC'} · ${esc(F.escola)}</p>
  </div>
  ${fotos6.length>1?`<div class="dots">${fotos6.map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('')}</div>`:''}
</header>
<nav class="nav2" aria-label="Mapa do parque">${rec
  ? (C.introducao?'<a href="#apresentacao">Apresentação</a>':'')+'<a href="#album">Álbum</a>'+(C.musica?'<a href="#musica">Música</a>':'')+'<a href="#carta">Carta</a><a href="#mensagens">Mensagens</a><a href="#videos">Vídeos</a>'
  : '<a href="#cinema">Cinema</a><a href="#programacao">Programação</a><a href="#ingresso">Ingresso</a><a href="#mensagens">Mensagens</a>'}</nav>`;

const player = !C.musica ? '' : `
<section id="musica"><h2>A música da ${esc(C.nome)}</h2>
  <div class="card"><p style="text-align:center;margin:0 0 10px;font-weight:700">🎵 Uma música feita especialmente para ${esc(C.nome)}</p>
  <audio id="aud" src="${esc(C.musica)}" controls preload="none" style="width:100%"></audio>
  <p style="text-align:center;margin:12px 0 0"><a href="${esc(C.musica)}" download="Musica-${esc(C.nome)}.mp3" style="color:inherit;font-weight:800">⬇ Baixar a música</a></p></div></section>`;

const cinema = (titulo)=>`<section id="cinema"><h2>${titulo}</h2>
  <div class="cinema">${bulbs('t')}
    <div class="video">${(C.video||F.videoCinema)
      ? `<video controls playsinline preload="metadata" ${(C.videoPoster||F.videoPoster)?`poster="${esc(C.videoPoster||F.videoPoster)}"`:''} src="${esc(C.video||F.videoCinema)}"></video>`
      : `<div class="ph"><div class="play">▶</div><p>O vídeo da ${esc(C.nome)} entra aqui</p></div>`}</div>
  </div></section>`;


const programacao = !(F.eventos||[]).length ? '' : `<section id="programacao"><h2>Programação do ABC</h2>
  <div class="prog">${F.eventos.map(e=>{const q=parte(e.quando);return `<article class="evt ${esc(e.cor||'pink')}${e.destaque?' main':''}${e.convite?' click':''}"${e.convite?` role="button" tabindex="0" data-conv="${esc(e.convite)}" aria-label="Ver o convite: ${esc(e.titulo)}"`:''}>
    <div class="when"><b>${q.d}</b><span>${q.m}</span><em>${esc(q.sem)}</em></div>
    <div class="what"><h3>${esc(e.titulo)}</h3>${e.sub?`<p class="s">${esc(e.sub)}</p>`:''}<p>${esc(e.texto)}</p><p class="h">às ${q.h}</p>${e.convite?'<p class="ver">🎟️ Toque para ver o seu convite</p>':''}</div></article>`}).join('')}</div></section>`;

const msgSec = `<section id="mensagens"><h2>Deixe uma mensagem para ${esc(C.nome)}</h2>
  <form class="card" id="fmMsg"><label for="mnome">Seu nome</label><input id="mnome" name="nome" maxlength="80" required autocomplete="name">
  <label for="mtexto">Sua mensagem</label><textarea id="mtexto" name="texto" rows="4" maxlength="600" required></textarea>
  <input type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
  <p class="err" id="merr" role="alert"></p><p class="okmsg" id="mok" role="status"></p>
  <div class="row" style="justify-content:flex-start"><button class="btn" type="submit">Enviar mensagem</button></div>
  <p class="priv">Seu recado aparece aqui na hora. Por segurança, não use links, e-mails ou telefones.</p></form>
  <div id="msgs" style="margin-top:14px"></div></section>`;

// ---------- Convite ----------
const convite = `
<div class="wrap">
  <section class="invline"><p class="big">${esc((F.convite||{}).titulo||'')}</p><p>${esc((F.convite||{}).texto||'')}</p></section>
  <section class="gate"><small>${esc((F.contagem||{}).rotulo||'Os portões abrem em')}</small><div class="count" id="count"></div></section>
  ${cinema('Cinema do parque')}
  ${programacao}
  <section id="ingresso"><h2>Seu ingresso</h2>
    <div class="ticket">
      <div class="main">
        <small>Admit one · Ingresso VIP</small>
        <h3>${esc(C.nome)}</h3>
        <p class="ev">${esc(F.evento||'Formatura do ABC')}${F.subtitulo?' · '+esc(F.subtitulo):''}</p>
        <dl>
          <div><dt>Data</dt><dd>${dia} ${mes}</dd></div>
          <div><dt>Portões</dt><dd>${hora}</dd></div>
          <div><dt>Dia</dt><dd>${esc(semana.split('-')[0])}</dd></div>
        </dl>
        <p class="where"><b>${esc(F.local)}</b>${F.endereco?'<br>'+esc(F.endereco):''}</p>
      </div>
      <div class="stub"><b>${esc(F.escola)}<br>${ano}</b><div class="bar"></div></div>
    </div>
    <div class="row">
      ${F.mapsUrl?`<a class="btn" href="${esc(F.mapsUrl)}" target="_blank" rel="noopener">Como chegar</a>`:''}
      <a class="btn alt" id="ics" href="#">Salvar no calendário</a>
      <a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Venha para o Baile de Formatura do ABC da '+C.nome+'! '+location.href)}">Compartilhar</a>
    </div>
  </section>
  ${msgSec}
</div>`;

// ---------- Recordações ----------
const marks=['★','✦','♥','✺','☺','✿'];
const sbH = F.supabase ? {apikey:F.supabase.anonKey, Authorization:'Bearer '+F.supabase.anonKey} : null;
async function sget(q){ if(!sbH) return []; try{ const ac=new AbortController(), t=setTimeout(()=>ac.abort(),3000); const r=await fetch(`${F.supabase.url}/rest/v1/${q}`,{headers:sbH,signal:ac.signal}); clearTimeout(t); return r.ok?await r.json():[]; }catch(e){ return []; } }
let cartaTxt = C.recado||'', albumDb = [];
if(rec){
  const sl=encodeURIComponent(C.slug);
  const [cr,ar] = await Promise.all([sget(`cartas_professora?select=texto&ano=eq.${F.ano}&crianca_slug=eq.${sl}`), sget(`album_fotos?select=caminho&ano=eq.${F.ano}&crianca_slug=eq.${sl}&order=criado_em.asc`)]);
  if(cr[0]&&cr[0].texto) cartaTxt=cr[0].texto;
  albumDb = ar.map(x=>`${F.supabase.url}/storage/v1/object/public/album/${x.caminho}`);
}
const legFoto = p => /-capa-do-livro\./.test(p) ? 'Meu livro' : /turma-\d+\.[a-z]+$/i.test(p) ? 'Minha turma' : '';
const tilesHtml = arr => arr.map(p=>`<a class="tile"${legFoto(p)?` data-leg="${legFoto(p)}"`:''} href="${esc(p)}" target="_blank" rel="noopener"><img src="${esc(p)}" alt="Foto de ${esc(C.nome)}" loading="lazy"></a>`).join('');
const turmaFotos = F.turmaFotos||[];
const albumCfg = {
  meu:  {fotos:C.fotos.concat(turmaFotos), vazio:`As fotos de ${esc(C.nome)} aparecem aqui em breve.`},
  conv: {fotos:albumDb, vazio:'As fotos enviadas pelos convidados aparecem aqui em breve.'}
};
const vidEmbed = v => { const u=v.url||''; let m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if(m) return `<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="${esc(v.titulo||'Vídeo')}" allow="fullscreen" allowfullscreen loading="lazy"></iframe>`;
  m=u.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if(m) return `<iframe src="https://drive.google.com/file/d/${m[1]}/preview" title="${esc(v.titulo||'Vídeo')}" allow="fullscreen" allowfullscreen loading="lazy"></iframe>`;
  return `<video controls playsinline preload="metadata" src="${esc(u)}"></video>`; };
const videosFesta = F.videosFesta||[];
const videosSec = `<section id="videos"><h2>Vídeos da festa</h2>${videosFesta.length
  ? videosFesta.map(v=>`<div class="vfesta"><div class="video">${vidEmbed(v)}</div>${v.titulo?`<p class="vt">${esc(v.titulo)}</p>`:''}</div>`).join('')
  : '<p class="priv">Os vídeos apresentados na festa entram aqui depois da formatura.</p>'}</section>`;
const conviteRec = `<section id="convite"><h2>O convite</h2>
  <div class="invline"><p class="big">${esc((F.convite||{}).titulo||'')}</p><p>${esc((F.convite||{}).texto||'')}</p></div>
  <div class="ticket"><div class="main"><small>Ingresso VIP</small><h3>${esc(C.nome)}</h3>
    <p class="ev">${esc(F.evento||'Formatura do ABC')}${F.subtitulo?' · '+esc(F.subtitulo):''}</p>
    <dl><div><dt>Data</dt><dd>${dia} ${mes}</dd></div><div><dt>Portões</dt><dd>${hora}</dd></div><div><dt>Dia</dt><dd>${esc(semana.split('-')[0])}</dd></div></dl>
    <p class="where"><b>${esc(F.local)}</b></p></div>
    <div class="stub"><b>${esc(F.escola)}<br>${ano}</b><div class="bar"></div></div></div></section>`;

const vidProf = C.videoProfessora ? `<div class="vfesta"><div class="video">${vidEmbed({url:C.videoProfessora,titulo:'Palavras da professora'})}</div></div>` : '';
const introSec = C.introducao ? `<section id="apresentacao"><h2>Minha apresentação</h2><div class="intro">${(C.introducao.match(/[^.!?]+[.!?]+(\s|$)/g)||[C.introducao]).reduce((g,f,i)=>{ if(i%3===0) g.push(''); g[g.length-1]+=f; return g; },[]).map(p=>`<p>${esc(p.trim())}</p>`).join('')}</div></section>` : '';
const cartaSec = `<section id="carta"><h2>Palavras da professora</h2>${vidProf||`<p class="priv">Em breve, um vídeo especial da professora para ${esc(C.nome)}.</p>`}</section>`;
const recordacoes = `
<div class="wrap">
  ${introSec}
  <section><p class="sub">Aqui ficam guardadas as lembranças de ${esc(C.nome)} na formatura do ABC.</p></section>
  <section id="album"><h2>Álbum</h2>
    <div class="albcards" id="albcards">
      <button type="button" class="albcard" data-alb="meu"><span class="ic" aria-hidden="true">🎓</span><b>Meu álbum do ABC</b><small>${albumCfg.meu.fotos.length} foto${albumCfg.meu.fotos.length===1?'':'s'}</small></button>
      <button type="button" class="albcard" data-alb="conv"><span class="ic" aria-hidden="true">🎉</span><b>Álbum dos convidados</b><small>${albumCfg.conv.fotos.length} foto${albumCfg.conv.fotos.length===1?'':'s'}</small></button>
    </div>
    <div id="albpanel" hidden><button type="button" class="albback" id="albback">← Voltar aos álbuns</button><h3 id="albtit" class="albtit"></h3><p id="albenv" hidden style="margin:12px 0 0"><a class="albback" href="../enviar-foto/" style="display:inline-block;text-decoration:none">📸 Enviar mais fotos</a></p><div class="album" id="mural"></div></div></section>
  ${player}
  ${cartaSec}
  ${msgSec}
  ${videosSec}
</div>`;

$('#app').innerHTML = hero + (rec ? recordacoes : convite);

// ---------- álbum em dois: meu álbum do ABC e álbum dos convidados ----------
if(rec){
  const cards=$('#albcards'), painel=$('#albpanel');
  const abrir=k=>{ const c=albumCfg[k]; $('#albtit').textContent=k==='meu'?'Meu álbum do ABC':'Álbum dos convidados';
    $('#mural').innerHTML=c.fotos.length?tilesHtml(c.fotos):`<p class="priv" style="column-span:all">${c.vazio}</p>`;
    $('#albenv').hidden = k!=='conv';
    cards.hidden=true; painel.hidden=false; $('#album').scrollIntoView({behavior:'smooth',block:'start'}); };
  document.querySelectorAll('.albcard').forEach(b=>b.onclick=()=>abrir(b.dataset.alb));
  $('#albback').onclick=()=>{ painel.hidden=true; cards.hidden=false; };
}
// ---------- fotos do álbum e da turma: abrem numa janela com botão Fechar (em vez de abrir outra aba sem volta) ----------
document.addEventListener('click', ev=>{
  const a=ev.target.closest('#mural a.tile, .turma a'); if(!a) return;
  ev.preventDefault();
  const ov=document.createElement('div'); ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Foto ampliada');
  ov.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(8,6,30,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px';
  const fechar=()=>{ ov.remove(); document.removeEventListener('keydown',tecla); document.body.style.overflow=''; };
  const tecla=e=>{ if(e.key==='Escape') fechar(); };
  ov.innerHTML=`<img src="${esc(a.href)}" alt="" style="max-width:100%;max-height:78vh;object-fit:contain;border-radius:10px"><div style="display:flex;gap:12px"><a href="${esc(a.href)}" download style="padding:12px 20px;border-radius:999px;background:#ffd23f;color:#1b1450;font-weight:800;text-decoration:none">⬇ Baixar</a><button type="button" style="padding:12px 24px;border-radius:999px;border:0;background:#fff;color:#1b1450;font-weight:800;font-size:1rem;cursor:pointer">✕ Fechar</button></div>`;
  ov.querySelector('button').onclick=fechar; ov.addEventListener('click',e=>{ if(e.target===ov) fechar(); });
  document.addEventListener('keydown',tecla); document.body.style.overflow='hidden'; document.body.appendChild(ov);
});


// ---------- mensagens para a criança (aparecem só depois de aprovadas na área admin) ----------
const SB = F.supabase && F.supabase.url && F.supabase.anonKey ? F.supabase : null;
const HD = SB ? {apikey:SB.anonKey, Authorization:'Bearer '+SB.anonKey} : null;
async function listarMsgs(){
  let m=[];
  if(SB){ try{ const r=await fetch(`${SB.url}/rest/v1/mensagens_crianca?select=nome,texto,criado_em&ano=eq.${F.ano}&crianca_slug=eq.${encodeURIComponent(C.slug)}&aprovada=eq.true&order=criado_em.desc&limit=100`,{headers:HD}); if(r.ok) m=await r.json(); }catch(e){} }
  else m=store.get('msgs',[]).slice().reverse();
  $('#msgs').innerHTML = m.length ? m.map(x=>`<div class="msg"><b>${esc(x.nome)}</b><br>${esc(x.texto)}</div>`).join('') : '<p class="priv">Seja a primeira pessoa a deixar uma mensagem.</p>';
}
listarMsgs();
$('#fmMsg').onsubmit = async e=>{
  e.preventDefault(); const fd=Object.fromEntries(new FormData(e.target)); const err=$('#merr'), ok=$('#mok'); err.textContent=''; ok.textContent='';
  if(fd.site) return;
  const nome=(fd.nome||'').trim(), texto=(fd.texto||'').trim();
  if(!nome||!texto){ err.textContent='Preencha seu nome e a mensagem.'; return; }
  let ult=0; try{ ult=+localStorage.getItem(KEY+'ult')||0; }catch(x){}
  if(Date.now()-ult<20000){ err.textContent='Aguarde alguns segundos para enviar outra mensagem.'; return; }
  const btn=e.target.querySelector('button[type=submit]'); btn.disabled=true;
  try{
    if(SB){
      const r=await fetch(SB.url+'/functions/v1/enviar-mensagem',{method:'POST',headers:{...HD,'Content-Type':'application/json'},body:JSON.stringify({ano:F.ano,crianca_slug:C.slug,nome,texto})});
      let j={}; try{ j=await r.json(); }catch(x){}
      if(!r.ok && !j.mensagem) throw new Error('http '+r.status);
      if(j.status==='recusada'||j.status==='limite'){ err.textContent=j.mensagem||'Sua mensagem não pôde ser publicada.'; btn.disabled=false; return; }
      ok.textContent=j.mensagem||'Mensagem enviada!';
      if(j.status==='publicada') listarMsgs();
    } else {
      const m=store.get('msgs',[]); m.push({nome,texto}); store.set('msgs',m); listarMsgs();
      ok.textContent='Mensagem salva (modo demonstração).';
    }
    e.target.reset(); try{ localStorage.setItem(KEY+'ult',String(Date.now())); }catch(x){}
  }catch(x){ err.textContent='Não conseguimos enviar agora. Tente de novo em instantes.'; }
  btn.disabled=false;
};

// ---------- convite individual (abre ao tocar no evento da programação) ----------
(function(){
  const fs0 = C.fotos && C.fotos[0];
  const fc = C.foco;
  const bg = fs0 ? `background-image:url('${esc(fs0)}');`+(fc!=null?(typeof fc==='object'?`background-size:${fc.z}% auto;background-position:${fc.x}% ${fc.y}%`:`background-position:center ${fc}%`):'') : '';
  let m = null;
  function abrir(img){
    fechar();
    m = document.createElement('div'); m.className='modal'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-label','Convite de '+C.nome);
    m.innerHTML = `<button class="mx" type="button" aria-label="Fechar">✕</button><div class="cv"><div class="cph">${fs0?`<div class="cs" style="${bg}"></div>`:`<div class="cs emo">${C.emoji}</div>`}</div><img class="cart" src="${esc(img)}" alt=""><div class="cnome" style="--n:${Math.max(6,C.nome.length)}"><span>${esc(C.nome)}</span></div></div>`;
    m.addEventListener('click',e=>{ if(!e.target.closest('.cv')) fechar(); });
    document.body.appendChild(m); document.body.style.overflow='hidden'; m.querySelector('.mx').focus();
  }
  function fechar(){ if(m){ m.remove(); m=null; document.body.style.overflow=''; } }
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') fechar(); });
  document.querySelectorAll('.evt[data-conv]').forEach(el=>{
    const go=()=>abrir(el.dataset.conv.startsWith('http')?el.dataset.conv:'../../'+el.dataset.conv);
    el.addEventListener('click',go); el.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } });
  });
})();

const slides=[...document.querySelectorAll('.slide')], dots=[...document.querySelectorAll('.dots i')];
if(slides.length>1 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  let i=0; setInterval(()=>{ slides[i].classList.remove('on'); dots[i].classList.remove('on'); i=(i+1)%slides.length; slides[i].classList.add('on'); dots[i].classList.add('on'); },4500);
}

if(!rec){
  const alvo=new Date((F.contagem||{}).quando||F.data).getTime();
  const tick=()=>{const d=Math.max(0,alvo-Date.now()),dd=Math.floor(d/864e5),hh=Math.floor(d%864e5/36e5),mm=Math.floor(d%36e5/6e4);
    $('#count').innerHTML=[['dias',dd],['horas',hh],['min',mm]].map(([l,v])=>`<div><strong>${v}</strong><span>${l}</span></div>`).join('');};
  tick(); setInterval(tick,30000);
  $('#ics').onclick=e=>{e.preventDefault();
    const en=new Date(D.getTime()+3*36e5),g=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const ics=`BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:${F.evento||'Formatura do ABC'} - ${C.nome}\nDTSTART:${g(D)}\nDTEND:${g(en)}\nLOCATION:${F.local}${F.endereco?' - '+F.endereco:''}\nEND:VEVENT\nEND:VCALENDAR`;
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='dream-park.ics';a.click();};
}else{
  void 0;
}
})();
