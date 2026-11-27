// Dates au format « AAAA-MM-JJ », calculées en jours entiers (aucun fuseau horaire).
import { R } from './regles';

export const JOUR_MS = 864e5;
const P = (d: string) => Date.parse(d + 'T00:00:00Z');
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

export const ajouterJours = (d: string, n: number) => iso(P(d) + n * JOUR_MS);
/** 0 = lundi … 6 = dimanche */
export const jourSemaine = (d: string) => (new Date(P(d)).getUTCDay() + 6) % 7;
export const ecartJours = (de: string, a: string) => Math.round((P(a) - P(de)) / JOUR_MS);
export const indexJour = (d: string) => ecartJours(R.debut, d);
export const indexSemaine = (d: string) => Math.floor(indexJour(d) / 7);
export const lundiDe = (d: string) => ajouterJours(d, -jourSemaine(d));

/** La date du jour sur l'appareil, à l'heure locale. */
export function dateLocale(maintenant = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${p(maintenant.getMonth() + 1)}-${p(maintenant.getDate())}`;
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const nomJour = (d: string) => JOURS[jourSemaine(d)];
export const dateLongue = (d: string) =>
  `${JOURS[jourSemaine(d)]} ${Number(d.slice(8))} ${MOIS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
export const dateCourte = (d: string) => `${Number(d.slice(8))} ${MOIS[Number(d.slice(5, 7)) - 1]}`;
