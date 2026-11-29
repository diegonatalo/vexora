import Link from "next/link";
import { BrandLink } from "@/components/landing/brand-link";
import { LegalPage } from "@/components/legal-page";
import { SiteFooter } from "@/components/site-footer";
import { PRIVACY_EMAIL, SOURCE_URL } from "@/lib/site";

/** Data da última mudança nos textos (`AAAA-MM-DD`). */
const UPDATED_AT = "2026-11-29";

const linkClass = "text-accent-deep font-semibold underline underline-offset-2";

const Header = () => (
  <div className="mb-10">
    <BrandLink />
  </div>
);

const Footer = () => <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl="https://diegonatalo.dev" />;

const Contact = () => (
  <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>
    {PRIVACY_EMAIL}
  </a>
);

export const PrivacyPage = () => (
  <>
    <LegalPage
      header={<Header />}
      title="Privacidade"
      summary="O Vexora guarda a sua conta e o seu currículo num banco de dados, para você editar de qualquer aparelho. Aqui está o que fica guardado, quem recebe e como apagar."
      updatedAt={UPDATED_AT}
      sections={[
        {
          id: "o-que-fica-guardado",
          title: "O que fica guardado",
          content: (
            <>
              <p>
                Da sua conta: <strong>nome e e-mail</strong>, e a senha, guardada só como hash (não dá para ler a senha
                a partir dele). Para manter você conectado, também o endereço IP e o navegador de cada sessão. Para
                limitar tentativas de login, um contador por endereço IP, que não fica ligado à conta.
              </p>
              <p>
                Do currículo: tudo o que você preenche no editor, como nome, cargo desejado, cidade, telefone, e-mail,
                links (LinkedIn, GitHub, portfólio), resumo, experiências, formação, cursos, idiomas e habilidades.
              </p>
              <p>
                Esses dados ficam num banco de dados Postgres, ligados à sua conta, e só são usados para o Vexora
                funcionar. O PDF é gerado no seu navegador. No navegador ficam apenas o cookie de sessão e a escolha de
                tema claro ou escuro.
              </p>
            </>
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
          id: "terceiros",
          title: "Quem mais recebe dados",
          content: (
            <>
              <p>
                A <strong>Vercel</strong>, a hospedagem do site, que registra dados técnicos de acesso (como IP e
                navegador) para entregar as páginas e roda o servidor que lê e grava o currículo, e o{" "}
                <strong>Neon</strong>, onde fica o banco de dados. Os dois recebem os dados para o Vexora funcionar. O
                banco e o servidor que lê e grava ficam em <strong>São Paulo</strong>. Mas a Vercel e o Neon são empresas estrangeiras e{" "}
                <strong>podem tratar dados fora do Brasil</strong>, por exemplo em suporte, manutenção e registros
                técnicos (transferência internacional, LGPD, art. 33).
              </p>
              <p>
                O único cookie é o de sessão, necessário para manter você conectado. Não usamos estatísticas de
                visita, propaganda nem cookies de rastreamento, e não vendemos nem compartilhamos dados com mais
                ninguém.
              </p>
            </>
          ),
        },
        {
          id: "copia-dos-dados",
          title: "Cópia dos seus dados",
          content: (
            <p>
              O botão &quot;Baixar PDF&quot; gera o currículo a qualquer momento. Se quiser uma cópia de tudo o que está
              na sua conta, peça pelo contato abaixo, com o e-mail da conta. Enviamos os dados num arquivo para esse
              mesmo e-mail.
            </p>
          ),
        },
        {
          id: "como-apagar",
          title: "Como apagar",
          content: (
            <p>
              No editor, &quot;Excluir conta&quot; (com a sua senha) apaga a conta e o currículo na hora, sem volta.
              Cópias podem continuar por um tempo no histórico de recuperação do Neon e em cópias de segurança feitas
              para manutenção. O contador de tentativas por IP não é apagado com a conta.
            </p>
          ),
        },
        {
          id: "contato",
          title: "Contato",
          content: (
            <p>
              Dúvidas sobre esta página: <Contact />.
            </p>
          ),
        },
      ]}
    />
    <Footer />
  </>
);

export const TermsPage = () => (
  <>
    <LegalPage
      header={<Header />}
      title="Termos de uso"
      summary="As regras para usar o Vexora. Ao criar uma conta, você concorda com elas."
      updatedAt={UPDATED_AT}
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
