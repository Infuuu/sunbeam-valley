import { useState } from "react";
import type { StitchIconName } from "../art/stitchIcons";
import { CROPS, type CropType, seedItemId, SHOP_CROPS } from "../data/crops";
import { ANIMALS, TOOL_ITEMS } from "../data/items";
import { formatGold, useGame } from "../state/store";
import { ItemGlyph, StitchIcon } from "./Icon";

type ShopTab = "Seeds" | "Tools" | "Animals" | "Decor";
const TABS: ShopTab[] = ["Seeds", "Tools", "Animals", "Decor"];

const DECOR: { name: string; blurb: string; price: number; icon: StitchIconName }[] = [
  { name: "Flower Fence", blurb: "A cheerful rail of meadow blooms.", price: 40, icon: "sunflower" },
  { name: "Garden Lantern", blurb: "A warm little light for evening chores.", price: 120, icon: "wood" },
  { name: "Barrel Planter", blurb: "A sturdy oak barrel brimming with herbs.", price: 90, icon: "wood" },
];

export default function ShopScreen() {
  const { gold, inventory, buySeed, closeOverlay, say } = useGame();
  const [tab, setTab] = useState<ShopTab>("Seeds");
  const [speech, setSpeech] = useState("“Fresh seeds for Spring! What can I get you today?”");
  const [flash, setFlash] = useState(0);

  const buy = (crop: CropType) => {
    const def = CROPS[crop];
    if (buySeed(crop)) {
      setSpeech(`“A fine choice! ${def.seedName} for ${def.seedPrice} G. Plant them in tilled soil.”`);
      setFlash((n) => n + 1);
    } else {
      const short = Math.max(0, def.seedPrice - gold);
      setSpeech(`“You are ${formatGold(short)} G short, dear. Bring me a ripe harvest and we'll make a deal.”`);
    }
  };

  const pickTab = (next: ShopTab) => {
    setTab(next);
    if (next === "Seeds") {
      setSpeech("“Fresh seeds for Spring! What can I get you today?”");
    } else if (next === "Tools") {
      setSpeech("“Good steel, that. You already carry the tools you need.”");
    } else if (next === "Animals") {
      setSpeech("“The hens are happiest in the barnyard. Collect their eggs each morning.”");
    } else {
      setSpeech("“Those crates are still on the wagon. Decor arrives with the next market day.”");
    }
  };

  return (
    <div className="overlay shop-overlay" role="presentation">
      <section className="wood-frame shop-modal" role="dialog" aria-modal="true" aria-labelledby="market-title">
        <header className="modal-header">
          <div className="modal-title-wrap">
            <StitchIcon name="market" className="modal-title-icon" />
            <h1 id="market-title" className="modal-title">
              Village Market &amp; Seed Shop
            </h1>
          </div>
          <button type="button" className="px-btn red icon-btn" aria-label="Close shop" onClick={closeOverlay}>
            <StitchIcon name="close" />
          </button>
        </header>

        <div className="shop-body">
          <aside className="parchment-panel shop-sidebar">
            <div className="shop-sidebar-top">
              <div className="portrait-frame">
                <img className="portrait-img" src="/stitch/shopkeeper.jpg" alt="Friendly village shopkeeper" />
              </div>
              <div className="speech-bubble" aria-live="polite">
                <p className="body-md">{speech}</p>
              </div>
            </div>

            <div className="wallet-box">
              <span className="label-md">Your Gold:</span>
              <div className="wallet-row" key={flash}>
                <StitchIcon name="coin" />
                <span className="title-sm gold-flash">{formatGold(gold)} G</span>
              </div>
            </div>
          </aside>

          <div className="shop-main">
            <div className="market-tabs" role="tablist" aria-label="Market categories">
              {TABS.map((name) => (
                <button
                  type="button"
                  key={name}
                  role="tab"
                  aria-selected={tab === name}
                  className={tab === name ? "market-tab active" : "market-tab"}
                  onClick={() => pickTab(name)}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="parchment-panel shop-list">
              {tab === "Seeds" &&
                SHOP_CROPS.map((crop) => {
                  const def = CROPS[crop];
                  const owned = inventory[seedItemId(crop)] ?? 0;
                  return (
                    <article className="shop-row" key={crop}>
                      <div className="shop-row-main">
                        <div className="slot-frame seed-frame">
                          <ItemGlyph id={seedItemId(crop)} />
                        </div>
                        <div className="shop-row-copy">
                          <h2 className="title-sm">{def.seedName}</h2>
                          <p className="body-md">
                            Grows in {def.days} days · {def.blurb}
                          </p>
                          {owned > 0 && <span className="owned-count">In satchel: {owned}</span>}
                        </div>
                      </div>
                      <div className="shop-row-actions">
                        <span className="price-tag">{def.seedPrice} G</span>
                        <button type="button" className="px-btn green buy-btn" onClick={() => buy(crop)}>
                          Buy
                        </button>
                      </div>
                    </article>
                  );
                })}

              {tab === "Tools" &&
                TOOL_ITEMS.map((tool) => (
                  <article className="shop-row" key={tool.id}>
                    <div className="shop-row-main">
                      <div className="slot-frame seed-frame">
                        <ItemGlyph def={tool} />
                      </div>
                      <div className="shop-row-copy">
                        <h2 className="title-sm">{tool.name}</h2>
                        <p className="body-md">{tool.description}</p>
                      </div>
                    </div>
                    <div className="shop-row-actions">
                      <span className="owned-chip">Owned</span>
                    </div>
                  </article>
                ))}

              {tab === "Animals" &&
                ANIMALS.map((animal) => (
                  <article className="shop-row" key={animal.id}>
                    <div className="shop-row-main">
                      <div className="slot-frame animal-frame">
                        <img className="pixel-img animal-thumb" src={animal.sprite} alt="" />
                      </div>
                      <div className="shop-row-copy">
                        <h2 className="title-sm">{animal.name}</h2>
                        <p className="body-md">
                          {animal.kind} · happy in the barnyard
                        </p>
                      </div>
                    </div>
                    <div className="shop-row-actions">
                      <span className="owned-chip">At the Barnyard</span>
                    </div>
                  </article>
                ))}

              {tab === "Decor" &&
                DECOR.map((decor) => (
                  <article className="shop-row" key={decor.name}>
                    <div className="shop-row-main">
                      <div className="slot-frame seed-frame">
                        <StitchIcon name={decor.icon} />
                      </div>
                      <div className="shop-row-copy">
                        <h2 className="title-sm">{decor.name}</h2>
                        <p className="body-md">{decor.blurb}</p>
                      </div>
                    </div>
                    <div className="shop-row-actions">
                      <span className="price-tag">{decor.price} G</span>
                      <button
                        type="button"
                        className="px-btn wood buy-btn"
                        onClick={() => {
                          setSpeech("“That crate is still on the wagon. Try again next market day.”");
                          say("Decor will be stocked in a future market day.");
                        }}
                      >
                        Soon
                      </button>
                    </div>
                  </article>
                ))}
            </div>
            <p className="shop-hint body-md">Click Buy to purchase · B or Esc to leave the stall</p>
          </div>
        </div>
      </section>
    </div>
  );
}
