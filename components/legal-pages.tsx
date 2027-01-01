import Link from "next/link";
import { BrandLink } from "@/components/landing/brand-link";
import { LegalPage } from "@/components/legal-page";
import { SiteFooter } from "@/components/site-footer";
import { Icon } from "@/components/ui/icons";
import { BUTTON } from "@/components/ui/styles";
import { AUTHOR_URL, PRIVACY_EMAIL, SITE_URL, SOURCE_URL, sessionCookieName } from "@/lib/site";

/** Data da última mudança em cada texto (`AAAA-MM-DD`). */
const PRIVACY_UPDATED_AT = "2027-01-01";
const TERMS_UPDATED_AT = "2026-12-08";

const linkClass = "text-ink decoration-line-strong font-medium underline underline-offset-[3px]";

/** Barra do topo: a marca e o caminho de volta para o editor. */
const TopBar = () => (
  <header className="border-line border-b">
    <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
      <BrandLink />
      <Link href="/app" className={`${BUTTON.secondary} ml-auto`}>
        <Icon name="arrow-left" size={16} />
        Abrir o editor
      </Link>
    </div>
  </header>
);

/** Abas entre os dois documentos, acima do título. */
const Tabs = ({ current }: { current: "privacidade" | "termos" }) => (
  <nav aria-label="Documentos" className="border-line bg-sunken mb-6 inline-flex gap-1 rounded-xl border p-1">
    {(
      [
        ["privacidade", "/privacidade", "Privacidade"],
        ["termos", "/termos", "Termos de uso"],
      ] as const
    ).map(([id, href, label]) => (
      <Link
        key={id}
        href={href}
        aria-current={current === id ? "page" : undefined}
        className={`inline-flex min-h-10 items-center rounded-[9px] px-3.5 text-sm font-medium ${
          current === id ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink"
        }`}
      >
        {label}
      </Link>
    ))}
  </nav>
);

const Footer = () => <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl={AUTHOR_URL} />;

const Contact = () => (
  <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>
    {PRIVACY_EMAIL}
  </a>
);

export const PrivacyPage = () => (
  <>
    <TopBar />
    <LegalPage
      header={<Tabs current="privacidade" />}
      title="Privacidade"
      summary="O Vexora guarda a sua conta e o seu currículo num banco de dados, para você editar de qualquer aparelho. Aqui está o que fica guardado, quem recebe e como apagar."
      updatedAt={PRIVACY_UPDATED_AT}
      sections={[
        {
          id: "responsavel",
          title: "Quem é o responsável",
          content: (
            <p>
              O Vexora é mantido por Diego Natalo, como projeto pessoal. Ele é o responsável pelos dados da sua conta e
              do seu currículo. Contato: <Contact />.
            </p>
          ),
        },
        {
          id: "o-que-fica-guardado",
          title: "O que fica guardado, para quê e por quanto tempo",
          content: (
            <>
              <ul className="list-disc space-y-3 pl-5">
                <li>
                  <strong>Conta:</strong> nome, e-mail e senha (guardada só como hash: não dá para ler a senha a partir
                  dele), para você entrar. Base legal: execução de contrato. Até você excluir a conta.
                </li>
                <li>
                  <strong>Currículo:</strong> tudo o que você preenche no editor, como nome, cargo desejado, cidade,
                  telefone, e-mail, links (LinkedIn, GitHub, portfólio), resumo, experiências, formação, cursos,
                  idiomas e habilidades, para você editar de qualquer aparelho e gerar o PDF. Base legal: execução de
                  contrato. Até você mudar o texto ou excluir a conta.
                </li>
                <li>
                  <strong>Sessão:</strong> o endereço IP e o navegador de cada sessão, para manter você conectado.
                  Base legal: legítimo interesse (segurança). Até você sair ou até 30 dias sem uso. A sessão vencida
                  sai na limpeza automática, explicada abaixo.
                </li>
                <li>
                  <strong>Tentativas:</strong> uma contagem por endereço IP das tentativas de login e dos pedidos de
                  e-mail, para barrar abusos. Ela não fica ligada à conta. Os e-mails da conta também têm uma
                  contagem por destinatário, guardada só como hash do endereço. Base legal: legítimo interesse
                  (segurança). Ficam até 1 dia depois da última tentativa, e então saem na limpeza automática.
                </li>
                <li>
                  <strong>Contagem de salvamentos:</strong> só o número de salvamentos do currículo no último minuto,
                  ligado à conta, para limitar o volume de gravações. Base legal: legítimo interesse (segurança). Fica
                  até 1 dia depois do último salvamento, e então sai na limpeza automática, ou na hora, se você excluir a
                  conta.
                </li>
                <li>
                  <strong>Links dos e-mails da conta:</strong> o de confirmar o e-mail vence em 24 horas e o de
                  trocar a senha, em 1 hora. Base legal: execução de contrato. Depois de vencer, saem na limpeza
                  automática, ou na hora, se você excluir a conta. O link de confirmação leva no endereço o
                  seu e-mail e o id da conta, então eles aparecem no registro de acesso da hospedagem quando você
                  abre o link.
                </li>
                <li>
                  <strong>Cadastro sem confirmar:</strong> se o e-mail nunca for confirmado, o cadastro fica por 7 dias, e
                  então sai na limpeza automática.
                </li>
              </ul>
              <p>
                <strong>Limpeza automática:</strong> roda quando alguém entra no Vexora, seja quem for, no máximo uma vez
                por hora. O que passou do prazo é apagado nela: em geral, no primeiro login de qualquer pessoa depois do
                prazo, e não no minuto em que ele termina.
              </p>
              <p>
                Esses dados ficam num banco de dados Postgres, ligados à sua conta, e só são usados para o Vexora
                funcionar. O PDF é gerado no seu navegador e não passa pelo servidor.
              </p>
            </>
          ),
        },
        {
          id: "dados-sensiveis",
          title: "Dados sensíveis",
          content: (
            <p>
              Não pedimos dados sensíveis, como saúde, deficiência, religião ou opinião política, nem CPF. Um currículo
              não precisa deles. Se você escrever algum por conta própria (no resumo, por exemplo), ele fica guardado
              como o resto do currículo, sem criptografia de ponta a ponta, até você apagar o texto ou excluir a conta.
            </p>
          ),
        },
        {
          id: "quem-consegue-ler",
          title: "Quem consegue ler",
          content: (
            <>
              <p>No editor, cada conta vê só o próprio currículo.</p>
              <p>
                Fora do editor, <strong>quem mantém o Vexora</strong> (Diego Natalo) administra o banco e a hospedagem
                e tecnicamente consegue ler o que você preenche. Os dados <strong>não têm criptografia de ponta a
                ponta</strong>.
              </p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies e dados no navegador",
          content: (
            <p>
              O único cookie é o de sessão, <code className="break-all">{sessionCookieName(SITE_URL)}</code>,
              necessário para manter você conectado. Ele dura até você sair ou até 30 dias sem uso, e os scripts da
              página não conseguem lê-lo. No navegador fica também a escolha de tema claro ou escuro (
              <code>vexora:theme:v1</code>). Não usamos estatísticas de visita, propaganda nem cookies de
              rastreamento.
            </p>
          ),
        },
        {
          id: "terceiros",
          title: "Quem mais recebe dados",
          content: (
            <>
              <ul className="list-disc space-y-3 pl-5">
                <li>
                  <strong>Vercel</strong> (Vercel Inc., <strong>Estados Unidos</strong>): a hospedagem do site. Roda o
                  servidor que lê e grava o currículo, em <strong>São Paulo</strong>, e registra dados técnicos de
                  acesso (IP, navegador e a página pedida, inclusive os links dos e-mails) para entregar as páginas e
                  evitar abusos.
                </li>
                <li>
                  <strong>Neon</strong> (Neon Inc., <strong>Estados Unidos</strong>): o banco de dados, na região de{" "}
                  <strong>São Paulo</strong>, onde ficam a conta e o currículo.
                </li>
                <li>
                  <strong>Resend</strong> (<strong>Estados Unidos</strong>): entrega os e-mails da conta, o link para
                  confirmar o e-mail e o link para trocar a senha. Recebe só o seu <strong>e-mail</strong> e o
                  conteúdo dessas mensagens. O Vexora não manda propaganda nem newsletter.
                </li>
              </ul>
              <p>
                As três são empresas dos Estados Unidos e <strong>podem tratar dados fora do Brasil</strong>, por
                exemplo em suporte, manutenção e registros técnicos (transferência internacional, LGPD, art. 33). Não
                vendemos nem compartilhamos dados com mais ninguém.
              </p>
            </>
          ),
        },
        {
          id: "copia-dos-dados",
          title: "Cópia dos seus dados",
          content: (
            <p>
              O botão &quot;Baixar PDF&quot; gera o currículo a qualquer momento. Em &quot;Sua conta&quot;, no editor,
              &quot;Baixar meus dados&quot; baixa um arquivo JSON com o nome, o e-mail e a data de criação da conta e o
              currículo inteiro. A senha, as sessões, as contagens e os links dos e-mails não vão no arquivo.
            </p>
          ),
        },
        {
          id: "como-apagar",
          title: "Como apagar",
          content: (
            <p>
              No editor, &quot;Excluir conta&quot; (com a sua senha) apaga na hora a conta, as sessões, os links de
              e-mail e o currículo, sem volta. Cópias podem continuar por um período limitado no histórico de
              recuperação do Neon, até sumirem sozinhas.
            </p>
          ),
        },
        {
          id: "direitos",
          title: "Seus direitos e contato",
          content: (
            <>
              <p>
                Pela LGPD (art. 18), você pode pedir para confirmar, ver, corrigir, levar ou apagar seus dados. No
                próprio editor, você vê e corrige o currículo, baixa a conta e o currículo (&quot;Baixar meus dados&quot;) e
                exclui a conta.
              </p>
              <p>
                Para o resto, como corrigir o nome ou o e-mail da conta, escreva para <Contact />, a partir do e-mail
                da conta. Respondemos em até 15 dias. Quando esta página mudar, a data no topo muda junto.
              </p>
            </>
          ),
        },
      ]}
    />
    <Footer />
  </>
);

export const TermsPage = () => (
  <>
    <TopBar />
    <LegalPage
      header={<Tabs current="termos" />}
      title="Termos de uso"
      summary="As regras para usar o Vexora. Ao criar uma conta, você concorda com elas."
      updatedAt={TERMS_UPDATED_AT}
      sections={[
        {
          id: "o-que-e",
          title: "O que é o Vexora",
          content: (
            <p>
              Um editor gratuito de currículo de uma página, pensado para sistemas de triagem (ATS), mantido por Diego
              Natalo como projeto pessoal. O código é aberto, no{" "}
              <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                GitHub
              </a>
              .
            </p>
          ),
        },
        {
          id: "sem-garantia",
          title: "O que ele não garante",
          content: (
            <p>
              A verificação ATS segue boas práticas conhecidas, mas cada empresa usa um sistema diferente. O Vexora não
              garante que o currículo será aprovado em nenhuma triagem nem que vai chegar a um recrutador.
            </p>
          ),
        },
        {
          id: "sua-conta",
          title: "Sua conta",
          content: (
            <p>
              Para usar o editor é preciso criar uma conta com e-mail e senha. A senha é sua: não compartilhe, e use uma
              que você não usa em outros sites. Você pode excluir a conta quando quiser, pelo próprio editor.
            </p>
          ),
        },
        {
          id: "seus-dados",
          title: "Seus dados",
          content: (
            <p>
              O que você preenche é seu e só é usado para o Vexora funcionar. Preencha só informações verdadeiras sobre
              você. Detalhes em{" "}
              <Link href="/privacidade" className={linkClass}>
                Privacidade
              </Link>
              .
            </p>
          ),
        },
        {
          id: "disponibilidade",
          title: "Disponibilidade",
          content: (
            <p>
              O Vexora é oferecido &quot;como está&quot;, sem garantia de que vai funcionar sempre ou sem erros. Ele pode
              mudar ou sair do ar.
            </p>
          ),
        },
        {
          id: "contato",
          title: "Contato",
          content: (
            <p>
              <Contact />
            </p>
          ),
        },
      ]}
    />
    <Footer />
  </>
);
