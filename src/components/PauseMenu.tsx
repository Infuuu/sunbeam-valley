import { formatGold, formatTime, useGame } from "../state/store";
import { StitchIcon } from "./Icon";

const CONTROLS: [string, string][] = [
  ["Walk", "WASD / Arrows"],
  ["Use tool", "E / Space / Click"],
  ["Choose slot", "1 – 8"],
  ["Village market", "B"],
  ["Farm journal", "Tab / I"],
  ["Collections", "M"],
  ["Sleep", "N"],
  ["Close / pause", "Esc"],
];

export default function PauseMenu() {
  const { day, season, time, gold, stamina, maxStamina, muted, closeOverlay, toggleMuted, quitToTitle } =
    useGame();

  return (
    <div className="overlay" role="presentation">
      <section className="wood-frame pause-modal" role="dialog" aria-modal="true" aria-label="Farm paused">
        <header className="modal-header">
          <div className="modal-title-wrap">
            <StitchIcon name="gear" className="modal-title-icon" />
            <h2 className="modal-title">Farm Paused</h2>
          </div>
          <button type="button" className="px-btn red icon-btn" aria-label="Resume farm" onClick={closeOverlay}>
            <StitchIcon name="close" />
          </button>
        </header>

        <div className="pause-body">
          <aside className="parchment-panel pause-summary">
            <div className="pause-day">
              <span className="headline-md">{season} · Day {day}</span>
              <span className="body-md">{formatTime(time)}</span>
            </div>
            <div className="pause-stat">
              <span className="label-md">Energy</span>
              <div className="energy-track wide">
                <div className="energy-fill" style={{ width: `${Math.round((stamina / maxStamina) * 100)}%` }} />
              </div>
            </div>
            <div className="pause-wallet">
              <StitchIcon name="coin" />
              <span className="title-sm">{formatGold(gold)} G</span>
            </div>
            <p className="body-md pause-blurb">
              The hens are dozing, the kettle is warm, and the valley is quiet. Your crops will keep until you
              return.
            </p>
          </aside>

          <div className="pause-main">
            <div className="parchment-panel controls-card">
              <h3 className="title-sm controls-title">Farmhand’s Handbook</h3>
              <dl className="controls-list">
                {CONTROLS.map(([action, keys]) => (
                  <div className="control-row" key={action}>
                    <dt className="label-md">{action}</dt>
                    <dd className="label-md">{keys}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="pause-actions">
              <button type="button" className="px-btn green" onClick={closeOverlay}>
                Resume Farm
              </button>
              <button type="button" className="px-btn wood" onClick={toggleMuted}>
                Sound: {muted ? "Off" : "On"}
              </button>
              <button type="button" className="px-btn red" onClick={quitToTitle}>
                Quit to Title
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
