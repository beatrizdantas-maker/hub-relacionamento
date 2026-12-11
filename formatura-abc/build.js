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
    const vid = path.join(base, 'videos', c.slug + '.mp4');
    let video = '', poster = '';
    if (fs.existsSync(vid)) {
      fs.mkdirSync(out, { recursive: true });
      fs.copyFileSync(vid, path.join(out, 'video.mp4')); video = 'video.mp4';
      const pj = path.join(base, 'videos', c.slug + '.jpg');
      if (fs.existsSync(pj)) { fs.copyFileSync(pj, path.join(out, 'video.jpg')); poster = 'video.jpg'; }
    }
    const data = { festa: { ...festa, ano: Number(ano) }, crianca: { ...c, ...(foco[c.slug] != null ? { foco: foco[c.slug] } : {}), ...(video ? { video, videoPoster: poster } : {}), fotos: fotos.map(f => 'fotos/' + f + ver[f]) } };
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
for (const ano of anos) { fs.mkdirSync(path.join(dist, ano), { recursive: true }); fs.writeFileSync(path.join(dist, ano, 'index.html'), nada); }

// aplica o cache-bust em todas as paginas html geradas
(function walk(d) { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) { if (n.name !== 'fotos') walk(p); } else if (n.name.endsWith('.html')) { const h = fs.readFileSync(p, 'utf8'), b = bust(h); if (b !== h) fs.writeFileSync(p, b); } } })(dist);
