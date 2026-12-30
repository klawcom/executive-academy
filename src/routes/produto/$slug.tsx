import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { BookOpen, Check, Heart, Infinity as InfinityIcon, PlayCircle, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PriceTag, ProductCover, ProductGrid } from "@/components/site/ProductCard";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState } from "@/components/site/States";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { supabase } from "@/integrations/supabase/client";
import { productQuery } from "@/lib/catalog.functions";
import { PRODUCT_TYPE_LABEL } from "@/lib/format";

export const Route = createFileRoute("/produto/$slug")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const detail = await context.queryClient.ensureQueryData(productQuery(params.slug));
    if (!detail) throw notFound();
    return {
      title: detail.product.seo_title || detail.product.title,
      description: detail.product.seo_description || detail.product.short_description,
      cover: detail.product.cover_url,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] };
    const absoluteCover = loaderData.cover && /^https:\/\//.test(loaderData.cover) ? loaderData.cover : null;
    return {
      meta: [
        { title: `${loaderData.title} — EXECUTIVE ACADEMY` },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: loaderData.title },
        { property: "og:description", content: loaderData.description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(absoluteCover
          ? [
              { property: "og:image", content: absoluteCover },
              { name: "twitter:image", content: absoluteCover },
            ]
          : []),
      ],
    };
  },
  errorComponent: () => (
    <SiteLayout>
      <Container className="py-12"><EmptyState title="Não foi possível carregar este produto" description="Tente novamente em instantes." /></Container>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <Container className="py-12">
        <EmptyState
          title="Produto não encontrado"
          description="Este produto não está disponível no catálogo."
          action={<Button asChild><Link to="/catalogo">Ver catálogo</Link></Button>}
        />
      </Container>
    </SiteLayout>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(productQuery(slug));
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const productId = data?.product.id ?? "";
  const owned = useQuery({
    queryKey: ["owned", user?.id, productId],
    enabled: !!user && !!productId,
    queryFn: async () => {
      const { count } = await supabase
        .from("entitlements")
        .select("id", { count: "exact", head: true })
        .eq("product_id", productId)
        .eq("access_status", "active");
      return (count ?? 0) > 0;
    },
  });
  const favorite = useQuery({
    queryKey: ["favorite", user?.id, productId],
    enabled: !!user && !!productId,
    queryFn: async () => {
      const { data: row } = await supabase.from("favorites").select("product_id").eq("product_id", productId).maybeSingle();
      return !!row;
    },
  });
  const toggleFavorite = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = favorite.data
        ? await supabase.from("favorites").delete().eq("product_id", productId)
        : await supabase.from("favorites").insert({ user_id: user.id, product_id: productId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorite"] });
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
    onError: () => toast.error("Não foi possível atualizar seus favoritos."),
  });

  if (!data) return null;
  const { product } = data;
  const inCart = cart.productIds.includes(product.id);
  const signInFirst = () => navigate({ to: "/entrar", search: { redirect: `/produto/${product.slug}` } });

  const buy = () => {
    if (!user) {
      signInFirst();
    } else if (inCart) {
      navigate({ to: "/carrinho" });
    } else {
      cart.add.mutate(product.id, {
        onSuccess: () => toast.success("Adicionado ao carrinho", { action: { label: "Ver carrinho", onClick: () => navigate({ to: "/carrinho" }) } }),
        onError: () => toast.error("Não foi possível adicionar ao carrinho."),
      });
    }
  };

  const gallery = [
    ...(product.cover_url ? [{ id: "cover", url: product.cover_url, alt: `Capa de ${product.title}` }] : []),
    ...data.media,
  ];
  const shown = gallery.find((g) => g.url === activeImage) ?? gallery[0];

  return (
    <SiteLayout>
      <Container className="py-10">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-3">
            <div className="surface overflow-hidden">
              {shown ? (
                <img src={shown.url} alt={shown.alt || product.title} fetchPriority="high" className="aspect-square w-full bg-muted/30 object-contain" />
              ) : (
                <ProductCover product={product} priority />
              )}
            </div>
            {gallery.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((image) => (
                  <button
                    key={image.id}
                    onClick={() => setActiveImage(image.url)}
                    aria-label={`Ver imagem: ${image.alt || product.title}`}
                    aria-pressed={shown?.url === image.url}
                    className="size-20 shrink-0 overflow-hidden rounded-lg border-2 border-transparent aria-pressed:border-brand"
                  >
                    <img src={image.url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <p className="eyebrow">
                {PRODUCT_TYPE_LABEL[product.type]}
                {product.category ? ` · ${product.category.name}` : ""}
              </p>
              <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{product.title}</h1>
              {product.short_description ? <p className="text-base text-muted-foreground">{product.short_description}</p> : null}
            </div>

            <div className="surface space-y-5 p-6">
              <PriceTag price={product.price} promoPrice={product.promo_price} currency={product.currency} size="lg" />
              {owned.data ? (
                <div className="space-y-3">
                  <p className="flex items-center gap-2 font-bold text-success">
                    <Check className="size-5" aria-hidden /> Você já tem acesso a este produto
                  </p>
                  <Button asChild size="lg" className="w-full">
                    <Link to={product.type === "ebook" ? "/conta/biblioteca" : "/conta/cursos"}>
                      {product.type === "ebook" ? "Ir para Minha Biblioteca" : "Ir para Meus Cursos"}
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button size="lg" className="h-12 flex-1 text-base" onClick={buy} disabled={cart.add.isPending}>
                    {inCart ? "Ver no carrinho" : "Comprar"}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-12"
                    aria-label={favorite.data ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                    aria-pressed={!!favorite.data}
                    onClick={() => (user ? toggleFavorite.mutate() : signInFirst())}
                  >
                    <Heart className={favorite.data ? "size-5 fill-current" : "size-5"} />
                  </Button>
                </div>
              )}
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><InfinityIcon className="size-4 shrink-0" aria-hidden /> Acesso vitalício: compre uma vez, acesse quando quiser.</li>
                {product.type !== "ebook" ? (
                  <li className="flex items-center gap-2"><RefreshCw className="size-4 shrink-0" aria-hidden /> Atualizações futuras do curso incluídas.</li>
                ) : null}
                <li className="flex items-center gap-2"><Check className="size-4 shrink-0" aria-hidden /> Liberado na sua conta após a confirmação do pagamento.</li>
              </ul>
            </div>

            <div className="surface-flat space-y-2 p-5">
              <p className="eyebrow">Resumo</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {product.short_description.trim() ||
                  product.description.trim().split("\n")[0] ||
                  (product.type === "ebook"
                    ? "Material digital em PDF para leitura integrada na plataforma ou download, com acesso vitalício na sua biblioteca."
                    : product.type === "bundle"
                      ? "Combo com acesso vitalício a todos os conteúdos incluídos diretamente na sua conta."
                      : "Curso em vídeo com acesso vitalício na plataforma, organizado em módulos e aulas para estudar no seu ritmo.")}
              </p>
              {product.included_content.trim() ? (
                <p className="pt-1 text-xs font-medium text-foreground/80">{product.included_content}</p>
              ) : null}
            </div>

            <div className="surface-flat space-y-2 p-5">
              <p className="eyebrow">Sobre este {PRODUCT_TYPE_LABEL[product.type]?.toLowerCase() ?? "produto"}</p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {product.description.trim() ||
                  (product.type === "ebook"
                    ? `${product.title} reúne conteúdo prático e estruturado em formato PDF, ideal para consulta rápida e aplicação no dia a dia. Após a confirmação do pagamento, o material fica disponível com acesso vitalício na sua biblioteca.`
                    : product.type === "bundle"
                      ? `${product.title} reúne conteúdos selecionados em um único pacote com acesso vitalício na plataforma.`
                      : `${product.title} apresenta aulas organizadas em módulos objetivos para você estudar no seu ritmo, com acesso vitalício.`)}
              </p>
            </div>

            {product.type === "ebook" && (product.author || product.page_count) ? (
              <dl className="surface-flat grid grid-cols-3 gap-4 p-5 text-sm">
                {product.author ? <div><dt className="text-muted-foreground">Autor</dt><dd className="font-bold">{product.author}</dd></div> : null}
                <div><dt className="text-muted-foreground">Formato</dt><dd className="font-bold">PDF</dd></div>
                {product.page_count ? <div><dt className="text-muted-foreground">Páginas</dt><dd className="font-bold">{product.page_count}</dd></div> : null}
              </dl>
            ) : null}
            {data.instructor?.name ? (
              <div className="surface-flat p-5">
                <p className="text-sm text-muted-foreground">Professor</p>
                <p className="font-bold">{data.instructor.name}</p>
                {data.instructor.bio ? <p className="mt-1 text-sm text-muted-foreground">{data.instructor.bio}</p> : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-10">
            {product.description ? (
              <section>
                <h2 className="mb-4 text-2xl font-extrabold">Sobre este {PRODUCT_TYPE_LABEL[product.type]?.toLowerCase()}</h2>
                <p className="whitespace-pre-line text-lg leading-relaxed text-muted-foreground">{product.description}</p>
              </section>
            ) : null}

            {data.outline.length > 0 ? (
              <section>
                <h2 className="mb-4 text-2xl font-extrabold">Módulos e aulas</h2>
                <Accordion type="multiple" className="surface-flat px-5">
                  {data.outline.map((module) => (
                    <AccordionItem key={module.id} value={module.id}>
                      <AccordionTrigger className="text-left text-base font-bold">
                        {module.title}
                        <span className="ml-auto mr-3 shrink-0 text-sm font-medium text-muted-foreground">
                          {module.lessons.length} {module.lessons.length === 1 ? "aula" : "aulas"}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="space-y-2">
                          {module.lessons.map((lesson) => (
                            <li key={lesson.id} className="flex items-center gap-2 text-base">
                              <PlayCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {lesson.title}
                            </li>
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            ) : null}

            {data.bundleItems.length > 0 ? (
              <section>
                <h2 className="mb-4 text-2xl font-extrabold">Produtos incluídos neste combo</h2>
                <ul className="space-y-3">
                  {data.bundleItems.map((item) => (
                    <li key={item.id}>
                      <Link to="/produto/$slug" params={{ slug: item.slug }} className="surface-flat flex items-center gap-4 p-3 hover:bg-accent">
                        <div className="w-24 shrink-0 overflow-hidden rounded-md"><ProductCover product={item} /></div>
                        <div className="min-w-0">
                          <p className="eyebrow">{PRODUCT_TYPE_LABEL[item.type]}</p>
                          <p className="truncate font-bold">{item.title}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          {product.included_content ? (
            <aside className="surface-flat h-fit p-6">
              <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold">
                <BookOpen className="size-5" aria-hidden /> O que está incluído
              </h2>
              <ul className="space-y-2">
                {product.included_content.split("\n").filter((line) => line.trim()).map((line) => (
                  <li key={line} className="flex gap-2 text-base">
                    <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden /> {line.trim()}
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>

        {data.related.length > 0 ? (
          <section className="mt-14">
            <h2 className="mb-6 text-2xl font-extrabold">Produtos relacionados</h2>
            <ProductGrid products={data.related} />
          </section>
        ) : null}
      </Container>
    </SiteLayout>
  );
}
