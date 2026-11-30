import { ScrollView } from "react-native";
import { TRACKS, type Track } from "@glotmate/contracts";
import { OptionCard } from "../../components/ui/OptionCard";
import { SheetHeader } from "../../components/ui/SheetHeader";
import { MeController } from "../../controllers/MeController";
import { ClayIcon } from "../../components/shared/ClayIcon";
import { TRACK_ART } from "../../domain/clayIcons";
import { strings } from "../../i18n";
import { useMeStore } from "../../stores/useMeStore";
import { closeSheetSoon } from "./closeSheet";

/** Konuşma bağlamı — yalnız rol yapma sahnelerinin dekorunu değiştirir. */
export function TrackSheet() {
  const track = useMeStore((s) => s.me?.profile?.track);
  const pick = async (t: Track) => {
    if (t === track) return closeSheetSoon();
    if (await MeController.updateProfile({ track: t })) closeSheetSoon();
  };
  return (
    // Kaydırıcı sheet'in TEK ve KÖK çocuğu: native formSheet onu kaydırır (sarmalayan
    // flex-1 View içinde içerik sıfır yüksekliğe düşüyordu — simülatörde ölçüldü)
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-2.5 px-5 pb-10 pt-8">
        <SheetHeader title={strings.settings.trackTitle} body={strings.settings.trackBody} />
        {TRACKS.map((key) => {
          return (
            <OptionCard
              key={key}
              title={strings.tracks[key].title}
              subtitle={strings.tracks[key].subtitle}
              icon={<ClayIcon source={TRACK_ART[key]} />}
                bareIcon
              selected={track === key}
              onPress={() => void pick(key)}
            />
          );
        })}
    </ScrollView>
  );
}
