(function(){
const F = window.FESTA, K = window.CRIANCAS;
const $ = (s,r=document)=>r.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};

// ---------- Fase (convite × recordações) ----------
function fase(){
  const q = new URLSearchParams(location.search).get('fase');
  if(q==='convite'||q==='recordacoes') return q;
  const fim = new Date(F.data); fim.setDate(fim.getDate()+1); fim.setHours(0,0,0,0);
  return new Date() >= fim ? 'recordacoes' : 'convite';
}
const dataLonga = new Date(F.data).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const hora = new Date(F.data).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});

// ---------- Blocos reutilizáveis ----------
function kidsGrid(){
  return `<div class="kids">${K.map(c=>`<a class="kid" href="#/crianca/${c.slug}" style="background:${c.cor}"><i>${c.emoji}</i>${esc(c.nome)}<small>ver página</small></a>`).join('')}</div>`;
}
function tiles(items, cor){
  const h=['h1','h2','h3'];
  return items.map((it,i)=>{ const [e,c]=Array.isArray(it)?it:[it,cor];
    return `<div class="tile ${h[i%3]}" style="background:linear-gradient(135deg,${c}88,${c})">${e}</div>`; }).join('');
}
function uploader(id){
  return `<label class="dropzone" for="${id}">📸 Toque para enviar fotos e vídeos<small>Aparecem aqui assim que forem aprovados. (Protótipo: a foto fica só no seu aparelho.)</small></label>
  <input type="file" id="${id}" accept="image/*,video/*" multiple hidden>`;
}
function bindUploader(id, target){
  const inp = $('#'+id); if(!inp) return;
  inp.onchange = ()=>{
    [...inp.files].forEach(f=>{
      const u = URL.createObjectURL(f);
      const el = document.createElement('div'); el.className='tile';
      el.innerHTML = f.type.startsWith('video') ? `<video src="${u}" controls playsinline style="width:100%"></video>` : `<img src="${u}" alt="Foto enviada">`;
      target.prepend(el);
    });
  };
}

// ---------- Página: Convite ----------
function viewConvite(){
  const video = F.videoConvite
    ? `<video controls playsinline ${F.videoPoster?`poster="${esc(F.videoPoster)}"`:''} src="${esc(F.videoConvite)}"></video>`
    : `<div class="ph"><div class="play">▶</div><p>O vídeo do convite entra aqui</p></div>`;
  app.innerHTML = `
  <div class="hero">
    <span class="pill">🎓 Você está convidado</span>
    <h1>${esc(F.titulo)} <em>${esc(F.escola)}</em></h1>
    <p class="sub">A turma do ${esc(F.turma)} aprendeu o ABC e agora vai se formar. Venha celebrar com a gente!</p>
    <div class="video" id="video">${video}</div>
    <div class="count" id="count"></div>
  </div>
  <section><h2>Detalhes da festa</h2>
    <div class="grid g3">
      <div class="card info"><span class="ic">📅</span><div><b>Quando</b><span>${esc(dataLonga)}, às ${hora}</span></div></div>
      <div class="card info"><span class="ic">📍</span><div><b>Onde</b><span>${esc(F.local)}<br>${esc(F.endereco)}</span></div></div>
      <div class="card info"><span class="ic">👗</span><div><b>Traje</b><span>${esc(F.dressCode)}</span></div></div>
    </div>
    <div class="row"><a class="btn" href="${esc(F.mapsUrl)}" target="_blank" rel="noopener">Abrir no Maps</a>
    <a class="btn alt" id="ics" href="#">Adicionar ao calendário</a>
    <a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Venha para a '+F.titulo+'! '+location.href)}">Compartilhar no WhatsApp</a></div>
  </section>
  <section><h2>Confirme sua presença</h2>
    <form class="card" id="rsvp">
      <label>Criança homenageada
        <select name="crianca" required><option value="">Escolha…</option>${K.map(c=>`<option>${esc(c.nome)}</option>`).join('')}</select></label>
      <label>Nome da família / responsável<input name="familia" required></label>
      <div class="two"><label>Adultos<input type="number" name="adultos" min="0" value="2"></label>
      <label>Crianças<input type="number" name="criancas" min="0" value="1"></label></div>
      <label>Alergias ou restrições alimentares<textarea name="restricoes" rows="2"></textarea></label>
      <label class="chk"><input type="checkbox" name="imagem" required> Autorizo o uso da imagem da criança nas fotos e vídeos privados deste site.</label>
      <div class="row"><button class="btn" type="submit">Confirmar presença 🎉</button></div>
      <div id="rsvpOk"></div>
      <p class="priv">🔒 Os dados ficam privados e são vistos só pela organização.</p>
    </form>
  </section>
  <section><h2>A turma</h2><p class="sub" style="margin-left:0">Cada formando tem a sua página, com música exclusiva.</p>${kidsGrid()}</section>`;

  // contagem regressiva
  const alvo = new Date(F.data).getTime();
  const tick = ()=>{
    const el=$('#count'); if(!el) return;
    let d=Math.max(0,alvo-Date.now()), dd=Math.floor(d/864e5), hh=Math.floor(d%864e5/36e5), mm=Math.floor(d%36e5/6e4);
    el.innerHTML=[['dias',dd],['horas',hh],['min',mm]].map(([l,v])=>`<div><strong>${v}</strong><small>${l}</small></div>`).join('');
  }; tick(); const t=setInterval(()=>{ if(!$('#count')) return clearInterval(t); tick(); },30000);
  // calendário .ics
  $('#ics').onclick = e=>{
    e.preventDefault();
    const s=new Date(F.data), en=new Date(s.getTime()+3*36e5), f=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const ics=`BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:${F.titulo}\nDTSTART:${f(s)}\nDTEND:${f(en)}\nLOCATION:${F.local} - ${F.endereco}\nEND:VEVENT\nEND:VCALENDAR`;
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})); a.download='formatura-abc.ics'; a.click();
  };
  // RSVP (protótipo: localStorage)
  $('#rsvp').onsubmit = e=>{
    e.preventDefault();
    const d=Object.fromEntries(new FormData(e.target)); d.em=new Date().toISOString();
    const l=store.get('rsvp',[]); l.push(d); store.set('rsvp',l);
    $('#rsvpOk').innerHTML=`<div class="ok">Presença confirmada! Obrigado, família ${esc(d.familia)} 💛 <br><small>(Protótipo: salvo só neste aparelho.)</small></div>`;
    e.target.reset();
  };
}

// ---------- Página: Recordações ----------
function viewRecordacoes(){
  const todas = K.flatMap(c=>c.fotos.map(f=>[f,c.cor]));
  const msgs = store.get('msgs:geral',[]);
  app.innerHTML = `
  <div class="hero">
    <span class="pill">🎓 ${esc(dataLonga)}</span>
    <h1>Obrigado por celebrar <em>com a gente!</em></h1>
    <p class="sub">A ${esc(F.titulo)} foi mágica. Aqui ficam guardadas as lembranças da turma e de cada formando.</p>
  </div>
  <section><h2>Cada formando, uma história</h2>${kidsGrid()}</section>
  <section><h2>Mural da festa</h2>
    ${uploader('up-geral')}
    <div class="mural" id="mural" style="margin-top:14px">${tiles(todas)}</div>
  </section>
  <section><h2>Relembre o convite</h2>
    <div class="video">${F.videoConvite?`<video controls playsinline src="${esc(F.videoConvite)}"></video>`:`<div class="ph"><div class="play">▶</div><p>Vídeo do convite</p></div>`}</div>
  </section>
  <section><h2>Livro de mensagens da turma</h2>
    <form class="card" id="fmMsg"><label>Seu nome<input name="nome" required></label>
    <label>Mensagem<textarea name="texto" rows="3" required></textarea></label>
    <div class="row"><button class="btn" type="submit">Deixar mensagem 💌</button></div></form>
    <div id="msgs" style="margin-top:14px"></div>
  </section>`;
  bindUploader('up-geral', $('#mural'));
  renderMsgs('geral', $('#msgs'));
  $('#fmMsg').onsubmit = e=>{ e.preventDefault(); addMsg('geral', e.target); renderMsgs('geral',$('#msgs')); };
}
function renderMsgs(chave, el){
  const m = store.get('msgs:'+chave,[]);
  el.innerHTML = m.length ? m.slice().reverse().map(x=>`<div class="msg"><b>${esc(x.nome)}</b><br>${esc(x.texto)}</div>`).join('') : '<p class="priv">Seja o primeiro a deixar uma mensagem.</p>';
}
function addMsg(chave, form){
  const d=Object.fromEntries(new FormData(form)); const m=store.get('msgs:'+chave,[]); m.push(d); store.set('msgs:'+chave,m); form.reset();
}

// ---------- Página: Criança ----------
function viewCrianca(slug){
  const c = K.find(x=>x.slug===slug);
  if(!c){ app.innerHTML='<section><h2>Página não encontrada</h2><a class="btn" href="#/">Voltar</a></section>'; return; }
  const rec = fase()==='recordacoes';
  const audio = c.musica ? `<audio id="aud" src="${esc(c.musica)}" preload="none"></audio>` : '';
  app.innerHTML = `
  <section>
    <a href="#/" class="priv">← Voltar</a>
    <div class="cover" style="background:linear-gradient(135deg,${c.cor},${c.cor}aa);margin-top:10px">
      <div class="big">${c.emoji}</div><h1>${esc(c.nome)}</h1>
      <p style="font-weight:800;margin:6px 0 0">Formando(a) do ABC · ${esc(F.escola)}</p>
    </div>
  </section>
  <section><h2>🎵 A música da ${esc(c.nome)}</h2>
    <div class="player">${audio}
      <button id="pl" ${c.musica?'':'disabled'} aria-label="Tocar música">▶</button>
      <div><b>Música de ${esc(c.nome)}</b><small>${c.musica?'Toque para ouvir':'A música exclusiva será publicada em breve'}</small>
      ${c.musica?`<a class="priv" href="${esc(c.musica)}" download>Baixar MP3</a>`:''}</div>
    </div>
    <div class="letra">${esc(c.letra.join('\n'))}</div>
  </section>
  ${rec?`
  <section><h2>📸 Fotos e vídeos</h2>${uploader('up-'+c.slug)}
    <div class="mural" id="mural" style="margin-top:14px">${tiles(c.fotos,c.cor)}</div></section>
  <section><h2>💌 Cartinha da professora</h2><div class="card">${esc(c.recado)}</div></section>
  <section><h2>Mensagens para ${esc(c.nome)}</h2>
    <form class="card" id="fmMsg"><label>Seu nome<input name="nome" required></label>
    <label>Mensagem<textarea name="texto" rows="3" required></textarea></label>
    <div class="row"><button class="btn" type="submit">Enviar 💌</button></div></form>
    <div id="msgs" style="margin-top:14px"></div></section>
  <section><h2>⏳ Cápsula do tempo</h2>
    <div class="capsula"><div class="lock">🔒</div>
      <p><b>Para ${esc(c.nome)} abrir no 18º aniversário</b><br>Mensagens guardadas com carinho para o futuro.</p></div></section>
  `:`
  <section><div class="card"><b>🎈 Em breve</b><br>Depois da festa, esta página recebe as fotos, os vídeos, as mensagens e a cartinha da professora.</div></section>`}`;
  const pl=$('#pl'), au=$('#aud');
  if(au){ pl.onclick=()=>{ au.paused?(au.play(),pl.textContent='⏸'):(au.pause(),pl.textContent='▶'); }; au.onended=()=>pl.textContent='▶'; }
  if(rec){
    bindUploader('up-'+c.slug, $('#mural'));
    renderMsgs(c.slug,$('#msgs'));
    $('#fmMsg').onsubmit=e=>{e.preventDefault();addMsg(c.slug,e.target);renderMsgs(c.slug,$('#msgs'));};
  }
}

// ---------- Roteador ----------
function route(){
  const h = location.hash.replace(/^#\/?/,'');
  const [p,arg] = h.split('/');
  const f = fase();
  $('#logoTxt').textContent = F.titulo;
  $('#nav').innerHTML = `<a href="#/">${f==='convite'?'Convite':'Recordações'}</a>`;
  document.title = F.titulo + ' · ' + F.escola;
  const dbg=$('#debug'), qs=new URLSearchParams(location.search);
  dbg.innerHTML = `Fase: <b>${f}</b> <a href="?fase=convite${location.hash}">convite</a><a href="?fase=recordacoes${location.hash}">recordações</a>`;
  window.scrollTo(0,0);
  if(p==='crianca') return viewCrianca(arg);
  f==='convite' ? viewConvite() : viewRecordacoes();
}
addEventListener('hashchange', route);
route();
})();
