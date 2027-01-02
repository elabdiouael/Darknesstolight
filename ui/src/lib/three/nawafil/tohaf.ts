// 5 "tou7af" = 5 biban d Nawafil: dar, ktab 3la rahla, hilal b fanous, sebha, najma d zellige. Nefs l-9et3a kat-ban sghira f r-reff (rff.ts) w kbira
// fo9 l-jazira dyalha (denya/jazira.ts). Kol we7da dakhel kora d rayon 1. L-mjessmat: tools/denya/tohaf.py -> public/nawafil/tohaf.
export type TohfaId = "suivi" | "liste" | "siyam" | "goul" | "tests";
export const TOHAF: readonly TohfaId[] = ["suivi", "liste", "siyam", "goul", "tests"];
