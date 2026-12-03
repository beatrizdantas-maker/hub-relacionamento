# Formatura do ABC — um site por criança

1. Edite `festa.json` (data, local, escola) e `criancas.json` (uma entrada por criança).
2. Coloque as fotos em `fotos/<slug>/` (ex.: `fotos/sofia/01.jpg`). A 1ª foto abre a página.
3. Vídeo e música: preencha `video` e `musica` da criança no `criancas.json`.
4. Rode `node build.js` → gera `dist/<slug>/`, um site independente por criança.
5. Publique `dist/` (cada criança tem seu endereço: `.../sofia/`, `.../miguel/`).

Teste as fases com `?fase=convite` ou `?fase=recordacoes` no endereço.
As fotos em `fotos/` de exemplo são apenas ilustrativas.
