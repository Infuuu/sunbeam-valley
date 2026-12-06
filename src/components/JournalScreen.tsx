import { useEffect, useMemo, useState } from "react";
import { CROPS, CROP_TYPES, seedItemId } from "../data/crops";
import {
  getItem,
  MATERIAL_ITEMS,
  PRODUCT_ITEMS,
  RECIPES,
  TOOL_ITEMS,
  TOTAL_SLOTS,
  type ItemDef,
} from "../data/items";
import { ANIMALS } from "../data/items";
import {
  collectionCount,
  formatGold,
  HOTBAR,
  useGame,
  type JournalTab,
} from "../state/store";
import { HeartRow, ItemGlyph, StitchIcon } from "./Icon";

const TABS: { id: JournalTab; label: string; icon: "backpack" | "crafting" | "animals" | "collections" }[] = [
  { id: "backpack", label: "Backpack", icon: "backpack" },
  { id: "crafting", label: "Crafting", icon: "crafting" },
  { id: "animals", label: "Animals", icon: "animals" },
  { id: "collections", label: "Collections", icon: "collections" },
];

interface Entry {
  id: string;
  def: ItemDef;
  count?: number;
}

function useOwnedEntries(inventory: Record<string, number>): Entry[] {
  return useMemo(() => {
    const rows: Entry[] = [];
    for (const tool of TOOL_ITEMS) rows.push({ id: tool.id, def: tool });
    for (const crop of CROP_TYPES) {
      const id = seedItemId(crop);
      const count = inventory[id] ?? 0;
      if (count > 0) rows.push({ id, def: getItem(id), count });
    }
    for (const crop of CROP_TYPES) {
      const count = inventory[crop] ?? 0;
      if (count > 0) rows.push({ id: crop, def: getItem(crop), count });
    }
    for (const item of [...MATERIAL_ITEMS, ...PRODUCT_ITEMS]) {
      const count = inventory[item.id] ?? 0;
      if (count > 0) rows.push({ id: item.id, def: item, count });
    }
    return rows;
  }, [inventory]);
}

function categoryClass(kind: ItemDef["kind"]) {
  if (kind === "tool") return "gold";
  if (kind === "seed") return "meadow";
  if (kind === "crop") return "meadow";
  if (kind === "product") return "berry";
  return "wood";
}

export default function JournalScreen() {
  const {
    inventory,
    harvested,
    day,
    eggsCollectedDay,
    stamina,
    maxStamina,
    journalTab,
    setJournalTab,
    closeOverlay,
    setSelected,
    setSelectedSeed,
    sellItem,
    removeItem,
    restoreStamina,
    craft,
    collectEggs,
    hasItems,
  } = useGame();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const entries = useOwnedEntries(inventory);
  const selected = entries.find((e) => e.id === selectedId) ?? entries[0];
  const used = entries.length;

  useEffect(() => {
    setMessage(null);
  }, [journalTab]);

  const equip = (def: ItemDef) => {
    if (def.tool && def.tool !== "harvest") {
      const index = HOTBAR.findIndex((h) => h.id === def.tool);
      if (index >= 0) setSelected(index);
      setMessage(`Equipped ${def.name} in slot ${index + 1}.`);
      return true;
    }
    if (def.seedCrop) {
      setSelectedSeed(def.seedCrop);
      setMessage(`Equipped ${def.name} in slot 4. Plant it in tilled soil.`);
      return true;
    }
    return false;
  };

  const eat = (def: ItemDef) => {
    if (!def.energy) return false;
    if (!removeItem(def.id, 1)) return false;
    restoreStamina(def.energy);
    setMessage(`Ate ${def.name}. Restored ${def.energy} energy.`);
    return true;
  };

  const sellOne = (def: ItemDef) => {
    if (!def.sell) return false;
    const earned = sellItem(def.id, 1);
    if (!earned) return false;
    setMessage(`Sold ${def.name} for ${formatGold(earned)} G.`);
    return true;
  };

  const sellAll = (entry: Entry) => {
    if (!entry.def.sell || !entry.count) return false;
    const earned = sellItem(entry.def.id, entry.count);
    if (!earned) return false;
    setMessage(`Sold ${entry.count} × ${entry.def.name} for ${formatGold(earned)} G.`);
    return true;
  };

  const primaryLabel = selected
    ? selected.def.tool || selected.def.seedCrop
      ? "Equip"
      : selected.def.energy
        ? "Eat"
        : selected.def.sell
          ? "Sell One"
          : "Inspect"
    : "Equip";

  const doPrimary = () => {
    if (!selected) return;
    const def = selected.def;
    if (equip(def)) return;
    if (eat(def)) return;
    sellOne(def);
  };

  const doSecondary = () => {
    if (!selected) return;
    if (selected.def.sell) {
      if (selected.count && selected.count > 1) sellAll(selected);
      else sellOne(selected.def);
    }
  };

  const craftRecipe = (id: string) => {
    const result = craft(id);
    setMessage(result.message);
  };

  const eggsToday = eggsCollectedDay === day;
  const collectionTotal = collectionCount(harvested);
  const eggs = inventory.egg ?? 0;

  return (
    <div className="overlay journal-overlay" role="presentation">
      <section className="wood-frame journal-modal" role="dialog" aria-modal="true" aria-label="Farm journal">
        <header className="journal-tabs-bar">
          <div className="journal-tabs" role="tablist" aria-label="Player journal tabs">
            {TABS.map((tab) => (
              <button
                type="button"
                role="tab"
                key={tab.id}
                aria-selected={journalTab === tab.id}
                className={journalTab === tab.id ? "journal-tab active" : "journal-tab"}
                onClick={() => setJournalTab(tab.id)}
              >
                <StitchIcon name={tab.icon} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="px-btn red icon-btn journal-close" aria-label="Close journal" onClick={closeOverlay}>
            <StitchIcon name="close" />
          </button>
        </header>

        <div className="parchment-panel journal-body">
          {journalTab === "backpack" && (
            <div className="journal-two-col">
              <section className="backpack-pane" aria-label="Inventory grid">
                <div className="backpack-grid">
                  {entries.map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      className={selected?.id === entry.id ? "inv-slot active" : "inv-slot"}
                      title={entry.def.name}
                      onClick={() => {
                        setSelectedId(entry.id);
                        setMessage(null);
                      }}
                    >
                      <ItemGlyph def={entry.def} />
                      {entry.count !== undefined && entry.count > 1 && (
                        <span className="slot-count">{entry.count}</span>
                      )}
                    </button>
                  ))}
                  {Array.from({ length: Math.max(0, TOTAL_SLOTS - used) }, (_, i) => (
                    <div className="inv-slot empty" key={`empty-${i}`} />
                  ))}
                </div>
                <div className="backpack-footer">
                  <span className="label-md">
                    {used} / {TOTAL_SLOTS} Slots Used
                  </span>
                  <span className="body-md">Click any item to inspect</span>
                </div>
              </section>

              <aside className="inspector" aria-label="Item inspector">
                {selected ? (
                  <>
                    <div className="inspector-top">
                      <div className="inspector-icon">
                        <ItemGlyph def={selected.def} />
                      </div>
                      <div className="inspector-heading">
                        <h2 className="headline-md">{selected.def.name}</h2>
                        <span className={`category-chip ${categoryClass(selected.def.kind)}`}>
                          {selected.def.category}
                        </span>
                      </div>
                      <p className="body-lg inspector-desc">“{selected.def.description}”</p>
                      <div className="inspector-stats">
                        {selected.def.seedCrop && (
                          <>
                            <div className="label-md">Growth: {CROPS[selected.def.seedCrop].days} days</div>
                            <div className="label-md">
                              Harvest: {CROPS[selected.def.seedCrop].name} · {CROPS[selected.def.seedCrop].sell} G
                            </div>
                          </>
                        )}
                        {selected.def.energy ? (
                          <div className="label-md">Energy: +{selected.def.energy}</div>
                        ) : null}
                        {selected.def.sell ? (
                          <div className="label-md">Sell Value: {selected.def.sell} G</div>
                        ) : (
                          <div className="label-md">Sell Value: —</div>
                        )}
                        {selected.count !== undefined && (
                          <div className="label-md">In Satchel: {selected.count}</div>
                        )}
                      </div>
                    </div>

                    {message && <p className="journal-message body-md">{message}</p>}

                    <div className="inspector-actions">
                      <button type="button" className="px-btn green" onClick={doPrimary}>
                        {primaryLabel}
                      </button>
                      <button
                        type="button"
                        className="px-btn red"
                        onClick={doSecondary}
                        disabled={!selected.def.sell}
                      >
                        {selected.count && selected.count > 1 && selected.def.sell ? "Sell All" : "Sell"}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="body-lg">Your satchel is empty. The farm awaits.</p>
                )}
              </aside>
            </div>
          )}

          {journalTab === "crafting" && (
            <div className="journal-two-col">
              <section className="crafting-pane" aria-label="Crafting recipes">
                {RECIPES.map((recipe) => {
                  const can = hasItems(recipe.cost);
                  return (
                    <article className="recipe-row" key={recipe.id}>
                      <div className="slot-frame recipe-icon">
                        <StitchIcon name={recipe.icon} />
                      </div>
                      <div className="recipe-copy">
                        <h2 className="title-sm">{recipe.name}</h2>
                        <p className="body-md">{recipe.blurb}</p>
                        <div className="recipe-costs">
                          {Object.entries(recipe.cost).map(([id, n]) => {
                            const have = inventory[id] ?? 0;
                            return (
                              <span className={have >= n ? "cost-chip ok" : "cost-chip"} key={id}>
                                {getItem(id).name} {have}/{n}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="px-btn green craft-btn"
                        disabled={!can}
                        onClick={() => craftRecipe(recipe.id)}
                      >
                        Craft
                      </button>
                    </article>
                  );
                })}
              </section>

              <aside className="inspector crafting-notes">
                <div className="inspector-top">
                  <div className="inspector-icon">
                    <StitchIcon name="crafting" />
                  </div>
                  <h2 className="headline-md">Crafting Notes</h2>
                  <p className="body-lg inspector-desc">
                    “A well-stocked pantry makes for a happy farm. Simmer, bundle, and bottle what you grow.”
                  </p>
                  <div className="inspector-stats">
                    <div className="label-md">Energy</div>
                    <div className="energy-track wide">
                      <div
                        className="energy-fill"
                        style={{ width: `${Math.round((stamina / maxStamina) * 100)}%` }}
                      />
                    </div>
                    <div className="label-md">{stamina} / {maxStamina}</div>
                  </div>
                </div>
                {message && <p className="journal-message body-md">{message}</p>}
                <p className="body-md muted-copy">Gather ripe crops from your field to unlock more recipes.</p>
              </aside>
            </div>
          )}

          {journalTab === "animals" && (
            <div className="journal-two-col">
              <section className="animals-pane" aria-label="Farm animals">
                {ANIMALS.map((animal) => (
                  <article className="animal-card" key={animal.id}>
                    <div className="animal-picture">
                      <img className="pixel-img" src={animal.sprite} alt={animal.kind} />
                    </div>
                    <div className="animal-info">
                      <h2 className="title-sm">{animal.name}</h2>
                      <p className="body-md">{animal.kind}</p>
                      <HeartRow hearts={animal.hearts} />
                    </div>
                  </article>
                ))}
              </section>

              <aside className="inspector">
                <div className="inspector-top">
                  <div className="inspector-icon">
                    <StitchIcon name="animals" />
                  </div>
                  <h2 className="headline-md">Barnyard</h2>
                  <p className="body-lg inspector-desc">
                    "Three happy hens scratch in the barnyard. They leave a warm egg each morning."
                  </p>
                  <div className="inspector-stats">
                    <div className="label-md">Hens: {ANIMALS.length}</div>
                    <div className="label-md">Eggs in satchel: {eggs}</div>
                    <div className="label-md">Today's nest: {eggsToday ? "Collected" : "Ready"}</div>
                  </div>
                </div>
                {message && <p className="journal-message body-md">{message}</p>}
                <div className="inspector-actions">
                  <button
                    type="button"
                    className="px-btn green"
                    disabled={eggsToday}
                    onClick={() => {
                      const n = collectEggs();
                      setMessage(
                        n > 0 ? `Collected ${n} warm eggs from the barnyard.` : "The nest is empty until tomorrow.",
                      );
                    }}
                  >
                    {eggsToday ? "Nest Collected" : "Collect Eggs"}
                  </button>
                </div>
              </aside>
            </div>
          )}

          {journalTab === "collections" && (
            <div className="journal-two-col">
              <section className="collections-pane" aria-label="Crop collection">
                {CROP_TYPES.map((crop) => {
                  const def = CROPS[crop];
                  const found = (harvested[crop] ?? 0) > 0;
                  return (
                    <article className={found ? "collection-card found" : "collection-card"} key={crop}>
                      <div className="collection-icon">
                        {found ? <ItemGlyph id={crop} /> : <span className="unknown-mark">?</span>}
                      </div>
                      <div className="collection-copy">
                        <h2 className="title-sm">{found ? def.name : "Undiscovered"}</h2>
                        <p className="body-md">
                          {found ? `Harvested ${harvested[crop]} so far` : `Grow ${def.seedName.toLowerCase()}`}
                        </p>
                      </div>
                      <span className="price-tag">{def.sell} G</span>
                    </article>
                  );
                })}
              </section>

              <aside className="inspector">
                <div className="inspector-top">
                  <div className="inspector-icon">
                    <StitchIcon name="collections" />
                  </div>
                  <h2 className="headline-md">Spring Collection</h2>
                  <p className="body-lg inspector-desc">
                    “Every seed you nurture writes another line in the valley’s story.”
                  </p>
                  <div className="collection-progress">
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(collectionTotal / CROP_TYPES.length) * 100}%` }} />
                    </div>
                    <span className="label-md">
                      {collectionTotal} / {CROP_TYPES.length} crops discovered
                    </span>
                  </div>
                  <p className="body-md muted-copy">
                    Harvest a crop and it will be pressed into this journal for good.
                  </p>
                </div>
              </aside>
            </div>
          )}
        </div>

        <p className="journal-footnote body-md">
          {journalTab === "backpack"
            ? "Equip tools and seeds, eat a snack for energy, or sell your harvest."
            : journalTab === "crafting"
              ? "Only ingredients already in your satchel can be used."
              : journalTab === "animals"
                ? "Eggs can be collected once each farm day."
                : "The collection fills as you harvest each crop."}
        </p>
      </section>
    </div>
  );
}
