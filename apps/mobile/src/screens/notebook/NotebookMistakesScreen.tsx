import { useEffect } from "react";
import { NotebookController } from "../../controllers/NotebookController";
import { strings } from "../../i18n";
import { MistakeList } from "./MistakeList";
import { NotebookPage } from "./NotebookPage";

/** Gramer: konuşurken yapılan hatalar ve "daha doğal söylenir" önerileri. */
export function NotebookMistakesScreen() {
  useEffect(() => {
    void NotebookController.loadMistakes();
    return () => NotebookController.stopAudio(); // sayfadan çıkınca ses sussun
  }, []);
  return (
    <NotebookPage title={strings.notebook.grammarTitle}>
      <MistakeList />
    </NotebookPage>
  );
}
