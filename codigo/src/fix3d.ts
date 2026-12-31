// Correcciones por modelo: giro (grados), piezas sobrantes, huesos ocultos (lianas de ataque) o modelos inservibles
export interface Fix { rx?: number; ry?: number; hide?: string[]; zero?: string; arms?: boolean; drop?: number; bad?: boolean; coil?: boolean; path?: string }
export const FIX: Record<string, Fix> = {
  152: { zero: '^[LR]?(Feeler[A-Z]?0?1|Vine)' }, 495: { zero: '^[LR]FeelerC0?1$' }, 496: { zero: '^[LR]FeelerB0?1$' }, 497: { zero: '^[LR]FeelerC0?1$' }, 671: { zero: '^[LR]Feeler[A-Z]0?1$' }, 673: { zero: '^[LR]Feeler[A-Z]0?1$' },
  120: { arms: false }, 121: { arms: false }, 173: { arms: false }, 293: { arms: false }, 620: { arms: false }, 692: { arms: false }, 693: { arms: false },
  350: { coil: true }, 603: { coil: true },
};
