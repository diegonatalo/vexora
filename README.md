<!-- Arquivo gerado pelo readme-kit. Não edite aqui: altere docs/readme/ e rode "readme-kit build". -->
<div align="center">

<img src="docs/assets/banner.svg" alt="Vexora: Cadastre seu perfil uma vez e baixe um CV de 1 página otimizado para ATS. Stack: Next.js 16, React 19, TypeScript 6, Tailwind CSS 4" width="100%" />

<a href="https://vexoradn.vercel.app"><img src="docs/assets/btn-demo.svg" alt="Abrir o app ↗" height="46" /></a>

[![CI](https://github.com/diegonatalo/vexora/actions/workflows/ci.yml/badge.svg)](https://github.com/diegonatalo/vexora/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![dados](https://img.shields.io/badge/dados-na_sua_conta-18181b?style=flat-square)
![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-16a34a?style=flat-square)

<a href="#demonstração">Demonstração</a> · <a href="#como-funciona">Como funciona</a> · <a href="#rodando-localmente">Rodando localmente</a>

<br />

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/shot-01.svg" /><img src="docs/assets/shot-01-light.svg" alt="Editor do Vexora no tema escuro: seções à esquerda com a conta embaixo, formulário de dados pessoais no centro e, à direita, o espaço da página e a prévia do PDF" width="100%" /></picture>
<br />
<sub><b>Editor</b>: seções e conta à esquerda, formulário no centro e o PDF à direita, no tema claro ou escuro. Os dados do print são fictícios.</sub>

</div>

## Sobre

O Vexora é um gerador de currículo em PDF. Você cadastra seu perfil uma vez, confere a verificação ATS (os sistemas que leem currículos antes de um recrutador) e baixa um CV de 1 página que esses sistemas conseguem ler.

O editor pede uma conta (e-mail e senha, com Better Auth, confirmada por um link no e-mail) e salva o perfil num banco Postgres (Neon, via Drizzle) enquanto você digita, para abrir em qualquer aparelho. O PDF e a verificação ATS continuam rodando no navegador, sem IA generativa. A interface é em português do Brasil, em tons de zinc nos temas claro e escuro, com a fonte Geist.

**Stack:** Next.js 16 · React 19 · TypeScript 6 · Tailwind CSS 4 · Zod · React Hook Form · Drizzle · Neon Postgres · Better Auth · Resend · @react-pdf/renderer · pdfjs-dist · Vitest 5

## Destaques

- **Checagens sobre o PDF real.** O PDF é gerado como texto com `@react-pdf/renderer` e lido de volta com `pdfjs-dist`, então a verificação ATS e a contagem de páginas usam o arquivo real, não uma estimativa.
- **Sem IA generativa.** O PDF e a verificação ATS rodam no navegador, sem IA generativa. A conta (Better Auth) e o perfil ficam no Postgres (Neon, via Drizzle).
- **Testes num Postgres de verdade.** A leitura e a gravação do currículo são testadas num Postgres real (versão, conflito, primeira visita e isolamento entre contas), sempre no CI.
- **E2E com acessibilidade.** O Playwright percorre os fluxos inteiros com uma conta nova por teste e roda o axe (WCAG 2.1, níveis A e AA) nas telas principais, nos temas claro e escuro.
- **Banco de produção protegido.** Fora do localhost, `pnpm dev`, as migrações e o E2E só aceitam banco terminado em `_dev` ou `_dev_test` (`lib/dev-database.ts`).

## Funcionalidades

- **Editor por seções.** Formulário em seções, com navegação lateral, progresso e validação ao sair do campo. Salva na sua conta a cada edição, mesmo incompleto.
- **CV de 1 página para ATS.** PDF de uma coluna, só texto, em Helvetica, sem imagens, ícones nem tabelas, com títulos padrão e texto selecionável na ordem certa.
- **Ajuste automático de página.** Espaçamento, fonte (11 a 10pt) e margens (até 36pt) se ajustam até caber em 1 página. Se não couber, o download trava e o app sugere cortes.
- **Verificação ATS.** Nove checagens no PDF real, relido com pdfjs: contato, títulos, fonte, caracteres, imagens e páginas, cada uma com o problema e a correção.
- **Pré-visualização fiel.** A prévia desenha os mesmos bytes que serão baixados, em canvas, para funcionar também no iOS e em Androids que não exibem PDF em iframe.
- **Organização livre.** Arraste experiências, formações e certificações. "Exibir no CV" oculta um item do PDF sem apagá-lo. Habilidades em grupos com nomes seus.
- **Conta e privacidade (LGPD).** E-mail confirmado por link. Cada conta vê só o próprio currículo, baixa uma cópia em JSON e, ao ser excluída, tem os dados apagados.
- **Em qualquer aparelho.** O currículo abre onde você entrar, e duas abas editando ao mesmo tempo não se sobrescrevem. Temas claro e escuro, em português do Brasil.

## Demonstração

<div align="center">

<img src="docs/assets/shot-02.svg" alt="Seção Experiência com o cartão aberto: alça para arrastar, interruptor Exibir no CV, cargo, empresa, datas e tópicos com contador de caracteres" width="100%" />
<br />
<sub><b>Experiência</b>: "Exibir no CV" oculta o item do PDF sem apagá-lo.</sub>

<br />

<img src="docs/assets/shot-03.svg" alt="Editor no celular, com as seções numa faixa de botões, e a prévia do CV com o espaço da página usado" width="100%" />
<br />
<sub><b>No celular</b>: as seções viram uma faixa de botões, e o seletor Editar e Prévia alterna entre o formulário e o PDF.</sub>

</div>

## Como funciona

| Conceito | Regra |
|---|---|
| **PDF real** | O PDF é gerado como texto com `@react-pdf/renderer` e lido de volta com `pdfjs-dist`. As checagens e a contagem de páginas usam o arquivo real, não uma estimativa. |
| **Ajuste para 1 página** | Seis níveis, do padrão (11pt) até margens de 36pt, passando por espaçamento menor e fonte de 10,5 e 10pt. Se nem o último couber, o download fica desabilitado. |
| **Exibir no CV** | Cada experiência, formação, certificação, idioma e grupo de habilidades pode ser ocultado do PDF sem apagar. Não há limite de itens. |
| **Rascunho sempre salvo** | O formulário aceita campos vazios. O que estiver preenchido precisa ser válido, e a obrigatoriedade de e-mail e telefone é cobrada pela verificação ATS. |
| **Bloqueio do download** | Só nome vazio e CV acima de 1 página bloqueiam o botão. As demais falhas aparecem como avisos. |

Todas as decisões, com o porquê, estão em [`docs/decisions.md`](docs/decisions.md).

## Rodando localmente

Requer [Node.js](https://nodejs.org) 24 ou mais novo.

```bash
git clone https://github.com/diegonatalo/vexora.git
cd vexora
pnpm install
cp .env.example .env.local   # e preencha (veja abaixo)
pnpm db:migrate              # cria as tabelas no banco de desenvolvimento
pnpm dev                     # http://localhost:3000
```

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Gera o build de produção |
| `pnpm start` | Serve o build de produção |
| `pnpm lint` | Roda o ESLint |
| `pnpm typecheck` | Confere os tipos do TypeScript |
| `pnpm test` | Roda os testes uma vez |
| `pnpm test:coverage` | Roda os testes com relatório de cobertura |
| `pnpm test:watch` | Roda os testes e reexecuta ao salvar |
| `pnpm check` | Roda typecheck, lint e testes em sequência |
| `pnpm test:e2e` | Roda os testes de ponta a ponta (Playwright) |
| `pnpm db:generate` | Gera uma migração em `drizzle/` a partir de `lib/db/schema.ts` |
| `pnpm db:migrate` | Aplica as migrações no banco do `.env.local` |

### Variáveis de ambiente

Estão todas no [`.env.example`](.env.example).

<details>
<summary>Ver as 7 variáveis</summary>

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Postgres (Neon). Em desenvolvimento, uma branch `dev` com um banco terminado em `_dev`: fora disso, `pnpm dev`, `db:migrate` e o E2E recusam o banco (`lib/dev-database.ts`). |
| `DATABASE_URL_UNPOOLED` | A mesma, sem o pooler, usada pelas migrações. |
| `TEST_DATABASE_URL` | Opcional: banco descartável para os testes de `lib/data` no Postgres (cada teste apaga as tabelas). Local, ou com nome terminado em `_dev_test`. Sem ela, esses testes são pulados no computador; no CI rodam sempre, no Postgres do `ci.yml`. |
| `BETTER_AUTH_SECRET` | Assina os cookies de sessão. Um diferente por ambiente (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL` | Endereço local (`http://localhost:3000`). Na Vercel não precisa. |
| `RESEND_API_KEY` | Chave do [Resend](https://resend.com) (permissão "Sending access"), para os e-mails de confirmação e de troca de senha, enviados por `nao-responda@mail.diegonatalo.dev`. Sem ela, em desenvolvimento o e-mail (com o link) aparece no terminal do `pnpm dev`; na Vercel, o envio falha com erro. |
| `NEXT_PUBLIC_SITE_URL` | Opcional: endereço público usado no sitemap, no robots e nas imagens de compartilhamento. |

</details>

### Testes

```bash
pnpm test
```

Usa [Vitest](https://vitest.dev) com Testing Library. Os testes cobrem o schema dos currículos e a validação do que chega ao servidor, as regras da conta, a confirmação do e-mail e a troca de senha (pela API do Better Auth, com o adaptador em memória), os e-mails da conta, o salvamento em segundo plano (com a nova tentativa depois de uma falha e a aba antiga avisada ao voltar a ela), a leitura e a gravação do currículo num Postgres de verdade (versão, conflito, primeira visita e isolamento entre contas; com `TEST_DATABASE_URL`, sempre no CI), as regras de seções e visibilidade, as máscaras, a medição e o modelo do PDF, as verificações de ATS e os fluxos do editor e do PDF.

Para reexecutar ao salvar: `pnpm test:watch`.

Os testes de ponta a ponta (Playwright, em `e2e/`) abrem o app no Chromium, com uma conta nova por teste, e percorrem:

- **Conta:** cadastro confirmado pelo link do e-mail, entrar sem confirmar, esqueci minha senha, entrar, sair, sair de todos os aparelhos, sessão encerrada no meio de uma edição, senha errada, e-mail repetido, excluir a conta e baixar os dados. Uma conta não vê o currículo da outra.
- **Editor:** salvar e recarregar, reordenar sem arrastar, duas abas editando ao mesmo tempo, ficar sem conexão e voltar, gerar e baixar o PDF de verdade.
- **Navegação:** da landing ao editor, o redirecionamento de `/editor` e as páginas de privacidade e termos.
- **Acessibilidade:** o [axe](https://github.com/dequelabs/axe-core) (WCAG 2.1, níveis A e AA) nas telas principais, nos temas claro e escuro.

As imagens do projeto saem de um teste à parte, com o app de verdade e um perfil fictício: os prints da landing (`public/landing/`) e do README (`docs/screenshots/`), as imagens de compartilhamento e os ícones (`app/`). Rode `SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts --workers=1` e depois converta os PNG da landing para WebP e `test-results/favicon-256.png` para `app/favicon.ico`.

```bash
pnpm exec playwright install chromium   # só na primeira vez
pnpm test:e2e                           # gera o build e testa contra ele
```

O E2E usa o banco do `.env.local` (a branch `dev` do Neon) e para antes do build se ele não for de desenvolvimento. No CI, roda contra um Postgres descartável. Nenhum e-mail de verdade sai dos testes: o servidor grava cada um num arquivo em `.e2e-outbox/`, de onde o teste tira o link.

## Estrutura

<details>
<summary>Ver a árvore de pastas</summary>

```text
├── app/          landing (/), editor (/app), /entrar, /cadastro, /recuperar-senha, /redefinir-senha, /confirmar-email,
│                 /privacidade, /termos, API do Better Auth, sitemap e robots
├── components/   landing, editor (seções, ATS, conta), telas da conta (entrar, criar conta, senha e e-mail), preview, ui e pdf
├── hooks/        salvamento em segundo plano, geração do PDF com a análise ATS, foco preso nos diálogos, tema e
│                 parâmetros da URL
├── lib/          schema zod do currículo (também confere o que chega ao servidor), banco (db/, data/), conta (auth),
│                 e-mails da conta (Resend), ajuste de página, checagens ATS e geração do PDF
├── types/        tipos da conta e do PDF
├── tests/        utilitários de teste de PDF
└── proxy.ts      sem cookie de sessão, /app redireciona para /entrar
docs/             decisões de projeto (decisions.md) e fontes deste README
drizzle/          migrações do banco (geradas por pnpm db:generate)
e2e/              testes de ponta a ponta (Playwright)
public/           arquivos estáticos
```

</details>

## SEO e compartilhamento

- `sitemap.xml` e `robots.txt` vêm de `app/sitemap.ts` e `app/robots.ts`.
- Open Graph e Twitter Card (título, descrição e imagem de 1200x630) são definidos em `app/layout.tsx`. A imagem (`app/opengraph-image.png`, igual à `twitter-image.png`) é gerada pelo `e2e/screenshots.spec.ts` com as fontes e as cores do próprio app. A landing (`/`) apresenta o projeto, e o editor mora em `/app`, com título próprio. O endereço antigo `/editor` redireciona para `/app` (308, em `lib/redirects.ts`), então links antigos continuam valendo.
- O endereço público vem de `lib/site.ts`: `NEXT_PUBLIC_SITE_URL` se definida, `http://localhost:3000` em desenvolvimento e `https://vexoradn.vercel.app` nos demais casos.
- Ícones: `icon.svg`, `favicon.ico` e `apple-icon.png` em `app/`, todos com a marca (o V que também é um "ok").

## Deploy

O site é publicado na Vercel em <https://vexoradn.vercel.app>. O banco vem da integração do Neon com a Vercel (`DATABASE_URL` e `DATABASE_URL_UNPOOLED`, branch `main` do Neon). Defina também `BETTER_AUTH_SECRET` e `RESEND_API_KEY` em Settings > Environment Variables. O script `vercel-build` aplica as migrações antes do build, e a Vercel só publica a `main`.

Ao trocar para um domínio próprio, defina `NEXT_PUBLIC_SITE_URL` (por exemplo `https://vexora.app`) para que o sitemap e as imagens de compartilhamento apontem para ele.

## Créditos e licença

- Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE).

<br />

<div align="center">
<sub>Feito com 💚 para quem quer um currículo que o ATS consegue ler<br />
© 2026 Diego Natalo · <a href="https://diegonatalo.dev">Portfólio</a> · <a href="https://www.linkedin.com/in/diegonatalo/">LinkedIn</a> · <a href="https://github.com/diegonatalo">GitHub</a></sub>
</div>
