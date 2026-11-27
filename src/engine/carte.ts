// Avancée sur la carte et cols (tests de capacité obligatoires).
import { R } from './regles';
import { ajouterJours, dateCourte, indexSemaine } from './dates';
import { planPour, type Etat, type ValidationCol } from './moteur';

/** Jours d'expédition gagnés par le volume, et jours attendus à cette date. */
export function avanceeVolume(etat: Etat) {
  const cur = indexSemaine(etat.aujourdhui);
  let jours = 0;
  let attendu = 0;
  if (etat.aujourdhui < R.premiereSeance) return { jours, attendu };
  const w0 = indexSemaine(R.premiereSeance);
  const parSemaine: Record<number, number> = {};
  for (const l of etat.logs) {
    if (l.date < R.premiereSeance) continue;
    const w = indexSemaine(l.date);
    parSemaine[w] = (parSemaine[w] || 0) + l.carte;
  }
  for (let w = w0; w <= cur; w++) {
    // une semaine incomplète (avant le premier lundi) compte au prorata de ses jours
    const jds = [0, 1, 2, 3, 4, 5, 6].map((i) => ajouterJours(R.debut, w * 7 + i)).filter((d) => d >= R.premiereSeance);
    const part = jds.length / 7;
    const plans = jds.map((d) => planPour(d, etat)).filter((p) => p.kind !== 'repos');
    const prevue = plans.reduce((s, p) => s + p.min * p.met, 0);
    jours += 7 * part * (prevue > 0 ? Math.min(R.progression.plafondAvanceeCarte, (parSemaine[w] || 0) / prevue) : 1);
    attendu += 7 * part * (w < cur ? 1 : plans.filter((p) => p.d < etat.aujourdhui).length / Math.max(1, plans.length));
  }
  return { jours, attendu };
}

/** Premier jour à partir duquel un test « frais » est encore valable. */
export const limiteFraicheur = () => ajouterJours(R.cols.depart, -7 * R.cols.fraicheurSemainesAvantDepart);

export function validationValable(etape: string, v: ValidationCol): boolean {
  const col = R.cols.liste.find((c) => c.etape === etape);
  if (!col || !v.acceptee) return false;
  return !col.frais || v.date >= limiteFraicheur();
}

export interface EtatCol {
  etape: string;
  jour: number;
  test: string[];
  frais: boolean;
  valide: boolean;
  /** date de la validation retenue */
  depuis: string | null;
  /** dernière tentative déclarée, même refusée ou périmée */
  validation: ValidationCol | null;
  perime: boolean;
  /** pourquoi le test n'est pas (ou plus) valable */
  raison?: string;
}

export function etatCols(etat: Etat): EtatCol[] {
  const base = R.cols.liste.map((c) => {
    const jour = R.etapesCarte.find((e) => e.nom === c.etape)?.jour ?? 0;
    const vs = etat.cols.filter((v) => v.etape === c.etape);
    const derniere = vs[vs.length - 1] ?? null;
    const bonne = [...vs].reverse().find((v) => validationValable(c.etape, v)) ?? null;
    const acceptee = vs.some((v) => v.acceptee);
    let raison: string | undefined;
    if (!bonne && derniere) raison = !derniere.acceptee ? derniere.raison : `test trop ancien : il doit dater du ${dateCourte(limiteFraicheur())} ${limiteFraicheur().slice(0, 4)} ou après`;
    return {
      etape: c.etape, jour, test: c.test, frais: c.frais, valide: !!bonne, depuis: bonne?.date ?? null,
      validation: derniere, perime: acceptee && !bonne && c.frais, raison, exige: !!c.exigeTestsFraisValides,
    };
  });
  // le Sommet exige que tous les autres tests frais soient encore valables
  return base.map(({ exige, ...c }) => {
    if (!exige || !c.valide) return c;
    const manquent = base.filter((x) => x.frais && !x.exige && !x.valide).map((x) => x.etape);
    return manquent.length ? { ...c, valide: false, depuis: null, raison: `test frais encore à valider : ${manquent.join(', ')}` } : c;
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
