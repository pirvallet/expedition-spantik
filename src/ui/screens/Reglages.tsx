import { useEffect, useRef, useState } from 'react';
import { dateCourte, dateLocale } from '../../engine/dates';
import { exporter, importer, restaurerCopie, type Copie } from '../../data/base';
import { useJeu } from '../jeu';
import type { Profil } from '../../engine/simulation';
import { R } from '../../engine/regles';
import { useAller } from '../navigation';
import { lireRecompenses } from './Carnet';

declare const __VERSION__: string;
declare const __DATE_BUILD__: string;

function telecharger(nom: string, texte: string) {
  const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function Sauvegarde() {
  const { db, journal, reglages, reglage, recharger, mode } = useJeu();
  const [msg, setMsg] = useState('');
  const [copies, setCopies] = useState<Copie[]>([]);
  const [aRestaurer, setARestaurer] = useState<number | null>(null);
  const fichier = useRef<HTMLInputElement>(null);
  const majCopies = () => db.copies.orderBy('id').reverse().toArray().then(setCopies);
  useEffect(() => {
    majCopies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, journal.length]);

  const nomFichier = `expedition-spantik-${mode === 'recette' ? 'recette-' : ''}${dateLocale()}.json`;
  const exporterFichier = async (partager: boolean) => {
    const texte = JSON.stringify(await exporter(db), null, 1);
    const f = new File([texte], nomFichier, { type: 'application/json' });
    if (partager && navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f], title: 'Sauvegarde Expédition Spantik' });
      } catch {
        return;
      }
    } else telecharger(nomFichier, texte);
    await reglage('dernierExport', dateLocale());
    setMsg(`Sauvegarde créée : ${nomFichier}. Garde-la hors du téléphone (Drive, mail…).`);
  };
  const importerFichier = async (f: File) => {
    try {
      const d = await importer(db, JSON.parse(await f.text()));
      await recharger();
      setMsg(`Sauvegarde importée : ${d.journal.length} saisies. Une copie de tes données d'avant a été gardée ci-dessous.`);
    } catch (e) {
      setMsg(`Import impossible : ${(e as Error).message}. Tes données n'ont pas été modifiées.`);
    }
  };
  const dernier = reglages.dernierExport as string | undefined;
  const peutPartager = typeof navigator !== 'undefined' && !!navigator.canShare;

  return (
    <section className="card">
      <h3>Sauvegarde</h3>
      <p className="mute" style={{ margin: '4px 0 10px' }}>
        Tes données vivent sur ce téléphone. Exporte-les une fois par mois et garde le fichier ailleurs (Drive, mail).
        {dernier ? ` Dernier export : ${dateCourte(dernier)} ${dernier.slice(0, 4)}.` : ' Aucun export pour l’instant.'}
      </p>
      <div className="row">
        {peutPartager && <button className="btn pri" onClick={() => exporterFichier(true)}>Exporter et partager</button>}
        <button className={'btn' + (peutPartager ? '' : ' pri')} onClick={() => exporterFichier(false)}>Télécharger la sauvegarde</button>
        <button className="btn" onClick={() => fichier.current?.click()}>Importer une sauvegarde</button>
        <input
          ref={fichier}
          type="file"
          accept="application/json,.json"
          className="cache"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importerFichier(f);
            e.target.value = '';
          }}
        />
      </div>
      {msg && <p className="note">{msg}</p>}
      <h3 style={{ marginTop: 16 }}>Copies automatiques</h3>
      <p className="mute" style={{ margin: '4px 0 6px' }}>L'appli en fait une avant chaque mise à jour du format des données et avant chaque import.</p>
      {copies.length === 0 && <p className="mute">Aucune pour l'instant.</p>}
      {copies.map((c) => (
        <div className="log" key={c.id}>
          <div className="row sp">
            <span>{new Date(c.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · {c.raison}</span>
            <span className="mute">{c.contenu.journal.length} saisies</span>
          </div>
          {aRestaurer === c.id ? (
            <div className="row" style={{ marginTop: 6 }}>
              <button className="btn" onClick={async () => { await restaurerCopie(db, c.id!); await recharger(); setARestaurer(null); setMsg('Copie restaurée. Tes données d’avant ont elles-mêmes été copiées.'); }}>Confirmer la restauration</button>
              <button className="btn ghost" onClick={() => setARestaurer(null)}>Annuler</button>
            </div>
          ) : (
            <button className="btn-lien" onClick={() => setARestaurer(c.id!)}>Restaurer cette copie</button>
          )}
        </div>
      ))}
    </section>
  );
}

function Recette() {
  const { mode, changerMode, recette, etat, aujourdhui } = useJeu();
  const [confirme, setConfirme] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const lancer = async (f: () => Promise<void>) => {
    setOccupe(true);
    try {
      await f();
    } finally {
      setOccupe(false);
    }
  };
  if (mode === 'reel')
    return (
      <section className="card">
        <h3>Recette</h3>
        <p className="mute" style={{ margin: '4px 0 10px' }}>
          Un bac à sable pour essayer l'appli : avancer le temps, simuler des semaines. Il utilise des données séparées : tes vraies saisies ne sont jamais touchées.
        </p>
        <button className="btn" onClick={() => changerMode('recette')}>Entrer en mode recette</button>
      </section>
    );
  const sims: [Profil, number, string][] = [
    ['parfait', 7, 'Semaine parfaite'],
    ['moyen', 7, 'Semaine moyenne'],
    ['surcharge', 7, 'Semaine en surcharge'],
    ['moyen', 42, '6 semaines moyennes'],
  ];
  return (
    <>
      <section className="card hero">
        <div className="mute">Mode recette</div>
        <div className="big">Avancer le temps</div>
        <p className="mute" style={{ margin: '6px 0 10px' }}>Date simulée : {aujourdhui}. Les simulations remplissent le journal comme un vrai usage.</p>
        <div className="row">
          <button className="btn" disabled={occupe} onClick={() => lancer(() => recette.avancer(1))}>+1 jour</button>
          <button className="btn" disabled={occupe} onClick={() => lancer(() => recette.avancer(7))}>+7 jours</button>
          <button className="btn" disabled={occupe} onClick={() => lancer(() => recette.avancer(-1))}>−1 jour</button>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          {sims.map(([p, n, nom]) => (
            <button key={nom} className="btn" disabled={occupe} onClick={() => lancer(() => recette.simuler(p, n))}>{nom}</button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn" disabled={occupe} onClick={() => lancer(recette.copierMesDonnees)}>Partir d'une copie de mes vraies données</button>
          <button className={'btn' + (confirme ? ' pri' : '')} disabled={occupe} onClick={() => (confirme ? lancer(recette.vider).then(() => setConfirme(false)) : setConfirme(true))}>
            {confirme ? 'Confirmer la remise à zéro du bac à sable' : 'Remettre le bac à sable à zéro'}
          </button>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn pri" onClick={() => changerMode('reel')}>Revenir à mes vraies données</button>
        </div>
      </section>
      <section className="card">
        <h3>Journal des règles</h3>
        <p className="mute" style={{ margin: '4px 0 6px' }}>Chaque règle déclenchée laisse une trace ici, de la plus récente à la plus ancienne.</p>
        {etat.evenements.slice(-80).reverse().map((e, i) => (
          <div className="log" key={i}><b>{dateCourte(e.date)}</b> · {e.texte}</div>
        ))}
      </section>
    </>
  );
}

function RecompensesSaisie() {
  const { reglages, reglage } = useJeu();
  const actuel = lireRecompenses(reglages);
  const [achats, setAchats] = useState<Record<string, string>>(actuel.achats);
  const [soirees, setSoirees] = useState(actuel.soirees.join('\n'));
  const [msg, setMsg] = useState('');
  const enregistrer = async () => {
    const propres = Object.fromEntries(Object.entries(achats).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    await reglage('recompenses', { achats: propres, soirees: soirees.split('\n').map((s) => s.trim()).filter(Boolean) });
    setMsg('Récompenses enregistrées.');
  };
  return (
    <section className="card">
      <h3>Récompenses</h3>
      <p className="mute" style={{ margin: '4px 0 6px' }}>
        Choisis-les à l'avance : un achat de matériel débloqué à la fin de chaque chapitre, et les soirées que débloqueront les boss vaincus.
      </p>
      {R.chapitres.map((c) => (
        <label className="f" key={c.id}>
          Fin du chapitre {c.id} · {c.name}
          <input type="text" value={achats[String(c.id)] ?? ''} placeholder="ex. une frontale, des bâtons…" onChange={(e) => { setAchats({ ...achats, [String(c.id)]: e.target.value }); setMsg(''); }} />
        </label>
      ))}
      <label className="f">
        Soirées (une par ligne)
        <textarea value={soirees} rows={4} placeholder={'Bonne table\nConcert\nComedy club'} onChange={(e) => { setSoirees(e.target.value); setMsg(''); }} />
      </label>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn pri" onClick={enregistrer}>Enregistrer</button>
        {msg && <span className="mute">{msg}</span>}
      </div>
    </section>
  );
}

export function Reglages() {
  const aller = useAller();
  const [persistant, setPersistant] = useState<boolean | null>(null);
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersistant).catch(() => setPersistant(null));
  }, []);
  return (
    <>
      <header className="top">
        <button className="btn-retour" onClick={() => aller('jour')}>← Retour</button>
        <h1>Réglages</h1>
      </header>
      <Recette />
      <Sauvegarde />
      <RecompensesSaisie />
      <section className="card">
        <h3>À propos</h3>
        <p className="mute" style={{ margin: '4px 0 0' }}>
          Version {__VERSION__} du {__DATE_BUILD__}.
          {persistant === true && ' Stockage protégé : le téléphone ne supprimera pas tes données pour faire de la place.'}
          {persistant === false && ' Installe l’appli sur l’écran d’accueil pour que le téléphone protège tes données.'}
        </p>
      </section>
    </>
  );
}
