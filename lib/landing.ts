import type { IconName } from "@/components/ui/icons";

/** Textos da landing (`/`). As seções ficam em `components/landing/`. */

export const HERO = {
  kicker: "Currículo de 1 página para ATS",
  title: "Seu currículo passa pelo robô e chega no recrutador.",
  subtitle:
    "Muito currículo bom é descartado antes de alguém ler: os sistemas de triagem (ATS) não entendem colunas, ícones e tabelas. O Vexora monta um PDF de uma página que esses sistemas leem do jeito certo.",
  note: "Grátis. Crie uma conta e edite o currículo de qualquer aparelho.",
};

export type Step = { title: string; text: string };

export const STEPS: Step[] = [
  {
    title: "Preencha o perfil uma vez",
    text: "Contato, resumo, experiências, formação, cursos e habilidades, seção por seção. Tudo é salvo sozinho enquanto você digita.",
  },
  {
    title: "Veja se ainda cabe",
    text: "Um medidor mostra quanto da página já foi usado, e a prévia do PDF muda na hora. Passou de uma página, ele avisa o que enxugar.",
  },
  {
    title: "Baixe o PDF",
    text: "Com a verificação ATS em dia, é só baixar. O arquivo é gerado na hora, no seu navegador.",
  },
];

export type Feature = { icon: IconName; title: string; text: string };

export const FEATURES: Feature[] = [
  {
    icon: "shield",
    title: "Verificação ATS",
    text: "Confere texto selecionável, coluna única, títulos de seção padrão, fonte compatível, nada de tabelas, ícones ou imagens, e se cabe em 1 página.",
  },
  {
    icon: "eye",
    title: "Prévia ao vivo",
    text: "O PDF aparece ao lado do formulário e acompanha cada mudança. No celular, a prévia fica a um toque.",
  },
  {
    icon: "sparkles",
    title: "Espaço da página",
    text: "O medidor de espaço mostra quanto ainda cabe, para você decidir onde detalhar e onde cortar.",
  },
  {
    icon: "grip",
    title: "Ordem do seu jeito",
    text: "Arraste experiências, formações e cursos para mudar a ordem, e tire um item do CV sem apagá-lo, para adaptar o currículo a cada vaga.",
  },
  {
    icon: "user",
    title: "Salvo na sua conta",
    text: "O perfil é salvo enquanto você digita e abre em qualquer computador ou celular em que você entrar.",
  },
  {
    icon: "moon",
    title: "Claro ou escuro",
    text: "Tema claro e escuro, teclado em tudo e layout que funciona do celular ao monitor grande.",
  },
];

export type Screenshot = { light: string; dark: string; alt: string };

/** Prints gerados por `e2e/screenshots.spec.ts` (nunca à mão). */
export const SCREENSHOT: Screenshot = {
  light: "/landing/editor-claro.webp",
  dark: "/landing/editor-escuro.webp",
  alt: "Editor do Vexora com um perfil preenchido: seções à esquerda, formulário no meio e a prévia do PDF à direita.",
};

export type Faq = { question: string; answer: string };

export const FAQ: Faq[] = [
  {
    question: "É grátis mesmo?",
    answer: "É. Você só cria uma conta com e-mail e senha. Não tem plano pago nem limite de downloads.",
  },
  {
    question: "Onde ficam os meus dados?",
    answer:
      "Na sua conta, num banco de dados em São Paulo. Cada conta vê só o próprio currículo, e excluir a conta apaga os seus dados do app.",
  },
  {
    question: "Como levo o currículo para outro computador?",
    answer: "É só entrar com a mesma conta: o currículo abre do jeito que você deixou.",
  },
  {
    question: "O que é ATS?",
    answer:
      "Applicant Tracking System: o sistema que muitas empresas usam para receber e filtrar currículos. Ele lê o texto do PDF; layouts com colunas, tabelas ou imagens costumam sair embaralhados ou vazios.",
  },
];

/** O currículo de exemplo da landing (pessoa fictícia, o mesmo dos prints). */
export const SAMPLE_CV = {
  name: "MARINA DUARTE",
  role: "Analista de Dados",
  contact: "Curitiba, PR · (41) 99999-0000 · marina@exemplo.com",
  sections: [
    {
      title: "RESUMO",
      text: "Analista de dados com 5 anos de experiência em varejo, transformando vendas e estoque em painéis que guiam decisões de compra.",
    },
    {
      title: "EXPERIÊNCIA",
      text: "Analista de Dados Pleno · Rede Exemplo de Supermercados · 03/2022 – Atual. Criei painéis de vendas por loja usados pelos 40 gerentes da rede toda semana.",
    },
    { title: "FORMAÇÃO", text: "Bacharelado em Estatística · Universidade Federal Exemplo · 02/2015 – 12/2019" },
    { title: "HABILIDADES", text: "Técnicas: SQL, Python, Power BI, Estatística. Ferramentas: Excel, Git, BigQuery." },
  ],
};

/** Os itens da verificação ATS do editor (`lib/ats/checks.ts`), na mesma ordem. */
export const ATS_CHECKS = [
  "Texto real e selecionável no PDF",
  "Coluna única, ordem de leitura correta",
  "Títulos de seção padrão",
  "Fonte compatível (Arial)",
  "Letras e símbolos que a fonte do PDF tem",
  "Sem tabelas, ícones nem imagens",
  "Cabe em 1 página",
  "Datas no padrão MM/AAAA",
  "Contato completo",
];
