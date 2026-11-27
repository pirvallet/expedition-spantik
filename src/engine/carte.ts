// Avancée sur la carte et cols (tests de capacité obligatoires).
import { R } from './regles';
import { ajouterJours, indexSemaine } from './dates';
import { planPour, type Etat, type ValidationCol } from './moteur';

/** Jours d'expédition gagnés par le volume, et jours attendus à cette date. */
export function avanceeVolume(etat: Etat) {
  const cur = indexSemaine(etat.aujourdhui);
  let jours = 0;
  let attendu = 0;
  if (cur < 0) return { jours, attendu };
  const parSemaine: Record<number, number> = {};
  for (const l of etat.logs) {
    const w = indexSemaine(l.date);
    if (w >= 0) parSemaine[w] = (parSemaine[w] || 0) + l.carte;
  }
  for (let w = 0; w <= cur; w++) {
    const plans = [0, 1, 2, 3, 4, 5, 6]
      .map((i) => planPour(ajouterJours(R.debut, w * 7 + i), etat))
      .filter((p) => p.kind !== 'repos');
    const prevue = plans.reduce((s, p) => s + p.min * p.met, 0);
    jours += prevue > 0 ? 7 * Math.min(R.progression.plafondAvanceeCarte, (parSemaine[w] || 0) / prevue) : 7;
    attendu += w < cur ? 7 : (7 * plans.filter((p) => p.d < etat.aujourdhui).length) / Math.max(1, plans.length);
  }
  return { jours, attendu };
}

/** Premier jour à partir duquel un test « frais » est encore valable. */
export const limiteFraicheur = () => ajouterJours(R.cols.depart, -7 * R.cols.fraicheurSemainesAvantDepart);

export function validationValable(etape: string, v: ValidationCol): boolean {
  const col = R.cols.liste.find((c) => c.etape === etape);
  if (!col) return false;
  return !col.frais || v.date >= limiteFraicheur();
}

export interface EtatCol {
  etape: string;
  jour: number;
  test: string[];
  frais: boolean;
  valide: boolean;
  /** dernière validation, même périmée */
  validation: ValidationCol | null;
  perime: boolean;
}

export function etatCols(etat: Etat): EtatCol[] {
  return R.cols.liste.map((c) => {
    const jour = R.etapesCarte.find((e) => e.nom === c.etape)?.jour ?? 0;
    const vs = etat.cols.filter((v) => v.etape === c.etape);
    const derniere = vs[vs.length - 1] ?? null;
    const valide = vs.some((v) => validationValable(c.etape, v));
    return { etape: c.etape, jour, test: c.test, frais: c.frais, valide, validation: derniere, perime: !!derniere && !valide };
  });
}

/**
 * Position = le plus loin entre l'avancée par le volume (bornée par le premier col
 * non franchi) et le dernier col validé.
 */
export function etatCarte(etat: Etat) {
  const { jours: volume, attendu } = avanceeVolume(etat);
  const cols = etatCols(etat);
  const dernierValide = cols.filter((c) => c.valide).reduce((m, c) => Math.max(m, c.jour), 0);
  const prochain = cols.find((c) => c.jour > dernierValide && !c.valide) ?? null;
  const borne = prochain ? Math.min(volume, prochain.jour) : volume;
  const position = Math.max(borne, dernierValide);
  const auPiedDuCol = prochain && volume >= prochain.jour ? prochain : null;
  let etape = 0;
  R.etapesCarte.forEach((e, i) => {
    if (position >= e.jour) etape = i;
  });
  if (auPiedDuCol && R.etapesCarte[etape].nom === auPiedDuCol.etape) etape--;
  return {
    volume,
    attendu,
    position,
    etape,
    auPiedDuCol,
    cols,
    pret: { valides: cols.filter((c) => c.valide).length, total: cols.length },
  };
}
