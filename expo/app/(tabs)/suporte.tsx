import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Text } from "@/components/ui/Text";
import {
  createMobileSupportTicket,
  getMobileSupportTickets,
  type GetMobileSupportTicketsOutput,
} from "@/lib/api.gen";
import { SAMPLE_TICKETS, useSampleData } from "@/lib/sample-data";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const STATUS_LABEL: Record<string, string> = {
  open: "Aberto",
  in_progress: "Em atendimento",
  waiting_for_student: "Aguardando sua resposta",
  resolved: "Resolvido",
  closed: "Encerrado",
};

export default function SupportScreen() {
  const { session, loading: authLoading } = useSession();
  const sample = useSampleData();
  const colors = useThemeColors();
  const [tickets, setTickets] = useState<GetMobileSupportTicketsOutput["tickets"]>([]);
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (sample) {
      setTickets(SAMPLE_TICKETS);
      return;
    }
    if (!session) {
      setTickets([]);
      return;
    }
    setLoading(true);
    try {
      const res = await getMobileSupportTickets();
      setTickets(res.tickets);
    } finally {
      setLoading(false);
    }
  }, [session, sample]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async () => {
    if (!subject.trim() || !body.trim()) return;
    setSending(true);
    setFeedback(null);
    try {
      const created = await createMobileSupportTicket({
        category: "other",
        subject: subject.trim(),
        body: body.trim(),
      });
      setSubject("");
      setBody("");
      setFeedback(`Chamado #${created.ticketNumber} aberto com sucesso.`);
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Não foi possível abrir o chamado.");
    } finally {
      setSending(false);
    }
  };

  if (!sample && authLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!sample && !session) return <AuthGate />;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={colors.primary} />}
    >
      <View className="rounded-2xl border border-border bg-card p-4 gap-3">
        <Text className="text-base font-bold">Novo chamado</Text>
        {feedback ? <Text className="text-sm text-primary">{feedback}</Text> : null}
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Assunto"
          placeholderTextColor={colors.mutedForeground}
          className="rounded-xl border border-border bg-input px-4 py-3 text-foreground"
        />
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Descreva sua solicitação..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={4}
          className="rounded-xl border border-border bg-input px-4 py-3 text-foreground"
        />
        <Pressable
          disabled={sending || !subject.trim() || !body.trim()}
          onPress={() => void handleSubmit()}
          className="items-center rounded-xl bg-primary py-3 disabled:opacity-50"
        >
          <Text className="font-bold text-primary-foreground">{sending ? "Enviando..." : "Enviar solicitação"}</Text>
        </Pressable>
      </View>

      <Text className="text-lg font-bold">Meus chamados</Text>
      {tickets.length === 0 ? (
        <View className="rounded-2xl border border-border bg-card p-5">
          <Text className="text-sm text-muted-foreground">Nenhum chamado aberto até o momento.</Text>
        </View>
      ) : (
        tickets.map((t) => (
          <View key={t.id} className="rounded-2xl border border-border bg-card p-4 gap-1">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-bold text-muted-foreground">#{t.ticketNumber}</Text>
              <Text className="text-xs font-bold text-primary">{STATUS_LABEL[t.status] ?? t.status}</Text>
            </View>
            <Text className="font-bold text-card-foreground">{t.subject}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}
