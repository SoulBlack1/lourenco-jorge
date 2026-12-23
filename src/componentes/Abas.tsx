import { Tab, TabList } from '@astryxdesign/core/TabList';

/** Abas do Astryx. Em arquivo próprio porque pesam: só a Coordenação as carrega. */
export function Abas({ nome, atual, itens }: { nome: string; atual: string; itens: { id: string; nome: string; para: string }[] }) {
  return (
    <TabList aria-label={nome} value={atual} onChange={() => undefined} hasDivider className="abas">
      {itens.map((i) => (
        <Tab key={i.id} value={i.id} label={i.nome} href={i.para} />
      ))}
    </TabList>
  );
}
