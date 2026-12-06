import { useEffect } from "react";
import PhaserGame from "./game/PhaserGame";
import Hud from "./components/Hud";
import TitleScreen from "./components/TitleScreen";
import PauseMenu from "./components/PauseMenu";
import ShopScreen from "./components/ShopScreen";
import JournalScreen from "./components/JournalScreen";
import { useGame } from "./state/store";

export default function App() {
  const started = useGame((s) => s.started);
  const overlay = useGame((s) => s.overlay);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const state = useGame.getState();
      if (!state.started) return;

      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        if (state.overlay) state.closeOverlay();
        else state.openOverlay("pause");
        return;
      }

      if (event.key === "Tab") {
        event.preventDefault();
        if (state.overlay === "journal") state.closeOverlay();
        else if (!state.overlay) {
          state.setJournalTab("backpack");
          state.openOverlay("journal");
        }
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "i") {
        if (state.overlay === "journal") state.closeOverlay();
        else if (!state.overlay) {
          state.setJournalTab("backpack");
          state.openOverlay("journal");
        }
        return;
      }

      if (key === "b") {
        if (state.overlay === "shop") state.closeOverlay();
        else if (!state.overlay) state.openOverlay("shop");
        return;
      }

      if (key === "m") {
        if (!state.overlay) {
          state.setJournalTab("collections");
          state.openOverlay("journal");
        }
        return;
      }

      if (!state.overlay && event.key >= "1" && event.key <= "8") {
        state.setSelected(Number(event.key) - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="app">
      <div className="stage">
        <div className="game-root">
          <PhaserGame />
        </div>
        {started && !overlay && <Hud />}
        {started && overlay === "pause" && <PauseMenu />}
        {started && overlay === "shop" && <ShopScreen />}
        {started && overlay === "journal" && <JournalScreen />}
        {!started && <TitleScreen />}
      </div>
    </div>
  );
}
