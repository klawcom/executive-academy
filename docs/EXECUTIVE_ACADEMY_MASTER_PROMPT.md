# EXECUTIVE ACADEMY — MASTER PROMPT PARA LOVABLE
## Especificação integral, arquitetura, experiência, regras de negócio e plano de implementação

**Versão:** 1.1  
**Idioma deste documento:** Português  
**Instrução:** utilizar este documento como especificação principal e fonte de verdade do projeto EXECUTIVE ACADEMY.

---

# 0. INSTRUÇÃO PRINCIPAL AO LOVABLE

Construa a **EXECUTIVE ACADEMY**, uma plataforma própria de comercialização e distribuição de produtos educacionais digitais, com portal público, loja, checkout, área do aluno, ambiente de cursos em vídeo, biblioteca de e-books, painel administrativo e atendimento interno.

Este documento contém o escopo funcional completo. Siga as etapas na ordem indicada, preservando decisões, componentes e funcionalidades já implementados corretamente.

## Regras de execução

1. **Leia e interprete todo este documento antes de implementar.** Não comece por uma tela isolada sem compreender a arquitetura e os fluxos completos.
2. Use este documento como fonte de verdade. Se houver instruções anteriores conflitantes, prevalecem as especificações deste documento.
3. Implemente por fases, na ordem definida na seção 20. Uma única solicitação contém o plano completo, mas isso **não significa misturar tudo em uma implementação desorganizada**.
4. Antes de cada fase, inspecione o projeto existente e identifique o que já está corretamente implementado. Reutilize-o. Não recrie telas, tabelas, componentes ou integrações sem necessidade.
5. Não substitua funcionalidades existentes e corretas por versões simplificadas ou demonstrativas.
6. Não deixe botões sem ação, links quebrados, telas vazias ou fluxos simulados apresentados como reais.
7. Não invente credenciais, dados de produção, transações, integrações ou resultados de testes.
8. Quando uma integração depender de credenciais externas, implemente a estrutura, as telas de configuração e a validação de disponibilidade; indique claramente quais secrets ou autorizações ainda precisam ser fornecidos.
9. Não simule uma confirmação real de pagamento. Nunca libere produtos com base apenas no retorno visual do checkout.
10. Não introduza recursos fora do escopo, especialmente assinaturas, trilhas de aprendizagem, gamificação, progresso pedagógico, avaliações, provas ou certificados.
11. Não solicite ao usuário decisões já definidas neste documento. Se uma informação realmente indispensável estiver ausente, use uma configuração administrativa editável ou um placeholder claramente identificado, sem inventar dados empresariais.
12. Não considere a plataforma pronta para produção apenas porque a interface foi criada. Diferencie claramente funcionalidades implementadas, integrações configuradas e integrações ainda não validadas com credenciais ou transações reais.
13. Conclua cada fase com uma síntese objetiva: implementado, pendências externas, testes executados, testes não executados e eventuais bloqueios.
14. Não faça mudanças destrutivas no banco de dados nem apague históricos existentes. Crie migrations compatíveis e preserve dados.
15. Não utilize dados fictícios como métricas reais. Dados demonstrativos devem ser identificados como demonstração e removidos/desativados no ambiente de produção.

## Protocolo econômico de execução e QA

- Priorize inspeção do código, TypeScript, build, lint e testes automatizados direcionados.
- Utilize o navegador apenas para validar fluxos visuais e interativos que não possam ser verificados adequadamente por código.
- Faça sessões curtas e objetivas no navegador; evite baterias repetitivas.
- Não declare um teste como executado se ele não foi executado.
- Diferencie testes unitários, integração simulada, validação visual e transação real.
- Não faça compras reais nem acione operações financeiras reais sem autorização explícita do proprietário.
- Não consuma créditos reconstruindo componentes que já funcionam.

---

# 1. VISÃO DO PRODUTO E MODELO DE NEGÓCIO

## 1.1 Objetivo

A EXECUTIVE ACADEMY será uma plataforma premium para vender e disponibilizar:

- Cursos online em vídeo.
- E-books digitais em PDF.
- Combos que reúnem cursos e/ou e-books.
- Outros produtos digitais que possam ser adicionados futuramente sem alterar a arquitetura principal.

O catálogo será **curado**: somente o administrador poderá cadastrar, editar, publicar, despublicar ou arquivar produtos.

## 1.2 Regra comercial fundamental

**PAGOU = DESBLOQUEOU = ACESSO VITALÍCIO.**

- Cada compra aprovada concede ao aluno acesso permanente aos produtos comprados.
- O acesso inclui todas as atualizações futuras do mesmo curso adquirido, sem cobrança adicional.
- Não há assinatura, mensalidade, renovação ou expiração automática.
- O acesso fica associado à conta do aluno, não ao dispositivo nem à sessão de checkout.
- O aluno poderá consultar o conteúdo quando quiser, enquanto a plataforma e o conteúdo estiverem disponíveis.
- Reembolsos aprovados revogam automaticamente os acessos correspondentes à compra reembolsada.
- O sistema deve preservar o histórico de pedidos, pagamentos e concessões/revogações de acesso.

## 1.3 O que não faz parte do produto

Não desenvolver nesta versão:

- Trilhas de aprendizagem.
- Progresso percentual de cursos.
- Histórico de aulas assistidas.
- Metas de aprendizagem.
- Gamificação, pontos ou rankings.
- Questionários, provas ou avaliações obrigatórias.
- Tutoria.
- Comunidade interna.
- Certificados.
- Assinaturas ou mensalidades.
- Renovação de acesso.
- Acompanhamento de desempenho pedagógico.

O aluno precisa apenas visualizar o que comprou e acessar o conteúdo desbloqueado.

---

# 2. IDENTIDADE VISUAL E EXPERIÊNCIA

## 2.1 Marca

Nome oficial: **EXECUTIVE ACADEMY**  
Slogan oficial em português: **Capacitação Executiva.**  
Tagline internacional complementar: **KNOWLEDGE. STRATEGY. EVOLUTION.**

As duas assinaturas fazem parte da identidade oficial e devem ser utilizadas de forma coerente com o contexto: “Capacitação Executiva.” como slogan em português, especialmente em comunicações institucionais voltadas ao público brasileiro; “KNOWLEDGE. STRATEGY. EVOLUTION.” como tagline internacional da marca. Não substituir uma pela outra nem alterar sua grafia e pontuação.

### Ícone oficial, favicon e selo dos cursos

- O proprietário fornecerá o arquivo oficial do ícone da EXECUTIVE ACADEMY como anexo.
- Utilizar esse arquivo como ícone oficial da plataforma e favicon do site.
- Aplicar o mesmo símbolo como selo visual oficial dos cursos, em capas, cartões, páginas de apresentação e demais locais pertinentes, sem competir com o título ou a imagem principal.
- Preservar o desenho original, proporções, cores e integridade visual do arquivo. Não redesenhar, distorcer ou substituir por ícones genéricos.
- Gerar/adaptar apenas os formatos e dimensões técnicas necessários para favicon e demais contextos de aplicação, mantendo o original como referência.
- Se o arquivo ainda não tiver sido anexado, preparar os pontos de integração e solicitar o arquivo somente quando sua aplicação for necessária; não inventar um símbolo substituto como se fosse o oficial.

Construir uma identidade premium internacional, minimalista, sofisticada e profissional.

## 2.2 Temas visuais

Oferecer dois temas selecionáveis, persistentes e disponíveis em toda a aplicação:

### Tema A — Apple-inspired Liquid Glass
- Transparências controladas.
- Blur e superfícies translúcidas.
- Camadas e profundidade.
- Reflexos discretos.
- Bordas e divisórias delicadas.
- Boa legibilidade em todos os estados.

### Tema B — Dark Perfectionist
- Preto obsidiana.
- Grafite.
- Prata.
- Superfícies black-on-black.
- Texturas discretas.
- Contraste sofisticado.
- Aparência premium, sem excesso de efeitos.

Os dois temas devem compartilhar os mesmos componentes, estrutura, conteúdo e comportamento. A troca de tema deve persistir entre sessões.

## 2.3 Diretrizes gerais

- Design responsivo e mobile-first.
- Interface otimizada para desktop, tablet e celular.
- Tipografia forte, moderna e muito legível.
- Evitar itálico decorativo, fontes finas e textos pequenos.
- Evitar gradientes excessivos e aparência de template genérico.
- Usar espaçamento consistente, hierarquia visual clara e componentes reutilizáveis.
- Garantir acessibilidade, foco visível, navegação por teclado e respeito à preferência por movimento reduzido.
- Estados de carregamento, vazio, sucesso, erro e indisponibilidade devem ser projetados.
- Manter a experiência coerente entre portal público, área do aluno e painel administrativo.

---

# 3. ARQUITETURA TÉCNICA

Utilizar:

- **Lovable** para desenvolvimento da aplicação.
- **Lovable Cloud** para backend e serviços gerenciados.
- **PostgreSQL** para persistência.
- **Lovable Cloud Auth** para autenticação.
- **Edge Functions** para operações de servidor e integrações.
- **React + TypeScript** no frontend.
- **Tailwind CSS** e componentes reutilizáveis compatíveis com o projeto.
- **InfinitePay** para pagamentos.
- **YouTube** para hospedagem e reprodução dos vídeos dos cursos.
- **Google Drive API v3** para arquivos PDF privados.
- **PDF.js** para leitura integrada dos e-books.
- **Resend** para e-mails transacionais.
- **GitHub** para versionamento.

Manter separação entre interface, regras de negócio, acesso a dados e integrações externas. Criar uma camada de abstração para gateway de pagamento, permitindo adicionar outro gateway futuramente.

Nunca colocar API keys, tokens privados ou credenciais de integração no frontend.

---

# 4. PERFIS E AUTENTICAÇÃO

Existem dois perfis funcionais:

1. **Superadministrador:** controle total do painel administrativo.
2. **Aluno:** compra e acesso aos produtos adquiridos.

## 4.1 Cadastro e login

Oferecer:

- Cadastro por nome, e-mail e senha.
- Login por e-mail e senha.
- Recuperação de senha.
- Verificação de e-mail, quando configurada.
- Perfil editável.
- Encerramento de sessão.
- Estados claros para erro de autenticação e conta bloqueada.

OAuth com Google, Apple ou Microsoft só deverá ser habilitado se estiver configurado e validado. Não exibir opções de login que não funcionem.

## 4.2 Administração

- Não permitir cadastro público de administradores.
- Não permitir que o próprio usuário atribua a si mesmo privilégios.
- O primeiro superadministrador deverá ser provisionado por procedimento seguro de backend/configuração.
- Não criar credenciais fictícias de administrador.

---

# 5. PORTAL PÚBLICO

## 5.1 Página inicial

Construir uma home comercial completa, com:

- Cabeçalho e logotipo.
- Navegação principal.
- Busca.
- Ícone e contador do carrinho.
- Acesso à conta.
- Menu responsivo.
- Banner principal configurável.
- Cursos em destaque.
- E-books em destaque.
- Combos e ofertas.
- Categorias.
- Produtos mais vendidos, calculados com dados reais.
- Novidades.
- Seção institucional.
- Depoimentos, somente quando cadastrados.
- Perguntas frequentes.
- Rodapé com contatos e links institucionais.

O administrador deve conseguir alterar banners, textos promocionais e produtos destacados pelo painel, sem editar código.

## 5.2 Menu público

- Início.
- Cursos.
- E-books.
- Combos e ofertas.
- Sobre.
- Minha conta.
- Carrinho.

## 5.3 Catálogo

Permitir:

- Visualizar produtos publicados.
- Pesquisar por título e palavras-chave.
- Filtrar por categoria.
- Filtrar por tipo: curso, e-book ou combo.
- Ordenar por preço.
- Ordenar por lançamento.
- Consultar produtos em destaque.
- Abrir página individual do produto.

Somente produtos com status publicado e dentro do período de publicação devem aparecer publicamente.

## 5.4 Página de produto

Cada página deve apresentar, conforme o tipo de produto:

- Capa principal.
- Galeria de imagens.
- Título.
- Descrição curta.
- Descrição completa.
- Categoria.
- Tipo de produto.
- Preço original.
- Preço promocional, se houver.
- Desconto calculado.
- Conteúdo incluído.
- Botão de compra.
- Produtos relacionados.
- Informações comerciais pertinentes.

Cursos podem exibir módulos e aulas como apresentação comercial. E-books podem exibir sinopse, autor, formato e características.

Não revelar links privados de arquivos nem dados internos.

---

# 6. CATÁLOGO E GESTÃO DE PRODUTOS

## 6.1 Tipos

- `course`
- `ebook`
- `bundle`

## 6.2 Campos comuns de produto

- ID.
- Título.
- Slug único.
- Descrição curta.
- Descrição completa.
- Tipo.
- Categoria.
- Imagem de capa.
- Galeria.
- Preço normal.
- Preço promocional opcional.
- Moeda ISO (BRL como padrão).
- Status: draft, published, archived ou scheduled.
- Destaque na home.
- Data de publicação.
- Metadados SEO.
- Datas de criação e atualização.

Valores monetários devem ser armazenados como números decimais apropriados, nunca como texto formatado.

## 6.3 Regras de catálogo

- Somente administrador gerencia produtos.
- Produtos arquivados não aparecem para novas compras, mas permanecem no histórico.
- Não apagar pedidos ou itens vendidos quando um produto for arquivado.
- Alterações de preço não podem modificar o snapshot de compras anteriores.
- Cada `order_item` deve preservar título, tipo, preço unitário, quantidade e demais dados comerciais relevantes no momento da compra.

---

# 7. CURSOS E AULAS — YOUTUBE

## 7.1 Estrutura

Um curso contém módulos; cada módulo contém aulas.

### Curso
- Produto relacionado.
- Título.
- Descrição.
- Capa.
- Professor/responsável opcional.
- Categoria.
- Status.

### Módulo
- Curso.
- Título.
- Descrição opcional.
- Ordem.
- Status.

### Aula
- Módulo.
- Título.
- Descrição.
- YouTube video ID.
- URL original opcional para cadastro.
- Ordem.
- Materiais complementares.
- Status.

## 7.2 Reprodução

- Hospedar os vídeos no YouTube.
- Reproduzir dentro da EXECUTIVE ACADEMY usando o player oficial incorporado.
- Não redirecionar o aluno para uma página externa do YouTube como fluxo normal.
- Exibir título do curso, módulo e aula.
- Exibir lista de módulos e aulas.
- Permitir navegação entre aulas.
- Adaptar o player a telas pequenas.
- Tratar vídeo indisponível, removido, privado ou com incorporação desabilitada.
- Não armazenar arquivos de vídeo no Lovable Cloud.
- Não desenvolver player próprio de streaming.

Usar o modo de privacidade aprimorada do YouTube quando compatível.

## 7.3 Controle e limitações

Antes de exibir o conteúdo da aula, verificar no backend se o aluno possui entitlement ativo para o curso.

Vídeos não listados podem ser compartilhados por quem obtiver o link. Não prometer DRM ou proteção absoluta contra cópia. O controle de acesso à plataforma não torna o vídeo privado no YouTube.

---

# 8. E-BOOKS — GOOGLE DRIVE E PDF.JS

## 8.1 Armazenamento

- PDFs ficam em pasta privada do Google Drive.
- Utilizar Google Drive API v3.
- Armazenar no banco somente `google_drive_file_id` e metadados necessários.
- Não tornar arquivos públicos.
- Não utilizar permissões `anyone with link`.
- A integração com o Drive deve ocorrer no backend.
- Credenciais da integração ficam em secrets de servidor.

## 8.2 Cadastro administrativo

O administrador deverá poder informar um link do Drive ou ID do arquivo.

O backend deverá:

1. Extrair/validar o ID.
2. Consultar o arquivo pela API autenticada.
3. Confirmar que existe e que é PDF.
4. Obter nome, MIME type e tamanho.
5. Salvar o ID e metadados.
6. Exibir resultado de validação no painel.

Não publicar o produto se o arquivo obrigatório não tiver sido validado.

## 8.3 Leitura integrada

Utilizar PDF.js com:

- Visualização dentro da plataforma.
- Navegação de páginas.
- Zoom.
- Ajuste à largura.
- Tela cheia.
- Tratamento de carregamento e erros.
- Layout responsivo.

O acesso ao arquivo deve passar por backend autenticado, com verificação de entitlement. Implementar streaming/proxy protegido e suporte a Range requests quando tecnicamente viável.

## 8.4 Download

O administrador define, por e-book, se permite:

- Leitura.
- Download.
- Ambos.

A cada leitura ou download, verificar novamente a sessão e o direito de acesso no backend. Não expor URL pública permanente nem credenciais do Drive.

---

# 9. COMBOS E BUNDLES

Permitir criar um produto do tipo combo que contenha um ou vários cursos e/ou e-books.

Campos:

- Produto combo.
- Produtos incluídos.
- Preço próprio.
- Preço promocional.
- Status.
- Capa e descrição.

Na compra confirmada:

- Criar entitlement para cada produto incluído.
- Evitar duplicidade se o aluno já tiver acesso a algum item.
- Preservar relação entre o entitlement e o pedido/compra que o originou.
- Mostrar os itens individuais em Meus Cursos e Minha Biblioteca.
- Preservar o combo no histórico de compras.

Se houver reembolso parcial, revogar apenas os itens efetivamente reembolsados. Se houver reembolso integral, revogar os acessos correspondentes ao pedido, respeitando a origem de cada entitlement.

---

# 10. CARRINHO E CHECKOUT

## 10.1 Carrinho

- Adicionar produtos.
- Remover produtos.
- Alterar quantidade quando aplicável.
- Aplicar cupom.
- Mostrar subtotal.
- Mostrar descontos.
- Mostrar total.
- Identificar produtos já adquiridos.
- Evitar compra duplicada desnecessária.
- Permitir prosseguir para checkout.

O backend deve recalcular preços, disponibilidade, cupons e totais. Nunca confiar no preço enviado pelo frontend.

## 10.2 Checkout

Fluxo:

1. Aluno autenticado ou identificação/cadastro.
2. Conferência de itens.
3. Aplicação e validação de cupom.
4. Recalcular valores no backend.
5. Criar pedido pendente com identificador único.
6. Criar checkout InfinitePay.
7. Redirecionar para o checkout hospedado.
8. Receber retorno e/ou webhook.
9. Validar o pagamento no backend.
10. Liberar os produtos somente após confirmação válida.

Criar páginas de:
- Compra confirmada.
- Pagamento aguardando confirmação.
- Pagamento não aprovado.
- Compra cancelada.

O retorno do navegador não confirma pagamento.

---

# 11. INFINITEPAY — INTEGRAÇÃO DE PAGAMENTO

Utilizar a documentação oficial:
https://www.infinitepay.io/checkout-documentacao

## 11.1 Criação de checkout

Endpoint:
`POST https://api.checkout.infinitepay.io/links`

A criação deve ocorrer em Edge Function.

Utilizar:
- Handle da conta.
- `order_nsu` único.
- Itens e valores calculados no servidor.
- Dados de cliente disponíveis.
- `redirect_url`.
- Configuração de webhook quando aplicável.

Guardar identificadores retornados e associá-los ao pedido interno.

## 11.2 Confirmação

A InfinitePay envia webhook, mas o webhook não possui assinatura criptográfica. Portanto:

- Não confiar isoladamente no payload recebido.
- Registrar o evento de forma segura.
- Responder rapidamente e processar com segurança.
- Consultar o endpoint oficial de verificação:

`POST https://api.checkout.infinitepay.io/payment_check`

Utilizar os campos exigidos pela documentação, incluindo quando aplicável:
- `handle`
- `order_nsu`
- `transaction_nsu`
- `slug`

Só considerar pagamento aprovado quando a consulta oficial confirmar os indicadores de sucesso e pagamento, incluindo `success: true` e `paid: true`, e após validar a correspondência com o pedido e o valor esperado.

Não comparar de forma simplista `amount` e `paid_amount` se taxas ou parcelamento repassado puderem explicar diferenças. Aplicar a lógica e os campos definidos pela documentação oficial.

## 11.3 Idempotência

Webhooks e verificações podem ser repetidos.

Garantir que eventos repetidos não dupliquem:
- Pagamentos.
- Pedidos.
- Entitlements.
- E-mails.
- Notificações.
- Registros de reembolso.

Utilizar identificadores únicos e transações de banco apropriadas.

## 11.4 Estados

Prever estados coerentes, por exemplo:
- pending
- awaiting_payment
- paid
- canceled
- refunded
- partially_refunded
- failed

## 11.5 Reembolsos

Registrar reembolsos e atualizar os estados correspondentes.

Após confirmação do reembolso:
- Atualizar pagamento e pedido.
- Revogar os entitlements correspondentes.
- Registrar motivo e evento.
- Preservar histórico financeiro.
- Notificar o aluno.

Não apagar registros financeiros.

## 11.6 Credenciais e testes

- API Key e demais credenciais ficam apenas em secrets do Lovable Cloud.
- Nunca expor secrets no frontend, logs públicos ou respostas da API ao navegador.
- A InfinitePay não oferece sandbox, conforme documentação consultada.
- Não simular transações reais como se fossem aprovadas.
- Testes financeiros reais de baixo valor só podem ser feitos com autorização explícita do proprietário.
- Não afirmar que a integração está operacional antes de configurar credenciais e validar o fluxo real.

---

# 12. ÁREA DO ALUNO

A área do aluno deve ser simples, objetiva e orientada ao acesso aos produtos comprados.

## 12.1 Dashboard

Mostrar:
- Saudação.
- Dados básicos do perfil.
- Quantidade de cursos desbloqueados.
- Quantidade de e-books desbloqueados.
- Últimas compras.
- Atalhos para os conteúdos.

Não mostrar gráficos de progresso, metas ou desempenho.

## 12.2 Meus Cursos

Listar cursos com entitlement ativo.

Cada cartão:
- Capa.
- Nome.
- Descrição curta.
- Professor, se informado.
- Identificação de acesso vitalício.
- Botão `ACESSAR CURSO`.

Ao clicar, abrir a página do curso e suas aulas.

## 12.3 Minha Biblioteca

Listar e-books com entitlement ativo.

Cada cartão:
- Capa.
- Título.
- Autor.
- Descrição curta.
- Botão `LER E-BOOK`.
- Botão `BAIXAR PDF` se permitido.

## 12.4 Minhas Compras

Mostrar:
- Número do pedido.
- Data.
- Produtos.
- Valor.
- Forma de pagamento.
- Status.

## 12.5 Favoritos

Permitir adicionar e remover produtos favoritos e consultá-los posteriormente.

## 12.6 Perfil

- Nome.
- E-mail.
- Foto opcional.
- Telefone opcional.
- Alteração de senha.
- Preferência de tema.
- Encerramento de sessão.

---

# 13. PAINEL ADMINISTRATIVO

Criar painel administrativo completo, protegido e responsivo, com navegação lateral.

## 13.1 Dashboard

Indicadores baseados em dados reais:
- Faturamento bruto.
- Faturamento líquido, quando houver dados de taxas.
- Vendas confirmadas.
- Pedidos pendentes.
- Pedidos cancelados.
- Reembolsos.
- Ticket médio.
- Total de alunos.
- Novos alunos.
- Produtos publicados.
- Produtos mais vendidos.
- Vendas por período.
- Atividade recente.

Filtros de período e exportação CSV.

Não contar pedidos pendentes, falhos ou cancelados como vendas pagas.

## 13.2 Produtos

- Criar, editar, publicar, despublicar, arquivar e agendar.
- Definir preços e promoções.
- Definir categoria.
- Gerenciar capa e galeria.
- Definir destaque na home.
- Visualizar prévia da página pública.

## 13.3 Cursos

- Criar e editar cursos.
- Cadastrar professor.
- Criar, editar e ordenar módulos.
- Criar, editar e ordenar aulas.
- Inserir/validar IDs de vídeos YouTube.
- Gerenciar materiais complementares.
- Publicar e despublicar.

## 13.4 E-books

- Criar e editar.
- Cadastrar capa, autor e descrição.
- Inserir link/ID do Drive.
- Validar PDF e metadados.
- Definir leitura e download.
- Publicar, despublicar e arquivar.

## 13.5 Combos

- Criar combo.
- Adicionar e remover produtos.
- Definir preço e promoção.
- Publicar e arquivar.
- Consultar produtos que compõem o combo.

## 13.6 Alunos

Ficha individual com:
- Nome.
- E-mail.
- Data de cadastro.
- Situação da conta.
- Histórico de pedidos.
- Produtos adquiridos.
- Entitlements ativos e revogados.
- Histórico de concessões manuais.

Permitir:
- Pesquisar.
- Consultar.
- Bloquear/reativar.
- Conceder acesso manual.
- Revogar acesso manual.

Toda concessão ou revogação manual exige motivo e registro do administrador responsável.

## 13.7 Pedidos e pagamentos

- Listagem e filtros.
- Pesquisa por aluno e número do pedido.
- Detalhe de pedido.
- Itens e snapshots.
- Status de pagamento.
- Identificadores InfinitePay.
- Histórico de eventos.
- Reembolsos.
- Entitlements relacionados.
- Exportação CSV.

## 13.8 Cupons

- Código.
- Tipo: percentual ou valor fixo.
- Valor.
- Validade.
- Limite total de utilizações.
- Limite por aluno, se aplicável.
- Produtos elegíveis.
- Valor mínimo, se aplicável.
- Status ativo/inativo.

## 13.9 Conteúdo do site

Permitir administrar:
- Banners.
- Textos da home.
- Seções promocionais.
- Produtos em destaque.
- Perguntas frequentes.
- Depoimentos.
- Páginas institucionais.
- Informações de contato e redes sociais.

## 13.10 Configurações

- Nome e identidade da plataforma.
- Logotipo.
- Favicon.
- E-mail de atendimento.
- Contatos.
- Redes sociais.
- Preferências gerais.
- Estado das integrações.
- Configurações de comunicação.

---

# 14. ATENDIMENTO INTERNO

O suporte será realizado por um sistema interno da EXECUTIVE ACADEMY. Não substituir por WhatsApp ou e-mail como canal principal de abertura e acompanhamento.

## 14.1 Área do aluno

O aluno poderá:
- Abrir solicitação.
- Selecionar assunto/categoria.
- Informar título e mensagem.
- Anexar arquivos, se habilitado.
- Consultar solicitações anteriores.
- Responder a uma solicitação aberta.
- Ver respostas do suporte.
- Acompanhar o status.

## 14.2 Painel administrativo

O administrador poderá:
- Visualizar todos os chamados.
- Pesquisar por aluno.
- Filtrar por status e categoria.
- Abrir detalhes.
- Responder ao aluno.
- Adicionar observações internas não visíveis ao aluno.
- Alterar status.
- Encerrar e reabrir, quando permitido.

Status:
- open
- in_progress
- waiting_for_student
- resolved
- closed

Cada mensagem deve preservar autor, data e conteúdo. Mensagens internas precisam ser invisíveis ao aluno.

---

# 15. E-MAILS E NOTIFICAÇÕES

Utilizar Resend para e-mails transacionais.

Eventos:
- Cadastro.
- Verificação de e-mail, quando aplicável.
- Recuperação de senha.
- Pedido criado.
- Pagamento confirmado.
- Produto liberado.
- Pagamento pendente.
- Pagamento recusado.
- Reembolso.
- Resposta do suporte.
- Atualização administrativa importante.

Requisitos:
- Templates consistentes com a marca.
- Logs de envio.
- Controle de falhas.
- Retentativas seguras.
- Idempotência.
- Só marcar como entregue após confirmação de entrega pelo provedor.
- Nunca incluir links públicos ou credenciais do Google Drive.
- Direcionar o aluno para a área autenticada da plataforma.

Notificações internas devem ser consultáveis pelo aluno.

---

# 16. BANCO DE DADOS

Criar schema relacional coerente, com UUIDs, timestamps, chaves estrangeiras, índices e constraints.

Tabelas previstas:

## Identidade
- `profiles`
- `user_roles`

## Catálogo
- `categories`
- `products`
- `product_media`

## Educação
- `courses`
- `course_modules`
- `lessons`
- `digital_assets`

## Combos
- `bundles`
- `bundle_items`

## Comercial
- `carts`
- `cart_items`
- `orders`
- `order_items`

## Pagamentos
- `payments`
- `payment_events`
- `refunds`

## Acesso
- `entitlements`
- `asset_access_logs`

## Marketing
- `coupons`
- `coupon_redemptions`
- `favorites`

## Comunicação
- `notifications`
- `email_logs`

## Atendimento
- `support_tickets`
- `support_messages`

## Administração
- `app_settings`
- `audit_logs`

## 16.1 Entitlements

A tabela `entitlements` é central para o modelo de acesso.

Campos recomendados:
- `id`
- `user_id`
- `product_id`
- `order_id` opcional
- `order_item_id` opcional
- `source` (purchase, bundle, manual)
- `access_status`
- `granted_at`
- `revoked_at` opcional
- `revocation_reason` opcional
- `granted_by` opcional
- `created_at`
- `updated_at`

Não utilizar uma data de expiração para compras válidas.

Criar constraints e lógica transacional para evitar duplicidade de acessos ativos. Se o aluno tiver mais de uma origem legítima para o mesmo produto, preservar a relação de origem e não revogar um acesso que ainda seja sustentado por outra compra válida. Reembolsos devem revogar o direito originado pela compra reembolsada; a lógica de múltiplas origens deve ser consistente e auditável.

## 16.2 Pedidos

`orders` deve conter:
- Usuário.
- Número/identificador único.
- Status.
- Subtotal.
- Desconto.
- Total.
- Moeda.
- Dados de cupom quando aplicável.
- Datas relevantes.

`order_items` deve preservar snapshot do produto e preço no momento da compra.

## 16.3 Pagamentos

`payments` deve conter:
- Pedido.
- Gateway.
- Status.
- Valor esperado.
- Moeda.
- Identificador de pedido no gateway.
- Identificador de transação.
- Identificadores de checkout/slug quando aplicável.
- Datas de criação, confirmação e atualização.

`payment_events` deve guardar eventos recebidos e seu processamento, com idempotência.

---

# 17. REGRAS DE NEGÓCIO CONSOLIDADAS

1. Somente produtos publicados aparecem no catálogo.
2. Somente pagamento validado pelo backend libera acesso por compra.
3. Compras válidas geram acesso vitalício.
4. Atualizações futuras do curso adquirido estão incluídas.
5. Não existe expiração automática.
6. Reembolso confirmado revoga automaticamente os acessos correspondentes.
7. Reembolso parcial afeta somente os itens reembolsados.
8. Combo libera todos os produtos incluídos.
9. Não duplicar entitlement ativo sem necessidade.
10. Compras anteriores preservam snapshots e histórico.
11. Arquivar produto não apaga histórico nem direitos de acesso já concedidos.
12. Administrador pode conceder acesso manual, com justificativa e auditoria.
13. Administrador pode revogar acesso manual, com justificativa e auditoria.
14. Aluno vê somente seus pedidos, compras, chamados e conteúdos autorizados.
15. Não desenvolver progresso de aprendizagem.
16. Não desenvolver assinatura.
17. Não depender do retorno do checkout para confirmar pagamento.
18. Não enviar links privados de Drive por e-mail.
19. Não apresentar dados de demonstração como dados reais.
20. O atendimento principal é interno à plataforma.

---

# 17-A. ADMINISTRADOR PRINCIPAL — GOOGLE OAUTH

O endereço **klaw.com@gmail.com** deverá ter acesso permanente de administrador/gestor principal.

- Autenticação exclusivamente por **Entrar com Google (Google OAuth)**.
- Não criar senha local, senha fixa, código universal ou código manual de acesso para essa conta.
- Após autenticação Google bem-sucedida, o backend deverá reconhecer o e-mail exato `klaw.com@gmail.com` e garantir a atribuição da função administrativa apropriada.
- A autorização deverá ser aplicada no backend e nas políticas de acesso, nunca apenas por controles visuais no frontend.
- O administrador principal terá acesso integral aos módulos administrativos autorizados.
- Não permitir elevação de privilégios por alterações no frontend ou em dados enviados pelo cliente.
- Registrar ações administrativas relevantes nos logs de auditoria.
- Não declarar o acesso operacional até que OAuth, callback, sessão e autorização de backend tenham sido configurados e testados.
- Manter credenciais e configurações OAuth em ambiente seguro, nunca no código-fonte.

---

# 18. SEGURANÇA, PRIVACIDADE E OPERAÇÃO

Implementar as proteções padrão apropriadas do Lovable Cloud e do backend:

- RLS nas tabelas privadas.
- Verificação de autorização no backend.
- Secrets somente no servidor.
- Validação de entrada.
- Rate limiting em operações sensíveis quando disponível.
- Proteção contra acesso a dados de outros alunos.
- Proteção de operações administrativas.
- Logs de auditoria.
- Tratamento seguro de erros.
- Sessões e recuperação de senha.
- Proteção de arquivos privados.
- Idempotência em pagamentos e webhooks.
- Preservação de histórico financeiro.

Não confiar em controles exclusivamente visuais do frontend.

Preparar páginas e estruturas necessárias para:
- Termos de uso.
- Política de privacidade.
- Política de reembolso.
- Informações comerciais.
- Contato.
- Solicitação de exclusão de conta.

Não inventar razão social, CNPJ, endereço, política comercial ou informações legais. Criar campos/configurações editáveis para que o proprietário forneça os dados corretos.

Configurar backups e monitoramento conforme os recursos disponíveis no ambiente Lovable Cloud e documentar qualquer configuração externa necessária.

---

# 19. EXPERIÊNCIA RESPONSIVA E NAVEGAÇÃO

## Portal público
- Cabeçalho com logotipo.
- Menu de categorias.
- Busca.
- Carrinho.
- Login/minha conta.
- Menu mobile.

## Área do aluno
- Início.
- Meus Cursos.
- Minha Biblioteca.
- Minhas Compras.
- Favoritos.
- Suporte.
- Meu Perfil.

## Painel administrativo
- Dashboard.
- Produtos.
- Cursos.
- E-books.
- Combos.
- Categorias.
- Alunos.
- Pedidos.
- Pagamentos.
- Cupons.
- Atendimento.
- Conteúdo do site.
- Configurações.

Utilizar navegação lateral no desktop e navegação adaptada no mobile. Evitar menus excessivamente profundos.

---

# 20. PLANO DE IMPLEMENTAÇÃO — EXECUTAR NESTA ORDEM

O projeto deve ser implementado por fases, mesmo que esta especificação seja enviada em uma única solicitação.

## FASE 0 — Inspeção e planejamento técnico
- Inspecionar estrutura atual do projeto.
- Identificar recursos já implementados.
- Identificar componentes reutilizáveis.
- Verificar estado do Lovable Cloud e banco.
- Mapear lacunas.
- Criar plano de execução sem reconstruir o que já funciona.

**Critério de conclusão:** inventário técnico e plano de mudanças compatível com o estado real do projeto.

## FASE 1 — Fundação visual e navegação
- Implementar identidade EXECUTIVE ACADEMY.
- Implementar os dois temas.
- Criar componentes globais.
- Criar cabeçalho, rodapé, navegação pública.
- Criar shells da área do aluno e do admin.
- Criar layouts responsivos.
- Criar estados de carregamento, erro e vazio.

**Critério de conclusão:** estrutura visual coerente e navegável, sem dados fictícios apresentados como reais.

## FASE 2 — Banco de dados e autenticação
- Criar/ajustar schema.
- Criar relacionamentos, constraints e índices.
- Configurar autenticação.
- Criar perfis aluno/admin.
- Provisionar superadministrador de forma segura.
- Configurar políticas de acesso.

**Critério de conclusão:** autenticação funcional e modelo de dados consistente.

## FASE 3 — Catálogo e gestão de produtos
- Categorias.
- Produtos.
- Capas e galerias.
- Cursos, módulos e aulas.
- E-books e metadados de Drive.
- Combos.
- Estados de publicação.
- Páginas públicas de produtos.

**Critério de conclusão:** administrador consegue cadastrar e publicar produtos; visitante consegue navegar pelo catálogo.

## FASE 4 — Área do aluno
- Dashboard.
- Meus Cursos.
- Minha Biblioteca.
- Minhas Compras.
- Favoritos.
- Perfil.

A área deve usar dados reais e apresentar apenas produtos com acesso válido.

**Critério de conclusão:** aluno autenticado visualiza sua conta e seus produtos desbloqueados.

## FASE 5 — Painel administrativo
- Dashboard.
- Gestão de produtos.
- Gestão de cursos.
- Gestão de e-books.
- Combos.
- Alunos.
- Pedidos.
- Pagamentos.
- Cupons.
- Conteúdo.
- Configurações.

**Critério de conclusão:** administração centralizada e funcional.

## FASE 6 — InfinitePay
- Criar serviço backend.
- Criar pedidos pendentes.
- Criar links de checkout.
- Configurar retorno.
- Configurar webhook.
- Implementar payment_check.
- Implementar idempotência.
- Registrar eventos.
- Implementar estados.
- Implementar reembolso e revogação.

**Critério de conclusão:** integração tecnicamente pronta e configuração externa documentada. Não declarar pagamento real validado sem credenciais e teste real autorizado.

## FASE 7 — Conteúdo digital: YouTube e Google Drive
- Player YouTube incorporado.
- Cadastro e validação de IDs.
- Organização de módulos e aulas.
- Configuração Drive API.
- Validação de PDFs.
- PDF.js.
- Leitura autenticada.
- Download autorizado.
- Tratamento de erros de mídia.

**Critério de conclusão:** conteúdos reproduzidos/visualizados na plataforma com verificação de acesso.

## FASE 8 — Entitlements e acesso vitalício
- Liberar acesso após confirmação validada.
- Liberar itens de combos.
- Evitar duplicidade.
- Preservar múltiplas origens válidas.
- Incluir atualizações futuras.
- Revogar acesso após reembolso confirmado.
- Permitir concessão/revogação administrativa auditada.

**Critério de conclusão:** fluxo de compra, liberação, acesso e revogação consistente.

## FASE 9 — E-mails e notificações
- Configurar Resend.
- Criar templates.
- Implementar eventos.
- Criar logs.
- Implementar idempotência e retentativas.
- Criar notificações internas.

**Critério de conclusão:** comunicação transacional integrada, pendências de credenciais claramente identificadas.

## FASE 10 — Atendimento interno
- Criar chamados.
- Criar mensagens.
- Criar anexos, se habilitados.
- Criar estados.
- Criar área do aluno.
- Criar painel de atendimento.
- Separar observações internas das mensagens ao aluno.

**Critério de conclusão:** aluno e administrador conseguem abrir, responder e acompanhar chamados.

## FASE 11 — Conteúdo comercial e configurações
- Banners.
- Seções da home.
- FAQ.
- Depoimentos.
- Páginas institucionais.
- Informações de contato.
- Configurações gerais.
- Cupons e promoções.

**Critério de conclusão:** administrador atualiza o conteúdo comercial sem alteração de código.

## FASE 12 — Integração e QA final
Validar os principais fluxos:

1. Cadastro e login de aluno.
2. Navegação no catálogo.
3. Compra de um curso.
4. Confirmação de pagamento.
5. Liberação de curso.
6. Acesso ao player YouTube.
7. Compra de e-book.
8. Leitura PDF.js.
9. Download permitido.
10. Compra de combo.
11. Liberação dos itens do combo.
12. Compra de produto já adquirido.
13. Reembolso e revogação.
14. Atualização de curso adquirido.
15. Abertura e resposta de chamado.
16. Gestão de produtos pelo admin.
17. Visualização de pedidos e relatórios.
18. Uso em celular, tablet e desktop.
19. Troca e persistência dos temas.

Executar testes automatizados direcionados e validações manuais necessárias.

**Critério de conclusão:** fluxos essenciais validados, erros críticos corrigidos e pendências externas documentadas.

---

# 21. DEFINIÇÃO DE PRONTO

A EXECUTIVE ACADEMY somente deverá ser considerada pronta para operação quando:

- Portal público estiver funcional.
- Catálogo apresentar produtos reais.
- Cadastro e login funcionarem.
- Área do aluno estiver integrada ao banco.
- Administrador gerenciar produtos e conteúdos.
- Cursos forem reproduzidos pelo YouTube dentro da plataforma.
- E-books forem lidos por PDF.js com arquivos privados do Drive.
- Carrinho e checkout estiverem implementados.
- InfinitePay estiver configurada e validada.
- Pagamento confirmado liberar o produto automaticamente.
- Acesso vitalício e atualizações futuras funcionarem.
- Reembolso confirmado revogar o acesso correspondente.
- Combos liberarem todos os itens.
- Atendimento interno funcionar.
- E-mails e notificações estiverem configurados.
- Relatórios usarem dados reais.
- Interface funcionar em dispositivos móveis e desktop.
- Não existirem botões principais sem ação.
- Não existirem fluxos críticos simulados como se fossem reais.
- O ícone oficial anexado estiver aplicado como favicon e selo visual dos cursos.
- O administrador principal `klaw.com@gmail.com` conseguir autenticar via Google OAuth e ter suas permissões validadas no backend.
- O código e a documentação de continuidade estiverem versionados no GitHub, com o estado real da sincronização registrado.

---

# 22. RELATÓRIO DE ENTREGA OBRIGATÓRIO

Ao concluir cada fase, informar:

1. O que foi implementado.
2. Quais arquivos/componentes/módulos foram criados ou alterados.
3. Quais tabelas e migrations foram criadas ou alteradas.
4. Quais integrações estão configuradas.
5. Quais secrets ou credenciais ainda precisam ser adicionados pelo proprietário.
6. Quais testes foram executados e seus resultados.
7. Quais testes não foram executados e por quê.
8. Quais pendências impedem produção.
9. Próxima fase recomendada.
10. Estado da sincronização com o GitHub: branch, último commit/hash conhecido, alterações locais ainda não commitadas e situação do push.
11. Confirmação de que o ícone/favicon/selo e o acesso administrativo Google foram tratados ou indicação objetiva da fase em que serão concluídos.

### Relatório obrigatório de continuidade Lovable → Antigravity

Além do relatório de fase, **antes de interromper o trabalho por esgotamento ou proximidade do limite de créditos do Lovable**, gerar um relatório técnico de continuidade completo, pronto para ser entregue ao Antigravity conectado ao repositório GitHub. Não esperar os créditos acabarem para documentar o estado do projeto.

O relatório deverá conter, no mínimo:

- Resumo do objetivo e do estado atual do projeto.
- Fases concluídas, parcialmente concluídas e ainda não iniciadas.
- Funcionalidades implementadas e pendências detalhadas, sem generalizações.
- Arquivos, pastas, componentes, rotas, serviços e módulos criados ou modificados.
- Alterações de banco de dados, migrations, tabelas, políticas e funções backend.
- Integrações configuradas, estado de cada uma e credenciais/autorização ainda necessárias, sem revelar segredos.
- Erros conhecidos, decisões técnicas, limitações e riscos em aberto.
- Testes executados, resultados, testes pendentes e comandos úteis para repeti-los.
- Estado Git: repositório/branch, último commit, hash quando disponível, alterações pendentes, e confirmação do push para o GitHub.
- Próximas tarefas em ordem de prioridade, com instruções concretas para o Antigravity.
- Critérios objetivos para considerar cada pendência concluída.

O código e as alterações concluídas deverão ser commitados e enviados ao repositório remoto sempre que a integração/permissão disponível permitir. Se o push falhar, registrar a causa e não afirmar que o GitHub está atualizado. Nunca deixar o único exemplar de uma alteração importante apenas no ambiente temporário do Lovable.

O relatório deverá ser salvo no repositório, preferencialmente em uma pasta de documentação de continuidade (por exemplo, `docs/CONTINUITY_REPORT.md`), ou entregue integralmente em Markdown para que o proprietário possa adicioná-lo ao repositório. Atualizar o relatório a cada fase e antes de qualquer pausa por limite de créditos.

**Regra de continuidade:** o Antigravity deverá conseguir retomar o desenvolvimento a partir do repositório e do relatório, sem depender de reconstruir o contexto de conversas anteriores.

Não afirmar que uma integração está funcionando em produção sem evidência.

---

# 23. ORIENTAÇÃO FINAL

Construa uma plataforma comercial completa, não apenas um protótipo visual.

Priorize:
- Coerência entre banco, backend e frontend.
- Experiência simples para o aluno.
- Autonomia administrativa.
- Controle confiável de compras e acessos.
- Acesso vitalício aos produtos adquiridos.
- Integrações reais.
- Componentes reutilizáveis.
- Preservação do trabalho já realizado.
- Economia de tempo e créditos.

**A regra que deve orientar toda a implementação é:**

O aluno compra uma vez, tem o pagamento confirmado, recebe o produto na sua conta e pode acessá-lo quando quiser, incluindo as atualizações futuras do curso. O administrador controla o catálogo, os conteúdos, os alunos, as vendas e o atendimento em um único painel.

**EXECUTIVE ACADEMY** | **Capacitação Executiva.** | **KNOWLEDGE. STRATEGY. EVOLUTION.**
