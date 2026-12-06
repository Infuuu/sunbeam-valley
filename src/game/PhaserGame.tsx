import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { FarmScene } from "./FarmScene";

export default function PhaserGame() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      backgroundColor: "#20351f",
      pixelArt: true,
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 960,
        height: 540,
      },
      physics: {
        default: "arcade",
        arcade: { gravity: { x: 0, y: 0 }, debug: false },
      },
      scene: [FarmScene],
    });

    if (import.meta.env.DEV) {
      // handy for poking at the scene from the browser console while building
      (window as unknown as { __game?: Phaser.Game }).__game = game;
    }

    return () => {
      game.destroy(true);
    };
  }, []);

  return <div ref={host} className="canvas-host" />;
}
