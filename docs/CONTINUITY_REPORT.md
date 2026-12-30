# ANTIGRAVITY — prompt de continuação da EXECUTIVE ACADEMY

Atualizado em 2026-12-30. O trabalho no Lovable foi pausado por falta de créditos. Cópia em `docs/CONTINUITY_REPORT.md`.

## Objetivo
Plataforma própria de venda e entrega de cursos (YouTube), e-books (PDF no Google Drive) e combos, com portal, checkout InfinitePay, área do aluno, painel administrativo, atendimento interno e app iPhone/Android. Especificação oficial e única fonte de verdade: `docs/EXECUTIVE_ACADEMY_MASTER_PROMPT.md` (ler inteira antes de alterar algo; seguir as fases da seção 20 e o relatório da seção 22).

## Regras que não mudam
- PAGOU = DESBLOQUEOU = ACESSO VITALÍCIO. Fora do escopo: assinatura, progresso, certificados, provas, gamificação, trilhas.
- Acesso só após `payment_check` da InfinitePay confirmar `success` e `paid`, validando pedido e valor. O retorno do navegador nunca libera.
- Preços, cupons e totais são recalculados no servidor.
- Administrador principal `klaw.com@gmail.com`, só por Google. Papel concedido no servidor em `src/lib/access.functions.ts`.
- Nada de dados fictícios como reais; dados da empresa ficam em `app_settings`/`pages`, editáveis.
- App de celular: compra só no portal (decisão do proprietário); sem botão ou link de compra no app.
- Não editar à mão: `src/integrations/supabase/*`, `src/integrations/lovable/*`, `drizzle/`, `src/routeTree.gen.ts`, `expo/lib/api.gen.ts`, `expo/integrations/*`. Mudanças de banco são feitas pelo Lovable.

## Arquitetura
- Raiz: TanStack Start (React 19, Tailwind v4 em `src/styles.css`), roda em Cloudflare Workers (sem APIs só de Node). Lovable Cloud (Postgres + Auth + Storage).
- `expo/`: app Expo SDK 58 (Expo Router, NativeWind). Lê e grava dados somente por operações declaradas em `src/routes/api/public/*` com `apiHandlers` (`src/lib/api-route.ts`), consumidas via `expo/lib/api.gen.ts` (`bun run gen:api`).
- Servidor: `createServerFn` em `src/lib/*.functions.ts`; helpers em `*.server.ts`; webhooks em `src/routes/api/public/`.
- Páginas com login: `src/routes/_authenticated/` (gate em `route.tsx`, redireciona para `/entrar`).

## Feito
- Fase 0: inventário (projeto estava vazio).
- Banco (migrations `drizzle/migrations/0000`, `0001`): todas as tabelas da seção 16 mais `banners`, `faqs`, `testimonials`, `pages`; RLS e grants em todas; `has_role`, `has_access`, `get_course_outline` (sem IDs de vídeo), `get_best_sellers` (só pedidos pagos); gatilhos: perfil + papel `student` no cadastro, e-book só publica com PDF validado, tipo de produto imutável, combo não contém combo, status do chamado muda com as mensagens. Índices únicos de `entitlements` evitam duplicidade por item de pedido e por concessão manual ativa. Bucket privado `product-media` (o workspace bloqueia buckets públicos) servido por `/api/public/media/$`.
- Auth: e-mail/senha e Google habilitados; telas `/entrar`, `/cadastro`, `/recuperar-senha`, `/reset-password`; `useAuth` (`src/hooks/use-auth.tsx`).
- Identidade: selo oficial como favicon (`public/favicon.png`), asset do site (`src/assets/selo-executive-academy.png.asset.json`), ícone do app (`expo/assets/icon.png`); temas Liquid Glass (`:root`) e Dark Perfectionist (`.dark`) com troca persistente (`src/hooks/use-theme.ts`).
- Portal: home, `/catalogo`, `/cursos`, `/ebooks`, `/combos` (busca, filtros, ordenação na URL), `/produto/$slug`, `/sobre`, `/institucional/$slug`, cabeçalho, rodapé, estados vazios/erro.
- Testes: `src/test/format.test.ts` (desconto, preço efetivo, ID do YouTube, slug).

## Pendente (em ordem)
1. **Área do aluno** — substituir `PendingArea` em `_authenticated/conta.*`: layout com navegação lateral, dashboard, Meus Cursos + player (`youtube-nocookie.com/embed`, tratar vídeo indisponível), Minha Biblioteca + leitor PDF.js, Minhas Compras, Favoritos, Suporte (lista, novo, conversa), Perfil (inclui `theme_preference`, troca de senha com `current_password`), Notificações. Pronto quando: aluno vê só o que tem `entitlements` ativos.
2. **Painel admin** — `_authenticated/admin*`: dashboard com agregações SQL e CSV, produtos/cursos/módulos/aulas/e-books/combos, categorias, alunos (bloquear, conceder/revogar com motivo → `audit_logs`), pedidos, pagamentos, cupons, atendimento (notas internas), conteúdo do site, configurações com estado das integrações. Upload de imagens para `product-media`, gravando a URL `/api/public/media/<caminho>`.
3. **Carrinho e checkout** — `/carrinho`, `/checkout`, `/pedido/$id` (confirmada, aguardando, não aprovada, cancelada). Função de servidor cria `orders`, `order_items` (snapshot), `payments` (`gateway_order_nsu` único).
4. **InfinitePay** — `POST https://api.checkout.infinitepay.io/links` com header `X-Api-Key` (ou `handle`), `items[{quantity, price em centavos, description}]`, `order_nsu`, `redirect_url`, `webhook{url, events}`, `options.single_payment`. Webhook em `/api/public/infinitepay/webhook`: gravar em `payment_events` (`dedupe_key`), responder 200, confirmar por `POST /payment_check` (`handle, order_nsu, transaction_nsu, slug`). `payment_check` continua "pago" após cancelamento: reembolso vem do evento `refunded` (cartão) ou de registro manual do admin (Pix). Camada de abstração de gateway. Secrets: `INFINITEPAY_API_KEY`, `INFINITEPAY_HANDLE`.
5. **Entitlements** — funções SQL transacionais (só `service_role`): `fulfill_order(order_id)` (compra direta e itens de combo, `ON CONFLICT DO NOTHING`), `apply_refund(refund_id)` (revoga só os direitos daquele item; acesso permanece se outra origem ativa existir), concessão/revogação manual. Escrever testes para essas regras.
6. **Google Drive** — conector `google_drive` do Lovable (gateway `https://connector-gateway.lovable.dev/google_drive/drive/v3`): validar PDF (`files/{id}?fields=id,name,mimeType,size`), rota autenticada de streaming (`?alt=media`, repassar `Range`), checar `has_access` a cada leitura/download, gravar `asset_access_logs`.
7. **E-mails** — conector `resend` (gateway `/resend/emails`), fila em `email_logs` com `dedupe_key`, retentativas, webhook de entrega; `notifications` internas.
8. **App de celular** — tema preto/dourado em `expo/global.css` + `expo/lib/theme.ts`, abas (Meus conteúdos, Catálogo, Suporte, Perfil), login e-mail/Google (`expo/lib/supabase-auth.ts`, `expo/integrations/lovable`), exclusão de conta no app, `LovableApiGate` no `_layout`. A App Store exige "Entrar com Apple" ao lado do Google.
9. **QA final** (seção 20, fase 12) e relatório.

## Credenciais que o proprietário precisa fornecer
- InfinitePay: API Key e InfiniteTag.
- Conexão do Google Drive (conta dona da pasta privada dos PDFs).
- Conexão do Resend com domínio verificado.
- Contas pagas de desenvolvedor Apple e Google para publicar o app.

## Testes
- Executado: nenhum teste automatizado nem navegação foi rodado nesta sessão; apenas a verificação de tipos do build.
- Não executado: login Google do admin, cadastro, catálogo com produtos reais, qualquer fluxo financeiro.
- Comandos: `bunx vitest run` (raiz); `tsgo --noEmit` em `expo/`; `bun run gen:api` após mudar rotas de `api/public`.

## Riscos conhecidos
- Áreas `/conta`, `/carrinho` e `/admin` mostram "Área em construção".
- O app de celular ainda exibe a tela inicial do modelo.
- Catálogo vazio até o admin existir e cadastrar produtos.

## Git
Branch `main`. Commits feitos pelo agente do Lovable; o envio ao GitHub é feito pela plataforma após cada resposta — confirmar no repositório remoto.

## Integrações de agentes (MCP) — 2026-12-30
- Servidor MCP em `src/lib/mcp/` (rotas `/mcp` e `/.well-known/*` são geradas pelo plugin em `vite.config.ts`; nunca editar à mão).
- Acesso protegido por OAuth do Lovable Cloud (já ativado). Tela de autorização: `src/routes/[.]lovable.oauth.consent.tsx`.
- 6 ferramentas somente leitura: search_catalog, get_product, list_my_library, list_my_orders, list_my_support_tickets, list_my_notifications. Sempre com o cliente do usuário (RLS); nunca service role.
- `/entrar` e `/cadastro` preservam `redirect` (validado por `src/lib/oauth-return-path.ts`) em senha, cadastro e Google.
- WebMCP no catálogo (`CatalogView`): read_catalog_results e filter_catalog.
- Pendente: publicar o app e testar a conexão completa (aprovar e negar) com um assistente real.
- Teste que já falhava antes: `src/test/app-routing.test.tsx` (import do worker do pdfjs no vitest).
