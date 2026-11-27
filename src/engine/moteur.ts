// Le moteur de jeu : fonctions pures, reprises du prototype de référence et
// entièrement pilotées par regles.json. L'état est recalculé en rejouant le journal.
import { R, FAMILLE, type Chapitre, type DureeProgressive, type Intensite, type Mode, type Ressenti, type TypeSeance } from './regles';
import { ajouterJours, ecartJours, indexSemaine, jourSemaine, lundiDe, dateCourte } from './dates';
import { trierJournal, type Entree } from './journal';

// ---------------------------------------------------------------- types

export interface Checkin {
  sommeil: number;
  energie: number;
  gene: number;
  soiree: boolean;
}

export interface Log {
  entree: string;
  date: string;
  id: string;
  nom: string;
  int?: Intensite;
  min: number;
  met: number;
  ressenti: Ressenti;
  kcal: number;
  charge: number;
  prevue: number;
  points: number;
  /** charge retenue pour l'avancée sur la carte */
  carte: number;
  horsProgramme: boolean;
  km: number;
  dp: number;
}

export interface Evenement {
  date: string;
  texte: string;
  entree?: string;
}

export interface NiveauFamille {
  niveau: number;
  ok: number;
}

export interface ResultatBoss {
  date: string;
  valeurs: Record<string, number>;
  progres: number;
  vaincu: boolean;
  reference: boolean;
  entree: string;
}

export interface ValidationCol {
  etape: string;
  date: string;
  valeurs: Record<string, string | number>;
  entree: string;
  /** faux si une condition vérifiée automatiquement n'était pas remplie */
  acceptee: boolean;
  raison?: string;
}

export interface Etat {
  aujourdhui: string;
  logs: Log[];
  chargeParJour: Record<string, number>;
  premierJour: string | null;
  meteo: Record<string, Checkin>;
  niveaux: Record<string, NiveauFamille>;
  dejaFait: Record<string, true>;
  points: number;
  modifs: Record<string, true>;
  blessures: { date: string; zone: string }[];
  voyages: { date: string; actif: boolean }[];
  echanges: Record<string, string>;
  sauts: Record<string, true>;
  boss: ResultatBoss[];
  cols: ValidationCol[];
  evenements: Evenement[];
}

export interface Version {
  id: string;
  nom: string;
  kind: TypeSeance['kind'];
  block?: 'F' | 'M';
  min: number;
  met: number;
  mode: Mode;
  sac?: number;
  int: Intensite;
}

export interface Meteo {
  /** 0 = grand beau … 3 = tempête ; -1 = non renseignée */
  rang: number;
  nom: string;
  facteur: number;
  score: number | null;
  adaptee: boolean;
}

export interface Plan extends Version {
  d: string;
  deload: boolean;
  notes: string[];
  remplacee: string;
  meteo: Meteo;
  adaptee: Version | null;
  chapitre: Chapitre | null;
  semaine: number;
  avant: boolean;
}

export interface Exercice {
  fid: string;
  famille: string;
  nom: string;
  /** index du niveau affiché (peut être plus bas que le niveau réel en mode voyage) */
  niveauIndex: number;
  cible: string;
  niveau: number;
  ok: number;
  palier: number;
  voyage: false | 'pdc' | 'elastique';
  poidsDuCorps: boolean;
}

// ---------------------------------------------------------------- calendrier

const NEED = R.reussitesParNiveau;
const PAR_PALIER = R.reussitesParPalier;
const TYPES = R.typesDeSeance;

export function chapitreDe(d: string): Chapitre | null {
  if (d < R.premiereSeance) return null;
  if (d < R.chapitres[0].from) return R.chapitres[0];
  return R.chapitres.find((c) => d >= c.from && d <= c.to) ?? R.chapitres[R.chapitres.length - 1];
}

/** Premier jour réel d'un chapitre (le premier commence à la première séance). */
export const debutChapitre = (c: Chapitre) => (c.id === R.chapitres[0].id && R.premiereSeance < c.from ? R.premiereSeance : c.from);

export const semainesDansChapitre = (d: string, c: Chapitre) => Math.max(0, Math.floor(ecartJours(c.from, d) / 7));

/** La séance prévue par la semaine type, avant tout échange. */
export function idDeBase(d: string): string {
  const c = chapitreDe(d);
  if (!c) return 'repos';
  const t = R.semainesTypes[String(c.id)].slice();
  for (const ch of R.progression.changementsDates) if (c.id === ch.chapitre && d >= ch.aPartirDu) t[ch.jourSemaine] = ch.type;
  return t[jourSemaine(d)];
}

const idDuJour = (etat: Etat, d: string) => etat.echanges[d] || idDeBase(d);

function dureeProgressive(dp: DureeProgressive, semaines: number, chapitre: number): number {
  const pas = dp.parSemaine ?? dp.parSemaineDeChapitre ?? 0;
  const max = typeof dp.max === 'number' ? dp.max : (dp.max['chapitre' + chapitre] ?? dp.max.autres);
  return Math.min(dp.base + pas * semaines, max);
}

export function zoneLe(etat: Etat, d: string): string {
  let z = '';
  for (const b of etat.blessures) if (b.date <= d) z = b.zone;
  return z;
}

export function voyageLe(etat: Etat, d: string): boolean {
  let v = false;
  for (const x of etat.voyages) if (x.date <= d) v = x.actif;
  return v;
}

// ---------------------------------------------------------------- MET, météo, jauge

/** MET calculé : valeur fixe, ou équations ACSM à partir de la distance, du dénivelé et du sac. */
export function calculMET(mode: Mode, base: number, min: number, km = 0, dp = 0, sac = 0): number {
  let m = base;
  if (mode !== 'fixed' && min > 0) {
    if (km > 0) {
      const v = (km * 1000) / min;
      const marche = mode === 'walk' || v < 134;
      const h = marche ? 0.1 * (mode === 'walk' ? 1.3 : 1) : 0.2;
      m = (h * v + (marche ? 1.8 : 0.9) * (dp || 0) / min + 3.5) / 3.5;
    } else if (dp > 0) m = base + ((mode === 'run' ? 0.9 : 1.8) * dp) / min / 3.5;
    if (mode === 'walk' && sac > 0) m *= (R.poidsKg + sac) / R.poidsKg;
  }
  return Math.round(m * 10) / 10;
}

export const kcal = (met: number, min: number) => Math.round((met * R.poidsKg * min) / 60);

export function meteoDuJour(ci?: Checkin): Meteo {
  if (!ci) return { rang: -1, nom: 'Météo non renseignée', facteur: 1, score: null, adaptee: false };
  const s =
    ci.sommeil +
    ci.energie -
    (ci.gene > R.geneMaxPourReussite ? R.meteo.penaliteGene : 0) -
    (ci.soiree ? R.meteo.penaliteSoiree : 0);
  const rang = R.meteo.seuils.findIndex((x) => s >= x.min);
  const seuil = R.meteo.seuils[rang];
  return { rang, nom: seuil.nom, facteur: seuil.facteur, score: s, adaptee: !!(seuil as { versionAdaptee?: boolean }).versionAdaptee };
}

export type ZoneJauge = 'bas' | 'vert' | 'orange' | 'rouge';
export interface Jauge {
  aigue: number;
  chronique: number;
  ratio: number;
  jours: number;
  calibrage: boolean;
  zone: ZoneJauge;
}

export function jauge(etat: Etat, d: string = etat.aujourdhui): Jauge {
  const J = R.jauge;
  let a = 0;
  let c = 0;
  for (let i = 0; i < J.fenetreChroniqueJours; i++) {
    const v = etat.chargeParJour[ajouterJours(d, -i)] || 0;
    if (i < J.fenetreAigueJours) a += v;
    c += v;
  }
  const jours = etat.premierJour ? ecartJours(etat.premierJour, d) + 1 : 0;
  const aigue = a / J.fenetreAigueJours;
  const chronique = c / J.fenetreChroniqueJours;
  const ratio = chronique > 0 ? aigue / chronique : 0;
  let zone: ZoneJauge = 'bas';
  if (ratio > J.zones.rougeAuDessus) zone = 'rouge';
  else if (ratio > J.zones.orangeAuDessus) zone = 'orange';
  else if (ratio >= J.zones.basSous) zone = 'vert';
  return { aigue, chronique, ratio, jours, calibrage: jours < J.calibrageJours, zone };
}

// ---------------------------------------------------------------- plan du jour

const pourcent = (x: number) => `${Math.round(x * 100)} %`;

/**
 * La séance proposée un jour donné.
 * `complet` applique aussi les règles qui dépendent de ce qui a déjà été fait
 * (plafond d'intensité, jauge rouge) : c'est le cas pour le jour même.
 */
export function planPour(d: string, etat: Etat, complet = false): Plan {
  const c = chapitreDe(d);
  const meteo = meteoDuJour(etat.meteo[d]);
  if (!c)
    return {
      d, id: 'repos', nom: 'Avant le départ', kind: 'repos', min: 0, met: 0, mode: 'fixed', int: 'facile',
      deload: false, notes: [], remplacee: '', meteo, adaptee: null, chapitre: null, semaine: 0, avant: true,
    };
  const P = R.progression;
  let id = idDuJour(etat, d);
  let ty = TYPES[id];
  let min = ty.min;
  const w = semainesDansChapitre(d, c);
  const notes: string[] = [];
  const dp = P.dureesProgressives[id];
  if (dp) min = dureeProgressive(dp, w, c.id);
  const deload = indexSemaine(d) % P.semaineAuCampToutesLes === P.semaineAuCampToutesLes - 1 && ty.kind !== 'repos';
  if (deload) {
    min = Math.round(min * (1 - P.reductionSemaineAuCamp));
    notes.push(`Semaine au camp : volume réduit de ${pourcent(P.reductionSemaineAuCamp)}`);
  }
  const lourd = id === P.portageLourd.type && c.id >= P.portageLourd.aPartirDuChapitre;
  let int: Intensite = lourd ? P.portageLourd.intensite : ty.int;
  const NOTE_LOURD = 'Portage lourd : sac chargé et dénivelé, compte comme séance dure';
  if (lourd) notes.push(NOTE_LOURD);
  for (const ch of P.changementsDates) if (ch.chapitre === c.id && ch.type === id) notes.push(ch.note);
  if (ty.desc) notes.push(ty.desc);

  if (complet && int === 'dur') {
    const lundi = lundiDe(d);
    const n = etat.logs.filter((l) => l.date >= lundi && l.date < d && l.int === 'dur').length;
    if (n >= P.plafondSeancesDuresParSemaine) {
      int = 'facile';
      const k = notes.indexOf(NOTE_LOURD);
      if (k >= 0) notes.splice(k, 1);
      const vf = P.versionFacileAuPlafond[id];
      if (vf) {
        id = vf.type;
        ty = TYPES[id];
        min = Math.max(vf.dureeMinimum, min);
      }
      notes.push(`Plafond de ${P.plafondSeancesDuresParSemaine} séances dures atteint cette semaine : version facile`);
    }
  }

  let remplacee = '';
  const zone = zoneLe(etat, d);
  if (zone && ty.zones.includes(zone)) {
    remplacee = ty.name;
    id = R.blessure.remplacement;
    ty = TYPES[id];
    int = ty.int;
    min = Math.max(R.blessure.dureeMinimum, Math.round(min * R.blessure.facteurDuree));
    notes.push(`Mode blessure : ${remplacee} remplacé par ${ty.name.toLowerCase()}`);
  }

  if (complet && ty.kind !== 'repos') {
    const g = jauge(etat, d);
    if (g.zone === 'rouge' && !g.calibrage) {
      min = Math.round(min * (1 - R.jauge.allegementZoneRouge));
      notes.push(`Jauge rouge : séance allégée de ${pourcent(R.jauge.allegementZoneRouge)}`);
    }
  }

  if (ty.kind === 'renfo' && ty.block === 'F') {
    const demain = idDuJour(etat, ajouterJours(d, 1));
    if (P.durGroupe.renfoInterditLaVeilleDe.includes(demain))
      notes.push(
        `À savoir : ${TYPES[demain].name.toLowerCase()} demain. Le renfo la veille fatigue les jambes : garde-le léger, ou déplace ton repos.`,
      );
  }

  let adaptee: Version | null = null;
  if (ty.kind !== 'repos' && meteo.adaptee) {
    const seuil = R.meteo.seuils[meteo.rang];
    if (seuil.remplacement) {
      const t = TYPES[seuil.remplacement.type];
      adaptee = { id: seuil.remplacement.type, nom: seuil.remplacement.nom, min: seuil.remplacement.min, kind: t.kind, block: t.block, met: t.met, mode: t.mode, int: 'facile' };
    } else {
      adaptee = { id, nom: ty.name + ' allégé', min: Math.round(min * meteo.facteur), kind: ty.kind, block: ty.block, met: ty.met, mode: ty.mode, sac: ty.sac, int: 'facile' };
    }
  }
  return {
    d, id, nom: ty.name, kind: ty.kind, block: ty.block, min, met: ty.met, mode: ty.mode, sac: ty.sac, int,
    deload, notes, remplacee, meteo, adaptee, chapitre: c, semaine: w, avant: false,
  };
}

// ---------------------------------------------------------------- exercices et paliers

/** Cible du palier : palier 1 = la cible du niveau, puis un peu plus (regles.json → paliers). */
export function ciblePalier(cible: string, palier: number, corpsEntier: boolean): string {
  const m = cible.match(/^(?:(\d+) × )?(\d+)( s| min| m)?(.*)$/);
  if (!m) return cible;
  let series = m[1];
  const unite = m[3] ?? '';
  const cle = unite === ' s' ? 'secondes' : unite === ' min' ? 'minutes' : unite === ' m' ? 'metres' : 'repetitions';
  const v = Number(m[2]) + (R.paliers[cle][palier - 1] ?? 0);
  if (corpsEntier && series) series = String(R.paliers.seriesCorpsEntier);
  return `${series ? series + ' × ' : ''}${v}${unite}${m[4]}`;
}

export const palierDe = (ok: number) => Math.min(3, Math.floor(ok / PAR_PALIER) + 1);

export function exercicesPour(block: 'F' | 'M' | undefined, etat: Etat, d: string = etat.aujourdhui) {
  const pool = R.familles.filter((f) => (block === 'F' ? f.bloc !== 'M' : f.bloc === block));
  const zone = zoneLe(etat, d);
  const enPause = pool.filter((f) => zone && f.zoneSollicitee === zone);
  const voyage = voyageLe(etat, d);
  const liste: Exercice[] = pool
    .filter((f) => !enPause.includes(f))
    .map((f) => {
      const L = etat.niveaux[f.id];
      let i = L.niveau - 1;
      let tag: Exercice['voyage'] = false;
      if (voyage && !f.niveaux[i].poidsDuCorps) {
        let j = i;
        while (j > 0 && !f.niveaux[j].poidsDuCorps) j--;
        if (f.niveaux[j].poidsDuCorps) {
          i = j;
          tag = 'pdc';
        } else tag = 'elastique';
      }
      const palier = palierDe(L.ok);
      return {
        fid: f.id, famille: f.nom, nom: f.niveaux[i].nom, niveauIndex: i,
        cible: ciblePalier(f.niveaux[i].cible, palier, block === 'F'),
        niveau: L.niveau, ok: L.ok, palier, voyage: tag, poidsDuCorps: f.niveaux[i].poidsDuCorps,
      };
    });
  return { enPause, liste };
}

// ---------------------------------------------------------------- état et application du journal

export function etatInitial(aujourdhui: string = R.debut): Etat {
  return {
    aujourdhui, logs: [], chargeParJour: {}, premierJour: null, meteo: {},
    niveaux: Object.fromEntries(R.familles.map((f) => [f.id, { niveau: 1, ok: 0 }])),
    dejaFait: {}, points: 0, modifs: {}, blessures: [], voyages: [], echanges: {}, sauts: {},
    boss: [], cols: [], evenements: [],
  };
}

const evt = (etat: Etat, date: string, texte: string, entree?: string): void => {
  etat.evenements.push({ date, texte, entree });
};

export const faitLe = (etat: Etat, d: string) =>
  etat.logs.some((l) => l.date === d && !l.horsProgramme) || !!etat.sauts[d];

function ajouterLog(etat: Etat, l: Log) {
  etat.logs.push(l);
  etat.points += l.points;
  etat.chargeParJour[l.date] = (etat.chargeParJour[l.date] || 0) + l.charge;
  if (!etat.premierJour || l.date < etat.premierJour) etat.premierJour = l.date;
}

const ptsDeCharge = (charge: number) => Math.round(charge / R.points.chargeDivisePar);

function appliquerSeance(etat: Etat, e: Extract<Entree, { type: 'seance' }>) {
  const d = e.date;
  const pl = planPour(d, etat, true);
  if (pl.kind === 'repos') {
    // Possible si les règles ont changé depuis la saisie : la séance reste comptée, hors programme.
    const autre = R.seancesHorsProgramme[R.seancesHorsProgramme.length - 1];
    const charge = Math.round(e.min * autre.met * R.ressenti[e.ressenti][0]);
    ajouterLog(etat, {
      entree: e.id, date: d, id: 'libre-' + autre.id, nom: autre.nom, min: e.min, met: autre.met, ressenti: e.ressenti,
      kcal: kcal(autre.met, e.min), charge, prevue: 0, points: ptsDeCharge(charge), carte: charge, horsProgramme: true,
      km: e.km || 0, dp: e.dp || 0,
    });
    evt(etat, d, `Séance saisie un jour de repos : comptée hors programme`, e.id);
    return;
  }
  const base: Version = e.adaptee && pl.adaptee ? pl.adaptee : pl;
  const met = calculMET(base.mode, base.met, e.min, e.km || 0, e.dp || 0, e.sac ?? base.sac ?? 0);
  const f = R.ressenti[e.ressenti][0];
  const prevue = Math.round(base.min * base.met);
  const charge = Math.round(e.min * met * f);
  const plafond = prevue * (1 + R.progression.bonusSurplusMax);
  let pts = ptsDeCharge(Math.min(charge, plafond));
  const msgs: string[] = [];
  if (charge > plafond) msgs.push(`Surplus au-delà de +${pourcent(R.progression.bonusSurplusMax)} : pas de bonus supplémentaire`);
  else if (prevue > 0 && charge > prevue * 1.05) msgs.push(`Surplus récompensé (+${Math.round((charge / prevue - 1) * 100)} %)`);
  if (e.adaptee && pl.adaptee) {
    pts += R.meteo.bonusDecisionAlpiniste;
    msgs.push(`Décision d'alpiniste : +${R.meteo.bonusDecisionAlpiniste}`);
  }
  const gene = e.gene ?? etat.meteo[d]?.gene;
  const geneOk = gene === undefined || gene <= R.geneMaxPourReussite;
  for (const fid of e.coches) {
    const L = etat.niveaux[fid];
    const fam = FAMILLE[fid];
    if (!L || !fam) continue;
    const cle = fid + ':' + L.niveau;
    if (!etat.dejaFait[cle]) {
      etat.dejaFait[cle] = true;
      pts += R.points.nouveaute;
      msgs.push(`Nouveauté, ${fam.niveaux[L.niveau - 1].nom} : +${R.points.nouveaute}`);
    }
    if (!geneOk) {
      msgs.push(`${fam.nom} : gêne au-dessus de ${R.geneMaxPourReussite}/10, réussite non comptée`);
      continue;
    }
    if (L.niveau === fam.niveaux.length && L.ok >= NEED) continue;
    L.ok++;
    if (L.ok < NEED && L.ok % PAR_PALIER === 0) {
      pts += R.points.palier;
      msgs.push(`${fam.nom} : palier ${L.ok / PAR_PALIER + 1}/3 atteint, +${R.points.palier}`);
    }
    if (L.ok >= NEED) {
      pts += R.points.niveauMaitrise;
      if (L.niveau < fam.niveaux.length) {
        L.niveau++;
        L.ok = 0;
        msgs.push(`Niveau maîtrisé, ${fam.nom} passe à « ${fam.niveaux[L.niveau - 1].nom} » : +${R.points.niveauMaitrise}`);
      } else msgs.push(`${fam.nom} : dernier niveau maîtrisé, +${R.points.niveauMaitrise}`);
    }
  }
  ajouterLog(etat, {
    entree: e.id, date: d, id: base.id, nom: base.nom, int: base.int, min: e.min, met, ressenti: e.ressenti,
    kcal: kcal(met, e.min), charge, prevue, points: pts,
    carte: e.adaptee && pl.adaptee ? Math.max(charge, Math.round(pl.min * pl.met)) : charge,
    horsProgramme: false,
    km: e.km || 0,
    dp: e.dp || 0,
  });
  const ress = e.ressenti !== 'normal' ? `, ressenti ${R.ressenti[e.ressenti][1].toLowerCase()}` : '';
  evt(etat, d, `${base.nom} : ${e.min} min à ${met} MET${ress}, charge ${charge}, ≈ ${kcal(met, e.min)} kcal, +${pts} points`, e.id);
  for (const m of msgs) evt(etat, d, m, e.id);
}

function appliquerLibre(etat: Etat, e: Extract<Entree, { type: 'libre' }>) {
  const ty = R.seancesHorsProgramme.find((x) => x.id === e.activite) ?? R.seancesHorsProgramme[R.seancesHorsProgramme.length - 1];
  const n = Math.max(1, Math.min(14, Math.floor(e.jours) || 1));
  const par = Math.max(1, Math.round(e.min / n));
  const met = calculMET(ty.mode, ty.met, par, (e.km || 0) / n, (e.dp || 0) / n, e.sac || 0);
  const f = R.ressenti[e.ressenti][0];
  for (let i = n - 1; i >= 0; i--) {
    const dd = ajouterJours(e.date, -i);
    const charge = Math.round(par * met * f);
    const pl = planPour(dd, etat, i === 0);
    const pts = ptsDeCharge(charge);
    const remplace = e.remplace && !pl.avant && pl.kind !== 'repos' && !faitLe(etat, dd);
    ajouterLog(etat, {
      entree: e.id, date: dd, id: 'libre-' + ty.id, nom: ty.nom, min: par, met, ressenti: e.ressenti,
      kcal: kcal(met, par), charge, prevue: remplace ? Math.round(pl.min * pl.met) : 0, points: pts, carte: charge,
      horsProgramme: !remplace, km: (e.km || 0) / n, dp: (e.dp || 0) / n,
    });
    evt(
      etat, dd,
      remplace
        ? `${ty.nom} remplace ${pl.nom} : ${par} min à ${met} MET, charge ${charge}, +${pts} points`
        : `${ty.nom} en plus du programme : ${par} min à ${met} MET, charge ${charge}, +${pts} points`,
      e.id,
    );
  }
  const k = 'libre:' + ty.id;
  if (!etat.dejaFait[k]) {
    etat.dejaFait[k] = true;
    etat.points += R.points.nouveaute;
    evt(etat, e.date, `Nouveauté, ${ty.nom} : +${R.points.nouveaute}`, e.id);
  }
}

function prendreRepos(etat: Etat, d: string, entree: string) {
  if (!chapitreDe(d)) return;
  const prevu = idDuJour(etat, d);
  for (let i = 1; i < 7 - jourSemaine(d); i++) {
    const x = ajouterJours(d, i);
    if (idDuJour(etat, x) === 'repos') {
      etat.echanges[x] = prevu;
      etat.echanges[d] = 'repos';
      evt(etat, d, `Repos pris aujourd'hui : ${TYPES[prevu].name} déplacé au ${dateCourte(x)}`, entree);
      return;
    }
  }
  etat.echanges[d] = 'repos';
  evt(etat, d, `Repos pris aujourd'hui : ${TYPES[prevu].name} supprimé, le repos de la semaine était déjà passé`, entree);
}

function enregistrerBoss(etat: Etat, d: string, valeurs: Record<string, number>, entree: string) {
  const prec = etat.boss[etat.boss.length - 1];
  let progres = 0;
  for (const t of R.testsBoss) if (prec && (valeurs[t.id] ?? 0) > (prec.valeurs[t.id] ?? 0)) progres++;
  const vaincu = !!prec && progres >= 3;
  etat.boss.push({ date: d, valeurs, progres, vaincu, reference: !prec, entree });
  if (!prec) evt(etat, d, 'Boss de référence enregistré : les prochains se compareront à lui', entree);
  else if (vaincu) {
    etat.points += R.points.bossVaincu;
    evt(etat, d, `Boss vaincu (${progres}/${R.testsBoss.length} tests en progrès) : +${R.points.bossVaincu} points`, entree);
  } else evt(etat, d, `Boss non vaincu (${progres}/${R.testsBoss.length} tests en progrès) : il reviendra dans ${R.bossToutesLesSemaines} semaines`, entree);
}

export function appliquer(etat: Etat, e: Entree): void {
  const d = e.date;
  switch (e.type) {
    case 'seance':
      return appliquerSeance(etat, e);
    case 'libre':
      return appliquerLibre(etat, e);
    case 'pasAujourdhui':
      etat.sauts[d] = true;
      return evt(etat, d, "Séance non faite : aucune pénalité, l'expédition attend", e.id);
    case 'repos':
      return prendreRepos(etat, d, e.id);
    case 'escalade': {
      const E = R.progression.remplacementEscalade;
      if (idDuJour(etat, d) !== E.remplace) return;
      etat.echanges[d] = E.par;
      return evt(etat, d, `${TYPES[E.remplace].name} remplacé par : ${TYPES[E.par].name}`, e.id);
    }
    case 'meteo': {
      etat.meteo[d] = { sommeil: e.sommeil, energie: e.energie, gene: e.gene, soiree: e.soiree };
      const m = meteoDuJour(etat.meteo[d]);
      return evt(etat, d, `Météo : ${m.nom} (score ${m.score})`, e.id);
    }
    case 'blessure': {
      const avant = zoneLe(etat, d);
      if (avant && avant !== e.zone) {
        const touchees = R.familles.filter((f) => f.zoneSollicitee === avant);
        for (const f of touchees) {
          const L = etat.niveaux[f.id];
          L.niveau = Math.max(1, L.niveau - R.blessure.reculNiveauxALaReprise);
          L.ok = 0;
        }
        evt(etat, d, `Reprise après blessure (${R.zones[avant]}) : ${touchees.map((f) => f.nom).join(', ')} repartent un niveau plus bas`, e.id);
      }
      etat.blessures.push({ date: d, zone: e.zone });
      return evt(etat, d, e.zone ? `Mode blessure activé : ${R.zones[e.zone]}` : 'Mode blessure désactivé : reprise par paliers', e.id);
    }
    case 'voyage':
      etat.voyages.push({ date: d, actif: e.actif });
      return evt(etat, d, e.actif ? 'Mode voyage activé' : 'Mode voyage désactivé', e.id);
    case 'ajustementNiveau': {
      const L = etat.niveaux[e.famille];
      if (!L) return;
      L.niveau = Math.min(FAMILLE[e.famille].niveaux.length, Math.max(1, L.niveau + e.delta));
      L.ok = 0;
      return evt(etat, d, `Ajustement manuel : ${FAMILLE[e.famille].nom} au niveau ${L.niveau}`, e.id);
    }
    case 'col': {
      const col = R.cols.liste.find((c) => c.etape === e.etape);
      const min = col?.niveauMinimumToutesFamilles;
      const manquent = min ? R.familles.filter((f) => etat.niveaux[f.id].niveau < min).map((f) => f.nom) : [];
      const raison = manquent.length ? `niveau ${min} pas encore atteint en ${manquent.join(', ')}` : undefined;
      etat.cols.push({ etape: e.etape, date: d, valeurs: e.valeurs, entree: e.id, acceptee: !raison, raison });
      return evt(etat, d, raison ? `Test du col non accepté (${e.etape}) : ${raison}` : `Test du col validé : ${e.etape}`, e.id);
    }
    case 'boss':
      return enregistrerBoss(etat, d, e.valeurs, e.id);
    case 'modificateur': {
      const k = e.semaine + ':' + e.modif;
      if (etat.modifs[k]) return;
      etat.modifs[k] = true;
      etat.points += R.points.modificateurReleve;
      return evt(etat, d, `Modificateur relevé : +${R.points.modificateurReleve}`, e.id);
    }
  }
}

/** Recalcule tout l'état à partir du journal. Les entrées postérieures à `aujourdhui` sont ignorées. */
export function rejouer(journal: Entree[], aujourdhui: string): Etat {
  const etat = etatInitial(aujourdhui);
  for (const e of trierJournal(journal)) {
    if (e.date > aujourdhui) continue;
    etat.aujourdhui = e.date;
    try {
      appliquer(etat, e);
    } catch (err) {
      evt(etat, e.date, `Entrée ignorée (${e.type}) : ${(err as Error).message}`, e.id);
    }
  }
  etat.aujourdhui = aujourdhui;
  return etat;
}

// ---------------------------------------------------------------- grade, modificateurs, boss

export function grade(etat: Etat) {
  let m = 0;
  for (const f of R.familles) {
    const L = etat.niveaux[f.id];
    m += L.niveau - 1 + (L.niveau === f.niveaux.length && L.ok >= NEED ? 1 : 0);
  }
  let g = R.grades[0].nom;
  for (const x of R.grades) if (m >= x.aPartirDe) g = x.nom;
  const total = R.familles.reduce((s, f) => s + f.niveaux.length, 0);
  return { maitrises: m, grade: g, total };
}

export function modificateursDeLaSemaine(w: number) {
  let s = (w * 7919 + 17) % 2147483647;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pool = R.modificateurs.slice();
  const n = r() < 0.5 ? 1 : 2;
  const out = [];
  for (let i = 0; i < n; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

export const estSemaineDeBoss = (d: string) => indexSemaine(d) % R.bossToutesLesSemaines === R.bossToutesLesSemaines - 1;
