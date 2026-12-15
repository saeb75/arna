import { Pressable, Text } from "react-native";
import { Languages } from "lucide-react-native";
import { NotebookController } from "../../controllers/NotebookController";
import { FALLBACK_NATIVE_LANGUAGE } from "../../domain/nativeLanguages";
import { strings } from "../../i18n";
import { useMeStore } from "../../stores/useMeStore";
import { useNotebookStore } from "../../stores/useNotebookStore";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * Anlatım kartının altında "Örnekleri çevir" — çeviriler KARTIN İÇİNDE, her örnek cümlenin
 * altında açılır (`CaptionCard` → `ExampleGloss`). Hoca okumaz, akış görmez. Ana dil
 * İngilizceyse çizilmez.
 */
export function ExamplesTranslate({ sessionId, messageId, examples }: { sessionId: string | null; messageId: string; examples: string[] }) {
  const colors = useThemeColors();
  const native = useMeStore((s) => s.me?.profile?.nativeLanguage || FALLBACK_NATIVE_LANGUAGE);
  const open = useNotebookStore((s) => !!s.glossOpen[messageId]);
  if (!sessionId || native === "en" || !examples.length) return null;
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={6}
      onPress={() => void NotebookController.toggleExamples(sessionId, messageId, examples)}
      className="ml-1 flex-row items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1.5 active:opacity-70"
    >
      <Languages color={colors["muted-foreground"]} size={14} />
      <Text className="text-xs font-semibold text-muted-foreground">
        {open ? strings.lesson.translateExamplesHide : strings.lesson.translateExamples}
      </Text>
    </Pressable>
  );
}
