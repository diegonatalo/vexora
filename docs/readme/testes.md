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
