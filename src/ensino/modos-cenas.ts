import { cena, ritmo } from './modos';

/** Cenas usadas nas fichas, aulas e casos. Os números citados no texto são conferidos em `conteudo.test.ts`. */
const VARIA = [1, 1.35, 0.75, 1.15];
const DPOC = { modo: 'PSV' as const, fr: 0, c: 60, r: 22 };

export const CENAS = {
  vcv: cena({ pausa: 0.3 }),
  vcvAssistido: cena({ fr: 12, fluxo: 60, esforcos: ritmo(17, 4, 0.8) }),
  pcv: cena({ modo: 'PCV', pressao: 10 }),
  pcvRigido: cena({ modo: 'PCV', pressao: 10, c: 25 }),
  pcvAssistido: cena({ modo: 'PCV', fr: 12, pressao: 9, esforcos: ritmo(17, 4, 0.8, { varia: VARIA }) }),
  psv: cena({ modo: 'PSV', fr: 0, pressao: 8, esforcos: ritmo(17, 5, 0.9, { varia: VARIA }) }),
  cpap: cena({ modo: 'CPAP', fr: 0, esforcos: ritmo(17, 9, 1.1, { varia: [1, 1.2, 0.85] }) }),
  simv: cena({ modo: 'SIMV', fr: 8, vc: 450, fluxo: 55, pressao: 7, esforcos: ritmo(20, 4.5, 0.85, { varia: [1, 1.2, 0.85] }) }),
  ineficaz: cena({ ...DPOC, pressao: 18, esforcos: ritmo(26, 6, 0.7, { segundos: 40 }) }),
  ineficazCorrigido: cena({ ...DPOC, pressao: 10, ciclagem: 0.5, esforcos: ritmo(26, 6, 0.7) }),
  duplo: cena({ fr: 10, vc: 320, fluxo: 60, c: 40, esforcos: ritmo(16, 17, 1.3) }),
  duploCorrigido: cena({ fr: 10, vc: 380, fluxo: 45, pausa: 0.4, c: 40, esforcos: ritmo(16, 7, 0.9) }),
  fome: cena({ fr: 10, fluxo: 30, esforcos: ritmo(16, 10, 0.85) }),
  fomeCorrigida: cena({ fr: 10, fluxo: 65, esforcos: ritmo(16, 5, 0.8) }),
  tardia: cena({ ...DPOC, pressao: 14, ciclagem: 0.1, esforcos: ritmo(12, 6.5, 0.75) }),
  tardiaCorrigida: cena({ ...DPOC, pressao: 14, ciclagem: 0.45, esforcos: ritmo(12, 6.5, 0.75) }),
  precoce: cena({ modo: 'PSV', fr: 0, pressao: 9, c: 25, r: 8, ciclagem: 0.6, esforcos: ritmo(16, 6.5, 1.3) }),
  precoceCorrigida: cena({ modo: 'PSV', fr: 0, pressao: 9, c: 25, r: 8, ciclagem: 0.1, esforcos: ritmo(16, 6.5, 1.3) }),
  reverso: cena({ fr: 18, vc: 380, c: 30, fluxo: 60, reverso: { atraso: 0.35, forca: 16, dura: 1 } }),
  rampaCurta: cena({ modo: 'PSV', fr: 0, pressao: 12, subida: 0.05, esforcos: ritmo(16, 5, 0.9) }),
  rampaLonga: cena({ modo: 'PSV', fr: 0, pressao: 12, subida: 0.4, esforcos: ritmo(16, 5, 0.9) }),
};
