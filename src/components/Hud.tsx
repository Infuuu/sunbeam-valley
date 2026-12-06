import { useEffect } from "react";
import { CROPS, CROP_TYPES, seedItemId } from "../data/crops";
import { formatGold, formatTime, HOTBAR, useGame } from "../state/store";
import { HeartRow, StitchIcon } from "./Icon";

export default function Hud() {
  const {
    hearts,
    stamina,
    maxStamina,
    time,
    day,
    season,
    weather,
    gold,
    selected,
    selectedSeed,
    inventory,
    muted,
    toast,
    toastId,
    clearToast,
    setSelected,
    openOverlay,
    setJournalTab,
    toggleMuted,
  } = useGame();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(clearToast, 3200);
    return () => window.clearTimeout(id);
  }, [toast, toastId, clearToast]);

  const seedCount = inventory[seedItemId(selectedSeed)] ?? 0;
  const cropCount = CROP_TYPES.reduce((n, crop) => n + (inventory[crop] ?? 0), 0);
  const woodCount = inventory.wood ?? 0;

  return (
    <div className="hud">
      <div className="hud-top">
        <section className="hud-stack" aria-label="Player status">
          <div className="wood-panel status-panel">
            <div className="avatar-frame">
              <img className="avatar-img" src="/stitch/farmer.jpg" alt="Farmer" draggable={false} />
            </div>
            <div className="status-bars">
              <div className="stat-line">
                <span className="stat-label">HP</span>
                <HeartRow hearts={hearts} />
              </div>
              <div className="stat-line">
                <span className="stat-label">EN</span>
                <div className="energy-track">
                  <div
                    className="energy-fill"
                    style={{ width: `${Math.round((stamina / maxStamina) * 100)}%` }}
                  />
                </div>
                <span className="energy-number">{Math.round((stamina / maxStamina) * 100)}</span>
              </div>
            </div>
          </div>

          <div className="icon-button-row">
            <button
              type="button"
              className="px-btn icon-btn"
              title="Farm journal (Tab)"
              aria-label="Farm journal"
              onClick={() => openOverlay("journal")}
            >
              <StitchIcon name="scroll" />
            </button>
            <button
              type="button"
              className="px-btn icon-btn"
              title="Collections map (M)"
              aria-label="Collections map"
              onClick={() => {
                setJournalTab("collections");
                openOverlay("journal");
              }}
            >
              <StitchIcon name="map" />
            </button>
            <button
              type="button"
              className="px-btn icon-btn"
              title="Village market (B)"
              aria-label="Village market"
              onClick={() => openOverlay("shop")}
            >
              <StitchIcon name="market" />
            </button>
          </div>
        </section>

        <section className="hud-stack align-end" aria-label="Calendar and gold">
          <div className="wood-panel clock-panel">
            <div className="parchment clock-inner">
              <div className="clock-date">
                <span className="title-sm">
                  {season} · Day {day}
                </span>
                <StitchIcon name={weather === "rainy" ? "scroll" : "sun"} title={weather === "rainy" ? "Rainy" : "Sunny"} />
              </div>
              <div className="clock-row">
                <span className="clock-time">{formatTime(time)}</span>
                <span className="gold-chip">
                  <StitchIcon name="coin" />
                  <span className="gold-number">{formatGold(gold)} G</span>
                </span>
              </div>
            </div>
          </div>

          <div className="icon-button-row align-end">
            <button
              type="button"
              className={muted ? "px-btn icon-btn is-muted" : "px-btn icon-btn"}
              title={muted ? "Sound off" : "Sound on"}
              aria-label={muted ? "Enable sound" : "Mute sound"}
              aria-pressed={muted}
              onClick={toggleMuted}
            >
              <StitchIcon name="speaker" />
              {muted && <span className="mute-slash" />}
            </button>
            <button
              type="button"
              className="px-btn icon-btn"
              title="Pause menu (Esc)"
              aria-label="Pause menu"
              onClick={() => openOverlay("pause")}
            >
              <StitchIcon name="gear" />
            </button>
          </div>
        </section>
      </div>

      {toast && (
        <div className="toast-panel" key={toastId} role="status">
          {toast}
        </div>
      )}

      <div className="hud-bottom">
        <nav className="wood-panel hotbar" aria-label="Inventory hotbar">
          {HOTBAR.map((slot, i) => {
            const isSeeds = slot.id === "seeds";
            const isHarvest = slot.id === "harvest";
            const isWood = slot.id === "wood";
            const label = isSeeds ? CROPS[selectedSeed].seedName : slot.label;
            const count = isSeeds ? seedCount : isHarvest ? cropCount : isWood ? woodCount : 0;

            return (
              <button
                type="button"
                key={slot.key}
                className={i === selected ? "hotbar-slot active" : "hotbar-slot"}
                aria-label={`Slot ${slot.key}: ${label}${count ? `, ${count}` : ""}`}
                aria-pressed={i === selected}
                title={`${label} (${slot.key})`}
                onClick={() => setSelected(i)}
              >
                <span className="slot-key">{slot.key}</span>
                {slot.id === null ? (
                  <span className="slot-empty-pip" />
                ) : isSeeds ? (
                  <StitchIcon name={CROPS[selectedSeed].seedIcon} className="slot-icon" />
                ) : isHarvest ? (
                  <StitchIcon name="strawberry" className="slot-icon" />
                ) : (
                  <StitchIcon name={slot.icon ?? "stone"} className="slot-icon" />
                )}
                {count > 0 && <span className="slot-count">{count}</span>}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
