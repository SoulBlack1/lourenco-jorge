import { item, op } from './ajudantes';
import type { DefinicaoEscala, FaixaInterpretacao } from './tipos';

/*
 * Classificação WIfI da Society for Vascular Surgery (membro inferior ameaçado).
 *
 * Três componentes graduados de 0 a 3: ferida (Wound), isquemia (Ischemia) e infecção
 * do pé (foot Infection) (Mills et al., 2014). O app mostra o código W-I-fI. O estágio
 * clínico de 1 a 4 (risco de amputação em 1 ano) sai de uma tabela de 64 combinações
 * do artigo original, que não pôde ser lida (acesso pago); por isso o app não calcula
 * o estágio. Os critérios de cada grau foram escritos a partir da classificação e
 * ficam marcados para conferência.
 */
const faixas: FaixaInterpretacao[] = [];
for (let w = 0; w <= 3; w++) {
  for (let i = 0; i <= 3; i++) {
    for (let f = 0; f <= 3; f++) {
      const codigo = w * 100 + i * 10 + f;
      faixas.push({ minimo: codigo, maximo: codigo, texto: `W${w} · I${i} · fI${f}` });
    }
  }
}

export const wifi: DefinicaoEscala = {
  id: 'wifi',
  versao: '1.0.0',
  nome: 'Classificação WIfI do membro ameaçado',
  nomeOriginal: 'SVS Lower Extremity Threatened Limb Classification System (WIfI)',
  sigla: 'WIfI',
  descricao: 'Classifica ferida, isquemia e infecção do pé, cada uma de 0 a 3.',
  direitos: 'Classificação da Society for Vascular Surgery (Mills et al., 2014). Termos para uso em software não foram confirmados.',
  descricaoResultado: 'código W-I-fI',
  avisos: [
    'O app não calcula o estágio clínico (1 a 4). Use a tabela de Mills et al. (2014) com o código W-I-fI.',
    'Os critérios de cada grau não foram conferidos no artigo original. Conferir na publicação da SVS.',
  ],
  pontuacao: {
    modo: 'regra',
    minimo: 0,
    maximo: 333,
    calcular: (r) => (r.w ?? 0) * 100 + (r.i ?? 0) * 10 + (r.fi ?? 0),
  },
  dominios: [
    {
      id: 'componentes',
      nome: 'Componentes',
      itens: [
        item('w', 'W', 'Ferida (Wound)', [
          op(0, 'W0', 'Sem úlcera e sem gangrena (dor isquêmica em repouso)'),
          op(1, 'W1', 'Úlcera pequena e superficial na perna ou pé distal, sem osso exposto (exceto falange distal); sem gangrena'),
          op(2, 'W2', 'Úlcera mais profunda com osso, articulação ou tendão expostos; ou úlcera rasa de calcanhar sem envolver o calcâneo; ou gangrena limitada aos dedos'),
          op(3, 'W3', 'Úlcera extensa e profunda de antepé e/ou mediopé, ou úlcera profunda de calcanhar; ou gangrena extensa de antepé/mediopé ou necrose de calcanhar'),
        ], false),
        item('i', 'I', 'Isquemia (Ischemia)', [
          op(0, 'I0', 'ITB ≥ 0,80; pressão sistólica no tornozelo > 100 mmHg; pressão no hálux ou TcPO₂ ≥ 60 mmHg'),
          op(1, 'I1', 'ITB 0,60–0,79; tornozelo 70–100 mmHg; hálux ou TcPO₂ 40–59 mmHg'),
          op(2, 'I2', 'ITB 0,40–0,59; tornozelo 50–70 mmHg; hálux ou TcPO₂ 30–39 mmHg'),
          op(3, 'I3', 'ITB ≤ 0,39; tornozelo < 50 mmHg; hálux ou TcPO₂ < 30 mmHg'),
        ], false, { instrucao: 'Com artérias calcificadas e ITB não confiável, use a pressão no hálux ou a TcPO₂.' }),
        item('fi', 'fI', 'Infecção do pé (foot Infection)', [
          op(0, 'fI0', 'Sem sinais ou sintomas de infecção'),
          op(1, 'fI1', 'Infecção local só de pele e subcutâneo; eritema de mais de 0,5 a 2 cm ao redor da úlcera'),
          op(2, 'fI2', 'Eritema maior que 2 cm ou infecção de estruturas profundas (abscesso, osteomielite, artrite séptica, fasciíte), sem resposta inflamatória sistêmica'),
          op(3, 'fI3', 'Infecção local com sinais de resposta inflamatória sistêmica (2 ou mais critérios de SIRS)'),
        ], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'O resultado é o código W-I-fI. O estágio clínico de risco de amputação deve ser lido na tabela da SVS.',
    faixas,
    notas: ['A classificação estratifica o risco de amputação e o benefício esperado da revascularização (Mills et al., 2014).'],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Mills JL, Conte MS, Armstrong DG, Pomposelli FB, Schanzer A, Sidawy AN, Andros G',
      ano: 2014,
      titulo:
        'The Society for Vascular Surgery Lower Extremity Threatened Limb Classification System: risk stratification based on wound, ischemia, and foot infection (WIfI)',
      periodico: 'Journal of Vascular Surgery',
      volume: '59(1)',
      paginas: '220-234',
      pmid: '24126108',
      doi: '10.1016/j.jvs.2013.08.003',
    },
  ],
};
