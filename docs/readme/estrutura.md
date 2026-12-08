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
