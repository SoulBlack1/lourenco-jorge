/** Peças do Astryx com os nomes e os padrões do app. As telas usam estas, e não o pacote direto. */
import { Children, isValidElement, type ComponentProps, type MouseEvent, type ReactNode, type Ref } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Link } from 'react-router-dom';
import { useTema } from '../lib/aparencia';
import { lourencoJorgeTheme } from '../tema/lourenco-jorge';

/** Só os textos das peças usadas aqui (de locales/pt-BR.json do pacote); o arquivo inteiro pesa 180 kB. Peça nova: trazer os dela. */
const TEXTOS = {
  '@astryx.banner.dismiss': { defaultMessage: "Dispensar" },
  '@astryx.banner.dismissTitled': { defaultMessage: "{dismiss} {title}" },
  '@astryx.tabList.label': { defaultMessage: "Guias" },
  '@astryx.link.newTab': { defaultMessage: "(abre em uma nova guia)" },
  '@astryx.banner.collapse': { defaultMessage: "Recolher" },
  '@astryx.banner.expand': { defaultMessage: "Expandir" },
  '@astryx.button.loading': { defaultMessage: "Carregando" },
};

/** O Astryx escreve `href`; o roteador do app espera `to`. */
function LinkDoApp({ href, ...resto }: ComponentProps<'a'>) {
  return <Link to={href ?? ''} {...resto} />;
}

export function ProvedorVisual({ children }: { children: ReactNode }) {
  const tema = useTema();
  return (
    <InternationalizationProvider locale="pt-BR" messages={{ 'pt-BR': TEXTOS }}>
      <Theme theme={lourencoJorgeTheme} mode={tema === 'escuro' ? 'dark' : 'light'}>
        <LinkProvider component={LinkDoApp}>{children}</LinkProvider>
      </Theme>
    </InternationalizationProvider>
  );
}

/** O texto que se lê num trecho de tela: vira o nome do botão para o leitor de tela. */
export function textoDe(no: ReactNode): string {
  return Children.toArray(no)
    .map((n) => (isValidElement<{ children?: ReactNode }>(n) ? textoDe(n.props.children) : String(n)))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

const VARIANTES = { normal: 'secondary', primario: 'primary', perigo: 'destructive', discreto: 'ghost' } as const;

interface PropsBotao {
  tom?: keyof typeof VARIANTES;
  /** Ocupa a largura toda. */
  largo?: boolean;
  /** Endereço: o botão vira link. */
  para?: string;
  type?: 'button' | 'submit';
  value?: string;
  disabled?: boolean;
  tabIndex?: number;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  /** Nome para o leitor de tela, quando o texto do botão sozinho não basta. */
  'aria-label'?: string;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

export function Botao({ tom = 'normal', largo, para, disabled, children, 'aria-label': nome, ...resto }: PropsBotao) {
  return (
    <Button
      {...resto}
      label={nome ?? textoDe(children)}
      variant={VARIANTES[tom]}
      isDisabled={disabled}
      href={para}
      className={`botao${tom === 'primario' ? ' botao-primario' : ''}${largo ? ' largo' : ''}`}
    >
      {nome ? children : undefined}
    </Button>
  );
}

const TONS = { neutro: 'neutral', leito: 'blue', bom: 'green', atencao: 'yellow', atraso: 'red', critico: 'error' } as const;

export function Selo({ tom = 'neutro', className = '', children, ...resto }: { tom?: keyof typeof TONS; className?: string; title?: string; children: ReactNode }) {
  return <Badge {...resto} variant={TONS[tom]} className={`selo ${className}`} label={children} />;
}

export function Aviso({ tipo = 'warning', className = '', children, ...resto }: { tipo?: 'warning' | 'info' | 'error'; className?: string; role?: string; 'aria-labelledby'?: string; children: ReactNode }) {
  return <Banner {...resto} status={tipo} className={`aviso ${className}`} title={<div className="aviso-texto">{children}</div>} />;
}

export function Vazio({ children, role }: { children: ReactNode; role?: string }) {
  return <EmptyState role={role} headingLevel={2} isCompact className="vazio" title={textoDe(children)} />;
}

export function Filtro({ ligado, onLigar, contagem, children }: { ligado: boolean; onLigar: () => void; contagem?: ReactNode; children: ReactNode }) {
  return (
    <ToggleButton label={textoDe([children, contagem !== undefined && contagem !== '' && ` ${contagem}`].filter(Boolean) as ReactNode)} isPressed={ligado} onPressedChange={onLigar} className="chip">
      {children}
      {contagem !== undefined && <span className="chip-contagem">{contagem}</span>}
    </ToggleButton>
  );
}

/** Própria, e não a do Astryx: a de lá traz menus e janelas que o app não usa (quase 30 kB a mais para baixar ao abrir). */
export function Trilha({ itens }: { itens: ({ para: string; nome: string } | false | null | undefined)[] }) {
  return (
    <nav className="trilha" aria-label="Trilha">
      <ol>
        {itens.map((i) => i && (
          <li key={i.para}>
            <Link to={i.para}>{i.nome}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Progresso({ nome, valor, total }: { nome: string; valor: number; total: number }) {
  return <ProgressBar label={nome} value={valor} max={total} variant="success" hasValueLabel formatValueLabel={(v, m) => `${v} de ${m}`} className="progresso-astryx" />;
}
