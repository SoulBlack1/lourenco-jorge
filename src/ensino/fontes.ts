import type { FonteEnsino } from './tipos';

export const FONTES_ENSINO = {
  amib: { nome: 'AMIB/SBPT, Orientações práticas de ventilação mecânica, 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11796564' },
  basico: { nome: 'Revisão: ventilação mecânica invasiva básica, PMC6284234', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6284234' },
  hess: { nome: 'Hess, mecânica respiratória no paciente ventilado, Respir Care 2014;59(11):1773', url: 'https://rc.rcjournal.com/node/2997.full.print' },
  grinnan: { nome: 'Grinnan e Truwit, Crit Care 2005;9(5):472', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1297597' },
  amato: { nome: 'Amato et al., N Engl J Med 2015;372:747', url: 'https://pubmed.ncbi.nlm.nih.gov/25693014/' },
  arma: { nome: 'ARDS Network, N Engl J Med 2000;342:1301', url: 'https://pubmed.ncbi.nlm.nih.gov/10793162/' },
  ardsnet: { nome: 'ARDSNet, resumo do protocolo de ventilação, 2008', url: 'https://www.adventhealth.com/sites/default/files/assets/ventilator_protocol_2008-07ardsnet-table.pdf' },
  protocolo: { nome: 'Protocolo ARDSNet em tabela, PMC3239386', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3239386/table/T8' },
  peso: { nome: 'Fórmula do peso predito, PMC2249616, tabela 8', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2249616/table/Tab8' },
  autopeep: { nome: 'Mughal et al., Auto-PEEP, Cleve Clin J Med 2005;72(9):801', url: 'https://www.ccjm.org/content/72/9/801.full.pdf' },
  asma: { nome: 'Oddo et al., ventilação na asma grave, Intensive Care Med 2006;32:501', url: 'https://link.springer.com/content/pdf/10.1007/s00134-005-0045-x.pdf' },
  p01: { nome: 'Telias et al., AJRCCM 2020;201(9):1086', url: 'https://pubmed.ncbi.nlm.nih.gov/32097569/' },
  cuff: { nome: 'Cuidados com o balonete, Ann Intensive Care 2014;4:7', url: 'https://link.springer.com/article/10.1186/2110-5820-4-7' },
  cuffCaem: { nome: 'Pressão do cuff ao longo do tempo, PMC3506174', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3506174' },
  cuff2024: { nome: 'Mu et al., lesão de mucosa com 30 cmH₂O, Front Med 2024;11:1468310', url: 'https://www.frontiersin.org/journals/medicine/articles/10.3389/fmed.2024.1468310/full' },
  rsbi: { nome: 'Trivedi et al., metanálise do FR/VC, Chest 2022;161(1):97', url: 'https://pubmed.ncbi.nlm.nih.gov/34181953/' },
  news: { nome: 'Royal College of Physicians, NEWS2, 2017', url: 'https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf' },
  modelo: { nome: 'Exemplos de mecânica normal e na DPOC, Respir Care 2019;64(12):1555', url: 'https://rc.rcjournal.com/content/respcare/64/12/1555.full-text.print' },
  fisiologia: { nome: 'Conta a partir da definição (fisiologia básica)', url: '' },
} satisfies Record<string, FonteEnsino>;
export type IdFonte = keyof typeof FONTES_ENSINO;
