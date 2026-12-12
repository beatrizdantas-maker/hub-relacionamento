// Gera um site independente por crianca, separado por ano:  dist/<ano>/<slug>/
// Para um novo ano: copie a pasta 2026 para 2028, edite festa.json, criancas.json e fotos/.
// Uso: node build.js
const fs = require('fs'), path = require('path');
const root = __dirname, dist = path.join(root, 'dist');
const tpl = fs.readFileSync(path.join(root, 'template.html'), 'utf8');
const tplQ = fs.readFileSync(path.join(root, 'template-questionario.html'), 'utf8');
const IMG = /\.(jpe?g|png|webp|gif)$/i;
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const f of ['styles.css', 'app.js', 'perguntas.js', 'questionario.js', 'admin.js', 'enviarfoto.js', 'aovivo.js', 'letras.js', 'logo.png','moldura.webp', 'noite-moldura.webp', 'baile-moldura.webp', 'favicon.png', 'vercel.json']) fs.copyFileSync(path.join(root, f), path.join(dist, f));

// cache-bust: acrescenta ?v=<hash> em css/js referenciados nas paginas geradas
if (fs.existsSync(path.join(root,'fontes'))) fs.cpSync(path.join(root,'fontes'), path.join(dist,'fontes'), { recursive: true });
const H = f => require('crypto').createHash('md5').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
const bust = html => html.replace(/(src|href)="((?:\.\.\/|\.\/)*)(styles\.css|app\.js|perguntas\.js|questionario\.js|admin\.js|enviarfoto\.js|aovivo\.js|letras\.js)"/g, (m, a, p, f) => `${a}="${p}${f}?v=${H(f)}"`);
const edicoes = {};
const anos = fs.readdirSync(root).filter(d => /^\d{4}$/.test(d) && fs.existsSync(path.join(root, d, 'festa.json'))).sort();
if (!anos.length) throw new Error('Nenhuma pasta de ano (ex.: 2026/) com festa.json encontrada.');
for (const ano of anos) {
  const base = path.join(root, ano);
  const festa = JSON.parse(fs.readFileSync(path.join(base, 'festa.json'), 'utf8'));
  // video do Cinema do parque (igual para todas as criancas): 2026/cinema/video.mp4 (+ poster.jpg opcional)
  const cDir = path.join(base, 'cinema');
  if (fs.existsSync(path.join(cDir, 'video.mp4'))) {
    fs.mkdirSync(path.join(dist, ano, 'cinema'), { recursive: true });
    fs.copyFileSync(path.join(cDir, 'video.mp4'), path.join(dist, ano, 'cinema', 'video.mp4'));
    festa.videoCinema = '../cinema/video.mp4';
    if (fs.existsSync(path.join(cDir, 'poster.jpg'))) { fs.copyFileSync(path.join(cDir, 'poster.jpg'), path.join(dist, ano, 'cinema', 'poster.jpg')); festa.videoPoster = '../cinema/poster.jpg'; }
  }
  // fotos da turma (pasta turma/): copiadas uma vez e usadas por todas as paginas
  const tDir = path.join(base, 'turma');
  const focoF = path.join(base, 'foco.json');
  const foco = fs.existsSync(focoF) ? JSON.parse(fs.readFileSync(focoF, 'utf8')) : {};
  festa.turmaFotos = [];
  if (fs.existsSync(tDir)) {
    fs.mkdirSync(path.join(dist, ano, 'turma'), { recursive: true });
    for (const f of fs.readdirSync(tDir).filter(f => IMG.test(f)).sort()) {
      fs.copyFileSync(path.join(tDir, f), path.join(dist, ano, 'turma', f));
      festa.turmaFotos.push('../turma/' + f);
    }
  }
  const criancas = JSON.parse(fs.readFileSync(path.join(base, 'criancas.json'), 'utf8'));
  const primeiraFoto = {};
  for (const c of criancas) {
    const out = path.join(dist, ano, c.slug);
    fs.mkdirSync(out, { recursive: true });
    // fotos da crianca; as de 'fotos-agendadas/' so entram depois de festa.fotosLiberadasEm (ex.: medalha e sousplat)
    const liberadas = festa.fotosLiberadasEm && Date.now() >= Date.parse(festa.fotosLiberadasEm);
    const pastas = [path.join(base, 'fotos', c.slug)]; if (liberadas) pastas.push(path.join(base, 'fotos-agendadas', c.slug));
    const arq = {};
    for (const d of pastas) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (IMG.test(f)) arq[f] = path.join(d, f);
    let fotos = Object.keys(arq).sort();
    const ver = {};
    if (fotos.length) {
      fs.mkdirSync(path.join(out, 'fotos'), { recursive: true });
      for (const f of fotos) { fs.copyFileSync(arq[f], path.join(out, 'fotos', f)); ver[f] = '?v=' + require('crypto').createHash('md5').update(fs.readFileSync(arq[f])).digest('hex').slice(0, 8); }
    }
    if (fotos[0]) primeiraFoto[c.slug] = '../' + c.slug + '/fotos/' + fotos[0] + ver[fotos[0]];
    // musica da crianca: so entra depois de festa.fotosLiberadasEm (mesma regra das fotos agendadas)
    let musica = '';
    const mus = path.join(base, 'musicas-agendadas', c.slug + '.mp3');
    if (liberadas && fs.existsSync(mus)) { fs.mkdirSync(out, { recursive: true }); fs.copyFileSync(mus, path.join(out, 'musica.mp3')); musica = 'musica.mp3'; }
    const vid = path.join(base, 'videos', c.slug + '.mp4');
    let video = '', poster = '';
    if (fs.existsSync(vid)) {
      fs.mkdirSync(out, { recursive: true });
      fs.copyFileSync(vid, path.join(out, 'video.mp4')); video = 'video.mp4';
      const pj = path.join(base, 'videos', c.slug + '.jpg');
      if (fs.existsSync(pj)) { fs.copyFileSync(pj, path.join(out, 'video.jpg')); poster = 'video.jpg'; }
    }
    const data = { festa: { ...festa, ano: Number(ano) }, crianca: { ...c, musica, ...(foco[c.slug] != null ? { foco: foco[c.slug] } : {}), ...(video ? { video, videoPoster: poster } : {}), fotos: fotos.map(f => 'fotos/' + f + ver[f]) } };
    fs.writeFileSync(path.join(out, 'index.html'),
      tpl.replace('__TITLE__', `${c.nome} · ${festa.tema || festa.titulo}`).replace('__DATA__', safe(data)));
    console.log(`✔ dist/${ano}/${c.slug}/  (${fotos.length} foto(s))`);
  }
  // questionario unico (todos os pais) e area administrativa
  const lista = criancas.map(c => ({ slug: c.slug, nome: c.nome, emoji: c.emoji, foto: primeiraFoto[c.slug] || '' }));
  const fAno = { ...festa, ano: Number(ano) };
  edicoes[ano] = { festa: fAno, criancas: lista };
  for (const [pasta, js, titulo] of [['questionario', 'questionario', 'Questionário'], ['enviar-foto', 'enviarfoto', 'Fotos da festa'], ['letras', 'letras', 'Letras das músicas'], ['fotos-ao-vivo', 'aovivo', 'Fotos ao vivo']]) {
    fs.mkdirSync(path.join(dist, ano, pasta), { recursive: true });
    fs.writeFileSync(path.join(dist, ano, pasta, 'index.html'),
      tplQ.replace('__TITLE__', `${titulo} ${ano} · ${festa.tema || festa.titulo}`).replace('__JS__', js).replace('__DATA__', safe({ festa: fAno, criancas: lista })).split('__ROOT__').join('../../'));
  }
  console.log(`✔ dist/${ano}/questionario/  e  dist/${ano}/admin/  (${lista.length} criancas)`);
  // plaquinhas (moldura, config, rostos e QR do video de cada crianca): <ano>/plaquinha/ -> dist/<ano>/plaquinha/
  const pqDir = path.join(base, 'impressoes');
  if (fs.existsSync(pqDir)) fs.cpSync(pqDir, path.join(dist, ano, 'impressoes'), { recursive: true });
  if (fs.existsSync(path.join(base, 'letras-seed.json'))) fs.copyFileSync(path.join(base, 'letras-seed.json'), path.join(dist, ano, 'letras-seed.json'));
  const nmDir = path.join(base, 'nomes-manuscritos');
  if (fs.existsSync(nmDir)) fs.cpSync(nmDir, path.join(dist, ano, 'nomes-manuscritos'), { recursive: true });
  // QR codes (gerados uma vez, ver 2026/qr/): copiados para dist/<ano>/qr/
  const qrDir = path.join(base, 'qr');
  if (fs.existsSync(qrDir)) {
    fs.mkdirSync(path.join(dist, ano, 'qr'), { recursive: true });
    for (const f of fs.readdirSync(qrDir)) fs.copyFileSync(path.join(qrDir, f), path.join(dist, ano, 'qr', f));
  }
  // endereco antigo do questionario (ja enviado aos pais): mesma pagina, respostas gravadas no ano real da festa
  for (const alias of (festa.questionarioAlias || [])) {
    fs.mkdirSync(path.join(dist, String(alias), 'questionario'), { recursive: true });
    fs.copyFileSync(path.join(dist, ano, 'questionario', 'index.html'), path.join(dist, String(alias), 'questionario', 'index.html'));
    console.log(`✔ dist/${alias}/questionario/  (atalho do questionario ${ano})`);
  }
}
// Admin unico, fora de qualquer ano: /admin/ (seletor de edicao dentro da pagina). /<ano>/admin/ so redireciona.
fs.mkdirSync(path.join(dist, 'admin'), { recursive: true });
const ultimo = edicoes[anos[anos.length - 1]];
fs.writeFileSync(path.join(dist, 'admin', 'index.html'),
  tplQ.replace('__TITLE__', 'Administração · UNICA Master').replace('__JS__', 'admin').replace('__DATA__', safe({ festa: ultimo.festa, criancas: ultimo.criancas, edicoes })).split('__ROOT__').join('../'));
for (const ano of anos) {
  fs.mkdirSync(path.join(dist, ano, 'admin'), { recursive: true });
  fs.writeFileSync(path.join(dist, ano, 'admin', 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../../admin/?ano=${ano}"><script>location.replace('../../admin/?ano=${ano}')</script>`);
}
console.log(`✔ dist/admin/  (edicoes: ${anos.join(', ')})`);
const nada = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ABC da UNICA</title><p style="font-family:sans-serif;padding:2rem;text-align:center">Use o link exclusivo enviado à sua família.</p>';
fs.writeFileSync(path.join(dist, 'index.html'), nada);
// pagina geral da edicao: lista de todos os formandos (nome e sobrenome), cada um leva a pagina da crianca
for (const ano of anos) {
  fs.mkdirSync(path.join(dist, ano), { recursive: true });
  const ed = edicoes[ano]; let nm = {};
  try { nm = JSON.parse(fs.readFileSync(path.join(root, ano, 'nomes-manuscritos', 'lista.json'), 'utf8')); } catch (e) {}
  const escH = t => String(t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const itens = ed.criancas.map(c => ({ slug: c.slug, nome: (nm[c.slug] && nm[c.slug].sousplat) || c.nome, comp: (nm[c.slug] && nm[c.slug].completo) || c.nome }));
  const rep = {}; for (const i of itens) rep[i.nome] = (rep[i.nome] || 0) + 1;
  for (const i of itens) if (rep[i.nome] > 1) i.nome = i.comp.split(' ').slice(0, 3).join(' ');   // nomes iguais: acrescenta o 3o nome
  itens.sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  const f = ed.festa;
  fs.writeFileSync(path.join(dist, ano, 'index.html'), `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${escH(f.subtitulo || f.titulo)} · ${ano}</title><link rel="icon" type="image/png" href="../favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Nunito:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../styles.css">
<style>.lista{list-style:none;margin:24px auto;padding:0;max-width:1100px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.lista a{display:block;text-align:center;padding:14px 12px;border-radius:14px;background:var(--glass);border:2px solid var(--line);color:#fff;font-weight:800;font-size:clamp(1.05rem,2.6vw,1.5rem);text-decoration:none}
.lista a:hover,.lista a:focus{border-color:var(--yellow);color:var(--yellow)}
html.tl .marca,html.tl footer,html.tl .btn,html.tl .sub{display:none}html.tl .fhead{max-width:none;padding:1.5vh 0 0}html.tl .lista{max-width:none;padding:0 2.5vw;margin:1.5vh auto;grid-template-columns:repeat(6,1fr);gap:.8vw}html.tl .lista a{font-size:1.55vw;padding:.7vw .4vw}html.tl h1{font-size:3.4vw;margin:.5vh 0}html.tl body{overflow:hidden}
@media (min-width:1500px){.lista{max-width:none;padding:0 3vw;grid-template-columns:repeat(4,1fr)}.lista a{font-size:2.1vw;padding:1.4vw}}</style></head>
<body><header class="marca"><img src="../logo.png" alt="UNICA Master" height="84"></header>
<main><header class="fhead"><span class="tag">${escH(f.tema || f.evento || 'Formatura')}</span><h1>${escH(f.subtitulo || f.titulo)}</h1>
<p class="sub" style="margin-top:10px">Toque no nome do seu formando para abrir a página dele.</p></header>
<ul class="lista wrap">${itens.map(i => `<li><a href="${escH(i.slug)}/">${escH(i.nome)}</a></li>`).join('')}</ul>
<p class="wrap" style="text-align:center"><a class="btn" href="enviar-foto/">📸 Enviar fotos da festa</a></p></main>
<footer class="wrap">© UNICA Master desde 2025. Todos os direitos reservados.</footer><script>if(/[?&]telao/.test(location.search))document.documentElement.className='tl'</script></body></html>
`);
  console.log(`✔ dist/${ano}/  (lista com ${itens.length} formandos)`);
}

// aplica o cache-bust em todas as paginas html geradas
(function walk(d) { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) { if (n.name !== 'fotos') walk(p); } else if (n.name.endsWith('.html')) { const h = fs.readFileSync(p, 'utf8'), b = bust(h); if (b !== h) fs.writeFileSync(p, b); } } })(dist);
