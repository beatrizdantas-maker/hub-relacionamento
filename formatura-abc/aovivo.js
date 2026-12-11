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
  <img id="tl-a" alt="" style="position:absolute;max-width:94vw;max-height:88vh;border-radius:18px;box-shadow:0 10px 60px #000a;opacity:0;transition:opacity .9s">
  <img id="tl-b" alt="" style="position:absolute;max-width:94vw;max-height:88vh;border-radius:18px;box-shadow:0 10px 60px #000a;opacity:0;transition:opacity .9s">
  <div id="tl-n" style="position:absolute;left:0;right:0;bottom:2.2vh;text-align:center;color:#fff;font:800 clamp(18px,3vh,34px) Nunito,sans-serif;text-shadow:0 2px 8px #000"></div>
  <div id="tl-v" style="text-align:center;color:#fff;font:800 clamp(22px,4vh,44px) Nunito,sans-serif">📸 As fotos da festa vão aparecer aqui!<br><small style="font-weight:600;opacity:.8">Escaneie o QR e envie a sua</small></div></div>`;
const imgs=[$('#tl-a'),$('#tl-b')]; let lado=0, vistas=new Set(), ordem=0;
const mostrar=f=>{ const nova=imgs[lado^1], velha=imgs[lado]; nova.onload=()=>{ nova.style.opacity=1; velha.style.opacity=0; lado^=1; };
  nova.src=urlFoto(f.caminho); $('#tl-v').style.display='none';
  $('#tl-n').textContent = f.nomes.length>3 ? f.nomes.slice(0,3).join(' · ')+' e mais' : f.nomes.join(' · '); };
const proxima=()=>{ if(!fotos.length) return;
  const nova=fotos.find(f=>!vistas.has(f.caminho));           // foto recém-chegada passa na frente
  const f = nova || fotos[ordem++ % fotos.length];
  vistas.add(f.caminho); mostrar(f); };
const ciclo=async()=>{ try{ fotos=await buscar(); }catch(e){} };
ciclo().then(proxima); setInterval(ciclo,8000); setInterval(proxima,7000);
})();
