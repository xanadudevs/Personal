// Calendário base "Miúdos 2026" (da folha "Miudos – Rita e Bruno 2026 v4").
// S tem um carácter por dia do ano: B = Bruno, R = Rita, ? = sem indicação.
// As alterações feitas na app ficam na tabela MiudosDay e sobrepõem isto.
export const MIUDOS_YEAR = 2026;

export const BASE_S =
  "?RRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRRRRRRRRBBBBBRRBBBBBRRRRRRRRRBBBBRRRRRRRBRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRRRRBBBBBBBBRRRRRRRBBRRRRRRRRRRRRRRRRRRRRBBBBBBBBBBBBBBBRRRRBBBBBRRRRRRRBBBBBRRRRRRRRRBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRBRBBBBBRBRRRRRRRBBBBBBBRRRRRRRBBBBBRRRRRBBRRBBRRRBRRR";

export const BASE_NOTES: Record<string, string> = {
  "2026-01-18": "Anos da Rita",
  "2026-02-16": "Férias do Carnaval",
  "2026-02-17": "Férias do Carnaval",
  "2026-02-18": "Férias do Carnaval",
  "2026-03-30": "Férias da Páscoa",
  "2026-03-31": "Férias da Páscoa",
  "2026-04-01": "Férias da Páscoa",
  "2026-04-02": "Férias da Páscoa",
  "2026-04-03": "Férias da Páscoa",
  "2026-04-05": "Páscoa. A Rita passa um bocadinho do dia com eles.",
  "2026-04-06": "Férias da Páscoa",
  "2026-04-07": "Férias da Páscoa",
  "2026-04-08": "Férias da Páscoa",
  "2026-04-09": "Férias da Páscoa",
  "2026-04-10": "Férias da Páscoa",
  "2026-05-03": "Dia da Mãe",
  "2026-05-10": "Trocado com o dia 3 de maio (Dia da Mãe)",
  "2026-05-17": "Anos do Manuel",
  "2026-06-12": "Início das férias de verão do Francisco",
  "2026-06-30": "Início das férias de verão do Manuel",
  "2026-08-16": "Troca de manhã",
  "2026-08-30": "Troca ao final da tarde",
  "2026-10-13": "Terça alternada com o Bruno",
  "2026-10-14": "Manuel: estudar Estudo do Meio para o teste de quinta",
  "2026-10-15": "Manuel: teste de Estudo do Meio",
  "2026-10-17": "12:00 Dentista (Francisco e Manuel) | 15:00 Manuel: festa da Carmo, em Carnaxide | Manuel: estudar Matemática e História",
  "2026-10-18": "Manuel: estudar Matemática e História",
  "2026-10-27": "Terça alternada com o Bruno",
  "2026-10-28": "Manuel: visita de estudo ao Mosteiro da Batalha",
  "2026-10-31": "16:00 Festa com a Rita | A Rita deixa-os contigo depois do jantar",
  "2026-11-06": "Anos do Francisco",
  "2026-11-09": "Anos do Bruno | Alteração: ficam com o Bruno",
  "2026-11-10": "Alteração: ficam com a Rita (era a terça alternada com o Bruno)",
  "2026-11-11": "Francisco: sessão Ser+Aprender+ às 9:00, na aula de Espanhol",
  "2026-11-17": "Alteração: ficam com o Bruno",
  "2026-11-19": "O Bruno vai buscá-los | Dormem com a Rita",
  "2026-11-24": "Alteração: ficam com a Rita (era a terça alternada com o Bruno) | Francisco: sessão Ser+Aprender+ às 11:45, na aula de Inglês",
  "2026-11-29": "Manhã com a Rita: vai com eles ao Banco Alimentar",
  "2026-12-02": "Francisco: sessão Ser+Aprender+ às 14:15, na aula de Matemática",
  "2026-12-14": "Manuel: visita de estudo ao MAAT",
  "2026-12-22": "Alteração: ficam com a Rita (era a terça alternada com o Bruno)",
  "2026-12-24": "Passam a Consoada com o Bruno",
  "2026-12-25": "Passam o Natal com a Rita",
  "2026-12-28": "Alteração: ficam contigo",
  "2026-12-29": "Vão para a Rita",
};

export const HOLIDAYS: Record<string, string> = {
  "2026-01-01": "Ano Novo",
  "2026-02-17": "Carnaval",
  "2026-04-03": "Sexta-feira Santa",
  "2026-05-01": "Dia do Trabalhador",
  "2026-06-10": "Dia de Portugal",
  "2026-10-05": "Implantação da República",
  "2026-12-01": "Restauração da Independência",
  "2026-12-08": "Imaculada Conceição",
  "2026-12-24": "Véspera de Natal",
  "2026-12-25": "Natal",
};

// --- 2027 (PROVISÓRIO), da folha "Miudos - Rita e Bruno 2027 v1" ---
// Mesmo formato que 2026. Os dias a partir de PROVISIONAL_FROM são provisórios.
// Quando o resto for confirmado, põe "9999-01-01" e a marca desaparece.
export const PROVISIONAL_FROM = "2027-04-01"; // janeiro a março de 2027 está fechado

export const BASE_S_2027 =
  "RRRRBBBRRRRRRRRRRRBBBBBBRRRBBBBRRBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBRRRRRRRRRRRRRRRRRBBBBBBBBBBBBRRRRRRRRBBBBB?RRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRRRRRRRRRRRRBBBBBBBBBBBBBBRRRRRRBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRBBBBBBBRRRRRRRBBBBBRRRRRRRRRBBBBBBRRRRRRRRBBBBBBRRRRRRRRRRRRBBBBBBR";

export const BASE_NOTES_2027: Record<string, string> = {
  "2027-01-08": "Estes dias são os de 29, 30 e 31 jan | O Bruno deixa-os na escola",
  "2027-01-09": "Estes dias são os de 29, 30 e 31 jan",
  "2027-01-10": "Estes dias são os de 29, 30 e 31 jan",
  "2027-01-29": "Estes dias são os de 8, 9 e 10 jan",
  "2027-01-30": "Estes dias são os de 8, 9 e 10 jan",
  "2027-01-31": "Estes dias são os de 8, 9 e 10 jan",
  "2027-02-03": "Francisco sem aulas",
  "2027-02-04": "Francisco sem aulas",
  "2027-02-05": "Francisco sem aulas | Manuel: pode ir mascarado, sem acessórios que possam ser prejudiciais para as crianças. Atividades com o tema do Carnaval",
  "2027-02-08": "Francisco e Manuel sem aulas | Interrupção do Carnaval, de 8 a 10 de fevereiro",
  "2027-02-09": "Interrupção do Carnaval, de 8 a 10 de fevereiro | Manuel: o Jardim-Escola está encerrado",
  "2027-02-10": "Francisco e Manuel sem aulas | Interrupção do Carnaval, de 8 a 10 de fevereiro",
  "2027-03-19": "Dia do Pai",
  "2027-03-23": "Francisco e Manuel sem aulas",
  "2027-03-24": "Francisco e Manuel sem aulas",
  "2027-03-25": "Francisco e Manuel sem aulas",
  "2027-03-29": "Francisco e Manuel sem aulas",
  "2027-03-30": "Francisco e Manuel sem aulas",
  "2027-03-31": "Francisco e Manuel sem aulas",
  "2027-04-01": "Francisco e Manuel sem aulas",
  "2027-04-02": "Francisco e Manuel sem aulas",
  "2027-05-02": "Dia da Mãe: ficam com a Rita. A Rita vai buscá-los de manhã",
  "2027-05-19": "Anos da mãe da Rita a 21. A Rita viaja no fim de semana, de 19 a 23: dias ajustados",
  "2027-06-13": "Santo António: a folha não indica com quem ficam",
  "2027-12-20": "Férias dos miúdos",
  "2027-12-21": "Férias dos miúdos",
  "2027-12-22": "Férias dos miúdos",
  "2027-12-23": "Férias dos miúdos",
  "2027-12-24": "Passam a Consoada com a Rita",
  "2027-12-25": "Passam o Natal com o Bruno, ao almoço",
  "2027-12-27": "Férias dos miúdos",
  "2027-12-28": "Férias dos miúdos",
  "2027-12-29": "Férias dos miúdos",
  "2027-12-30": "Férias dos miúdos",
  "2027-12-31": "Férias dos miúdos",
};

export const HOLIDAYS_2027: Record<string, string> = {
  "2027-01-01": "Ano Novo",
  "2027-02-09": "Carnaval",
  "2027-03-26": "Sexta-feira Santa",
  "2027-03-28": "Páscoa",
  "2027-04-25": "Dia da Liberdade",
  "2027-05-01": "Dia do Trabalhador",
  "2027-05-27": "Corpo de Deus",
  "2027-06-10": "Dia de Portugal",
  "2027-06-13": "Santo António",
  "2027-08-15": "Assunção de Nossa Senhora",
  "2027-10-05": "Implantação da República",
  "2027-11-01": "Todos os Santos",
  "2027-12-01": "Restauração da Independência",
  "2027-12-08": "Imaculada Conceição",
  "2027-12-25": "Natal",
};
