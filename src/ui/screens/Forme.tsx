import { useMemo, useState } from 'react';
import { R } from '../../engine/regles';
import { dateCourte } from '../../engine/dates';
import { estSemaineDeBoss, jauge, voyageLe, zoneLe } from '../../engine/moteur';
import { chargeParSemaine, jaugeParJour, seriesBoss } from '../../engine/courbes';
import { BarresCharge, LigneJauge, PetiteCourbe } from '../components/Courbes';
import { useJeu } from '../jeu';
import { Entete } from '../components/Entete';

const ZONES_JAUGE = {
  bas: ['Sous-charge', 'var(--ice)'],
  vert: ['Zone verte', 'var(--good)'],
  orange: ['Zone orange : tu montes vite, écoute ton corps', 'var(--warn)'],
  rouge: ['Zone rouge : mal aigu des montagnes, la séance suivante est allégée', 'var(--bad)'],
} as const;

function Boss() {
  const { etat, aujourdhui, ajouter, supprimer } = useJeu();
  const dernier = etat.boss[etat.boss.length - 1];
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(R.testsBoss.map((t) => [t.id, dernier ? String(dernier.valeurs[t.id] ?? '') : ''])),
  );
  const [aSupprimer, setASupprimer] = useState<string | null>(null);
  const complet = R.testsBoss.every((t) => vals[t.id]?.trim());
  const enregistrer = async () => {
    const valeurs = Object.fromEntries(R.testsBoss.map((t) => [t.id, Number(vals[t.id].replace(',', '.')) || 0]));
    await ajouter({ type: 'boss', valeurs });
  };
  const series = seriesBoss(etat);
  return (
    <section className="card" id="boss">
      <h3>Boss{estSemaineDeBoss(aujourdhui) ? ' de la semaine' : ''}</h3>
      <p className="mute" style={{ margin: '4px 0 10px' }}>
        Toutes les {R.bossToutesLesSemaines} semaines, cinq tests chiffrés.{' '}
        {dernier
          ? `Vaincu si au moins 3 tests sur ${R.testsBoss.length} progressent par rapport au précédent : +${R.points.bossVaincu} points.`
          : 'Le premier sert de référence : les suivants se compareront à lui.'}
      </p>
      <div className="grid2">
        {R.testsBoss.map((t) => (
          <label className="f" key={t.id}>
            {t.nom}
            <input inputMode="decimal" value={vals[t.id]} onChange={(e) => setVals({ ...vals, [t.id]: e.target.value })} />
            <span className="mute" style={{ fontWeight: 400 }}>{t.unite}{dernier ? ` (dernier : ${String(dernier.valeurs[t.id]).replace('.', ',')})` : ''}</span>
          </label>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn pri" disabled={!complet} onClick={enregistrer}>Enregistrer le boss</button>
        {!complet && <span className="mute">Remplis les cinq tests.</span>}
      </div>
      {etat.boss.length > 0 && (
        <>
          <h3 style={{ marginTop: 16 }}>Progression</h3>
          <div className="multiples">
            {series.map((s) => <PetiteCourbe key={s.id} nom={s.nom} unite={s.unite} points={s.points} />)}
          </div>
          {etat.boss.slice().reverse().map((b) => (
            <div className="log" key={b.entree}>
              <div className="row sp">
                <span>{dateCourte(b.date)} · {b.reference ? 'référence' : b.vaincu ? `vaincu (${b.progres}/5)` : `pas encore (${b.progres}/5)`}</span>
                {aSupprimer === b.entree ? (
                  <span className="row">
                    <button className="btn" onClick={() => { supprimer(b.entree); setASupprimer(null); }}>Supprimer</button>
                    <button className="btn ghost" onClick={() => setASupprimer(null)}>Garder</button>
                  </span>
                ) : (
                  <button className="btn-lien" onClick={() => setASupprimer(b.entree)}>Corriger</button>
                )}
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

function Courbes() {
  const { etat } = useJeu();
  const semaines = useMemo(() => chargeParSemaine(etat, 12), [etat]);
  const jours = useMemo(() => jaugeParJour(etat, 84), [etat]);
  return (
    <section className="card">
      <h3>Charge par semaine</h3>
      <p className="mute" style={{ margin: '4px 0 0' }}>Les 12 dernières semaines. Touche une barre pour lire sa valeur.</p>
      <BarresCharge points={semaines} />
      <h3 style={{ marginTop: 14 }}>Jauge sur 12 semaines</h3>
      <LigneJauge points={jours} />
    </section>
  );
}

export function Forme() {
  const { etat, aujourdhui, ajouter, supprimer, journal } = useJeu();
  const [aSupprimer, setASupprimer] = useState<string | null>(null);
  const g = jauge(etat, aujourdhui);
  const Z = R.jauge.zones;
  const MAX = 2;
  const pos = Math.min(100, (g.ratio / MAX) * 100);
  const zl = ZONES_JAUGE[g.zone];
  const zone = zoneLe(etat, aujourdhui);
  const voyage = voyageLe(etat, aujourdhui);
  const derniers = etat.logs.slice(-20).reverse();
  const largeur = (a: number, b: number) => `${((b - a) / MAX) * 100}%`;

  return (
    <>
      <Entete />
      <section className="card hero">
        <div className="mute">Jauge de forme</div>
        <div className="big">{g.calibrage ? 'Calibrage' : g.ratio.toFixed(2).replace('.', ',')}</div>
        <p style={{ margin: '4px 0 0' }}>
          <span className="dot" style={{ background: zl[1] }} />{' '}
          {g.calibrage ? `${Math.max(0, g.jours)}/${R.jauge.calibrageJours} jours d'historique, la jauge sera fiable ensuite` : zl[0]}
        </p>
        <div className="gwrap">
          <div className="gbar">
            <i style={{ width: largeur(0, Z.basSous), background: 'var(--ice)' }} />
            <i style={{ width: largeur(Z.basSous, Z.orangeAuDessus), background: 'var(--good)' }} />
            <i style={{ width: largeur(Z.orangeAuDessus, Z.rougeAuDessus), background: 'var(--warn)' }} />
            <i style={{ width: largeur(Z.rougeAuDessus, MAX), background: 'var(--bad)' }} />
          </div>
          {!g.calibrage && <div className="gmark" style={{ left: `calc(${pos}% - 2px)` }} />}
        </div>
        <div className="graduations mute">
          {[0, Z.basSous, Z.orangeAuDessus, Z.rougeAuDessus, MAX].map((v, i, t) => (
            <span key={v} style={{ left: `${(v / MAX) * 100}%`, transform: i === 0 ? 'none' : i === t.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)' }}>
              {String(v).replace('.', ',')}
            </span>
          ))}
        </div>
        <p className="mute">
          Charge moyenne : {Math.round(g.aigue)} par jour sur {R.jauge.fenetreAigueJours} jours, {Math.round(g.chronique)} sur {R.jauge.fenetreChroniqueJours} jours.
          La jauge compare ces deux moyennes : au-dessus de {String(Z.orangeAuDessus).replace('.', ',')}, tu montes plus vite que ce à quoi ton corps est habitué.
        </p>
      </section>

      <Courbes />
      <Boss />

      <section className="card">
        <h3>Mode blessure</h3>
        <p className="mute" style={{ margin: '4px 0 8px' }}>
          Les familles qui sollicitent la zone sont mises en pause sans perdre leur niveau, et les séances qui la sollicitent passent en vélo facile.
          À la reprise, ces familles repartent {R.blessure.reculNiveauxALaReprise} niveau plus bas.
        </p>
        <label className="f">Zone touchée
          <select value={zone} onChange={(e) => ajouter({ type: 'blessure', zone: e.target.value })}>
            {Object.entries(R.zones).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </section>

      <section className="card">
        <div className="row sp">
          <h3>Mode voyage</h3>
          <button className={'btn' + (voyage ? ' pri' : '')} onClick={() => ajouter({ type: 'voyage', actif: !voyage })} aria-pressed={voyage}>
            {voyage ? 'Activé' : 'Désactivé'}
          </button>
        </div>
        <p className="mute" style={{ margin: '6px 0 0' }}>Sans matériel : chaque exercice passe à sa variante au poids du corps ou à l'élastique. La course et la marche continuent.</p>
      </section>

      <section className="card">
        <h3>Dernières séances</h3>
        {derniers.length === 0 && <p className="mute">Aucune séance pour l'instant.</p>}
        {derniers.map((l, i) => {
          const e = journal.find((x) => x.id === l.entree);
          return (
            <div className="log" key={l.entree + l.date + i}>
              <div className="row sp">
                <span>{dateCourte(l.date)} · {l.nom}</span>
                <span>{l.min} min × {l.met} MET = <b>{l.charge}</b> · +{l.points}</span>
              </div>
              {e && (aSupprimer === l.entree ? (
                <div className="row" style={{ marginTop: 6 }}>
                  <span className="mute">Supprimer cette saisie ?</span>
                  <button className="btn" onClick={() => { supprimer(l.entree); setASupprimer(null); }}>Supprimer</button>
                  <button className="btn ghost" onClick={() => setASupprimer(null)}>Garder</button>
                </div>
              ) : (
                <button className="btn-lien" onClick={() => setASupprimer(l.entree)}>Corriger une erreur</button>
              ))}
            </div>
          );
        })}
      </section>
    </>
  );
}
