// Gera um site independente por criança em dist/<slug>/
// Uso: node build.js
const fs = require('fs'), path = require('path');
const root = __dirname, dist = path.join(root, 'dist');
const festa = JSON.parse(fs.readFileSync(path.join(root, 'festa.json'), 'utf8'));
const criancas = JSON.parse(fs.readFileSync(path.join(root, 'criancas.json'), 'utf8'));
const tpl = fs.readFileSync(path.join(root, 'template.html'), 'utf8');
const tplFicha = fs.readFileSync(path.join(root, 'template-ficha.html'), 'utf8');
const IMG = /\.(jpe?g|png|webp|gif)$/i;
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.copyFileSync(path.join(root, 'styles.css'), path.join(dist, 'styles.css'));
fs.copyFileSync(path.join(root, 'app.js'), path.join(dist, 'app.js'));
fs.copyFileSync(path.join(root, 'ficha.js'), path.join(dist, 'ficha.js'));
fs.copyFileSync(path.join(root, 'vercel.json'), path.join(dist, 'vercel.json'));
for (const c of criancas) {
  const out = path.join(dist, c.slug);
  fs.mkdirSync(out, { recursive: true });
  const src = path.join(root, 'fotos', c.slug);
  let fotos = [];
  if (fs.existsSync(src)) {
    fotos = fs.readdirSync(src).filter(f => IMG.test(f)).sort();
    fs.mkdirSync(path.join(out, 'fotos'), { recursive: true });
    for (const f of fotos) fs.copyFileSync(path.join(src, f), path.join(out, 'fotos', f));
  }
  const data = { festa, crianca: { ...c, fotos: fotos.map(f => 'fotos/' + f) } };
  const html = tpl.replace('__TITLE__', `${c.nome} · ${festa.titulo}`)
                  .replace('__DATA__', JSON.stringify(data).replace(/</g, '\\u003c'));
  fs.writeFileSync(path.join(out, 'index.html'), html);
  // questionario dos pais (link separado: .../<slug>/ficha/)
  fs.mkdirSync(path.join(out, 'ficha'), { recursive: true });
  fs.writeFileSync(path.join(out, 'ficha', 'index.html'),
    tplFicha.replace('__TITLE__', `Surpresas para ${c.nome} · Dream Park`)
            .replace('__DATA__', JSON.stringify({ festa, crianca: { slug: c.slug, nome: c.nome, emoji: c.emoji } }).replace(/</g, '\\u003c')));
  console.log(`✔ dist/${c.slug}/  (${fotos.length} foto(s))`);
}
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Formatura do ABC</title><p style="font-family:sans-serif;padding:2rem">Use o link exclusivo enviado à sua família 💛</p>');
