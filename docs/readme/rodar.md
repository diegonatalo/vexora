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

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Postgres (Neon). Em desenvolvimento, uma branch `dev` com um banco terminado em `_dev`: fora disso, `pnpm dev`, `db:migrate` e o E2E recusam o banco (`lib/dev-database.ts`). |
| `DATABASE_URL_UNPOOLED` | A mesma, sem o pooler, usada pelas migrações. |
| `TEST_DATABASE_URL` | Opcional: banco descartável para os testes de `lib/data` no Postgres (cada teste apaga as tabelas). Local, ou com nome terminado em `_dev_test`. Sem ela, esses testes são pulados no computador; no CI rodam sempre, no Postgres do `ci.yml`. |
| `BETTER_AUTH_SECRET` | Assina os cookies de sessão. Um diferente por ambiente (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL` | Endereço local (`http://localhost:3000`). Na Vercel não precisa. |
| `RESEND_API_KEY` | Chave do [Resend](https://resend.com) (permissão "Sending access"), para os e-mails de confirmação e de troca de senha, enviados por `nao-responda@mail.diegonatalo.dev`. Sem ela, em desenvolvimento o e-mail (com o link) aparece no terminal do `pnpm dev`; na Vercel, o envio falha com erro. |
| `NEXT_PUBLIC_SITE_URL` | Opcional: endereço público usado no sitemap, no robots e nas imagens de compartilhamento. |
