import { flipDriver, hoverDriver, waveDriver, type HoverSettings, type WaveSettings } from "./drivers";
import { asciiLook, ditherLook, type AsciiSettings, type DitherSettings } from "./looks";
import type { FxDriver, FxLook } from "./types";

/*
 * Registry: which drivers and looks exist, and the settings each takes.
 * Adding a driver or look means writing it (drivers.ts / looks.ts) and adding a case here.
 */

export type FxLookName = "off" | "ascii" | "dither";
export type FxTriggerName = "manual" | "once" | "repeat" | "hover" | "repeat+hover";

export type FxSettings = {
    look: FxLookName;
    trigger: FxTriggerName;
    wave: Omit<WaveSettings, "repeat">;
    hover: HoverSettings;
    /** Opacity of the effect, as a multiple of the runner's base opacity (like the lines' own). */
    opacity: number;
    ascii: AsciiSettings;
    dither: DitherSettings;
};

export function makeDriver(S: FxSettings, wake: () => void): FxDriver {
    if (S.trigger === "hover") return hoverDriver(S.hover, wake);
    if (S.trigger === "repeat+hover") return flipDriver(waveDriver({ ...S.wave, repeat: 2 }, wake), hoverDriver(S.hover, wake));
    const repeat = S.trigger === "repeat" ? 2 : S.trigger === "once" ? 1 : 0;
    return waveDriver({ ...S.wave, repeat }, wake);
}

export function makeLook(S: FxSettings): FxLook | null {
    if (S.look === "ascii") return asciiLook(S.ascii);
    if (S.look === "dither") return ditherLook(S.dither);
    return null;
}

/** Run the effect once now (for drivers that support it, e.g. the wave). */
export const FX_PLAY_EVENT = "topo-fx:play";
export const playTopoFx = () => window.dispatchEvent(new Event(FX_PLAY_EVENT));

export type { FxSource } from "./types";
