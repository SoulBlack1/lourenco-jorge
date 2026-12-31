/**
 * Trilhas que a equipe já pode ver. Uma trilha só entra aqui depois que a coordenação confere o conteúdo;
 * até lá, aparece só para quem coordena, com a marca "em revisão".
 */
export const TRILHAS_LIBERADAS: readonly string[] = [];

export const trilhaLiberada = (id: string) => TRILHAS_LIBERADAS.includes(id);
export const mostraEnsino = (coordena: boolean) => coordena || TRILHAS_LIBERADAS.length > 0;
