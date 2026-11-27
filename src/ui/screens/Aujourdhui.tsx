import { useEffect, useMemo, useState } from 'react';
import { R, type Ressenti } from '../../engine/regles';
import { dateLongue, ecartJours, indexSemaine, lundiDe } from '../../engine/dates';
import { calculMET, estSemaineDeBoss, exercicesPour, faitLe, kcal, meteoDuJour, modificateursDeLaSemaine, planPour, type Version } from '../../engine/moteur';
import { useJeu } from '../jeu';
import { Entete } from '../components/Entete';
import { Fiche, type FicheOuverte } from '../components/Fiche';
import { etatCarte } from '../../engine/carte';
import { useAller } from '../navigation';

function AnnonceEtape() {
  const { etat, reglages, reglage } = useJeu();
  const aller = useAller();
  const c = useMemo(() => etatCarte(etat), [etat]);
  const vue = (reglages.etapeAnnoncee as number | undefined) ?? 0;
  if (c.etape <= vue) return null;
  const e = R.etapesCarte[c.etape];
  return (
    <section className="card annonce">
      <div className="mute">Nouvelle étape atteinte</div>
      <h2 style={{ margin: '4px 0 6px' }}>{e.nom}</h2>
      <p className="mute" style={{ margin: 0 }}>Jour {e.jour} de l'expédition. Le corps a fait le chemin, semaine après semaine.</p>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn" onClick={() => aller('carte')}>Voir la carte</button>
        <button className="btn ghost" onClick={() => reglage('etapeAnnoncee', c.etape)}>Continuer</button>
      </div>
    </section>
  );
}

const COULEURS_METEO = ['var(--good)', 'var(--ice)', 'var(--warn)', 'var(--bad)'];

function MeteoDuJour() {
  const { etat, aujourdhui: d, ajouter } = useJeu();
  const ci = etat.meteo[d];
  const [edition, setEdition] = useState(false);
  const [v, setV] = useState(ci ?? { sommeil: 4, energie: 4, gene: 0, soiree: false });
  useEffect(() => {
    setEdition(false);
    setV(etat.meteo[d] ?? { sommeil: 4, energie: 4, gene: 0, soiree: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);
  const m = meteoDuJour(ci);
  if (ci && !edition)
    return (
      <section className="card">
        <div className="row sp">
          <span className="wx"><span className="dot" style={{ background: COULEURS_METEO[m.rang] }} /> Météo du jour : {m.nom}</span>
          <button className="btn ghost" onClick={() => { setV(ci); setEdition(true); }}>Modifier</button>
        </div>
        <p className="mute" style={{ margin: '6px 0 0' }}>
          Sommeil {ci.sommeil}/5 · énergie {ci.energie}/5 · gêne {ci.gene}/10{ci.soiree ? ' · soirée la veille' : ''}
          {m.adaptee ? ' · une version adaptée de la séance t’est proposée' : ''}
        </p>
      </section>
    );
  const curseur = (cle: 'sommeil' | 'energie' | 'gene', nom: string, max: number, minimum: number) => (
    <label className="f">
      <span>{nom} : <b>{v[cle]}/{max}</b></span>
      <input type="range" min={minimum} max={max} value={v[cle]} onChange={(e) => setV({ ...v, [cle]: Number(e.target.value) })} />
    </label>
  );
  return (
    <section className="card">
      <h3>Météo du jour</h3>
      <p className="mute" style={{ margin: '4px 0 4px' }}>Facultatif : 10 secondes pour adapter la séance à ton état.</p>
      <div className="grid2">
        {curseur('sommeil', 'Sommeil', 5, 1)}
        {curseur('energie', 'Énergie', 5, 1)}
        {curseur('gene', 'Gêne dos ou genoux', 10, 0)}
        <label className="row" style={{ marginTop: 22, fontSize: 14 }}>
          <input type="checkbox" className="grande" checked={v.soiree} onChange={(e) => setV({ ...v, soiree: e.target.checked })} />
          Soirée la veille
        </label>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn pri" onClick={async () => { await ajouter({ type: 'meteo', ...v }); setEdition(false); }}>Valider la météo</button>
        {edition && <button className="btn ghost" onClick={() => setEdition(false)}>Annuler</button>}
      </div>
    </section>
  );
}

function Modificateurs() {
  const { etat, aujourdhui: d, ajouter, supprimer, journal } = useJeu();
  const w = indexSemaine(d);
  if (w < 0) return null;
  const mods = modificateursDeLaSemaine(w);
  return (
    <section className="card">
      <h3>Modificateurs de la semaine</h3>
      <p className="mute" style={{ margin: '4px 0 0' }}>Facultatifs : un petit défi pour varier, +{R.points.modificateurReleve} points chacun s'il est relevé avant dimanche.</p>
      {mods.map((m) => {
        const e = journal.find((x) => x.type === 'modificateur' && x.semaine === w && x.modif === m.id);
        const releve = !!etat.modifs[w + ':' + m.id];
        return (
          <div className="ex" key={m.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
            <span><b>{m.nom}</b><small className="mute" style={{ display: 'block' }}>{m.description}</small></span>
            {releve ? (
              <button className="btn ghost" onClick={() => e && supprimer(e.id)} aria-label={`Annuler : ${m.nom} relevé`}>Relevé ✓</button>
            ) : (
              <button className="btn" onClick={() => ajouter({ type: 'modificateur', semaine: w, modif: m.id })}>Relevé</button>
            )}
          </div>
        );
      })}
    </section>
  );
}

function SemaineDeBoss() {
  const { etat, aujourdhui: d } = useJeu();
  const aller = useAller();
  if (indexSemaine(d) < 0 || !estSemaineDeBoss(d)) return null;
  const fait = etat.boss.some((b) => b.date >= lundiDe(d));
  return (
    <section className="card annonce-boss">
      <h3>Semaine de boss</h3>
      <p className="mute" style={{ margin: '4px 0 8px' }}>
        {fait
          ? 'Boss affronté cette semaine. Rendez-vous dans six semaines.'
          : etat.boss.length
            ? `Cinq tests chiffrés à refaire quand tu veux cette semaine. Vaincu si au moins 3 progressent : +${R.points.bossVaincu} points.`
            : 'Premier boss : cinq tests chiffrés qui serviront de référence pour les suivants.'}
      </p>
      {!fait && <button className="btn pri" onClick={() => aller('forme')}>Affronter le boss</button>}
    </section>
  );
}

function ChoixRessenti({ valeur, choisir, nom }: { valeur: Ressenti; choisir: (r: Ressenti) => void; nom: string }) {
  return (
    <fieldset className="seg trois">
      <legend className="mute">Ressenti (facultatif)</legend>
      {(Object.keys(R.ressenti) as Ressenti[]).map((k) => (
        <label key={k} className={'btn centre' + (valeur === k ? ' on' : '')}>
          <input type="radio" name={nom} value={k} checked={valeur === k} onChange={() => choisir(k)} className="cache" />
          {R.ressenti[k][1]}
        </label>
      ))}
    </fieldset>
  );
}

const nombre = (s: string) => (s.trim() === '' ? 0 : Math.max(0, Number(s.replace(',', '.')) || 0));

function ChampsDistance({ mode, km, dp, sac, setKm, setDp, setSac }: {
  mode: string; km: string; dp: string; sac: string;
  setKm: (s: string) => void; setDp: (s: string) => void; setSac: (s: string) => void;
}) {
  if (mode === 'fixed') return null;
  return (
    <div className="grid2" style={{ marginTop: 12 }}>
      <label className="f">Distance (km, facultatif)<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="ex. 8" /></label>
      <label className="f">Dénivelé positif (m)<input inputMode="numeric" value={dp} onChange={(e) => setDp(e.target.value)} placeholder="0" /></label>
      {mode === 'walk' && <label className="f">Poids du sac (kg)<input inputMode="decimal" value={sac} onChange={(e) => setSac(e.target.value)} /></label>}
    </div>
  );
}

function CarteSeance() {
  const { etat, aujourdhui: d, ajouter, supprimer, journal } = useJeu();
  const pl = useMemo(() => planPour(d, etat, true), [d, etat]);
  const reposPris = journal.find((e) => e.type === 'repos' && e.date === d);
  const escaladeChoisie = journal.find((e) => e.type === 'escalade' && e.date === d);
  const [variante, setVariante] = useState<'prevue' | 'adaptee'>('prevue');
  const b: Version = variante === 'adaptee' && pl.adaptee ? pl.adaptee : pl;
  const ex = b.kind === 'renfo' ? exercicesPour(b.block, etat, d) : null;
  const [min, setMin] = useState(String(b.min));
  const [km, setKm] = useState('');
  const [dp, setDp] = useState('');
  const [sac, setSac] = useState(String(b.sac ?? 0));
  const [ressenti, setRessenti] = useState<Ressenti>('normal');
  const [gene, setGene] = useState(etat.meteo[d]?.gene ?? 0);
  const [coches, setCoches] = useState<string[]>([]);
  const [fiche, setFiche] = useState<FicheOuverte | null>(null);
  const [confirmeRepos, setConfirmeRepos] = useState(false);
  const geneMeteo = etat.meteo[d]?.gene;
  useEffect(() => {
    if (geneMeteo !== undefined) setGene(geneMeteo);
  }, [geneMeteo]);

  // nouvelle journée ou autre variante : on repart des valeurs prévues
  useEffect(() => {
    setMin(String(b.min));
    setSac(String(b.sac ?? 0));
    setKm('');
    setDp('');
    setCoches([]);
    setConfirmeRepos(false);
  }, [d, b.id, b.min, b.sac]);

  if (pl.avant) {
    const n = ecartJours(d, R.premiereSeance);
    return (
      <section className="card hero">
        <div className="mute">Avant le départ</div>
        <div className="big">J − {n}</div>
        <p>L'expédition part le <b>{dateLongue(R.premiereSeance)}</b>. D'ici là, tes séances hors programme comptent déjà pour la jauge et les points.</p>
      </section>
    );
  }
  if (pl.kind === 'repos')
    return (
      <section className="card hero">
        <div className="mute">Séance du jour</div>
        <div className="big">Repos</div>
        <p className="mute">Repos complet : c'est pendant la récupération que le corps se renforce. Une marche tranquille reste possible, rien de plus.</p>
        {pl.notes.map((n) => <p key={n} className="note">{n}</p>)}
        {reposPris && (
          <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => supprimer(reposPris.id)}>
            Annuler : finalement je m'entraîne aujourd'hui
          </button>
        )}
      </section>
    );

  const faits = etat.logs.filter((l) => l.date === d && !l.horsProgramme);
  if (faits.length || etat.sauts[d]) {
    const l = faits[0];
    const idEntree = l?.entree ?? etat.evenements.find((e) => e.date === d && e.texte.startsWith('Séance non faite'))?.entree;
    const messages = l ? etat.evenements.filter((e) => e.entree === l.entree && e.date === d).slice(1) : [];
    return (
      <section className="card hero">
        <div className="mute">Séance du jour</div>
        <div className="big">{l ? l.nom : pl.nom}</div>
        {l ? (
          <p>Faite : {l.min} min à {l.met} MET, charge {l.charge}, ≈ {l.kcal} kcal, <b>+{l.points} points</b>.</p>
        ) : (
          <p>Pas aujourd'hui. Aucune pénalité : l'expédition attend.</p>
        )}
        {messages.map((m, i) => <p key={i} className="note">{m.texte}</p>)}
        {idEntree && (
          <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => supprimer(idEntree)}>
            Annuler cette saisie
          </button>
        )}
      </section>
    );
  }

  const nMin = Math.max(1, Math.round(nombre(min)));
  const met = calculMET(b.mode, b.met, nMin, nombre(km), nombre(dp), nombre(sac));
  const f = R.ressenti[ressenti][0];
  const it = R.intensites[b.int];
  const remplacementEscalade = pl.id === R.progression.remplacementEscalade.remplace && !etat.echanges[d];
  const fait = () =>
    ajouter({
      type: 'seance', min: nMin, km: nombre(km) || undefined, dp: nombre(dp) || undefined,
      sac: b.mode === 'walk' ? nombre(sac) : undefined, ressenti, coches, adaptee: variante === 'adaptee' && !!pl.adaptee, gene,
    });

  return (
    <section className="card hero">
      <div className="mute">Séance du jour</div>
      <div className="big">{b.nom}</div>
      <p style={{ margin: '8px 0 0' }}>
        <span className={'tag int-' + b.int}>{it[0]}</span> <span className="mute">{it[1]}</span>
      </p>
      <p className="mute" style={{ margin: '6px 0 0' }}>{b.min} min · ≈ {b.met} MET · ≈ {kcal(b.met, b.min)} kcal</p>
      {pl.notes.map((n) => <p key={n} className="note">{n}</p>)}
      {pl.adaptee && (
        <div className="seg">
          <button className={'btn' + (variante === 'prevue' ? ' on' : '')} onClick={() => setVariante('prevue')}>
            Version prévue<br /><span className="mute">{pl.nom}, {pl.min} min</span>
          </button>
          <button className={'btn' + (variante === 'adaptee' ? ' on' : '')} onClick={() => setVariante('adaptee')}>
            Version adaptée<br /><span className="mute">{pl.adaptee.nom}, {pl.adaptee.min} min · +{R.meteo.bonusDecisionAlpiniste}</span>
          </button>
        </div>
      )}
      {ex && (
        <div style={{ marginTop: 10 }}>
          {ex.liste.map((e) => (
            <div className="ex" key={e.fid}>
              <input
                type="checkbox"
                aria-label={`Cible atteinte : ${e.nom}`}
                checked={coches.includes(e.fid)}
                onChange={(x) => setCoches((c) => (x.target.checked ? [...c, e.fid] : c.filter((y) => y !== e.fid)))}
              />
              <button className="lien-ex" onClick={() => setFiche({ fid: e.fid, niveauIndex: e.niveauIndex })}>
                {e.nom}
                <small>
                  {e.famille} · niveau {e.niveau} · <b>cible {e.cible}</b> · palier {e.palier}/3 · {e.ok}/{R.reussitesParNiveau}
                </small>
              </button>
              {e.voyage ? <span className="tag">{e.voyage === 'pdc' ? 'Version voyage' : 'Avec élastique'}</span> : <span className="tag fiche-tag" aria-hidden="true">Fiche</span>}
            </div>
          ))}
          {ex.enPause.length > 0 && <p className="note">En pause (mode blessure) : {ex.enPause.map((f) => f.nom).join(', ')}</p>}
          <p className="mute" style={{ margin: '6px 0 0' }}>
            Coche les exercices dont tu as atteint la cible. Touche un nom pour voir sa fiche. Trois réussites franchissent un palier, neuf maîtrisent le niveau.
          </p>
        </div>
      )}
      <div className="grid2" style={{ marginTop: 14 }}>
        <label className="f">Durée réelle (min)<input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>
      </div>
      <ChampsDistance mode={b.mode} km={km} dp={dp} sac={sac} setKm={setKm} setDp={setDp} setSac={setSac} />
      <ChoixRessenti valeur={ressenti} choisir={setRessenti} nom="s-ressenti" />
      <label className="f">
        <span>Gêne dos ou genoux aujourd'hui : <b>{gene}/10</b>{gene > R.geneMaxPourReussite && ex ? ' · les réussites ne compteront pas' : ''}</span>
        <input type="range" min={0} max={10} value={gene} onChange={(e) => setGene(Number(e.target.value))} />
      </label>
      <p className="mute" style={{ margin: '8px 0 0' }}>
        Calcul : {met} MET × {nMin} min{f !== 1 ? ' × ' + f : ''} = charge {Math.round(met * nMin * f)} · ≈ {kcal(met, nMin)} kcal
      </p>
      <p className="mute" style={{ margin: '8px 0 0' }}>Tu en as fait plus ? Augmente la durée ou la distance : le surplus rapporte jusqu'à +{Math.round(R.progression.bonusSurplusMax * 100)} %.</p>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn pri" onClick={fait}>Fait</button>
        <button className="btn" onClick={() => ajouter({ type: 'pasAujourdhui' })}>Pas aujourd'hui</button>
        {remplacementEscalade && (
          <button className="btn ghost" onClick={() => ajouter({ type: 'escalade' })}>Remplacer par l'escalade</button>
        )}
        {escaladeChoisie && (
          <button className="btn ghost" onClick={() => supprimer(escaladeChoisie.id)}>Revenir au renfo prévu</button>
        )}
        <button className={'btn ghost' + (confirmeRepos ? ' pri' : '')} onClick={() => (confirmeRepos ? ajouter({ type: 'repos' }) : setConfirmeRepos(true))}>
          {confirmeRepos ? 'Confirmer : repos aujourd’hui' : 'Prendre mon repos aujourd’hui'}
        </button>
      </div>
      {fiche && <Fiche ouverte={fiche} niveaux={etat.niveaux} corpsEntier={b.block === 'F'} fermer={() => setFiche(null)} />}
    </section>
  );
}

function CarteHorsProgramme() {
  const { etat, aujourdhui: d, ajouter } = useJeu();
  const [ouvert, setOuvert] = useState(false);
  const [activite, setActivite] = useState(R.seancesHorsProgramme[0].id);
  const [min, setMin] = useState('30');
  const [jours, setJours] = useState('1');
  const [km, setKm] = useState('');
  const [dp, setDp] = useState('');
  const [sac, setSac] = useState('0');
  const [ressenti, setRessenti] = useState<Ressenti>('normal');
  const [remplace, setRemplace] = useState(false);
  const [ok, setOk] = useState('');
  const ty = R.seancesHorsProgramme.find((x) => x.id === activite)!;
  const pl = planPour(d, etat);
  const peutRemplacer = !pl.avant && pl.kind !== 'repos' && !faitLe(etat, d);
  const n = Math.max(1, Math.min(14, Math.round(nombre(jours)) || 1));
  const total = Math.max(1, Math.round(nombre(min)));
  const met = calculMET(ty.mode, ty.met, total / n, nombre(km) / n, nombre(dp) / n, nombre(sac));
  const charge = Math.round(met * total * R.ressenti[ressenti][0]);

  if (!ouvert)
    return (
      <section className="card">
        <div className="row sp">
          <div>
            <h3>Séance hors programme</h3>
            <p className="mute" style={{ margin: '4px 0 0' }}>Vélo-taf, dynamo, rando, week-end : tout compte.</p>
          </div>
          <button className="btn" onClick={() => { setOuvert(true); setOk(''); }}>Ajouter</button>
        </div>
        {ok && <p className="note">{ok}</p>}
      </section>
    );
  const enregistrer = async () => {
    await ajouter({
      type: 'libre', activite, min: total, jours: n, km: nombre(km) || undefined, dp: nombre(dp) || undefined,
      sac: ty.mode === 'walk' ? nombre(sac) : undefined, ressenti, remplace: remplace && peutRemplacer,
    });
    setOk(`${ty.nom} enregistré : charge ${charge}, +${Math.round(charge / R.points.chargeDivisePar)} points.`);
    setOuvert(false);
    setRemplace(false);
  };
  return (
    <section className="card">
      <h3>Séance hors programme</h3>
      <div className="grid2" style={{ marginTop: 10 }}>
        <label className="f">Activité
          <select value={activite} onChange={(e) => setActivite(e.target.value)}>
            {R.seancesHorsProgramme.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
          </select>
        </label>
        <label className="f">Durée totale (min)<input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>
        <label className="f">Sur combien de jours<input inputMode="numeric" value={jours} onChange={(e) => setJours(e.target.value)} /></label>
      </div>
      <ChampsDistance mode={ty.mode} km={km} dp={dp} sac={sac} setKm={setKm} setDp={setDp} setSac={setSac} />
      <ChoixRessenti valeur={ressenti} choisir={setRessenti} nom="l-ressenti" />
      <p className="mute" style={{ margin: '8px 0 0' }}>Calcul : {met} MET{n > 1 ? ' par jour' : ''} · charge {charge} · ≈ {kcal(met, total)} kcal</p>
      {peutRemplacer && (
        <label className="row" style={{ marginTop: 12, fontSize: 15 }}>
          <input type="checkbox" className="grande" checked={remplace} onChange={(e) => setRemplace(e.target.checked)} />
          Elle remplace la séance prévue ({pl.nom})
        </label>
      )}
      {n > 1 && <p className="mute" style={{ margin: '8px 0 0' }}>La durée est répartie sur les {n} derniers jours, aujourd'hui compris.</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn pri" onClick={enregistrer}>Enregistrer</button>
        <button className="btn ghost" onClick={() => setOuvert(false)}>Annuler</button>
      </div>
    </section>
  );
}

export function Aujourdhui() {
  return (
    <>
      <Entete />
      <CarteSeance />
      <MeteoDuJour />
      <AnnonceEtape />
      <SemaineDeBoss />
      <Modificateurs />
      <CarteHorsProgramme />
    </>
  );
}
