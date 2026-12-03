// Perguntas do questionario dos pais (usado pelo questionario e pela area administrativa)
// t: 't' linha curta, 'a' texto longo
window.PERGUNTAS = [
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
