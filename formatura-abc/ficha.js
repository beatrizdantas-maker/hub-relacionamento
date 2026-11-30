(function(){
const {festa:F, crianca:C} = window.SITE;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = C.slug+':ficha:';
const store = {
  get(k,d){try{return JSON.parse(localStorage.getItem(KEY+k))??d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}
};

// tipo: t = linha curta, a = texto longo
const STEPS = [
  {titulo:'Quem é a criança', campos:[
    {id:'nome_completo', t:'t', req:1, q:'Nome completo da criança'},
    {id:'apelidos', t:'t', q:'Como vocês chamam a criança no dia a dia? (apelidos carinhosos)'},
    {id:'significado_nome', t:'a', q:'Qual é o significado do nome, se souber?'},
    {id:'personalidade', t:'a', q:'Como você descreveria a personalidade da criança em poucas palavras?'},
  ]},
  {titulo:'O coração da família', campos:[
    {id:'derrete_coracao', t:'a', q:'O que ela faz que derrete o coração da família?'},
    {id:'comportamentos', t:'a', q:'Quais são os comportamentos mais marcantes ou engraçados?'},
    {id:'caracteristicas_amadas', t:'a', q:'Quais características vocês mais amam nela?'},
    {id:'momentos_favoritos', t:'a', q:'Quais são os momentos favoritos do dia?'},
  ]},
  {titulo:'O que ela ama', campos:[
    {id:'desenhos_personagens', t:'a', q:'Quais são os desenhos, personagens ou filmes favoritos?'},
    {id:'brincadeiras', t:'a', q:'Quais brincadeiras ela mais ama?'},
    {id:'estilo_musica', t:'t', q:'Qual é o estilo de música preferido?'},
  ]},
  {titulo:'Histórias e detalhes', campos:[
    {id:'acontecimento_marcante', t:'a', q:'Tem algum acontecimento marcante da vida dela? (nascimento, superação, conquista)'},
    {id:'detalhe_nascimento', t:'a', q:'Algum detalhe especial sobre o nascimento?'},
    {id:'algo_unico', t:'a', q:'Algo que só ela faz e é único dela?'},
    {id:'frase_expressao', t:'t', q:'Qual frase ou expressão a criança costuma repetir?'},
    {id:'lembranca_guardar', t:'a', q:'Qual lembrança da infância dela vocês gostariam de guardar para sempre?'},
  ]},
  {titulo:'Uma mensagem de amor', final:true, campos:[
    {id:'mensagem_20_anos', t:'a', big:1, q:'Se vocês pudessem deixar uma mensagem de amor para ela ouvir daqui a 20 anos, o que diriam?'},
    {id:'respondente', t:'t', req:1, q:'Seu nome (quem está respondendo)'},
  ]},
];

let data = store.get('draft',{});
let step = Math.min(store.get('step',0), STEPS.length-1);
const concluida = store.get('enviada',null);

function stamps(){
  return `<ol class="stamps" aria-label="Progresso">${STEPS.map((s,i)=>`<li class="${i<step?'done':i===step?'now':''}" aria-current="${i===step?'step':'false'}"><span>${i<step?'★':i+1}</span></li>`).join('')}</ol>`;
}
function head(){
  return `<header class="fhead"><div class="sign" style="position:static;transform:none;display:inline-block">DREAM <i>PARK</i></div>
  <span class="tag" style="margin-top:14px">Surpresas das professoras</span>
  <h1>${esc(C.nome)}</h1>
  <p class="sub">As professoras estão preparando surpresas para ${esc(C.nome)} e querem conhecer a criança por quem mais a conhece: vocês. Responda no seu tempo; tudo é salvo neste aparelho enquanto você escreve.</p></header>`;
}
function field(c){
  const v = esc(data[c.id]||'');
  const lab = `<label for="${c.id}">${esc(c.q)}${c.req?' <span class="req">*</span>':''}</label>`;
  return c.t==='t'
    ? `${lab}<input id="${c.id}" name="${c.id}" value="${v}" ${c.req?'required':''} autocomplete="off">`
    : `${lab}<textarea id="${c.id}" name="${c.id}" rows="${c.big?6:3}">${v}</textarea>`;
}
function render(){
  if(concluida){ return thanks(); }
  const s = STEPS[step];
  $('#app').innerHTML = `${head()}<div class="wrap">${stamps()}
  <form class="card fstep" id="f" novalidate>
    <h2>${esc(s.titulo)}</h2>
    ${s.campos.map(field).join('')}
    ${s.final?`<label class="chk" for="ok"><input id="ok" type="checkbox" ${data._ok?'checked':''}> Autorizo as professoras e a organização da festa a usar estas respostas, de forma privada, para preparar surpresas e lembranças para ${esc(C.nome)}.</label>`:''}
    <p class="err" id="err" role="alert"></p>
    <div class="row">${step>0?'<button class="btn alt" type="button" id="back">Voltar</button>':''}
      <button class="btn" type="submit">${s.final?'Enviar passaporte':'Próximo carimbo'}</button></div>
    <p class="priv" style="text-align:center">Etapa ${step+1} de ${STEPS.length} · Privado: só a organização vê.</p>
  </form></div>`;
  const f=$('#f');
  f.oninput=e=>{ const t=e.target; if(t.id==='ok') data._ok=t.checked; else data[t.id]=t.value; store.set('draft',data); };
  if($('#back')) $('#back').onclick=()=>{ step--; store.set('step',step); render(); scrollTo(0,0); };
  f.onsubmit=e=>{ e.preventDefault();
    const miss = s.campos.find(c=>c.req && !(data[c.id]||'').trim());
    if(miss){ $('#err').textContent='Preencha: '+miss.q; $('#'+miss.id).focus(); return; }
    if(s.final){
      if(!data._ok){ $('#err').textContent='Marque a autorização para enviar.'; return; }
      return enviar();
    }
    step++; store.set('step',step); render(); scrollTo(0,0);
  };
}
async function enviar(){
  const payload = {crianca:C.slug, enviado_em:new Date().toISOString()};
  STEPS.forEach(s=>s.campos.forEach(c=>payload[c.id]=(data[c.id]||'').trim()));
  const btn=$('#f button[type=submit]'); btn.disabled=true; btn.textContent='Enviando…';
  try{
    if(F.fichaEndpoint){
      const r=await fetch(F.fichaEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      if(!r.ok) throw new Error('http '+r.status);
    }
    store.set('enviada',payload); location.reload();
  }catch(err){
    btn.disabled=false; btn.textContent='Enviar passaporte';
    $('#err').textContent='Não conseguimos enviar agora. Suas respostas continuam salvas; tente de novo em instantes.';
  }
}
function thanks(){
  $('#app').innerHTML = `${head().replace(/<p class="sub">.*?<\/p>/s,'')}<div class="wrap">
  <ol class="stamps">${STEPS.map(()=>'<li class="done"><span>★</span></li>').join('')}</ol>
  <section class="card" style="text-align:center"><h2>Passaporte carimbado!</h2>
    <p>Obrigado, ${esc(concluida.respondente||'família')}. As respostas sobre ${esc(C.nome)} chegaram às professoras.</p>
    ${F.fichaEndpoint?'':'<p class="priv">(Protótipo: salvo só neste aparelho, ainda sem banco de dados.)</p>'}
    <div class="row"><button class="btn alt" id="refazer" type="button">Editar respostas</button></div></section></div>`;
  $('#refazer').onclick=()=>{ try{localStorage.removeItem(KEY+'enviada')}catch(e){} location.reload(); };
}
render();
})();
