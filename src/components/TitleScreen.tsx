import { useState } from "react";
import { formatGold, useGame } from "../state/store";
import { StitchIcon } from "./Icon";

function restartWorld() {
  const game = (window as unknown as { __game?: { scene?: { getScene?: (k: string) => { scene: { restart: () => void } } } } }).__game;
  game?.scene?.getScene?.("farm")?.scene.restart();
}

export default function TitleScreen() {
  const { day, season, gold, muted, startGame, newGame, toggleMuted } = useGame();
  const [notice, setNotice] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="title-screen">
      <img className="title-bg pixel-img" src="/stitch/farm-backdrop.jpg" alt="" draggable={false} />
      <div className="title-scrim" aria-hidden />

      <header className="title-header">
        <div className="sign-chains" aria-hidden>
          <span />
          <span />
        </div>
        <div className="signboard">
          <StitchIcon name="vine-left" className="sign-vine sign-vine-left" />
          <StitchIcon name="vine-right" className="sign-vine sign-vine-right" />
          <div className="signboard-inner">
            <h1 className="game-title">SUNBEAM VALLEY</h1>
          </div>
        </div>
        <p className="title-tagline">A cozy little farm in the golden hour</p>
      </header>

      <nav className="title-menu" aria-label="Start menu">
        <button type="button" className="px-btn green title-btn" onClick={() => startGame()}>
          <span className="title-btn-main">Continue Farm</span>
          <span className="title-btn-sub">
            Day {day} · {season} · {formatGold(gold)} G
          </span>
        </button>
        <button
          type="button"
          className="px-btn wood title-btn"
          onClick={() => {
            newGame();
            restartWorld();
          }}
        >
          <span className="title-btn-main">New Farm</span>
        </button>
        <button
          type="button"
          className="px-btn wood title-btn"
          onClick={() => setNotice("No saved farm yet. Start a new farm or continue this one.")}
        >
          <span className="title-btn-main">Co-op / Load Save</span>
        </button>
        <button type="button" className="px-btn wood title-btn" onClick={() => setSettingsOpen(true)}>
          <span className="title-btn-main">Settings</span>
        </button>
        {notice && <div className="title-notice">{notice}</div>}
      </nav>

      <footer className="title-footer">
        <div className="alpha-badge">v0.1 Alpha</div>
        <button
          type="button"
          className={muted ? "px-btn wood music-btn muted" : "px-btn wood music-btn"}
          aria-label={muted ? "Enable sound" : "Mute sound"}
          aria-pressed={muted}
          title={muted ? "Sound off" : "Sound on"}
          onClick={toggleMuted}
        >
          <StitchIcon name="music" />
        </button>
      </footer>

      {settingsOpen && (
        <div className="overlay title-settings-overlay" onClick={() => setSettingsOpen(false)}>
          <section
            className="wood-frame settings-card"
            role="dialog"
            aria-label="Settings"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal-header">
              <h2 className="modal-title">Farm Settings</h2>
              <button
                type="button"
                className="px-btn red icon-btn"
                aria-label="Close settings"
                onClick={() => setSettingsOpen(false)}
              >
                <StitchIcon name="close" />
              </button>
            </header>
            <div className="parchment-panel settings-body">
              <button type="button" className="px-btn wood settings-row" onClick={toggleMuted}>
                <span>Sound</span>
                <span>{muted ? "Off" : "On"}</span>
              </button>
              <div className="settings-note">
                <p>Walk with WASD or the arrow keys. Use tools with E, Space, or a click.</p>
                <p>
                  Open the market with <b>B</b>, your journal with <b>Tab</b>, and pause with <b>Esc</b>.
                </p>
              </div>
              <button type="button" className="px-btn green settings-done" onClick={() => setSettingsOpen(false)}>
                Done
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
