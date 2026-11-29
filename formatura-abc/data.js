// ============================================================
//  CONFIGURAÇÃO DA FESTA — edite aqui (tudo é provisório)
// ============================================================
window.FESTA = {
  titulo: "Formatura do ABC",
  escola: "Única Master",            // nome provisório: troque pelo definitivo
  turma: "1º Ano",
  // A troca convite → recordações acontece no dia seguinte a esta data
  data: "2026-12-12T16:00:00-03:00",
  local: "Salão de Festas (preencher)",
  endereco: "Rua Exemplo, 123 — Cidade/UF",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Rua+Exemplo+123",
  dressCode: "Traje de festa colorido 🎨",
  // Vídeo do convite: coloque o link (.mp4 ou arquivo na pasta) aqui
  videoConvite: "",
  videoPoster: "",
  // Para testar: abra o site com ?fase=convite ou ?fase=recordacoes
};

// ============================================================
//  CRIANÇAS — uma por página. Dados de exemplo.
//  musica: caminho do .mp3 de cada criança (vazio = "em breve")
// ============================================================
window.CRIANCAS = [
  {
    slug: "sofia", nome: "Sofia", emoji: "🦄", cor: "#FF8FB1",
    musica: "", 
    letra: ["Sofia, Sofia, de letrinha em letrinha,", "aprendeu a ler a história da sua vidinha.", "O S de sorriso, o O de ousadia,", "o F de fantasia que cada dia alegria!"],
    recado: "Sofia, você ilumina nossa sala todos os dias. Que a curiosidade nunca te abandone! — Profª Ana",
    fotos: ["🎓","🎈","🎂","📚"],
  },
  {
    slug: "miguel", nome: "Miguel", emoji: "🚀", cor: "#5BB5FF",
    musica: "",
    letra: ["Miguel foi lá pro espaço,", "descobrindo cada palavra, passo a passo.", "M de mágico, I de incrível, G de gigante,", "o ABC inteiro foi seu, num instante!"],
    recado: "Miguel, que alegria ver você descobrindo o mundo das letras! Continue voando alto. — Profª Ana",
    fotos: ["🎓","🚀","🎉","⭐"],
  },
  {
    slug: "helena", nome: "Helena", emoji: "🌻", cor: "#FFC93C",
    musica: "",
    letra: ["Helena, flor do nosso jardim,", "cada vez que lê, o dia fica assim:", "colorido, cheio de luz e de canção,", "formatura do ABC, ê, ê, ê, ão!"],
    recado: "Helena, sua gentileza com os colegas é a maior lição que aprendemos. — Profª Ana",
    fotos: ["🎓","🌻","🎈","🎶"],
  },
];
