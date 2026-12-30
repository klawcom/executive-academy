export interface InstitutionalContext {
  companyName: string;
  taxId: string;
  address: string;
  supportEmail: string;
  phone: string;
}

export interface DefaultPageData {
  slug: string;
  title: string;
  body: string;
}

export function buildDefaultInstitutionalPages(ctx: InstitutionalContext): Record<string, DefaultPageData> {
  const company = ctx.companyName || "[PREENCHER: Nome ou Razão Social]";
  const taxId = ctx.taxId || "[PREENCHER: CNPJ ou CPF]";
  const address = ctx.address || "[PREENCHER: Endereço completo]";
  const email = ctx.supportEmail || "[PREENCHER: E-mail de atendimento]";
  const phone = ctx.phone || "[PREENCHER: Telefone/WhatsApp]";

  return {
    sobre: {
      slug: "sobre",
      title: "Sobre",
      body: `A EXECUTIVE ACADEMY nasceu para tornar a capacitação simples e acessível. Reunimos e-books e cursos para diferentes objetivos, de receitas do dia a dia à programação avançada. Você escolhe, compra e aprende no seu ritmo. Executive Academy: Capacitação Executiva.`,
    },
    "politica-de-privacidade": {
      slug: "politica-de-privacidade",
      title: "Política de Privacidade (LGPD)",
      body: `1. CONTROLADOR DOS DADOS
Controlador: ${company}
Documento (CNPJ/CPF): ${taxId}
Endereço: ${address}
E-mail de contato e encarregado (DPO): ${email}

2. DADOS COLETADOS
Coletamos apenas os dados necessários para operar a plataforma EXECUTIVE ACADEMY:
- Dados de cadastro e perfil: nome completo, endereço de e-mail, telefone (opcional), foto de perfil (opcional) e preferência de tema visual.
- Dados de autenticação: identificadores de sessão e login via e-mail/senha, Google OAuth ou Apple (no app móvel).
- Dados de pedidos e pagamentos: itens adquiridos, valores, cupons aplicados, identificadores de transação e forma de pagamento (ex.: Pix ou cartão). Não armazenamos números completos nem códigos de segurança de cartão de crédito em nossos servidores.
- Dados de uso de conteúdos e suporte: registros de leitura/download de e-books (data e ação), favoritos, notificações e mensagens enviadas nos chamados de atendimento interno.

3. FINALIDADE E BASE LEGAL (LEI Nº 13.709/2018 — LGPD)
Tratamos seus dados para:
- Criar e gerenciar sua conta, autenticar acessos e liberar conteúdos adquiridos (execução de contrato — art. 7º, V da LGPD).
- Processar pagamentos, reembolsos, emissão de comprovantes e cumprimento de obrigações fiscais e contábeis (obrigação legal — art. 7º, II da LGPD).
- Prevenir fraudes, registrar auditoria de acessos e garantir a segurança da plataforma (legítimo interesse — art. 7º, IX da LGPD).
- Responder solicitações de suporte e enviar comunicados transacionais sobre pedidos e chamados (execução de contrato — art. 7º, V da LGPD).

4. COMPARTILHAMENTO DE DADOS
Seus dados podem ser compartilhados estritamente com operadores necessários para a prestação do serviço:
- InfinitePay: processamento e validação de pagamentos e reembolsos.
- Lovable Cloud / Supabase: banco de dados, autenticação e armazenamento seguro.
- Google Drive API: fornecimento autenticado dos arquivos PDF privados aos alunos com acesso ativo.
- Resend: envio de e-mails transacionais (confirmação de pedido, acesso liberado e respostas de suporte).
- Cloudflare Workers: infraestrutura de entrega e proteção de rede.
Não vendemos nem cedemos seus dados pessoais a terceiros para fins publicitários.

5. COOKIES E ARMAZENAMENTO LOCAL
Utilizamos armazenamento local e tokens essenciais para manter sua sessão autenticada, preservar sua preferência de tema visual e lembrar sua escolha sobre o aviso de instalação do aplicativo.

6. RETENÇÃO E SEGURANÇA
Adotamos comunicação criptografada (HTTPS), controle de acesso em nível de linha no banco de dados (Row-Level Security), isolamento de credenciais no servidor e registros de auditoria. Os dados da conta permanecem ativos enquanto você mantiver seu cadastro; registros financeiros e fiscais são mantidos pelo prazo legal aplicável.

7. SEUS DIREITOS (ART. 18 DA LGPD)
Você pode solicitar a qualquer momento: confirmação da existência de tratamento, acesso aos dados, correção de dados incompletos ou desatualizados, anonimização, bloqueio ou eliminação de dados desnecessários, portabilidade, informação sobre compartilhamento e revogação de consentimento.
Para excluir sua conta diretamente, acesse "Meu Perfil" na área do aluno (opção "Excluir minha conta") ou entre em contato pelo atendimento interno ou pelo e-mail ${email}.`,
    },
    "termos-de-uso": {
      slug: "termos-de-uso",
      title: "Termos de Uso",
      body: `1. OBJETO
Estes Termos de Uso regulam o acesso e a utilização da plataforma EXECUTIVE ACADEMY (${company}, CNPJ/CPF: ${taxId}), destinada à venda e entrega digital de cursos em vídeo, e-books em PDF e combos educacionais.

2. LICENÇA DE USO PESSOAL E INTRANSFERÍVEL
Ao adquirir qualquer produto na plataforma, o aluno recebe uma licença de uso pessoal, individual, não exclusiva e intransferível para fins de estudo próprio, com acesso vitalício aos conteúdos adquiridos e suas atualizações na plataforma enquanto o serviço estiver disponível.

3. PROIBIÇÃO DE REVENDA, CÓPIA E COMPARTILHAMENTO
É expressamente proibido:
- Revender, sublicenciar, alugar, ceder ou comercializar os e-books, vídeos ou materiais complementares.
- Copiar, reproduzir, distribuir ou disponibilizar os arquivos em sites, grupos, redes sociais ou plataformas de terceiros.
- Compartilhar seu login e senha com terceiros.
O descumprimento pode resultar no bloqueio da conta e nas medidas legais cabíveis de proteção à propriedade intelectual.

4. PAGAMENTO E LIBERAÇÃO DE ACESSO
Os preços são exibidos em Reais (BRL), com eventuais condições específicas de pagamento (como desconto para Pix no checkout) calculadas no servidor. O acesso ao produto só é liberado após a confirmação oficial do pagamento pelo gateway InfinitePay.

5. CONTA E EXCLUSÃO
O aluno é responsável pela veracidade dos dados informados e pela guarda de suas credenciais. A exclusão da conta pode ser solicitada a qualquer momento em "Meu Perfil" ou pelo suporte interno.`,
    },
    "politica-de-reembolso": {
      slug: "politica-de-reembolso",
      title: "Política de Reembolso",
      body: `1. DIREITO DE ARREPENDIMENTO (ART. 49 DO CDC)
Conforme o artigo 49 do Código de Defesa do Consumidor (Lei nº 8.078/1990), o cliente tem o direito de desistir da compra no prazo de até 7 (sete) dias corridos, contados a partir da confirmação da compra e disponibilização do acesso, com restituição integral dos valores pagos pelo respectivo item.

2. COMO SOLICITAR O REEMBOLSO
Para solicitar o reembolso dentro do prazo legal:
- Acesse a área do aluno em "Suporte" e abra um chamado na categoria "Reembolso" informando o número do pedido; ou
- Envie sua solicitação para ${email} informando o e-mail de cadastro e o número do pedido.

3. PROCESSAMENTO E REVOGAÇÃO DE ACESSO
Após a análise e confirmação do reembolso:
- O estorno é processado conforme o meio de pagamento utilizado na compra (cartão de crédito ou Pix).
- O acesso aos produtos ou itens reembolsados é revogado automaticamente na conta do aluno, preservando os demais conteúdos adquiridos em pedidos distintos.`,
    },
    contato: {
      slug: "contato",
      title: "Contato",
      body: `Canais oficiais de atendimento da EXECUTIVE ACADEMY:

- Atendimento interno (para alunos cadastrados): acesse "Minha Conta" → "Suporte" na plataforma.
- E-mail de atendimento: ${email}
- Telefone / WhatsApp: ${phone}

Dados da empresa:
- Nome / Razão Social: ${company}
- CNPJ / CPF: ${taxId}
- Endereço: ${address}`,
    },
    "exclusao-de-conta": {
      slug: "exclusao-de-conta",
      title: "Excluir minha conta",
      body: `Você pode excluir sua conta diretamente na plataforma:

1. No site: acesse "Minha Conta" → "Meu Perfil" e utilize a opção "Excluir minha conta".
2. No aplicativo móvel: acesse a aba "Perfil" → "Excluir minha conta".

Caso tenha qualquer dificuldade para acessar sua conta, solicite a exclusão pelo e-mail ${email}. Os dados de autenticação e perfil pessoal são removidos, mantendo apenas registros financeiros exigidos por lei.`,
    },
  };
}

export const FOOTER_LEGAL_SLUGS = [
  "politica-de-privacidade",
  "termos-de-uso",
  "politica-de-reembolso",
  "contato",
  "exclusao-de-conta",
] as const;
