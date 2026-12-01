// Novidades da Tagarela, da mais recente para a mais antiga. Ao publicar uma
// versão nova, acrescenta-a no início: quem ainda não a viu tem um aviso no perfil.
export interface ChatRelease {
  version: string;
  date: string; // AAAA-MM-DD
  title: string;
  notes: string[];
}

export const CHAT_RELEASES: ChatRelease[] = [
  {
    version: "1.8",
    date: "2026-12-01",
    title: "Voz, jogos e modo escuro",
    notes: [
      "Mensagens de voz: com a caixa de texto vazia, toca no microfone, fala e toca em enviar (até 2 minutos).",
      "Jogos na conversa: toca no + e escolhe Jogo do galo ou Forca.",
      "Modo escuro no perfil: Automático (segue o telemóvel), Claro ou Escuro.",
      "Silenciar uma conversa durante 8 horas, uma semana ou sempre (toca no nome da conversa).",
      "Editar uma mensagem já enviada: toca nela e escolhe \"Editar\".",
      "Procurar mensagens: escreve na pesquisa da lista de conversas; tocar num resultado leva à mensagem.",
      "Convites individuais: cada link serve para uma pessoa e dura 7 dias.",
      "Mensagens instantâneas e fotos e voz no Supabase Storage, quando os pais ligarem o Supabase.",
      "A barra de cima já fica com a cor escolhida desde o início.",
    ],
  },
  {
    version: "1.7",
    date: "2026-12-01",
    title: "Escolhe a tua cor 🎨",
    notes: [
      "No perfil, em \"Cor da app\", escolhe entre verde, azul, vermelho, amarelo, laranja, roxo, rosa, castanho e preto.",
      "A cor é só tua: muda no que tu vês e acompanha-te em todos os teus telemóveis.",
    ],
  },
  {
    version: "1.6",
    date: "2026-12-01",
    title: "Grupos, pais e reações",
    notes: [
      "Responder a uma mensagem: toca nela e escolhe \"Responder\". Tocar na citação leva à mensagem original.",
      "Reagir com 👍 ❤️ 😂 😮 😢 🙏: toca numa mensagem e escolhe. Tocar outra vez tira a reação.",
      "Adicionar pessoas a um grupo que já existe e mudar o nome do grupo (toca no nome do grupo).",
      "Controlo parental: com o código dos pais, um adulto vê todas as pessoas, repõe PINs, remove alguém, muda o código de acesso e pode apagar qualquer mensagem ou grupo.",
      "Esta página de novidades, no perfil.",
    ],
  },
  {
    version: "1.5",
    date: "2026-12-01",
    title: "Foto do grupo e convites",
    notes: [
      "Foto do grupo: toca no nome do grupo e depois na foto.",
      "Convidar pessoas: botão ao lado da tua foto, na lista de conversas. Partilha o link pelo WhatsApp, SMS ou copia-o.",
      "Quem abre o convite vê quem o convidou e só tem de escolher nome, foto e PIN.",
    ],
  },
  {
    version: "1.4",
    date: "2026-12-01",
    title: "Verde mais claro e teste das notificações",
    notes: [
      "Verde tropa um pouco mais claro.",
      "Botão \"Enviar notificação de teste\" no perfil.",
      "Notificações mais fiáveis no iPhone.",
    ],
  },
  {
    version: "1.3",
    date: "2026-11-30",
    title: "Mais rápida e em verde tropa",
    notes: [
      "A app ficou bastante mais rápida: menos esperas ao abrir e ao mudar de conversa.",
      "A lista e as conversas já abertas aparecem logo, mesmo antes de chegarem as novidades.",
      "Nova cor: verde tropa.",
    ],
  },
  {
    version: "1.2",
    date: "2026-11-30",
    title: "Apagar grupos",
    notes: ["Quem cria um grupo pode apagá-lo (com as mensagens) para todos."],
  },
  {
    version: "1.1",
    date: "2026-11-30",
    title: "Notificações e sessão guardada",
    notes: [
      "Notificações das mensagens novas, mesmo com a app fechada (no iPhone, com a app no ecrã principal).",
      "A conta fica guardada no telemóvel; se for preciso voltar a entrar, basta o PIN.",
    ],
  },
  {
    version: "1.0",
    date: "2026-11-30",
    title: "Nasceu a Tagarela! 💬",
    notes: [
      "Conversas a dois, grupos e o grupo Todos.",
      "Texto, emojis, fotos, \"a escrever…\", online e vistos.",
      "Perfil com nome, foto e PIN.",
    ],
  },
];

export const LATEST_RELEASE = CHAT_RELEASES[0].version;
