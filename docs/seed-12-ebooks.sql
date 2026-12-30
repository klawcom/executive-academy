-- EXECUTIVE ACADEMY — Seed idempotente dos 12 e-books do Google Drive
-- Preço padrão: R$ 9,90 | Desconto de 20% no Pix (R$ 7,92) + cupom PIX20
-- Execute este script no SQL Editor do banco (Lovable Cloud / Supabase)

DO $$
DECLARE
  v_item record;
  v_product_id uuid;
BEGIN
  FOR v_item IN
    SELECT * FROM (VALUES
      ('30 Dias Foco Total Sem Desculpas', '30-dias-foco-total-sem-desculpas', '1_UcfIDThSzWxrQoumZCbdH8ht4pEY3hx', '30-Dias-Foco-Total-Sem-Desculpas-Ebook.pdf'),
      ('Aprenda Estratégias de Vendas', 'aprenda-estrategias-de-vendas', '1-0JjeTcvctMNMjm4P6UNSCeeGuC9w6bD', 'Aprenda-Estrategias-de-Vendas-Ebook.pdf'),
      ('Como Criar Vídeos Virais com IA', 'como-criar-videos-virais-com-ia', '1WntNg2tMaa2w5QF_pU0WcJoTvf6o0uOP', 'Como-Criar-Videos-Virais-com-IA-Ebook.pdf'),
      ('Como Investir e Gerenciar o Seu Dinheiro', 'como-investir-e-gerenciar-o-seu-dinheiro', '1PNXT9go7q29tYhP6bQ8G4Bc6Udm9q59_', 'Como-Investir-e-Gerenciar-o-Seu-Dinheiro-Ebook.pdf'),
      ('Como Vender no Mercado Livre', 'como-vender-no-mercado-livre', '1gv-nzQ50UEeT88kc87s-CUurmx4YgVro', 'Como-Vender-no-Mercado-Livre-Ebook.pdf'),
      ('Gestão Executiva e Fluxo de Caixa para Empresas', 'gestao-executiva-e-fluxo-de-caixa-para-empresas', '1EbgwpjaIIYP_baz00VFNXe7eVyOisq4W', 'Gestao-Executiva-e-Fluxo-de-Caixa-para-Empresas-Ebook.pdf'),
      ('Manual ChatGPT Pequenos Negócios: 100 Prompts', 'manual-chatgpt-pequenos-negocios-100-prompts', '1A83uyLrNsZMbYy0GCSLMe91a4gtyogjs', 'Manual-ChatGPT-Pequenos-Negocios-100-Prompts-Ebook.pdf'),
      ('O Segredo do Neuromarketing para Vender Mais', 'o-segredo-do-neuromarketing-para-vender-mais', '1ubcnNEsdbWNCRNQLnzUQsEOrK9ODFExc', 'O-Segredo-da-Neuromarketing-para-Vender-Mais-Ebook.pdf'),
      ('O Segredo da Segurança da Informação Executiva', 'o-segredo-da-seguranca-da-informacao-executiva', '18DK2SvZNAuFLIU9a0esXvwcZdk56O8Nz', 'O-Segredo-da-Seguranca-da-Informacao-Executiva-Ebook.pdf'),
      ('Persuasão: Técnicas Para Vender Mais', 'persuasao-tecnicas-para-vender-mais', '1L2UBHIb2IqHWW2W7CUsEXhuQq1NqKwMy', 'Persuasao-Tecnicas-Para-Vender-Mais-Ebook.pdf'),
      ('Projeto Seca Barriga 2027', 'projeto-seca-barriga-2027', '1pKtjwTxKfaRNbGVrDJsQmrVFFbjiPeON', 'Projeto-Seca-Barriga-2027-Ebook.pdf'),
      ('Técnicas de Vendas para Alcançar o Sucesso', 'tecnicas-de-vendas-para-alcancar-o-sucesso', '1_X8XsWXmrNOrwCtFJqOFGkOy4ICuhgKP', 'Tecnicas-de-Vendas-para-Alcancar-o-Sucesso-Ebook.pdf')
    ) AS t(title, slug, drive_id, file_name)
  LOOP
    -- 1. Insere ou atualiza como draft primeiro (o trigger exige PDF validado antes de publicar)
    INSERT INTO public.products (title, slug, type, price, promo_price, currency, status, is_featured)
    VALUES (v_item.title, v_item.slug, 'ebook', 9.90, 7.92, 'BRL', 'draft', true)
    ON CONFLICT (slug) DO UPDATE
      SET title = EXCLUDED.title,
          price = EXCLUDED.price,
          promo_price = EXCLUDED.promo_price,
          is_featured = EXCLUDED.is_featured
    RETURNING id INTO v_product_id;

    -- 2. Registra/atualiza o ativo digital com o File ID do Google Drive já validado
    INSERT INTO public.digital_assets (
      product_id, kind, title, google_drive_file_id, file_name, mime_type, validated_at, allow_read, allow_download
    )
    VALUES (
      v_product_id, 'ebook_pdf', v_item.title, v_item.drive_id, v_item.file_name, 'application/pdf', now(), true, true
    )
    ON CONFLICT (product_id) WHERE kind = 'ebook_pdf' DO UPDATE
      SET google_drive_file_id = EXCLUDED.google_drive_file_id,
          file_name = EXCLUDED.file_name,
          mime_type = EXCLUDED.mime_type,
          validated_at = now(),
          allow_read = true,
          allow_download = true;

    -- 3. Publica o e-book no catálogo
    UPDATE public.products
       SET status = 'published',
           published_at = COALESCE(published_at, now())
     WHERE id = v_product_id;
  END LOOP;
END $$;

-- Cupom de 20% para Pix
INSERT INTO public.coupons (code, type, value, is_active)
VALUES ('PIX20', 'percent', 20, true)
ON CONFLICT (code) DO UPDATE
  SET type = EXCLUDED.type,
      value = EXCLUDED.value,
      is_active = EXCLUDED.is_active;
