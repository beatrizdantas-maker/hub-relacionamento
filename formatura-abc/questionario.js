(function(){
const {festa:F, criancas:K} = window.SITE; const STEPS = window.PERGUNTAS;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const SB = F.supabase && F.supabase.url && F.supabase.anonKey ? F.supabase : null;
const P = 'abc'+F.ano+':';
const store = {
  get(k,d){try{return JSON.parse(localStorage.getItem(P+k))??d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(P+k,JSON.stringify(v))}catch(e){}},
  del(k){try{localStorage.removeItem(P+k)}catch(e){}}
};
const byslug = s => K.find(c=>c.slug===s);
let sel = byslug(new URLSearchParams(location.search).get('c')||'') ? new URLSearchParams(location.search).get('c') : store.get('sel',null);
if(sel && !byslug(sel)) sel = null;
let step = sel ? Math.min(store.get('step:'+sel,0), STEPS.length-1) : -1;
let data = sel ? store.get('draft:'+sel,{}) : {};

function head(nome){
  return `<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Surpresas da Escola para o ABC 2026</span>
  <h1>${nome?esc(nome):'Conte sobre seu filho'}</h1>
  <p class="sub">A Escola está preparando surpresas para as crianças e quer conhecê-las por quem mais as conhece: vocês. Responda no seu tempo; tudo é salvo neste aparelho enquanto você escreve.</p></header>`;
}
function stamps(){
  return `<ol class="stamps" aria-label="Progresso">${STEPS.map((s,i)=>`<li class="${i<step?'done':i===step?'now':''}"><span>${i<step?'★':i+1}</span></li>`).join('')}</ol>`;
}
// ---------- escolha da criança (digitar o nome) ----------
function chooser(){
  $('#app').innerHTML = `${head()}<div class="wrap"><section class="card fstep">
    <h2>Quem é seu filho(a)?</h2>
    <label for="busca">Digite o nome da criança</label>
    <div class="combo"><input id="busca" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="opts" placeholder="Comece a digitar…">
    <ul id="opts" class="opts" role="listbox" hidden></ul></div>
    <p class="priv" id="hint">São ${K.length} crianças na lista. Não achou o nome? Fale com a escola.</p>
  </section></div>`;
  const inp=$('#busca'), ul=$('#opts');
  const show=()=>{
    const q=norm(inp.value.trim()); if(!q){ul.hidden=true;inp.setAttribute('aria-expanded','false');return;}
    const m=K.filter(c=>norm(c.nome).split(' ').some(w=>w.startsWith(q))||norm(c.nome).includes(q)).slice(0,8);
    ul.innerHTML = m.length ? m.map(c=>`<li role="option" tabindex="0" data-s="${esc(c.slug)}"><span class="em">${c.emoji}</span>${esc(c.nome)}</li>`).join('') : '<li class="none">Nenhuma criança com esse nome.</li>';
    ul.hidden=false; inp.setAttribute('aria-expanded','true');
  };
  const pick=li=>{ if(!li||!li.dataset.s) return; sel=li.dataset.s; store.set('sel',sel); data=store.get('draft:'+sel,{}); step=store.get('enviada:'+sel,null)?0:0; render(); scrollTo(0,0); };
  inp.oninput=show; inp.onfocus=show;
  ul.onclick=e=>pick(e.target.closest('li'));
  ul.onkeydown=e=>{ if(e.key==='Enter') pick(e.target.closest('li')); };
}
// ---------- perguntas ----------
function field(c){
  const v=esc(data[c.id]||''); const lab=`<label for="${c.id}">${esc(c.q)}${c.req?' <span class="req">*</span>':''}</label>`;
  return c.t==='t' ? `${lab}<input id="${c.id}" name="${c.id}" value="${v}" autocomplete="off">` : `${lab}<textarea id="${c.id}" name="${c.id}" rows="${c.big?6:3}">${v}</textarea>`;
}
function render(){
  if(!sel) return chooser();
  const ch=byslug(sel);
  if(store.get('enviada:'+sel,null)) return thanks(ch);
  const s=STEPS[step];
  $('#app').innerHTML = `${head(ch.nome)}<div class="wrap">
  <p class="chosen"><span>${ch.emoji} ${esc(ch.nome)}</span> <button type="button" class="link" id="trocar">trocar criança</button></p>
  ${stamps()}
  <form class="card fstep" id="f" novalidate><h2>${esc(s.titulo)}</h2>
    ${s.campos.map(field).join('')}
    ${s.final?`<label class="chk" for="ok"><input id="ok" type="checkbox" ${data._ok?'checked':''}> Autorizo a Escola e a organização da festa a usar estas respostas, de forma privada, para preparar surpresas e lembranças para ${esc(ch.nome)}.</label>`:''}
    <p class="err" id="err" role="alert"></p>
    <div class="row">${step>0?'<button class="btn alt" type="button" id="back">Voltar</button>':''}<button class="btn" type="submit">${s.final?'Enviar respostas':'Próximo carimbo'}</button></div>
    <p class="priv" style="text-align:center">Etapa ${step+1} de ${STEPS.length} · Privado: só a organização vê.</p></form></div>`;
  const f=$('#f');
  f.oninput=e=>{const t=e.target; if(t.id==='ok') data._ok=t.checked; else data[t.id]=t.value; store.set('draft:'+sel,data);};
  $('#trocar').onclick=()=>{ sel=null; store.del('sel'); render(); };
  if($('#back')) $('#back').onclick=()=>{step--;store.set('step:'+sel,step);render();scrollTo(0,0);};
  f.onsubmit=e=>{e.preventDefault();
    const miss=s.campos.find(c=>c.req&&!(data[c.id]||'').trim());
    if(miss){$('#err').textContent='Preencha: '+miss.q;$('#'+miss.id).focus();return;}
    if(s.final){ if(!data._ok){$('#err').textContent='Marque a autorização para enviar.';return;} return enviar(ch); }
    step++;store.set('step:'+sel,step);render();scrollTo(0,0);};
}
async function enviar(ch){
  const respostas={}; STEPS.forEach(s=>s.campos.forEach(c=>{ if(c.id!=='respondente') respostas[c.id]=(data[c.id]||'').trim(); }));
  const row={ano:F.ano,crianca_slug:ch.slug,crianca_nome:ch.nome,respondente:(data.respondente||'').trim(),respostas};
  const btn=$('#f button[type=submit]'); btn.disabled=true; btn.textContent='Enviando…';
  try{
    if(SB){
      const r=await fetch(SB.url+'/rest/v1/fichas_respostas',{method:'POST',headers:{apikey:SB.anonKey,Authorization:'Bearer '+SB.anonKey,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row)});
      if(!r.ok) throw new Error('http '+r.status);
    } else { // modo demonstração: guarda só neste aparelho
      const l=store.get('fichas',[]); l.push({...row,criado_em:new Date().toISOString()}); store.set('fichas',l);
    }
    store.set('enviada:'+sel,{respondente:row.respondente,em:new Date().toISOString()});
    store.del('draft:'+sel); store.del('step:'+sel); render(); scrollTo(0,0);
  }catch(err){
    btn.disabled=false; btn.textContent='Enviar respostas';
    $('#err').textContent='Não conseguimos enviar agora. Suas respostas continuam salvas; tente de novo em instantes.';
  }
}
function thanks(ch){
  const e=store.get('enviada:'+sel,{});
  $('#app').innerHTML=`${head(ch.nome).replace(/<p class="sub">.*?<\/p>/s,'')}<div class="wrap">
  <ol class="stamps">${STEPS.map(()=>'<li class="done"><span>★</span></li>').join('')}</ol>
  <section class="card" style="text-align:center"><h2>Passaporte carimbado!</h2>
  <p>Obrigado, ${esc(e.respondente||'família')}. As respostas sobre ${esc(ch.nome)} chegaram à Escola.</p>
  ${SB?'':'<p class="priv">(Modo demonstração: salvo só neste aparelho.)</p>'}
  <div class="row"><button class="btn alt" id="outro" type="button">Responder para outro filho</button></div></section></div>`;
  $('#outro').onclick=()=>{sel=null;store.del('sel');render();scrollTo(0,0);};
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
carregarNomes().then(render);
})();
