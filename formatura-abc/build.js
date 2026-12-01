// Gera um site independente por crianca, separado por ano:  dist/<ano>/<slug>/
// Para um novo ano: copie a pasta 2027 para 2028, edite festa.json, criancas.json e fotos/.
// Uso: node build.js
const fs = require('fs'), path = require('path');
const root = __dirname, dist = path.join(root, 'dist');
const tpl = fs.readFileSync(path.join(root, 'template.html'), 'utf8');
const tplFicha = fs.readFileSync(path.join(root, 'template-ficha.html'), 'utf8');
const IMG = /\.(jpe?g|png|webp|gif)$/i;
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const f of ['styles.css', 'app.js', 'ficha.js', 'vercel.json']) fs.copyFileSync(path.join(root, f), path.join(dist, f));
const anos = fs.readdirSync(root).filter(d => /^\d{4}$/.test(d) && fs.existsSync(path.join(root, d, 'festa.json'))).sort();
if (!anos.length) throw new Error('Nenhuma pasta de ano (ex.: 2027/) com festa.json encontrada.');
for (const ano of anos) {
  const base = path.join(root, ano);
  const festa = JSON.parse(fs.readFileSync(path.join(base, 'festa.json'), 'utf8'));
  const criancas = JSON.parse(fs.readFileSync(path.join(base, 'criancas.json'), 'utf8'));
  for (const c of criancas) {
    const out = path.join(dist, ano, c.slug);
    fs.mkdirSync(out, { recursive: true });
    const src = path.join(base, 'fotos', c.slug);
    let fotos = [];
    if (fs.existsSync(src)) {
      fotos = fs.readdirSync(src).filter(f => IMG.test(f)).sort();
      fs.mkdirSync(path.join(out, 'fotos'), { recursive: true });
      for (const f of fotos) fs.copyFileSync(path.join(src, f), path.join(out, 'fotos', f));
    }
    const data = { festa, crianca: { ...c, fotos: fotos.map(f => 'fotos/' + f) } };
    fs.writeFileSync(path.join(out, 'index.html'),
      tpl.replace('__TITLE__', `${c.nome} · ${festa.tema || festa.titulo}`).replace('__DATA__', safe(data)));
    // questionario dos pais (link separado: /<ano>/<slug>/ficha/)
    fs.mkdirSync(path.join(out, 'ficha'), { recursive: true });
    fs.writeFileSync(path.join(out, 'ficha', 'index.html'),
      tplFicha.replace('__TITLE__', `Surpresas para ${c.nome} · ${festa.tema || festa.titulo}`)
              .replace('__DATA__', safe({ festa, crianca: { slug: c.slug, nome: c.nome, emoji: c.emoji } })));
    console.log(`✔ dist/${ano}/${c.slug}/  (${fotos.length} foto(s))`);
  }
}
const nada = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ABC da Única</title><p style="font-family:sans-serif;padding:2rem;text-align:center">Use o link exclusivo enviado à sua família.</p>';
fs.writeFileSync(path.join(dist, 'index.html'), nada);
for (const ano of anos) { fs.mkdirSync(path.join(dist, ano), { recursive: true }); fs.writeFileSync(path.join(dist, ano, 'index.html'), nada); }
