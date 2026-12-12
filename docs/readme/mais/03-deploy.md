### Deploy

O site é publicado na Vercel em <https://vexoradn.vercel.app>. O banco vem da integração do Neon com a Vercel (`DATABASE_URL` e `DATABASE_URL_UNPOOLED`, branch `main` do Neon). Defina também `BETTER_AUTH_SECRET` e `RESEND_API_KEY` em Settings > Environment Variables. O script `vercel-build` aplica as migrações antes do build, e a Vercel só publica a `main`.

Ao trocar para um domínio próprio, defina `NEXT_PUBLIC_SITE_URL` (por exemplo `https://vexora.app`) para que o sitemap e as imagens de compartilhamento apontem para ele.
