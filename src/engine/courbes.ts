// Séries de chiffres pour les courbes de l'écran Forme.
import { R } from './regles';
import { ajouterJours, indexSemaine, lundiDe } from './dates';
import { jauge, planPour, type Etat } from './moteur';

export interface PointSemaine {
  lundi: string;
  charge: number;
  prevue: number;
}

/** Charge réalisée et charge prévue des `n` dernières semaines (semaine en cours comprise). */
export function chargeParSemaine(etat: Etat, n: number): PointSemaine[] {
  const fin = lundiDe(etat.aujourdhui);
  const out: PointSemaine[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const lundi = ajouterJours(fin, -7 * k);
    if (indexSemaine(lundi) < 0) continue;
    const dimanche = ajouterJours(lundi, 6);
    const charge = etat.logs.filter((l) => l.date >= lundi && l.date <= dimanche).reduce((s, l) => s + l.charge, 0);
    let prevue = 0;
    for (let i = 0; i < 7; i++) {
      const p = planPour(ajouterJours(lundi, i), etat);
      if (p.kind !== 'repos') prevue += p.min * p.met;
    }
    out.push({ lundi, charge: Math.round(charge), prevue: Math.round(prevue) });
  }
  return out;
}

export interface PointJauge {
  date: string;
  /** null pendant le calibrage */
  ratio: number | null;
}

/** La jauge jour par jour sur les `n` derniers jours. */
export function jaugeParJour(etat: Etat, n: number): PointJauge[] {
  const out: PointJauge[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const d = ajouterJours(etat.aujourdhui, -k);
    if (!etat.premierJour || d < etat.premierJour) continue;
    const g = jauge(etat, d);
    out.push({ date: d, ratio: g.calibrage ? null : Math.round(g.ratio * 100) / 100 });
  }
  return out;
}

/** Les valeurs de chaque test de boss, boss après boss. */
export function seriesBoss(etat: Etat) {
  return R.testsBoss.map((t) => ({
    ...t,
    points: etat.boss.map((b) => ({ date: b.date, valeur: b.valeurs[t.id] ?? 0 })),
  }));
}
