import { describe, expect, it } from 'vitest';
import { R } from './regles';
import { ajouterJours, jourSemaine } from './dates';
import {
  ciblePalier, etatInitial, exercicesPour, grade, idDeBase, jauge, meteoDuJour, planPour, rejouer, type Etat, type Log,
} from './moteur';
import { etatCarte, etatCols, limiteFraicheur } from './carte';
import { carnet } from './carnet';
import { chargeParSemaine, jaugeParJour } from './courbes';
import { avancer, nouvellePartie, saisir, simuler } from './simulation';
import { creerEntree } from './journal';

const veille = (d: string) => ajouterJours(d, -1);

function logDur(date: string): Log {
  return {
    entree: 'test', date, id: 'courseDure', nom: 'Course dure', int: 'dur', min: 40, met: 9.5, ressenti: 'normal',
    kcal: 0, charge: 380, prevue: 380, points: 38, carte: 380, horsProgramme: false, km: 0, dp: 0,
  };
}

/** Premier jour à partir de `de` dont la séance de base est `id`. */
function prochain(id: string, de: string): string {
  let d = de;
  for (let i = 0; i < 400; i++, d = ajouterJours(d, 1)) if (idDeBase(d) === id) return d;
  throw new Error('introuvable : ' + id);
}

describe('calendrier et plan', () => {
  it('suit la semaine type du chapitre 1 et ajoute la course dès le 4 janvier', () => {
    expect(idDeBase('2026-11-30')).toBe('renfo1');
    expect(idDeBase('2026-12-02')).toBe('mobilite');
    expect(idDeBase('2027-01-06')).toBe('course');
  });

  it('réduit le volume de 30 % la 4e semaine (semaine au camp)', () => {
    const e = etatInitial();
    const semaine4 = ajouterJours(R.debut, 21); // lundi de la 4e semaine
    const p = planPour(semaine4, e);
    expect(p.deload).toBe(true);
    expect(p.min).toBe(Math.round(45 * 0.7));
  });

  it('avant le départ, aucune séance n’est proposée', () => {
    expect(planPour('2026-11-27', etatInitial('2026-11-27')).avant).toBe(true);
  });

  it('calcule les cibles de palier', () => {
    expect(ciblePalier('3 × 15', 1, false)).toBe('3 × 15');
    expect(ciblePalier('3 × 15', 2, false)).toBe('3 × 17');
    expect(ciblePalier('3 × 8 par jambe', 3, true)).toBe('2 × 12 par jambe');
    expect(ciblePalier('3 × 45 s', 2, false)).toBe('3 × 55 s');
    expect(ciblePalier('15 min', 3, false)).toBe('17 min');
  });
});

describe('simulations du prototype', () => {
  it('semaine en surcharge après 4 semaines régulières : jauge orange ou rouge', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'parfait', 28);
    const avant = jauge(p.etat, veille(p.etat.aujourdhui));
    expect(avant.zone).toBe('vert');
    simuler(p, 'surcharge', 7);
    const g = jauge(p.etat, veille(p.etat.aujourdhui));
    expect(['orange', 'rouge']).toContain(g.zone);
  });

  it('82 semaines parfaites : on arrive au bout sans erreur et on progresse', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'parfait', 82 * 7);
    expect(p.etat.evenements.filter((e) => e.texte.startsWith('Entrée ignorée'))).toHaveLength(0);
    const g = grade(p.etat);
    expect(g.maitrises).toBeGreaterThanOrEqual(10);
    // le journal rejoué redonne exactement le même état
    const r = rejouer(p.journal, p.etat.aujourdhui);
    expect(r.points).toBe(p.etat.points);
    expect(r.niveaux).toEqual(p.etat.niveaux);
  });

  it('semaine moyenne : des séances manquées et adaptées, sans erreur', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'moyen', 42);
    expect(p.etat.logs.length).toBeGreaterThan(10);
    expect(Object.keys(p.etat.sauts).length).toBeGreaterThan(0);
  });
});

describe('plafond d’intensité', () => {
  it('une troisième séance dure dans la semaine est proposée en version facile', () => {
    const e: Etat = etatInitial('2027-12-01');
    const samedi = prochain('portage', '2027-11-08'); // chapitre 4 : portage lourd = séance dure
    expect(planPour(samedi, e, true).int).toBe('dur');
    e.logs.push(logDur(ajouterJours(samedi, -5)), logDur(ajouterJours(samedi, -4)));
    const p = planPour(samedi, e, true);
    expect(p.int).toBe('facile');
    expect(p.notes.join(' ')).toContain('Plafond');
  });

  it('une course dure au-delà du plafond devient une course facile', () => {
    const e: Etat = etatInitial();
    const mardi = prochain('courseDure', '2027-03-01');
    e.logs.push(logDur(veille(mardi)), logDur(veille(mardi)));
    const p = planPour(mardi, e, true);
    expect(p.id).toBe('course');
    expect(p.int).toBe('facile');
  });
});

describe('mode blessure', () => {
  it('genou : aucune course ni famille sollicitant le genou n’est proposée', () => {
    const p = nouvellePartie(R.debut);
    saisir(p, { type: 'blessure', zone: 'genou' });
    let d = R.debut;
    let vus = 0;
    while (d <= '2028-06-30') {
      const pl = planPour(d, p.etat, true);
      expect(R.typesDeSeance[pl.id].mode).not.toBe('run');
      expect(R.typesDeSeance[pl.id].zones).not.toContain('genou');
      if (pl.kind === 'renfo') {
        const ex = exercicesPour(pl.block, p.etat, d);
        for (const x of ex.liste) expect(R.familles.find((f) => f.id === x.fid)!.zoneSollicitee).not.toBe('genou');
        vus++;
      }
      d = ajouterJours(d, 1);
    }
    expect(vus).toBeGreaterThan(50);
  });

  it('à la reprise, les familles en pause repartent un niveau plus bas', () => {
    const p = nouvellePartie(R.debut);
    p.etat.niveaux.squat = { niveau: 3, ok: 4 };
    p.etat.niveaux.tirer = { niveau: 3, ok: 4 };
    saisir(p, { type: 'blessure', zone: 'genou' });
    avancer(p, 10);
    saisir(p, { type: 'blessure', zone: '' });
    expect(p.etat.niveaux.squat).toEqual({ niveau: 2, ok: 0 });
    expect(p.etat.niveaux.tirer).toEqual({ niveau: 3, ok: 4 });
  });
});

describe('repos déplaçable', () => {
  it('« Prendre mon repos aujourd’hui » échange avec le repos de la semaine', () => {
    const p = nouvellePartie(R.debut); // lundi, renfo 1 ; repos le vendredi
    saisir(p, { type: 'repos' });
    expect(planPour(R.debut, p.etat).kind).toBe('repos');
    expect(planPour(ajouterJours(R.debut, 4), p.etat).id).toBe('renfo1');
  });

  it('prévient quand un renfo tombe la veille d’une course dure', () => {
    const e = etatInitial();
    const mardi = prochain('courseDure', '2027-11-01'); // chapitre 4
    e.echanges[veille(mardi)] = 'renfo1';
    expect(planPour(veille(mardi), e).notes.join(' ')).toContain('demain');
  });
});

describe('maîtrise des niveaux', () => {
  it('9 réussites maîtrisent un niveau ; une réussite avec gêne > 3/10 ne compte pas', () => {
    const p = nouvellePartie(R.debut);
    let d = R.debut;
    const renfo = () => {
      while (planPour(d, p.etat).kind !== 'renfo' || planPour(d, p.etat).block !== 'F') d = ajouterJours(d, 1);
      const x = d;
      d = ajouterJours(d, 1);
      return x;
    };
    for (let i = 0; i < 8; i++)
      saisir(p, { type: 'seance', min: 45, ressenti: 'normal', coches: ['squat'], adaptee: false, gene: 2 }, renfo());
    expect(p.etat.niveaux.squat).toEqual({ niveau: 1, ok: 8 });
    saisir(p, { type: 'seance', min: 45, ressenti: 'normal', coches: ['squat'], adaptee: false, gene: 4 }, renfo());
    expect(p.etat.niveaux.squat).toEqual({ niveau: 1, ok: 8 });
    saisir(p, { type: 'seance', min: 45, ressenti: 'normal', coches: ['squat'], adaptee: false, gene: 3 }, renfo());
    expect(p.etat.niveaux.squat).toEqual({ niveau: 2, ok: 0 });
  });
});

describe('carte', () => {
  it('une semaine manquée ne fait pas reculer', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'parfait', 21);
    const avant = etatCarte(p.etat).position;
    avancer(p, 7);
    const apres = etatCarte(p.etat).position;
    expect(apres).toBeGreaterThanOrEqual(avant);
  });

  it('une version adaptée à la météo compte comme une séance complète', () => {
    const p = nouvellePartie(R.debut);
    const d = ajouterJours(R.debut, 1); // mardi : vélo facile
    saisir(p, { type: 'meteo', sommeil: 2, energie: 2, gene: 0, soiree: false }, d);
    expect(meteoDuJour(p.etat.meteo[d]).nom).toBe('Mauvais temps');
    const pl = planPour(d, p.etat, true);
    expect(pl.adaptee).not.toBeNull();
    saisir(p, { type: 'seance', min: pl.adaptee!.min, ressenti: 'normal', coches: [], adaptee: true }, d);
    const log = p.etat.logs[p.etat.logs.length - 1];
    expect(log.carte).toBe(Math.round(pl.min * pl.met));
    expect(log.charge).toBeLessThan(log.carte);
  });

  it('le volume seul ne franchit jamais un col non validé ; un col validé fait avancer', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'parfait', 140);
    const c = etatCarte(p.etat);
    expect(c.volume).toBeGreaterThan(91);
    expect(c.position).toBe(91);
    expect(c.auPiedDuCol?.etape).toBe('Karakoram Highway, Besham');
    for (const f of R.familles) if (p.etat.niveaux[f.id].niveau < 2) saisir(p, { type: 'ajustementNiveau', famille: f.id, delta: 1 });
    saisir(p, { type: 'col', etape: 'Karakoram Highway, Besham', valeurs: {} });
    saisir(p, { type: 'col', etape: 'Chilas', valeurs: {} });
    const c2 = etatCarte(p.etat);
    expect(c2.volume).toBeLessThan(180);
    expect(c2.position).toBe(180);
    expect(R.etapesCarte[c2.etape].nom).toBe('Chilas');
  });

  it('un test frais daté de plus de 10 semaines avant le départ n’est plus valide', () => {
    const limite = limiteFraicheur();
    const e = rejouer([creerEntree(ajouterJours(limite, -1), { type: 'col', etape: 'Camp 1', valeurs: {} })], '2028-06-01');
    expect(etatCarte(e).cols.find((c) => c.etape === 'Camp 1')!.valide).toBe(false);
    const e2 = rejouer([creerEntree(limite, { type: 'col', etape: 'Camp 1', valeurs: {} })], '2028-06-01');
    expect(etatCarte(e2).cols.find((c) => c.etape === 'Camp 1')!.valide).toBe(true);
  });
});

describe('séance hors programme', () => {
  it('répartit un week-end sur plusieurs jours, sans plafond de +20 %', () => {
    const p = nouvellePartie(ajouterJours(R.debut, 6)); // dimanche
    expect(jourSemaine(p.etat.aujourdhui)).toBe(6);
    saisir(p, { type: 'libre', activite: 'rando', min: 600, jours: 2, km: 30, dp: 1200, sac: 8, ressenti: 'normal', remplace: true });
    const logs = p.etat.logs;
    expect(logs).toHaveLength(2);
    expect(logs[0].date).toBe(ajouterJours(R.debut, 5));
    expect(logs[0].points).toBe(Math.round(logs[0].charge / 10));
  });
});

describe('cols : vérifications automatiques', () => {
  const BESHAM = 'Karakoram Highway, Besham';
  it('Besham n’est pas accepté tant qu’une famille est sous le niveau 2', () => {
    const p = nouvellePartie(R.debut);
    for (const f of R.familles.slice(1)) saisir(p, { type: 'ajustementNiveau', famille: f.id, delta: 1 });
    saisir(p, { type: 'col', etape: BESHAM, valeurs: { duree: 90 } });
    const col = etatCols(p.etat).find((c) => c.etape === BESHAM)!;
    expect(col.valide).toBe(false);
    expect(col.raison).toContain(R.familles[0].nom);
    saisir(p, { type: 'ajustementNiveau', famille: R.familles[0].id, delta: 1 });
    saisir(p, { type: 'col', etape: BESHAM, valeurs: { duree: 90 } });
    expect(etatCols(p.etat).find((c) => c.etape === BESHAM)!.valide).toBe(true);
  });

  it('un col franchi ne se referme pas après une reprise de blessure', () => {
    const p = nouvellePartie(R.debut);
    for (const f of R.familles) saisir(p, { type: 'ajustementNiveau', famille: f.id, delta: 1 });
    saisir(p, { type: 'col', etape: BESHAM, valeurs: {} });
    saisir(p, { type: 'blessure', zone: 'genou' });
    avancer(p, 3);
    saisir(p, { type: 'blessure', zone: '' });
    expect(p.etat.niveaux.squat.niveau).toBe(1);
    expect(etatCols(p.etat).find((c) => c.etape === BESHAM)!.valide).toBe(true);
  });

  it('le Sommet n’est valable que si le test frais du Camp 1 l’est encore', () => {
    const limite = limiteFraicheur();
    const sommet = (j: ReturnType<typeof creerEntree>[]) =>
      etatCols(rejouer(j, '2028-06-01')).find((c) => c.etape.startsWith('Sommet'))!;
    const s = creerEntree(ajouterJours(limite, 20), { type: 'col', etape: 'Sommet du Spantik, 7 027 m', valeurs: {} });
    expect(sommet([s]).valide).toBe(false);
    const campPerime = creerEntree(ajouterJours(limite, -1), { type: 'col', etape: 'Camp 1', valeurs: {} });
    expect(sommet([campPerime, s]).valide).toBe(false);
    const campFrais = creerEntree(limite, { type: 'col', etape: 'Camp 1', valeurs: {} });
    expect(sommet([campFrais, s]).valide).toBe(true);
  });
});

describe('carnet', () => {
  it('rédige une page par chapitre commencé, avec des chiffres cohérents', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'parfait', 100);
    const pages = carnet(p.journal, p.etat.aujourdhui);
    expect(pages).toHaveLength(2);
    expect(pages[0].termine).toBe(true);
    expect(pages[1].termine).toBe(false);
    const total = p.etat.logs.reduce((s, l) => s + l.charge, 0);
    expect(pages[0].charge + pages[1].charge).toBe(total);
    expect(pages[0].seances).toBeGreaterThan(50);
    expect(pages[0].texte[0]).toContain('séances du programme');
  });
});

describe('lot 3 : météo, modificateurs, boss, courbes', () => {
  it('la météo du jour suit le score (sommeil + énergie, moins gêne et soirée)', () => {
    expect(meteoDuJour({ sommeil: 4, energie: 4, gene: 0, soiree: false }).nom).toBe('Grand beau');
    expect(meteoDuJour({ sommeil: 4, energie: 3, gene: 0, soiree: false }).nom).toBe('Variable');
    expect(meteoDuJour({ sommeil: 4, energie: 4, gene: 5, soiree: false }).nom).toBe('Mauvais temps');
    expect(meteoDuJour({ sommeil: 2, energie: 3, gene: 5, soiree: true }).nom).toBe('Tempête');
  });

  it('par tempête, la version adaptée est une mobilité douce', () => {
    const p = nouvellePartie(R.debut);
    saisir(p, { type: 'meteo', sommeil: 1, energie: 1, gene: 0, soiree: false });
    expect(planPour(R.debut, p.etat, true).adaptee?.nom).toBe('Mobilité douce');
  });

  it('un modificateur relevé rapporte +20 une seule fois', () => {
    const p = nouvellePartie(R.debut);
    saisir(p, { type: 'modificateur', semaine: 0, modif: 'silence' });
    saisir(p, { type: 'modificateur', semaine: 0, modif: 'silence' });
    expect(p.etat.points).toBe(R.points.modificateurReleve);
  });

  it('boss : le premier sert de référence, vaincu si 3 tests sur 5 progressent', () => {
    const p = nouvellePartie(R.debut);
    const v = { endu: 4, portage: 15, force: 20, gainage: 40, mobi: 8 };
    saisir(p, { type: 'boss', valeurs: v });
    expect(p.etat.boss[0].reference).toBe(true);
    expect(p.etat.points).toBe(0);
    avancer(p, 42);
    saisir(p, { type: 'boss', valeurs: { ...v, endu: 4.5, portage: 16 } });
    expect(p.etat.boss[1].vaincu).toBe(false);
    avancer(p, 42);
    saisir(p, { type: 'boss', valeurs: { ...v, endu: 4.6, portage: 17, force: 25 } });
    expect(p.etat.boss[2].progres).toBe(3);
    expect(p.etat.boss[2].vaincu).toBe(true);
    expect(p.etat.points).toBe(R.points.bossVaincu);
  });

  it('les courbes reprennent exactement la charge enregistrée', () => {
    const p = nouvellePartie(R.debut);
    simuler(p, 'parfait', 35);
    const s = chargeParSemaine(p.etat, 12);
    expect(s).toHaveLength(7); // la semaine du premier week-end comprise
    expect(s.reduce((t, x) => t + x.charge, 0)).toBe(p.etat.logs.reduce((t, l) => t + l.charge, 0));
    const j = jaugeParJour(p.etat, 84);
    expect(j.filter((x) => x.ratio === null).length).toBe(R.jauge.calibrageJours - 1);
  });
});

describe('départ avancé au samedi 28 novembre', () => {
  it('la première séance est le portage du samedi, puis la mobilité longue du dimanche', () => {
    const e = etatInitial(R.premiereSeance);
    expect(planPour(ajouterJours(R.premiereSeance, -1), e).avant).toBe(true);
    expect(planPour('2026-11-28', e).id).toBe('portage');
    expect(planPour('2026-11-29', e).id).toBe('mobLongue');
    expect(planPour('2026-11-30', e).id).toBe('renfo1');
    expect(planPour('2026-11-28', e).deload).toBe(false);
  });

  it('le premier week-end compte sur la carte au prorata de ses deux jours', () => {
    const p = nouvellePartie(R.premiereSeance);
    simuler(p, 'parfait', 2);
    const c = etatCarte(p.etat);
    expect(c.volume).toBeGreaterThan(1.9);
    expect(c.volume).toBeLessThanOrEqual(2 * R.progression.plafondAvanceeCarte + 0.01);
    expect(carnet(p.journal, p.etat.aujourdhui)[0].seances).toBe(2);
  });
});
