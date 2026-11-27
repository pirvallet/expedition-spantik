// Accès typé au fichier de règles. Aucune valeur de réglage n'est écrite ailleurs.
import brut from '../config/regles.json';

export type Intensite = 'facile' | 'modere' | 'dur';
export type Ressenti = 'facile' | 'normal' | 'dur';
export type Mode = 'fixed' | 'walk' | 'run';

export interface TypeSeance {
  name: string;
  min: number;
  met: number;
  mode: Mode;
  kind: 'renfo' | 'cardio' | 'repos';
  block?: 'F' | 'M';
  int: Intensite;
  zones: string[];
  sac?: number;
  desc?: string;
}

export interface Niveau {
  nom: string;
  cible: string;
  poidsDuCorps: boolean;
}

export interface Famille {
  id: string;
  nom: string;
  bloc: 'A' | 'B' | 'M';
  zoneSollicitee: string;
  niveaux: Niveau[];
}

export interface Chapitre {
  id: number;
  name: string;
  from: string;
  to: string;
}

export interface ActiviteLibre {
  id: string;
  nom: string;
  met: number;
  mode: Mode;
}

export interface DureeProgressive {
  base: number;
  parSemaine?: number;
  parSemaineDeChapitre?: number;
  max: number | Record<string, number>;
}

export interface Col {
  etape: string;
  test: string[];
  frais: boolean;
  /** le test n'est accepté que si toutes les familles ont au moins ce niveau */
  niveauMinimumToutesFamilles?: number;
  /** valable seulement si tous les autres tests « frais » le sont encore */
  exigeTestsFraisValides?: boolean;
}

export interface Regles {
  debut: string;
  /** premier jour du programme (peut précéder le lundi « debut ») */
  premiereSeance: string;
  poidsKg: number;
  reussitesParNiveau: number;
  reussitesParPalier: number;
  geneMaxPourReussite: number;
  paliers: {
    repetitions: number[];
    secondes: number[];
    minutes: number[];
    metres: number[];
    seriesCorpsEntier: number;
  };
  zones: Record<string, string>;
  blessure: {
    remplacement: string;
    dureeMinimum: number;
    facteurDuree: number;
    reculNiveauxALaReprise: number;
  };
  jauge: {
    fenetreAigueJours: number;
    fenetreChroniqueJours: number;
    calibrageJours: number;
    zones: { basSous: number; orangeAuDessus: number; rougeAuDessus: number };
    allegementZoneRouge: number;
  };
  progression: {
    semaineAuCampToutesLes: number;
    reductionSemaineAuCamp: number;
    bonusSurplusMax: number;
    plafondSeancesDuresParSemaine: number;
    plafondAvanceeCarte: number;
    dureesProgressives: Record<string, DureeProgressive>;
    changementsDates: { chapitre: number; aPartirDu: string; jourSemaine: number; type: string; note: string }[];
    portageLourd: { type: string; aPartirDuChapitre: number; intensite: Intensite };
    versionFacileAuPlafond: Record<string, { type: string; dureeMinimum: number }>;
    durGroupe: { renfoInterditLaVeilleDe: string[] };
    remplacementEscalade: { remplace: string; par: string };
  };
  meteo: {
    seuils: { min: number; nom: string; facteur: number; remplacement?: { type: string; nom: string; min: number } }[];
    bonusDecisionAlpiniste: number;
    penaliteGene: number;
    penaliteSoiree: number;
  };
  points: {
    chargeDivisePar: number;
    nouveaute: number;
    palier: number;
    niveauMaitrise: number;
    modificateurReleve: number;
    bossVaincu: number;
  };
  bossToutesLesSemaines: number;
  chapitres: Chapitre[];
  semainesTypes: Record<string, string[]>;
  typesDeSeance: Record<string, TypeSeance>;
  intensites: Record<Intensite, [string, string, string]>;
  ressenti: Record<Ressenti, [number, string]>;
  seancesHorsProgramme: ActiviteLibre[];
  familles: Famille[];
  etapesCarte: { nom: string; jour: number }[];
  modificateurs: { id: string; nom: string; description: string }[];
  testsBoss: { id: string; nom: string; unite: string }[];
  grades: { aPartirDe: number; nom: string }[];
  cols: { fraicheurSemainesAvantDepart: number; depart: string; liste: Col[] };
  sauvegarde: { rappelExportJours: number; copiesAutomatiquesGardees: number };
}

export const R = brut as unknown as Regles;

export const FAMILLE: Record<string, Famille> = Object.fromEntries(R.familles.map((f) => [f.id, f]));
