# Decisões

Registro curto das decisões que não estavam no prompt original, na ordem em que foram tomadas. Uma decisão que deixou de valer continua aqui como histórico, marcada com **(substituída)** e o que a substituiu.

## Estado atual (resumo)

- **O que é:** um gerador de currículo em PDF. A pessoa cria uma conta, preenche o perfil por seções e baixa um CV de 1 página com verificação ATS. A adaptação à vaga foi removida (ver "Fim da adaptação à vaga").
- **Rotas:** landing em `/`, editor em `/app` (`/editor` redireciona com 308, em `lib/redirects.ts`), telas da conta (`/entrar`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`, `/confirmar-email`), `/privacidade` e `/termos`. Sem cookie de sessão, o `proxy.ts` leva `/app` para `/entrar`.
- **Dados:** o perfil fica no Postgres (Neon, via Drizzle), um documento `jsonb` por conta, com Better Auth (e-mail e senha confirmados por link, e-mails pelo Resend). O navegador só guarda o tema (`vexora:theme:v1`). Sem IndexedDB e sem backup JSON; a conta baixa os próprios dados em "Baixar meus dados".
- **PDF:** gerado no navegador com `@react-pdf/renderer` e lido de volta com `pdfjs-dist` (ajuste para 1 página, checagens ATS e pré-visualização usam o arquivo real). Os dois são carregados sob demanda, então `pdfjs-dist` é dependência de produção, não só de teste.
- **Deploy:** Vercel, só a `main`, em <https://vexoradn.vercel.app>. O `vercel-build` aplica as migrações antes do build.
- **Nomes no código em inglês:** os identificadores citados nas fases antigas em português foram renomeados (por exemplo `montarCv` virou `buildCv`, `sanitizar.ts` virou `sanitize.ts`, `medicao.ts` virou `lib/pdf/measurement.ts`, `NIVEIS` virou `FIT_LEVELS`, `somenteVisiveis` virou `onlyVisible`, `sugerirEnxugar` virou `suggestTrim`, `perfilSemConteudo` virou `profileHasNoContent`, o campo `exibir` virou `visible`). O texto das seções abaixo mantém o nome da época.

## Fase 1

- **Versões:** Next.js 16 (App Router), React 19, Tailwind v4, Zod 4, Vitest 5. O Next 16 tem breaking changes; a doc local fica em `node_modules/next/dist/docs/` e vale ler antes de mexer em rotas.
- **Tokens de design em `@theme` (CSS):** o Tailwind v4 não usa mais `tailwind.config`. Os tokens estão em `app/globals.css` e geram classes como `bg-paper`, `text-muted`, `rounded-card`.
- **Armazenamento (substituída):** IndexedDB via `idb-keyval`, com a chave `vexora:profile:v1`, validado com Zod ao carregar. Substituída pelo Postgres em "Contas e banco de dados".
- **Schema aceita rascunho:** campos de texto e datas aceitam `""` porque o perfil é salvo enquanto a pessoa preenche. O que estiver preenchido precisa ser válido (regex `MM/AAAA`, e-mail, URL, `inicio <= fim`). A obrigatoriedade (e-mail, telefone, datas) é cobrada pelas checagens de ATS (Fase 4), não pelo schema.
- **Ids nos itens:** experiências, formações e certificações têm `id` (UUID), para referenciar itens sem depender da posição (hoje usado pela reordenação e pelas experiências abertas).
- **Formação com `atual`:** mesmo formato de período da experiência, para exibir "Atual" em cursos em andamento.
- **Formato do backup (substituída):** `{ formato: 1, exportadoEm, perfil, versoes }`. O backup JSON saiu com as contas; o que sobrou é o "Baixar meus dados" (`lib/data-export.ts`).
- **`@types/node` 24:** o Vitest 5 exige `@types/node` 22 ou superior; subi do 20 do scaffold para o 24, a mesma major do Node usado no CI e na Vercel.

## Fase 2

- **Um único formulário (React Hook Form + `zodResolver(perfilSchema)`):** as seções são só telas diferentes do mesmo `useForm`, com `FormProvider`. Isso mantém os valores ao trocar de seção e usa o schema como única fonte de validação.
- **Validação `onTouched`:** o erro aparece ao sair do campo e depois revalida a cada tecla. Datas e e-mails não ficam "vermelhos" enquanto a pessoa ainda digita.
- **Rascunhos sempre salvos, mesmo inválidos:** cada edição é gravada. Ao carregar (e hoje também no servidor), `sanitize` esvazia só os campos inválidos (ou corta textos acima do limite) em vez de descartar o perfil. Há teste para isso.
- **Máscara `MM/AAAA`:** o campo de mês e ano formata a digitação (`032022` vira `03/2022`).
- **Habilidades como lista por vírgula:** o texto digitado fica em estado local do campo; dividir por vírgula a cada tecla engoliria a vírgula e o espaço recém-digitados.
- **Idiomas ficam na seção Habilidades:** o design não tem seção própria para eles.
- **Foco ao trocar de seção:** vai para o título da seção, para teclado e leitores de tela.
- **Layout e cartões provisórios (substituída):** 3 colunas fixas, uma experiência aberta por vez, cartões "chegam na Fase N" e uma página provisória `/vaga`. Substituídos pelas fases seguintes, por "Recolher experiências" e pelos dois redesigns.

## Fase 3

- **Modelo intermediário (`CvModel`):** `montarCv(perfil, opcoes)` transforma o perfil em dados prontos para imprimir (datas formatadas, links sem `https://`, tópicos vazios descartados). O `CvDocument` só desenha; a lógica de conteúdo é função pura e testada.
- **Placeholders só na pré-visualização:** o design mostra `[Seu Nome Completo]` etc. no preview. O PDF baixado omite seções vazias em vez de imprimir colchetes.
- **Pré-visualização = o mesmo PDF do download**, desenhado em `<canvas>` com `pdfjs-dist` (a 1000px de largura, nítido em telas 2x/3x). Escolhi canvas em vez de `<iframe>` porque iOS e vários Androids não exibem PDF em iframe. Desenha em um canvas fora da tela e copia, para não piscar e não conflitar entre renderizações sobrepostas. Debounce de 400ms.
- **Bibliotecas sob demanda:** `react-pdf` e `pdfjs-dist` são importados dinamicamente (`next/dynamic` com `ssr: false` e `import()`, em `lib/pdf/pdfjs.ts`), fora do bundle inicial e do servidor.
- **Sem hifenização automática:** o hifenizador padrão do react-pdf é em inglês e partiria palavras ("pro-gramação"). Registrei um callback que nunca hifeniza; há teste.
- **Marcador de lista:** o react-pdf não tem listas nativas; cada tópico é uma linha com `•` e o texto em coluna separada (o texto sai selecionável e na ordem certa).
- **`CvDocument` é chamado como função** (`CvDocument({ cv })`), não como componente JSX, porque `pdf()` e `renderToBuffer()` exigem o elemento `<Document>` na raiz.
- **Testes de PDF em Node:** `renderToBuffer` + `pdfjs-dist/legacy` extraem texto e contam páginas (`tests/pdf-utils.ts`). Passa a pasta `standard_fonts` ao pdfjs, porque a Helvetica não é embutida.
- **"Baixar PDF" desabilitado sem nome.** A obrigatoriedade de e-mail e telefone fica com a Fase 4.

## Fase 4

- **Ajuste de página medindo o PDF real, não estimando:** `fit.ts` renderiza o PDF e conta páginas com pdfjs, em vez de estimar altura de texto com métricas de fonte. É exato (inclui quebra de linha de verdade) e usa o mesmo caminho do download. Custo: 1 a 5 renderizações por mudança, depois do debounce de 400ms; como cada nível é igual ou mais compacto que o anterior, a busca é binária (a maioria dos casos usa 1).
- **Níveis de ajuste (`NIVEIS`):** 0 padrão (11pt) → 1 espaçamentos menores → 2 fonte 10,5pt → 3 fonte 10pt → 4 margens 42/46 → 5 margens 36 (mínimo). Segue a ordem do prompt (espaços, fonte de 11 a 10pt, margens até 36).
- **Nada é cortado em silêncio:** se nem o nível 5 couber, o CV segue com mais de 1 página, o cartão "Espaço da página" avisa e lista o que enxugar (`sugerirEnxugar`: tópicos mais longos primeiro, depois resumo, habilidades e certificações), e o "Baixar PDF" fica **desabilitado**. Interpretei "dispara o aviso em vez de gerar 2 páginas" como não permitir baixar um PDF de 2 páginas.
- **"% usado" e "linhas restantes" vêm da posição do texto no PDF** (`medicao.ts`): fundo do último texto contra a área útil da página. Passa de 100% quando há mais de 1 página.
- **Checagens são funções puras** (`ats/checks.ts`) que recebem o perfil, o `CvModel` e a medição do PDF (texto extraído, páginas, imagens). Retornam `{ id, ok, titulo, problema?, correcao?, severidade? }`. Contato sem LinkedIn é `severidade: "aviso"` e conta como não-ok no "N de 8", como no design.
- **Fonte e tabelas:** "Sem imagens" é verificado de verdade (conta operações de imagem no PDF). "Fonte compatível" confere as fontes que o `CvDocument` declara (`fonts.ts`); um teste lê o `/BaseFont` dos bytes do PDF e confirma que só há Helvetica. Tabelas não são detectáveis no PDF; o layout não as usa por construção.
- **Caracteres fora da Helvetica:** a fonte padrão do PDF só tem os caracteres da codificação WinAnsi, e o react-pdf troca os outros sem avisar. O `buildCv` passa todo texto por `toPdfText` (`lib/pdf/text.ts`): acentos compostos (NFC), espaços e hifens comuns e símbolos trocados por equivalentes (`≥` vira `>=`, `●` vira `•`). O perfil salvo não muda. O que sobra (Ł, emoji) aparece na checagem "Letras e símbolos que a fonte do PDF tem", a nona, com o campo de cada um. Continuamos sem embutir fonte.
- **E-mail e telefone obrigatórios, mas não bloqueiam o download.** Só bloqueiam: nome vazio e CV acima de 1 página. As demais falhas são avisos na Verificação ATS. ("Obrigatório" do prompt é para o ATS e o recrutador; bloquear o botão por um telefone faltando seria agressivo.)
- **Preview = PDF final:** a pré-visualização desenha os mesmos bytes que a análise gerou (com o ajuste já aplicado), sem gerar duas vezes. Placeholders só aparecem quando o perfil está totalmente vazio (`perfilSemConteudo`); com qualquer conteúdo, o preview é o que será baixado.
- **Bug achado e corrigido: letter-spacing nos títulos.** Com `letterSpacing: 1`, nos níveis de fonte menor o pdfjs lia "R E S U M O P R O F I S S I O N A L" (letras separadas), o que um ATS também leria. Passou a 0,5 (≈0,05em). Há teste que roda os 6 níveis e falha com o espaçamento antigo.

## Fase 5: adaptação à vaga (substituída)

Removida em "Fim da adaptação à vaga". Resumo do que existiu, para contexto:

- Tela `/vaga` com análise determinística no navegador (`lib/vaga/`: normalização, stopwords PT/EN, glossário de termos com sinônimos e termos recorrentes), sem IA generativa e sem rede.
- Comparação das palavras-chave da vaga com o perfil ("6 de 9"), com ajustes que só reordenavam, ocultavam ou trocavam o resumo, nunca acrescentavam habilidade, e deixavam o perfil original intocado.
- "Versões" do CV (`VersaoCv` com `vaga` e `ajustes`) e um seletor de versão no editor.

## Fase 6

- **Acessibilidade medida:** Lighthouse (build de produção) deu 100 nas telas da época. Hoje a acessibilidade é conferida pelo axe no E2E (ver "Testes e padrão dos projetos").
- **Estados vazios e erros:** falhas de salvamento e de PDF mostram texto com ícone (nunca só cor). O editor mostra placeholders do design quando o perfil está vazio.
- **README sem GIF/prints (substituída):** os prints hoje saem do `e2e/screenshots.spec.ts`.
- **Sem deploy (substituída):** o app está publicado na Vercel (ver "Estado atual" e o README).

## Máscaras de contato

- **Telefone:** formata enquanto digita, no padrão `(xx) xxxxx-xxxx` (celular) ou `(xx) xxxx-xxxx` (fixo, 10 dígitos). No número brasileiro, só dígitos entram. O `+55`, o `0` da discagem e o código da operadora saem do número colado; por isso o campo não tem `maxLength`, que cortaria o texto antes da máscara. Com o número completo, um dígito a mais não entra (`changePhone`). O número que começa com `+` e não é `+55` fica como a pessoa escreveu (até 30 caracteres), no PDF também, com o link `tel:` do país dele.
- **Links do perfil:** no LinkedIn e no GitHub a pessoa pode digitar só o usuário (com ou sem `@`, e "in/usuario" no LinkedIn) ou colar o endereço; ao sair do campo vira o endereço completo, sem o rastreio (`normalizeLink`). O que não dá para entender (um e-mail, outro site, um nome com espaço) fica como foi digitado, com o erro no campo, reprova o contato na verificação ATS e não conclui a seção. Essa regra é só do editor (`lib/editor-schema.ts`): o servidor continua guardando qualquer endereço `http` ou `https`, para um link salvo antes dela não sumir. Normaliza no `blur`, não a cada tecla, para não brigar com a digitação.
- **Portfólio:** acrescenta `https://` quando falta.

## Reordenação e tema escuro

- **Arrastar e soltar com `@dnd-kit`** (Experiência, Formação e Certificações): funciona com mouse, toque e teclado (alça "Reordenar…": espaço para pegar, setas, espaço para soltar, Esc cancela), com avisos em português para leitores de tela. Escolhi a biblioteca em vez de HTML5 drag-and-drop nativo, que não funciona em toque nem por teclado. Cada item tem também os botões Subir e Descer, para quem não consegue arrastar (WCAG 2.5.7). A reordenação usa `move` do `useFieldArray`, então o formulário, a validação e o PDF seguem a nova ordem. A alça e os botões somem quando há só 1 item.
- **Tema escuro por tokens:** os mesmos nomes de cor ganham valores novos na classe `dark` do `<html>`. Sem escolha da pessoa vale o modo do sistema (`prefers-color-scheme`). O botão de lua/sol grava a escolha em `localStorage` (`vexora:theme:v1`); um script no `<head>` aplica o tema antes da primeira pintura (sem flash claro). A pré-visualização do PDF continua branca: é o papel.

## Nome: Vexora

- A aplicação passou a se chamar **Vexora** (textos, título da página, nome do pacote e nome do PDF baixado).
- **Chaves de armazenamento no formato `<projeto>:<nome>:v1`**, igual aos outros projetos. As chaves antigas (`folha:*`) foram abandonadas sem migração. Hoje só resta `vexora:theme:v1` no navegador.
- A marca original (um "V" branco sobre quadrado verde) foi trocada no redesign "zinc e Geist".

## SEO

- **Endereço:** `SITE_URL` vem de `NEXT_PUBLIC_SITE_URL`; sem ela, localhost em desenvolvimento e `https://vexoradn.vercel.app` no resto (`lib/site.ts`).
- **Sitemap só com páginas públicas:** `/`, `/privacidade` e `/termos` (`ROUTES` em `lib/site.ts`). O editor pede conta, então fica de fora. (Antes listava `/editor` e `/vaga`, que não existem mais.) Robots libera tudo e aponta para o sitemap.
- **Imagem OG estática** (PNG 1200x630), copiada como `twitter-image.png`, com texto alternativo em `.alt.txt`. Hoje é gerada pelo `e2e/screenshots.spec.ts`.

## Sem limite de itens e "Exibir no CV"

- **Sem limites de quantidade** de experiências, formações, certificações e idiomas. Continuam só os 3 tópicos por experiência, de 110 caracteres (`LIMITS` em `lib/schema.ts`), e o tamanho máximo de cada texto (`TEXT_LIMITS`). O campo da tela usa o mesmo limite do servidor (`LimitedField`): o que passa não entra, com um aviso no campo, para a tela mostrar exatamente o que foi salvo. O que protege a regra de 1 página é o ajuste automático (Fase 4): se não couber, avisa e bloqueia o download.
- **Interruptor "Exibir no CV"** em cada item (inclusive nas experiências recolhidas e nos grupos de habilidades): liga e desliga sem apagar. **`undefined` conta como exibido**, então dados salvos antes continuam válidos.
- **Um único ponto de filtro:** `somenteVisiveis(perfil)` devolve uma cópia sem os ocultos, usada em `montarCv` e no editor (preview e download). As checagens e as sugestões recebem o perfil completo e pulam os ocultos, para citar o número que o cartão mostra.

## Links clicáveis e navegação

- **Links clicáveis no PDF:** e-mail (`mailto:`), telefone (`tel:+55…`) e LinkedIn/GitHub/portfólio (`https://…`) viram anotações de link com o `Link` do react-pdf, **mantendo o texto e a aparência** (sem `https://` no texto, sem sublinhado nem cor), então a extração de texto do ATS não muda. `CvModel.contato` passou de `string[]` para `{ texto, href? }[]`. Um teste lê as anotações com pdfjs e confere URL e área clicável. Placeholders do preview não são clicáveis.
- **Navegação sem contadores:** a navegação mostra só o nome e o ícone de estado (ativa, concluída, pendente). Seção com todos os itens ocultos conta como pendente. (Os contadores "x/y" e depois "3 · 1 oculto" das versões anteriores foram removidos.)

## Fim da adaptação à vaga

- **Escopo novo:** a Vexora é só um gerador de CV em PDF. Removi a tela `/vaga`, o motor `lib/vaga/`, as "versões" do CV (`VersaoCv`, `ajustes`, seletor de versão) e o link "Adaptar à vaga". A Fase 5 acima fica só como histórico.
- **"Exibir no CV" permanece** e é o que controla o que entra no PDF.

## Recolher experiências

- Cada experiência aberta tem o botão **Recolher**; a recolhida abre ao clicar na linha. Pode haver várias abertas, controladas por um conjunto de ids (acompanham a reordenação). O botão tem nome acessível por item ("Recolher experiência 2") e `aria-expanded`.

## Redesign da interface (substituída em parte)

- **Direção visual (substituída):** superfícies quentes e esmeralda como destaque. Trocada pela paleta zinc em "Redesign: zinc e Geist".
- **Layout em 3 zonas (xl):** navegação de seções à esquerda (sticky, com barra de progresso), formulário no centro, e à direita espaço da página + pré-visualização + verificação ATS. Em telas menores um seletor fixo "Editar / Prévia" alterna os painéis.
- **Primeiro foco:** a ação principal ("Baixar PDF") fica no cabeçalho fixo; o status de salvamento é um selo discreto.
- **Componentes:** cartões de item numerados com ações só-ícone (com `aria-label`), interruptor "Exibir no CV" e botão de adicionar tracejado.

## Habilidades genéricas (grupos livres)

- **Problema:** as três listas fixas (Linguagens, Frameworks, Ferramentas) só serviam para quem trabalha com tecnologia.
- **Decisão:** `habilidades` virou uma lista de grupos `{ titulo, itens[], exibir? }`. A pessoa nomeia cada grupo, pode reordenar, ocultar e adicionar quantos quiser. Sem grupos, aparecem sugestões de nomes como atalho.
- **PDF:** a seção chama-se "Habilidades" e cada linha sai como `Grupo: item, item`. Grupo sem nome mostra só os itens.
- **Migração (substituída):** `lib/migrar.ts` convertia o formato antigo ao carregar e ao importar. Foi removida na padronização dos projetos (sem mapas de migração de dados antigos); com as contas, ninguém mais carrega o formato antigo.

## Contas e banco de dados

- **Do navegador para o servidor:** o perfil saiu do IndexedDB e foi para o Postgres (Neon), com Drizzle. O editor pede conta (Better Auth, e-mail e senha). A landing, as páginas legais e as telas da conta continuam públicas.
- **Sem migração dos dados locais e sem backup JSON:** a decisão foi recomeçar. Quem tinha um perfil no navegador cria a conta e preenche de novo; exportar e importar JSON saíram (a conta já leva o currículo para qualquer aparelho, e o PDF é baixado a qualquer momento). `idb-keyval` e `fake-indexeddb` foram removidos.
- **Um documento `jsonb`:** o perfil é editado por um formulário e salvo inteiro, então fica numa linha de `profiles` (`data jsonb`, `version`). Separar experiências e formações em tabelas não traria nada: o app nunca consulta esses itens separadamente.
- **Um currículo por conta:** a chave `(user_id, id)` deixava duas primeiras visitas ao mesmo tempo criarem dois perfis vazios. O E2E pegou isso sob carga. Um índice único em `profiles.user_id` fecha o caso; a migração `0001` apaga duplicados antes, ficando com o salvo por último.
- **Rascunho continua sendo salvo:** o servidor valida com o mesmo `profileSchema` e o `sanitize`; um campo pela metade é esvaziado em vez de recusar o salvamento. Acima de `LIMITS.profileBytes` (200 KB) é recusado.
- **Duas abas ou dois aparelhos:** cada salvamento leva a `version` que a tela carregou, e o `update` só grava se ela ainda for a do banco. Se não for, nada é gravado e a tela avisa "salvo em outra aba ou aparelho", sem perder as edições.
- **Aba antiga avisada ao voltar:** ao ganhar foco ou ficar visível sem nada pendente, a tela pergunta ao servidor se há versão maior que a sua (`checkProfileVersion`, no máximo uma vez a cada 2 s) e oferece "Carregar a versão salva" antes de a pessoa editar. Sem `BroadcastChannel`: a mesma conferência cobre outra aba e outro aparelho.
- **Salvamento em segundo plano:** debounce de 600 ms, um salvamento por vez (o próximo usa a versão que o anterior devolveu). Enquanto há algo não salvo, o navegador pergunta antes de fechar a aba (`beforeunload`). Erro de rede aparece no topo, com "Tentar de novo", e o app tenta sozinho: a cada 30 s, quando a conexão volta e ao voltar à aba. Toda tentativa leva a versão da tela, então o que outro aparelho salvou nesse meio tempo vira conflito, nunca é sobrescrito. Esconder a página salva na hora o que esperava a pausa, e "Sair" salva antes de encerrar a sessão (se não der, pergunta). O que não foi salvo fica só na memória da aba: guardar uma cópia no navegador mudaria a política de privacidade.
- **Sessão encerrada não troca a tela:** ler uma sessão vencida numa Server Action apagaria o cookie, e isso faz o Next renderizar a rota de novo e cair no login, levando o que foi digitado. O `lib/keep-session-cookie.ts` tira esse apagamento, e o aviso "Sua sessão terminou" aparece com o texto na tela.
- **Campo inválido não é guardado, e a tela diz qual:** `saveProfile` devolve os campos que o `sanitize` esvaziou (`discarded`), e o topo mostra "Salvo, menos: E-mail". As checagens de contato e de datas usam as mesmas regras do schema.
- **Currículo ilegível nunca abre vazio:** o que foi salvo antes de um campo existir ganha o padrão dele (`parseStoredProfile`); o que não dá para ler lança erro e mostra a tela de erro, porque a próxima edição de um editor vazio gravaria por cima do original.
- **Banco de desenvolvimento:** a branch `dev` do Neon tem o banco `vexora_dev`; a trava de `lib/dev-database.ts` recusa qualquer banco que não termine em `_dev` no `pnpm dev`, nas migrações e no E2E. O CI usa um Postgres descartável.
- **Privacidade e termos:** `components/legal-page.tsx` e `components/site-footer.tsx` seguem iguais ao modelo do standard-kit (o check exige). O visual do app entra pela barra do topo e pelas abas Privacidade/Termos, passadas como `header`.

## Redesign: zinc e Geist

- **Paleta zinc fria nos dois temas**, no lugar do papel creme e do verde. O token `accent` agora é a própria tinta (quase preto no claro, quase branco no escuro): botões principais, foco, seleção e interruptores. Assim os componentes que já usavam `accent` mudaram sem reescrever classe por classe.
- **Cor só com significado:** `ok` (verde) na verificação ATS e nas seções concluídas, `warn-*` (âmbar) no que corrigir, `danger` (vermelho) só em excluir a conta. O PDF continua branco nos dois temas, porque é o arquivo real.
- **Borda dos campos:** `field` é mais escura que os fios (`line`) para o contorno dos campos ter contraste de 3:1.
- **Geist e Geist Mono** (`next/font/google`) no lugar de Inter e Space Grotesk. Mono em rótulos, contadores e porcentagens.
- **Marca:** o V virou um "ok", com o traço da direita mais alto, e o nome vai em minúsculas (`vexora`). `app/icon.svg`, `favicon.ico`, `apple-icon.png` e as imagens de compartilhamento usam a marca nova.
- **Imagens geradas pelo app:** `e2e/screenshots.spec.ts` grava o perfil de exemplo direto no banco de desenvolvimento antes de abrir o editor (para nenhum salvamento da tela concorrer com ele), tira os prints da landing e do README e monta as imagens de compartilhamento e os ícones sobre a própria landing, para usar a Geist e os tokens do app sem baixar nada de fora.
- **Landing:** o topo mostra a folha do currículo de exemplo com a verificação ATS por cima. O cabeçalho tem links da página, "Entrar" (vai para `/app`, que leva quem não tem sessão para `/entrar`) e "Criar conta".
- **Editor:** "Sua conta" fica na coluna da esquerda, sob as seções. No celular as seções viram uma faixa de botões que rola de lado.

## E-mails da conta

- **Confirmação obrigatória:** o cadastro não entra sozinho; o link do e-mail é que confirma e entra. Entrar sem confirmar mostra "Confira seu e-mail" com "Reenviar e-mail". A migração `0002` marcou as contas antigas como confirmadas.
- **Esqueci minha senha** pelo link na tela de entrar. A senha só muda pelo link do e-mail (`/change-password` desligado), que também tira os outros aparelhos.
- **Sem revelar quem tem conta:** o cadastro repetido responde igual a um novo e avisa o dono por e-mail; os e-mails saem depois da resposta (`backgroundTasks` com `waitUntil`), para o tempo de resposta não denunciar a conta.
- E-mails pelo Resend (`lib/email.ts`, `lib/email-templates.ts`, `lib/account-emails.ts`, do standard-kit). Em desenvolvimento sem `RESEND_API_KEY`, o e-mail aparece no terminal; no E2E vai para `.e2e-outbox/`.

## Privacidade e segurança

- **Baixar meus dados:** a conta baixa a si mesma e o currículo em JSON (`lib/data-export.ts`). Excluir a conta pede a senha e apaga tudo.
- **Limpeza da conta** (`lib/auth-cleanup.ts`, do modelo): sessões e links vencidos, contagens de tentativas paradas e cadastros não confirmados há 7 dias.
- **Limite de salvamentos por conta:** `saveProfile` conta cada salvamento (`WRITE_RATE`, 120 por minuto, com `lib/account-rate-limit.ts`) e responde "ocupado" acima disso; o editor diz o motivo e tenta de novo sozinho.
- **Links do perfil só `http` e `https`** (nada de `javascript:`, `data:` ou `file:`), conferidos no schema.
- **Cabeçalhos de segurança** em `lib/security-headers.ts` (CSP, `nosniff`, referrer e permissions policies). A CSP libera `data:` em `connect-src`, porque o motor de layout do PDF carrega dados assim.
- "Sair de todos os aparelhos" no cartão da conta.

## Testes e padrão dos projetos

- **E2E com Playwright:** uma conta nova por teste, criada pela API e confirmada pelo link do e-mail. Cobre conta, salvamento, duas abas, PDF baixado de verdade e o axe (WCAG 2.1 A e AA) nas telas principais, nos temas claro e escuro.
- **Testes do banco num Postgres real** (`lib/data/postgres.test.ts`) quando há `TEST_DATABASE_URL`; no CI, sempre.
- **Padrão dos projetos:** as regras gerais (stack, nomes, contas, e-mails, acessibilidade, git) estão no `AGENTS.md`, sincronizado com o my-app. Este arquivo guarda só as decisões próprias da Vexora.
