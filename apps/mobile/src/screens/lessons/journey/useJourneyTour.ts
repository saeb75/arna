import { type RefObject, useEffect, useRef, useState } from "react";
import type { View } from "react-native";
import type { CoachEnd, CoachStep, Spot } from "../../../components/shared/coach/types";
import { AttributionController } from "../../../controllers/AttributionController";
import { CurriculumController } from "../../../controllers/CurriculumController";
import { JourneyController } from "../../../controllers/JourneyController";
import { TourController } from "../../../controllers/TourController";
import { strings } from "../../../i18n";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const measure = (ref: RefObject<View | null>) =>
  new Promise<Spot | null>((resolve) => {
    if (!ref.current) return resolve(null);
    ref.current.measureInWindow((x, y, width, height) => resolve(width > 0 ? { x, y, width, height } : null));
  });

/**
 * Ana ekranın ilk giriş turu (GlotCast'in `useHomeTour`'u): iOS izleme sorusundan sonra
 * bugünkü ders kartı aydınlanır, kart seçilen seviyenin İLK (ücretsiz) dersine davet eder;
 * düğmesi (ya da kartın kendisi) dersi açar. Kart ölçülemezse (ekran düzeni oturmadı)
 * bir sonraki odaklanmada yeniden denenir.
 */
export function useJourneyTour({ level, ready, cardRef }: { level: string | null; ready: boolean; cardRef: RefObject<View | null> }) {
  const [steps, setSteps] = useState<CoachStep[] | null>(null);
  const started = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !level || started.current || !TourController.journeyDue()) return;
    const lessonId = CurriculumController.firstLessonOf(level);
    if (!lessonId) return;
    started.current = true;
    void (async () => {
      await AttributionController.askTrackingOnce();
      await wait(400);
      const spot = await measure(cardRef);
      if (!alive.current || !spot) {
        started.current = false;
        return;
      }
      JourneyController.track("tour_shown");
      setSteps([
        {
          key: "first_lesson",
          spot,
          title: strings.tour.title,
          body: strings.tour.body(level),
          action: { label: strings.tour.cta, run: () => CurriculumController.openLesson(lessonId) },
        },
      ]);
    })();
  }, [ready, level, cardRef]);

  return {
    steps,
    onDone: (how: CoachEnd) => {
      setSteps(null);
      TourController.finished(how);
    },
  };
}
