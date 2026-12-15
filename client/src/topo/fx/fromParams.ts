import type { TopoParams } from "../params";
import type { FxLookName, FxSettings, FxTriggerName } from "./index";

/** The one place that maps the site's flat parameters onto the effect's own settings. */
export function fxFromParams(P: TopoParams): FxSettings {
    const look: FxLookName = (["off", "ascii", "dither"] as const)[Math.round(P.fxLook)] ?? "off";
    const trigger: FxTriggerName = (["manual", "once", "repeat", "hover", "repeat+hover"] as const)[Math.round(P.fxTrigger)] ?? "manual";
    return {
        look,
        trigger,
        wave: {
            delay: P.fxDelay,
            sweep: P.fxSweep,
            stay: P.fxStay,
            rest: P.fxRestMatch > 0 ? P.fxStay : P.fxRest,
            edge: P.fxEdge,
        },
        hover: { radius: P.fxRadius },
        opacity: P.fxOpacityLink > 0 ? P.opacity : P.fxOpacity,
        ascii: {
            size: P.fxAsciiSize,
            density: P.fxAsciiDensity,
            set: P.fxAsciiSet,
            lines: P.fxAsciiLines > 0,
            shimmer: P.fxShimmer,
            flicker: P.fxFlicker,
        },
        dither: {
            size: P.fxDitherSize,
            pattern: P.fxDitherPattern,
            tone: P.fxDitherTone,
            contrast: P.fxDitherContrast,
            brightness: P.fxDitherBrightness,
            shimmer: P.fxShimmer,
            flicker: P.fxFlicker,
        },
    };
}
