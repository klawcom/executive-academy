// Sample-data mode for store screenshots. A link with `lovable-sample-data=1` turns it on and
// `lovable-sample-data=0` turns it off. It lives in memory only, so a restart turns it off.
// While on, screens show the made-up records below instead of the signed-in account's data.
import * as Linking from "expo-linking";
import { useGlobalSearchParams } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";

import type {
  GetMobileCatalogOutput,
  GetMobileCourseDetailOutput,
  GetMobileEbookDetailOutput,
  GetMobileMyContentsOutput,
  GetMobileSupportTicketsOutput,
} from "./api.gen";

let enabled = false;
const listeners = new Set<() => void>();

function setSampleData(next: boolean) {
  if (enabled === next) return;
  enabled = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True while the sample-data mode is on. */
export function useSampleData(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => enabled,
    () => false,
  );
}

/** Mounted once in the root layout: reads the link's query and switches the mode. */
export function SampleDataLink() {
  const params = useGlobalSearchParams<{ "lovable-sample-data"?: string }>();
  // The home route's query does not always reach the router's params, so read the opened link too.
  const url = Linking.useURL();
  const fromUrl = url ? /[?&]lovable-sample-data=([01])/.exec(url)?.[1] : undefined;
  const fromParams = params["lovable-sample-data"];
  const flag = fromParams === "1" || fromParams === "0" ? fromParams : fromUrl;
  useEffect(() => {
    if (flag === "1") setSampleData(true);
    else if (flag === "0") setSampleData(false);
  }, [flag]);
  return null;
}

export const SAMPLE_EMAIL = "rafael.monteiro@example.com";

export const SAMPLE_CONTENTS: GetMobileMyContentsOutput = {
  fullName: "Rafael Monteiro",
  email: SAMPLE_EMAIL,
  courses: [
    {
      productId: "sample-course-1",
      title: "Liderança Executiva de Alta Performance",
      shortDescription: "Conduza equipes, tome decisões difíceis e entregue resultados consistentes.",
      type: "course",
      coverUrl: null,
      author: null,
      grantedAt: "2026-03-10T12:00:00.000Z",
    },
    {
      productId: "sample-course-2",
      title: "Gestão Financeira para Executivos",
      shortDescription: "Leia demonstrativos, avalie investimentos e defenda orçamentos com segurança.",
      type: "course",
      coverUrl: null,
      author: null,
      grantedAt: "2026-05-02T12:00:00.000Z",
    },
  ],
  ebooks: [
    {
      productId: "sample-ebook-1",
      title: "Negociação Estratégica",
      shortDescription: "Técnicas práticas para fechar acordos melhores sem desgastar relações.",
      type: "ebook",
      coverUrl: null,
      author: "Marina Albuquerque",
      grantedAt: "2026-04-18T12:00:00.000Z",
    },
    {
      productId: "sample-ebook-2",
      title: "Comunicação que Influencia",
      shortDescription: "Como apresentar ideias com clareza para diretorias e conselhos.",
      type: "ebook",
      coverUrl: null,
      author: "Eduardo Vasconcelos",
      grantedAt: "2026-06-21T12:00:00.000Z",
    },
  ],
};

export const SAMPLE_COURSE: GetMobileCourseDetailOutput = {
  productId: "sample-course-1",
  title: "Liderança Executiva",
  instructorName: "Helena Duarte",
  modules: [
    {
      id: "sample-module-1",
      title: "Fundamentos da liderança",
      lessons: [
        { id: "sample-lesson-1", title: "O papel do líder executivo", description: null, youtubeVideoId: "sample" },
        { id: "sample-lesson-2", title: "Estilos de liderança na prática", description: null, youtubeVideoId: "sample" },
        { id: "sample-lesson-3", title: "Construindo confiança com a equipe", description: null, youtubeVideoId: "sample" },
      ],
    },
    {
      id: "sample-module-2",
      title: "Decisão e estratégia",
      lessons: [
        { id: "sample-lesson-4", title: "Decisões sob pressão", description: null, youtubeVideoId: "sample" },
        { id: "sample-lesson-5", title: "Do plano estratégico à execução", description: null, youtubeVideoId: "sample" },
      ],
    },
    {
      id: "sample-module-3",
      title: "Alta performance",
      lessons: [
        { id: "sample-lesson-6", title: "Metas, indicadores e rituais de gestão", description: null, youtubeVideoId: "sample" },
        { id: "sample-lesson-7", title: "Feedback que desenvolve pessoas", description: null, youtubeVideoId: "sample" },
      ],
    },
  ],
};

export const SAMPLE_EBOOK: GetMobileEbookDetailOutput = {
  productId: "sample-ebook-1",
  title: "Negociação Estratégica",
  author: "Marina Albuquerque",
  shortDescription: "Técnicas práticas para fechar acordos melhores sem desgastar relações.",
  allowRead: true,
  allowDownload: true,
  fileName: "negociacao-estrategica.pdf",
};

export const SAMPLE_TICKETS: GetMobileSupportTicketsOutput["tickets"] = [
  {
    id: "sample-ticket-1",
    ticketNumber: 1042,
    category: "content",
    subject: "Dúvida sobre o módulo de decisão e estratégia",
    status: "in_progress",
    updatedAt: "2026-12-28T14:00:00.000Z",
  },
  {
    id: "sample-ticket-2",
    ticketNumber: 1037,
    category: "access",
    subject: "Não encontro o e-book na minha biblioteca",
    status: "resolved",
    updatedAt: "2026-12-19T10:30:00.000Z",
  },
  {
    id: "sample-ticket-3",
    ticketNumber: 1021,
    category: "account",
    subject: "Alterar o e-mail da minha conta",
    status: "closed",
    updatedAt: "2026-11-30T09:15:00.000Z",
  },
];

const SAMPLE_CATALOG: GetMobileCatalogOutput["items"] = [
  {
    id: "sample-product-1",
    title: "Liderança Executiva de Alta Performance",
    slug: "lideranca-executiva",
    shortDescription: "Conduza equipes, tome decisões difíceis e entregue resultados consistentes.",
    type: "course",
    coverUrl: null,
    categoryName: "Liderança",
  },
  {
    id: "sample-product-2",
    title: "Negociação Estratégica",
    slug: "negociacao-estrategica",
    shortDescription: "Técnicas práticas para fechar acordos melhores sem desgastar relações.",
    type: "ebook",
    coverUrl: null,
    categoryName: "Negócios",
  },
  {
    id: "sample-product-3",
    title: "Formação Executiva Completa",
    slug: "formacao-executiva-completa",
    shortDescription: "Três cursos e dois e-books reunidos em um único combo com acesso vitalício.",
    type: "bundle",
    coverUrl: null,
    categoryName: "Carreira",
  },
  {
    id: "sample-product-4",
    title: "Gestão Financeira para Executivos",
    slug: "gestao-financeira",
    shortDescription: "Leia demonstrativos, avalie investimentos e defenda orçamentos com segurança.",
    type: "course",
    coverUrl: null,
    categoryName: "Finanças",
  },
  {
    id: "sample-product-5",
    title: "Comunicação que Influencia",
    slug: "comunicacao-que-influencia",
    shortDescription: "Como apresentar ideias com clareza para diretorias e conselhos.",
    type: "ebook",
    coverUrl: null,
    categoryName: "Comunicação",
  },
];

/** The sample catalog, narrowed by the screen's type filter and search text. */
export function sampleCatalog(type: string, query: string): GetMobileCatalogOutput["items"] {
  const q = query.trim().toLowerCase();
  return SAMPLE_CATALOG.filter(
    (item) => (type === "all" || item.type === type) && (!q || item.title.toLowerCase().includes(q)),
  );
}
