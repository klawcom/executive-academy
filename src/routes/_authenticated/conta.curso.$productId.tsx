import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Infinity as InfinityIcon, PlayCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { YouTubePlayer } from "@/components/student/YouTubePlayer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { coursePlayerQuery } from "@/lib/student.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/conta/curso/$productId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Assistir curso — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: CoursePlayerPage,
});

function CoursePlayerPage() {
  const { productId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useQuery(coursePlayerQuery(productId));

  const flatLessons = useMemo(() => {
    if (!data) return [];
    return data.modules.flatMap((m) =>
      m.lessons.map((l) => ({
        ...l,
        moduleId: m.id,
        moduleTitle: m.title,
      })),
    );
  }, [data]);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedLessonId && flatLessons[0]) {
      setSelectedLessonId(flatLessons[0].id);
    }
  }, [flatLessons, selectedLessonId]);

  const activeIndex = flatLessons.findIndex((l) => l.id === selectedLessonId);
  const activeLesson = activeIndex >= 0 ? flatLessons[activeIndex] : flatLessons[0] ?? null;
  const prevLesson = activeIndex > 0 ? flatLessons[activeIndex - 1] : null;
  const nextLesson = activeIndex >= 0 && activeIndex < flatLessons.length - 1 ? flatLessons[activeIndex + 1] : null;

  return (
    <StudentLayout
      title={data?.product.title ?? "Curso"}
      description={data?.instructorName ? `Professor(a): ${data.instructorName}` : undefined}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/conta/cursos">
            <ArrowLeft className="mr-1.5 size-4" aria-hidden /> Voltar aos cursos
          </Link>
        </Button>
      }
    >
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data ? (
        <EmptyState
          title="Acesso não encontrado"
          description="Você não possui acesso ativo a este curso ou ele ainda não foi liberado."
          action={
            <Button asChild>
              <Link to="/conta/cursos">Meus Cursos</Link>
            </Button>
          }
        />
      ) : flatLessons.length === 0 ? (
        <EmptyState
          title="Conteúdo em preparação"
          description="Este curso ainda não possui aulas publicadas."
          action={
            <Button asChild variant="outline">
              <Link to="/conta/cursos">Voltar</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
          {/* Player & active lesson info */}
          <div className="space-y-4">
            {activeLesson ? (
              <>
                <YouTubePlayer videoIdOrUrl={activeLesson.youtubeVideoId} title={activeLesson.title} />

                <div className="surface-flat space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="eyebrow">{activeLesson.moduleTitle}</span>
                    <Badge variant="secondary" className="gap-1">
                      <InfinityIcon className="size-3.5" aria-hidden /> Acesso vitalício
                    </Badge>
                  </div>
                  <h2 className="text-xl font-extrabold">{activeLesson.title}</h2>
                  {activeLesson.description ? (
                    <p className="whitespace-pre-line text-sm text-muted-foreground">{activeLesson.description}</p>
                  ) : null}

                  {activeLesson.materials.length > 0 ? (
                    <div className="border-t pt-3">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Materiais complementares
                      </p>
                      <ul className="space-y-1.5">
                        {activeLesson.materials.map((mat) => (
                          <li key={mat.id} className="flex items-center gap-2 text-sm">
                            <FileText className="size-4 text-muted-foreground" aria-hidden />
                            <span>{mat.title}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!prevLesson}
                      onClick={() => prevLesson && setSelectedLessonId(prevLesson.id)}
                    >
                      <ChevronLeft className="mr-1 size-4" aria-hidden /> Aula anterior
                    </Button>
                    <Button
                      size="sm"
                      disabled={!nextLesson}
                      onClick={() => nextLesson && setSelectedLessonId(nextLesson.id)}
                    >
                      Próxima aula <ChevronRight className="ml-1 size-4" aria-hidden />
                    </Button>
                  </div>
                </div>
              </>
            ) : null}
          </div>

          {/* Modules & lessons sidebar */}
          <aside className="surface-flat h-fit space-y-4 p-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
              Módulos e aulas
            </h3>
            <div className="space-y-4">
              {data.modules.map((mod, modIdx) => (
                <div key={mod.id} className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {modIdx + 1}. {mod.title}
                  </p>
                  <ul className="space-y-1">
                    {mod.lessons.map((lesson) => {
                      const active = activeLesson?.id === lesson.id;
                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedLessonId(lesson.id)}
                            className={cn(
                              "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                              active
                                ? "bg-primary font-semibold text-primary-foreground"
                                : "hover:bg-accent text-foreground/90",
                            )}
                          >
                            <PlayCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                            <span className="line-clamp-2">{lesson.title}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </StudentLayout>
  );
}
