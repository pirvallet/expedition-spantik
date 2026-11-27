// Le carnet d'expédition : une page par chapitre, rédigée à partir des chiffres.
import { R, type Chapitre } from './regles';
import { ajouterJours, dateCourte } from './dates';
import { debutChapitre, grade, rejouer, type Log } from './moteur';
import { etatCols } from './carte';
import type { Entree } from './journal';

export interface PageCarnet {
  chapitre: Chapitre;
  termine: boolean;
  debut: string;
  fin: string;
  seances: number;
  horsProgramme: number;
  minutes: number;
  km: number;
  denivele: number;
  charge: number;
  points: number;
  niveauxMaitrises: number;
  grade: string;
  colsFranchis: string[];
  plusLongue: Log | null;
  nouveautes: number;
  joursDeRepos: number;
  texte: string[];
}

const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
/** termine une phrase par un point, sans doubler celui d'une abréviation (« févr. ») */
const phrase = (t: string) => (t.endsWith('.') ? t : t + '.');

function heures(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`;
}

/** Les pages des chapitres commencés à la date `aujourdhui`, du premier au dernier. */
export function carnet(journal: Entree[], aujourdhui: string): PageCarnet[] {
  const pages: PageCarnet[] = [];
  for (const c of R.chapitres) {
    const from = debutChapitre(c);
    if (from > aujourdhui) break;
    const termine = aujourdhui > c.to;
    const fin = termine ? c.to : aujourdhui;
    const avant = rejouer(journal, ajouterJours(from, -1));
    const apres = rejouer(journal, fin);
    const logs = apres.logs.filter((l) => l.date >= from && l.date <= fin);
    const programme = logs.filter((l) => !l.horsProgramme);
    const minutes = logs.reduce((s, l) => s + l.min, 0);
    const km = logs.reduce((s, l) => s + l.km, 0);
    const denivele = logs.reduce((s, l) => s + l.dp, 0);
    const charge = logs.reduce((s, l) => s + l.charge, 0);
    const gAvant = grade(avant);
    const gApres = grade(apres);
    const colsAvant = new Set(etatCols(avant).filter((x) => x.valide).map((x) => x.etape));
    const colsFranchis = etatCols(apres).filter((x) => x.valide && !colsAvant.has(x.etape)).map((x) => x.etape);
    const plusLongue = logs.reduce<Log | null>((m, l) => (!m || l.min > m.min ? l : m), null);
    const nouveautes = apres.evenements.filter((e) => e.date >= from && e.date <= fin && e.texte.startsWith('Nouveauté')).length;
    const joursActifs = new Set(logs.map((l) => l.date)).size;
    const duree = Math.round((Date.parse(fin) - Date.parse(from)) / 864e5) + 1;
    const texte: string[] = [];
    texte.push(
      `Du ${dateCourte(from)} au ${dateCourte(fin)}${termine ? '' : ' (en cours)'} : ${programme.length} séance${programme.length > 1 ? 's' : ''} du programme` +
        (logs.length > programme.length ? ` et ${logs.length - programme.length} hors programme` : '') +
        `, ${heures(minutes)} d'effort, ${nf(charge)} de charge.`,
    );
    if (km > 0 || denivele > 0) texte.push(`Sur les chemins : ${nf(km)} km et ${nf(denivele)} m de dénivelé positif.`);
    const maitrises = gApres.maitrises - gAvant.maitrises;
    texte.push(
      maitrises > 0
        ? `${maitrises} niveau${maitrises > 1 ? 'x' : ''} maîtrisé${maitrises > 1 ? 's' : ''} : grade ${gApres.grade}.`
        : `Pas encore de niveau maîtrisé sur ce chapitre : grade ${gApres.grade}.`,
    );
    if (colsFranchis.length) texte.push(`Col${colsFranchis.length > 1 ? 's' : ''} franchi${colsFranchis.length > 1 ? 's' : ''} : ${colsFranchis.join(', ')}.`);
    if (plusLongue) texte.push(phrase(`Plus longue sortie : ${plusLongue.nom.toLowerCase()}, ${heures(plusLongue.min)} le ${dateCourte(plusLongue.date)}`));
    if (nouveautes) texte.push(`${nouveautes} nouveauté${nouveautes > 1 ? 's' : ''} essayée${nouveautes > 1 ? 's' : ''}.`);
    pages.push({
      chapitre: c, termine, debut: from, fin, seances: programme.length, horsProgramme: logs.length - programme.length,
      minutes, km, denivele, charge, points: apres.points - avant.points, niveauxMaitrises: maitrises, grade: gApres.grade,
      colsFranchis, plusLongue, nouveautes, joursDeRepos: Math.max(0, duree - joursActifs), texte,
    });
  }
  return pages;
}
