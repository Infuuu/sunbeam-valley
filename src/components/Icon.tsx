import type { CSSProperties } from "react";
import { STITCH_ICONS, type StitchIconName } from "../art/stitchIcons";
import { getItem, type ItemDef } from "../data/items";

interface IconProps {
  name: StitchIconName;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

/**
 * Renders a pixel SVG exactly as authored in the Stitch screens, with its
 * utility classes removed so our own layout and sizing rules apply.
 */
export function StitchIcon({ name, className, style, title }: IconProps) {
  const markup = STITCH_ICONS[name].replace(/\sclass="[^"]*"/g, "").replace(/aria-hidden="true"/g, "");
  return (
    <span
      className={["stitch-icon", className].filter(Boolean).join(" ")}
      style={style}
      title={title}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

export function ItemGlyph({
  id,
  def,
  className,
}: {
  id?: string;
  def?: ItemDef;
  className?: string;
}) {
  const item = def ?? getItem(id ?? "stone");
  if (item.sprite) {
    return (
      <img
        className={["pixel-img item-sprite", className].filter(Boolean).join(" ")}
        src={item.sprite}
        alt=""
        draggable={false}
      />
    );
  }
  return <StitchIcon name={item.icon ?? "stone"} className={className} />;
}

export function HeartRow({ hearts, max = 4 }: { hearts: number; max?: number }) {
  return (
    <div className="hearts-row" aria-label={`Health: ${hearts} out of ${max} hearts`}>
      {Array.from({ length: max }, (_, i) => (
        <StitchIcon key={i} name={i < hearts ? "heart-full" : "heart-empty"} className="heart-icon" />
      ))}
    </div>
  );
}
