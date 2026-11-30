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
const dataLonga = new Date(F.data).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const hora = new Date(F.data).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const c2 = C.cor+'99';

// ---------- Hero com as fotos da criança ----------
const hero = `
<header class="photo-hero" style="--c:${C.cor};--c2:${c2}">
  ${C.fotos.length
    ? C.fotos.slice(0,6).map((p,i)=>`<div class="slide${i===0?' on':''}" style="background-image:url('${esc(p)}')"></div>`).join('')
    : `<div class="emojiBg">${C.emoji}</div>`}
  <div class="txt">
    <span class="pill">🎓 ${rec?'Obrigado por celebrar!':'Você está convidado'}</span>
    <h1>${esc(C.nome)}</h1>
    <p>${rec?`Formou-se no ABC · ${esc(F.escola)}`:`vai se formar no ABC · ${esc(F.escola)}`}</p>
  </div>
  ${C.fotos.length>1?`<div class="dots">${C.fotos.slice(0,6).map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('')}</div>`:''}
</header>
<nav class="nav2">${rec
  ? '<a href="#album">Álbum</a>'+(C.musica?'<a href="#musica">Música</a>':'')+'<a href="#cartinha">Cartinha</a><a href="#mensagens">Mensagens</a><a href="#capsula">Cápsula</a>'
  : '<a href="#video">Vídeo</a>'+(C.musica?'<a href="#musica">Música</a>':'')+'<a href="#detalhes">Festa</a><a href="#presenca">Presença</a>'}</nav>`;

const player = !C.musica ? '' : `
<section id="musica"><h2>🎵 A música da ${esc(C.nome)}</h2>
  <div class="player">${C.musica?`<audio id="aud" src="${esc(C.musica)}" preload="none"></audio>`:''}
    <button id="pl" ${C.musica?'':'disabled'} aria-label="Tocar música">▶</button>
    <div><b>Música de ${esc(C.nome)}</b><small>${C.musica?'Toque para ouvir':'A música exclusiva será publicada em breve'}</small>
    ${C.musica?`<a class="priv" href="${esc(C.musica)}" download>Baixar MP3</a>`:''}</div></div>
  <div class="letra">${esc(C.letra.join('\n'))}</div></section>`;

const videoBlock = (id)=>`<section id="${id}"><h2>${rec?'Relembre o convite':'🎬 Um convite especial'}</h2>
  <div class="video">${C.video
    ? `<video controls playsinline ${F.videoPoster?`poster="${esc(F.videoPoster)}"`:''} src="${esc(C.video)}"></video>`
    : `<div class="ph"><div class="play">▶</div><p>O vídeo do convite da ${esc(C.nome)} entra aqui</p></div>`}</div></section>`;

function uploader(){return `<label class="dropzone" for="up">📸 Toque para enviar fotos e vídeos da festa<small>Protótipo: a foto fica só no seu aparelho.</small></label><input type="file" id="up" accept="image/*,video/*" multiple hidden>`}

// ---------- Convite ----------
const convite = `
<div class="wrap">
  <div class="count" id="count" style="margin-top:22px"></div>
  ${videoBlock('video')}
  ${player}
  <section id="detalhes"><h2>Detalhes da festa</h2>
    <div class="grid g3">
      <div class="card info"><span class="ic">📅</span><div><b>Quando</b><span>${esc(dataLonga)}, às ${hora}</span></div></div>
      <div class="card info"><span class="ic">📍</span><div><b>Onde</b><span>${esc(F.local)}<br>${esc(F.endereco)}</span></div></div>
      <div class="card info"><span class="ic">👗</span><div><b>Traje</b><span>${esc(F.dressCode)}</span></div></div>
    </div>
    <div class="row"><a class="btn" href="${esc(F.mapsUrl)}" target="_blank" rel="noopener">Abrir no Maps</a>
    <a class="btn alt" id="ics" href="#">Adicionar ao calendário</a>
    <a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Venha para a formatura do ABC da '+C.nome+'! '+location.href)}">Compartilhar no WhatsApp</a></div>
  </section>
  <section id="presenca"><h2>Confirme sua presença</h2>
    <form class="card" id="rsvp">
      <label>Seu nome<input name="familia" required></label>
      <div class="two"><label>Adultos<input type="number" name="adultos" min="0" value="2"></label>
      <label>Crianças<input type="number" name="criancas" min="0" value="0"></label></div>
      <label>Alergias ou restrições alimentares<textarea name="restricoes" rows="2"></textarea></label>
      <label class="chk"><input type="checkbox" name="imagem" required> Autorizo o uso da imagem da ${esc(C.nome)} nas fotos e vídeos privados desta página.</label>
      <div class="row"><button class="btn" type="submit">Confirmar presença 🎉</button></div>
      <div id="rsvpOk"></div><p class="priv">🔒 Os dados ficam privados e são vistos só pela família.</p>
    </form></section>
</div>`;

// ---------- Recordações ----------
const placeholders = ['🎓','🎈','🎂','📚','🎉','⭐'];
const album = C.fotos.length
  ? C.fotos.map(p=>`<div class="tile"><img src="${esc(p)}" alt="Foto de ${esc(C.nome)}" loading="lazy"></div>`).join('')
  : placeholders.map((e,i)=>`<div class="tile ${['h1','h2','h3'][i%3]}" style="background:linear-gradient(135deg,${C.cor}88,${C.cor})">${e}</div>`).join('');
const recordacoes = `
<div class="wrap">
  <section><p class="sub" style="margin:0 auto;text-align:center">A formatura foi mágica. Aqui ficam guardadas as lembranças da ${esc(C.nome)}.</p></section>
  <section id="album"><h2>📸 Álbum da ${esc(C.nome)}</h2>${uploader()}<div class="album" id="mural" style="margin-top:14px">${album}</div></section>
  ${player}
  ${videoBlock('video')}
  <section id="cartinha"><h2>💌 Cartinha da professora</h2><div class="card">${esc(C.recado)}</div></section>
  <section id="mensagens"><h2>Mensagens para ${esc(C.nome)}</h2>
    <form class="card" id="fmMsg"><label>Seu nome<input name="nome" required></label>
    <label>Mensagem<textarea name="texto" rows="3" required></textarea></label>
    <div class="row"><button class="btn" type="submit">Enviar 💌</button></div></form>
    <div id="msgs" style="margin-top:14px"></div></section>
  <section id="capsula"><h2>⏳ Cápsula do tempo</h2>
    <div class="capsula"><div class="lock">🔒</div><p><b>Para ${esc(C.nome)} abrir no 18º aniversário</b><br>Mensagens guardadas com carinho para o futuro.</p></div></section>
</div>`;

$('#app').innerHTML = hero + (rec ? recordacoes : convite);
$('#debug').innerHTML = `Ver: <a href="#" data-f="convite">${f==='convite'?'<b>convite</b>':'convite'}</a><a href="#" data-f="recordacoes">${f==='recordacoes'?'<b>recordações</b>':'recordações'}</a>`;
$('#debug').onclick = e=>{ const a=e.target.closest('a[data-f]'); if(!a) return; e.preventDefault(); try{sessionStorage.setItem('fase',a.dataset.f)}catch(x){} location.reload(); };

// carrossel do hero
const slides=[...document.querySelectorAll('.slide')], dots=[...document.querySelectorAll('.dots i')];
if(slides.length>1 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  let i=0; setInterval(()=>{ slides[i].classList.remove('on'); dots[i].classList.remove('on'); i=(i+1)%slides.length; slides[i].classList.add('on'); dots[i].classList.add('on'); },4500);
}
// player
const pl=$('#pl'), au=$('#aud');
if(au&&pl){ pl.onclick=()=>{ au.paused?(au.play(),pl.textContent='⏸'):(au.pause(),pl.textContent='▶'); }; au.onended=()=>pl.textContent='▶'; }

if(!rec){
  const alvo=new Date(F.data).getTime();
  const tick=()=>{const d=Math.max(0,alvo-Date.now()),dd=Math.floor(d/864e5),hh=Math.floor(d%864e5/36e5),mm=Math.floor(d%36e5/6e4);
    $('#count').innerHTML=[['dias',dd],['horas',hh],['min',mm]].map(([l,v])=>`<div><strong>${v}</strong><small>${l}</small></div>`).join('');};
  tick(); setInterval(tick,30000);
  $('#ics').onclick=e=>{e.preventDefault();
    const s=new Date(F.data),en=new Date(s.getTime()+3*36e5),g=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const ics=`BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Formatura do ABC - ${C.nome}\nDTSTART:${g(s)}\nDTEND:${g(en)}\nLOCATION:${F.local} - ${F.endereco}\nEND:VEVENT\nEND:VCALENDAR`;
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='formatura-abc.ics';a.click();};
  $('#rsvp').onsubmit=e=>{e.preventDefault();
    const d=Object.fromEntries(new FormData(e.target));d.em=new Date().toISOString();
    const l=store.get('rsvp',[]);l.push(d);store.set('rsvp',l);
    $('#rsvpOk').innerHTML=`<div class="ok">Presença confirmada! Obrigado, ${esc(d.familia)} 💛<br><small>(Protótipo: salvo só neste aparelho.)</small></div>`;e.target.reset();};
}else{
  const renderMsgs=()=>{const m=store.get('msgs',[]);
    $('#msgs').innerHTML=m.length?m.slice().reverse().map(x=>`<div class="msg"><b>${esc(x.nome)}</b><br>${esc(x.texto)}</div>`).join(''):'<p class="priv">Seja o primeiro a deixar uma mensagem.</p>';};
  renderMsgs();
  $('#fmMsg').onsubmit=e=>{e.preventDefault();const m=store.get('msgs',[]);m.push(Object.fromEntries(new FormData(e.target)));store.set('msgs',m);e.target.reset();renderMsgs();};
  $('#up').onchange=e=>{[...e.target.files].forEach(file=>{const u=URL.createObjectURL(file);const el=document.createElement('div');el.className='tile';
    el.innerHTML=file.type.startsWith('video')?`<video src="${u}" controls playsinline style="width:100%"></video>`:`<img src="${u}" alt="Foto enviada">`;$('#mural').prepend(el);});};
}
})();
