(function(){
const {festa:F, crianca:C} = window.SITE;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = C.slug+':';
const store = {
  get(k,d){try{return JSON.parse(localStorage.getItem(KEY+k))??d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}
};
function fase(){
  let q = new URLSearchParams(location.search).get('fase');
  try{ q = q || sessionStorage.getItem('fase'); }catch(e){}
  if(q==='convite'||q==='recordacoes') return q;
  const fim = new Date(F.data); fim.setDate(fim.getDate()+1); fim.setHours(0,0,0,0);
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
const fotos6 = C.fotos.slice(0,6);
const tit = String(F.subtitulo||'Doutores do ABC 2026'); const mAno = tit.match(/^(.*?)\s*(\d{4})$/); const titTxt = mAno?mAno[1]:tit, titAno = mAno?mAno[2]:'';
const park = `<svg class="park" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fe0"/><stop offset=".55" stop-color="#8fc0ff"/><stop offset="1" stop-color="#d9c6ff"/></linearGradient></defs>
<rect width="400" height="300" fill="url(#sky)"/>
<g fill="#fff" opacity=".85"><ellipse cx="300" cy="70" rx="46" ry="12"/><ellipse cx="325" cy="62" rx="30" ry="12"/><ellipse cx="70" cy="120" rx="40" ry="10"/><ellipse cx="92" cy="113" rx="26" ry="10"/></g>
<g class="fw" fill="none" stroke="#fff" stroke-width="2" opacity=".9"><circle cx="70" cy="150" r="55"/><circle cx="70" cy="150" r="30"/><path d="M70 95V205M15 150H125M31 111L109 189M109 111L31 189"/><path d="M70 150L40 270M70 150L100 270" stroke-width="3"/></g>
<g fill="#ff4fa3" stroke="#d63384"><circle cx="70" cy="95" r="6"/><circle cx="125" cy="150" r="6" fill="#ffd23f"/><circle cx="70" cy="205" r="6"/><circle cx="15" cy="150" r="6" fill="#ffd23f"/><circle cx="109" cy="111" r="6" fill="#2ee6c5"/><circle cx="109" cy="189" r="6" fill="#5b8cff"/><circle cx="31" cy="189" r="6" fill="#2ee6c5"/><circle cx="31" cy="111" r="6" fill="#5b8cff"/></g>
<path d="M240 270 C250 180 290 160 320 215 C345 255 360 120 400 150" fill="none" stroke="#e8415b" stroke-width="5"/><path d="M240 270 C250 190 290 175 320 228 C345 262 360 135 400 165" fill="none" stroke="#2b3f9e" stroke-width="3" opacity=".8"/>
<path d="M0 262 Q120 236 220 258 T400 250 V300 H0Z" fill="#3f9d4e"/><path d="M0 280 Q140 262 260 276 T400 270 V300 H0Z" fill="#2f8a43"/>
<g fill="#ffd23f"><path d="M0 0H400V4H0z" opacity="0"/></g></svg>
<svg class="bunting" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M-5 8Q100 40 205 8T410 8" fill="none" stroke="#fff" stroke-width="1.5"/>${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>{const x=-2+i*35, y=8+Math.sin(i*0.55)*0+ (22*Math.sin(Math.PI*((x+5)/205%1)))*0; const c=['#ffd23f','#e8415b','#2b5fe0','#ffd23f','#2ee6c5'][i%5]; return `<path d="M${x} ${14+Math.abs(Math.sin(x/205*Math.PI))*8} l14 0 l-7 22z" fill="${c}"/>`}).join('')}</svg>`;
const hero = `
<header class="photo-hero" style="--c:${C.cor}">
  ${park}
  <div class="moldura" role="img" aria-label="${esc(C.nome)} — ${esc(F.subtitulo||'')}">
    <div class="tw l"><i></i><b>★</b></div><div class="tw r"><i></i><b>★</b></div>
    <div class="placa"><img src="../../logo.png" alt="UNICA Master"></div>
    <div class="titulo"><span class="t1">${esc(titTxt)}</span></div>
    ${titAno?`<div class="ano"><i>★</i><b>${esc(titAno)}</b><i>★</i></div>`:''}
    <div class="ring"><div class="ph">${fotos6.length
      ? fotos6.map((p,i)=>`<div class="slide${i===0?' on':''}" style="background-image:url('${esc(p)}')"></div>`).join('')
      : `<div class="emojiBg">${C.emoji}</div>`}</div></div>
    <div class="nome" style="--n:${Math.max(6,C.nome.length)}"><b>★</b><span>${esc(C.nome)}</span><b>★</b></div>
  </div>
  <div class="txt">
    <span class="tag">${rec?'Obrigado por visitar o parque':'Ingresso exclusivo'}</span>
    <p>${rec?'Formou-se no ABC':'vai se formar no ABC'} · ${esc(F.escola)}</p>
  </div>
  ${fotos6.length>1?`<div class="dots">${fotos6.map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('')}</div>`:''}
</header>
<nav class="nav2" aria-label="Mapa do parque">${rec
  ? '<a href="#album">Álbum</a>'+(C.musica?'<a href="#musica">Música</a>':'')+'<a href="#cinema">Cinema</a><a href="#carta">Carta</a><a href="#mensagens">Mensagens</a><a href="#futuro">Futuro</a>'
  : '<a href="#cinema">Cinema</a><a href="#programacao">Programação</a>'+(C.musica?'<a href="#musica">Música</a>':'')+'<a href="#ingresso">Ingresso</a><a href="#mensagens">Mensagens</a>'}</nav>`;

const player = !C.musica ? '' : `
<section id="musica"><h2>A música da ${esc(C.nome)}</h2>
  <div class="card"><audio id="aud" src="${esc(C.musica)}" controls preload="none" style="width:100%"></audio>
  <div style="text-align:center;margin-top:10px;font-weight:800">${esc(C.letra.join(' · '))}</div></div></section>`;

const cinema = (titulo)=>`<section id="cinema"><h2>${titulo}</h2>
  <div class="cinema">${bulbs('t')}
    <div class="video">${C.video
      ? `<video controls playsinline ${F.videoPoster?`poster="${esc(F.videoPoster)}"`:''} src="${esc(C.video)}"></video>`
      : `<div class="ph"><div class="play">▶</div><p>O vídeo da ${esc(C.nome)} entra aqui</p></div>`}</div>
  </div></section>`;

const uploader = `<label class="dropzone" for="up">Tirou fotos ou vídeos? Envie para o álbum<small>Protótipo: a foto fica só no seu aparelho.</small></label><input type="file" id="up" accept="image/*,video/*" multiple hidden>`;

const programacao = !(F.eventos||[]).length ? '' : `<section id="programacao"><h2>Programação do ABC</h2>
  <div class="prog">${F.eventos.map(e=>{const q=parte(e.quando);return `<article class="evt ${esc(e.cor||'pink')}${e.destaque?' main':''}">
    <div class="when"><b>${q.d}</b><span>${q.m}</span><em>${esc(q.sem)}</em></div>
    <div class="what"><h3>${esc(e.titulo)}</h3>${e.sub?`<p class="s">${esc(e.sub)}</p>`:''}<p>${esc(e.texto)}</p><p class="h">às ${q.h}</p></div></article>`}).join('')}</div></section>`;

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
  ${player}
</div>`;

// ---------- Recordações ----------
const marks=['★','✦','♥','✺','☺','✿'];
const album = C.fotos.length
  ? C.fotos.map(p=>`<div class="tile"><img src="${esc(p)}" alt="Foto de ${esc(C.nome)}" loading="lazy"></div>`).join('')
  : marks.map((m,i)=>`<div class="tile"><div class="ph" style="background:linear-gradient(135deg,${['#FF4FA3','#5B8CFF','#2EE6C5'][i%3]},${C.cor})">${m}</div></div>`).join('');
const recordacoes = `
<div class="wrap">
  <section><p class="sub">O dia no Dream Park foi mágico. Aqui ficam guardadas as lembranças da ${esc(C.nome)}.</p></section>
  <section id="album"><h2>Álbum do parque</h2>${uploader}<div class="album" id="mural">${album}</div></section>
  ${player}
  ${cinema('Relembre o convite')}
  <section id="carta"><h2>Palavras da professora</h2><div class="letter">${esc(C.recado||('Em breve, uma mensagem especial da professora para '+C.nome+'.'))}</div></section>
  ${msgSec}
  <section id="futuro" class="future"><h2>Ingresso para o futuro</h2>
    <div class="ticket"><div class="main"><small>Cápsula do tempo</small><h3>${esc(C.nome)}</h3>
      <p class="ev">Válido no 18º aniversário</p><p class="where">Mensagens guardadas com carinho para serem abertas no futuro.</p></div>
      <div class="stub"><b>Dream Park<br>${ano}</b><div class="bar"></div></div></div></section>
</div>`;

$('#app').innerHTML = hero + (rec ? recordacoes : convite);

$('#debug').innerHTML = `Ver: <a href="#" data-f="convite">${f==='convite'?'<b>convite</b>':'convite'}</a><a href="#" data-f="recordacoes">${f==='recordacoes'?'<b>recordações</b>':'recordações'}</a>`;
$('#debug').onclick = e=>{ const a=e.target.closest('a[data-f]'); if(!a) return; e.preventDefault(); try{sessionStorage.setItem('fase',a.dataset.f)}catch(x){} location.reload(); };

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
  $('#up').onchange=e=>{[...e.target.files].forEach(file=>{const u=URL.createObjectURL(file);const el=document.createElement('div');el.className='tile';
    el.innerHTML=file.type.startsWith('video')?`<video src="${u}" controls playsinline></video>`:`<img src="${u}" alt="Foto enviada">`;$('#mural').prepend(el);});};
}
})();
