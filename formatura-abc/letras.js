(function(){
const {festa:F} = window.SITE;
const $ = (s,r=document)=>r.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SB = F.supabase && F.supabase.url && F.supabase.anonKey ? F.supabase : null;
const token = new URLSearchParams(location.search).get('t')||'';
const H = {apikey:SB&&SB.anonKey,Authorization:'Bearer '+(SB&&SB.anonKey),'Content-Type':'application/json'};
let itens=[], prof='';
const cap = s => s?s.charAt(0).toUpperCase()+s.slice(1):'';
async function carregar(){
  const r=await fetch(`${SB.url}/rest/v1/rpc/prof_letras`,{method:'POST',headers:H,body:JSON.stringify({p_token:token})});
  if(!r.ok) throw new Error('rpc '+r.status);
  itens=await r.json(); prof=(itens[0]||{}).professora||'';
}
const fmt = d => new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
function desenhar(){
  const prontas=itens.filter(i=>i.letra.trim()).length;
  $('#app').innerHTML=`<style>
  .lt{max-width:760px;margin:0 auto;padding:0 16px 60px}.lt h1{font-size:1.5rem;margin:.2em 0}.lt .it{background:#fff;color:#1b1450;border-radius:16px;padding:16px;margin:14px 0;box-shadow:0 4px 14px rgba(0,0,0,.18)}
  .lt .it h2{margin:0 0 8px;font-size:1.1rem;color:#1b1450}.lt textarea,.lt input[type=text]{width:100%;box-sizing:border-box;font:inherit;padding:10px;border:2px solid #cfc8f0;border-radius:10px;color:#1b1450;background:#fff}
  .lt textarea{min-height:360px;line-height:1.5}.lt .bt{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px}.lt button{font:inherit;font-weight:800;padding:10px 18px;border-radius:999px;border:0;cursor:pointer;background:#ffd23f;color:#1b1450}
  .lt button.alt{background:#e9e5fb}.lt .ok{color:#0b7a3b;font-weight:700}.lt .em{color:#6b6490;font-style:italic}.lt .dica{background:#fff8d6;color:#4a3d00;border-radius:12px;padding:12px;margin:12px 0}</style>
  <div class="lt"><h1>Letras das músicas · Professora ${esc(cap(prof))}</h1>
  <p>Aqui estão as letras das músicas das crianças da sua turma (${prontas} pronta${prontas===1?'':'s'} de ${itens.length}). Leia com calma e, se quiser mudar algo, edite o texto e toque em <b>Salvar</b>.</p>
  <p class="dica">Os trechos entre colchetes, como <b>[Verse 1]</b> e <b>[Chorus]</b>, só indicam a parte da música. Pode alterar as frases à vontade, mas mantenha esses marcadores nos lugares. As letras ainda não estão gravadas: ao salvar, a versão que você deixou é a que vai virar música.</p>
  ${itens.map(i=>i.letra.trim()?`<section class="it" data-s="${esc(i.crianca_slug)}"><h2>${esc(i.nome)}</h2>
    ${i.estilo?`<p style="margin:0 0 10px"><b>🎵 Estilo da música:</b> ${esc(i.estilo)}</p>`:''}
    <label>Título da música<input type="text" class="tt" maxlength="200" value="${esc(i.titulo||'')}"></label>
    <label style="display:block;margin-top:10px">Letra<textarea class="lx" maxlength="8000">${esc(i.letra)}</textarea></label>
    <div class="bt"><button type="button" class="sv">💾 Salvar</button><button type="button" class="alt cp">Copiar letra</button><span class="ok" role="status">${i.editado?'Editada em '+fmt(i.atualizado_em):''}</span></div></section>`
    :`<section class="it"><h2>${esc(i.nome)}</h2><p class="em">A letra desta criança ainda está sendo preparada.</p></section>`).join('')}
  </div>`;
  document.querySelectorAll('.it[data-s]').forEach(sec=>{
    const slug=sec.dataset.s, st=$('.ok',sec);
    $('.sv',sec).onclick=async()=>{ st.textContent='Salvando…';
      try{ const r=await fetch(`${SB.url}/rest/v1/rpc/prof_salvar_letra`,{method:'POST',headers:H,body:JSON.stringify({p_token:token,p_slug:slug,p_titulo:$('.tt',sec).value,p_letra:$('.lx',sec).value})});
        st.textContent=(r.ok&&await r.json())?'Salvo! '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'Não consegui salvar. Tente de novo.'; }catch(e){ st.textContent='Sem internet. Tente de novo.'; } };
    $('.cp',sec).onclick=async()=>{ try{ await navigator.clipboard.writeText($('.tt',sec).value+'\n\n'+$('.lx',sec).value); st.textContent='Copiada!'; }catch(e){ $('.lx',sec).select(); st.textContent='Selecione e copie.'; } };
  });
}
(async()=>{
  if(!SB||!token){ $('#app').innerHTML='<div class="lt"><h1>Link inválido</h1><p>Peça à coordenação o link completo.</p></div>'; return; }
  try{ await carregar(); if(!itens.length){ $('#app').innerHTML='<div class="lt"><h1>Este link não está mais ativo</h1><p>Provavelmente foi substituído por um link novo. Peça à coordenação o link atualizado.</p></div>'; return; } desenhar(); }
  catch(e){ $('#app').innerHTML='<div class="lt"><h1>Não consegui carregar</h1><p>Confira a internet e abra o link de novo.</p></div>'; }
})();
})();
