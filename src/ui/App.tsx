import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { R } from '../engine/regles';
import { ecartJours } from '../engine/dates';
import { FournisseurJeu, useJeu } from './jeu';
import { Aujourdhui } from './screens/Aujourdhui';
import { Arbres } from './screens/Arbres';
import { Forme } from './screens/Forme';
import { Reglages } from './screens/Reglages';
import { Carte } from './screens/Carte';
import { Carnet } from './screens/Carnet';
import { Navigation, type Onglet } from './navigation';

const ONGLETS: [Onglet, string][] = [
  ['jour', "Aujourd'hui"],
  ['carte', 'Carte'],
  ['arbres', 'Arbres'],
  ['forme', 'Forme'],
  ['carnet', 'Carnet'],
];

function BandeauMiseAJour() {
  const {
    needRefresh: [aMettreAJour],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // vérifie s'il existe une nouvelle version toutes les heures
      if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    },
  });
  if (!aMettreAJour) return null;
  return (
    <div className="bandeau">
      <span>Nouvelle version disponible. Tes données sont conservées.</span>
      <button className="btn pri" onClick={() => updateServiceWorker(true)}>Recharger</button>
    </div>
  );
}

function Bandeaux({ aller }: { aller: (o: Onglet) => void }) {
  const { mode, alerte, journal, reglages, reglage, aujourdhui } = useJeu();
  const rappel = (() => {
    if (mode !== 'reel' || journal.length === 0) return false;
    if (reglages.rappelMasqueLe === aujourdhui) return false;
    const reference = (reglages.dernierExport as string) ?? journal.reduce((m, e) => (e.date < m ? e.date : m), journal[0].date);
    return ecartJours(reference, aujourdhui) >= R.sauvegarde.rappelExportJours;
  })();
  return (
    <>
      {mode === 'recette' && (
        <div className="bandeau recette">
          <span>Mode recette : bac à sable, tes vraies données ne sont pas touchées.</span>
          <button className="btn" onClick={() => aller('reglages')}>Gérer</button>
        </div>
      )}
      {alerte && <div className="bandeau alerte" role="alert">{alerte}</div>}
      {rappel && (
        <div className="bandeau">
          <span>Ça fait un mois : pense à exporter ta sauvegarde hors du téléphone.</span>
          <button className="btn pri" onClick={() => aller('reglages')}>Exporter</button>
          <button className="btn ghost" onClick={() => reglage('rappelMasqueLe', aujourdhui)}>Plus tard</button>
        </div>
      )}
    </>
  );
}

function Ecrans() {
  const [onglet, setOnglet] = useState<Onglet>('jour');
  const aller = (o: Onglet) => {
    setOnglet(o);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    document.title = 'Expédition Spantik';
  }, []);
  return (
    <Navigation.Provider value={aller}>
      <div className="app">
        <Bandeaux aller={aller} />
        <main>
          {onglet === 'jour' && <Aujourdhui />}
          {onglet === 'carte' && <Carte />}
          {onglet === 'arbres' && <Arbres />}
          {onglet === 'forme' && <Forme />}
          {onglet === 'carnet' && <Carnet />}
          {onglet === 'reglages' && <Reglages />}
        </main>
      </div>
      <nav>
        <div>
          {ONGLETS.map(([id, nom]) => (
            <button key={id} className={onglet === id ? 'on' : ''} aria-current={onglet === id ? 'page' : undefined} onClick={() => aller(id)}>
              {nom}
            </button>
          ))}
        </div>
      </nav>
    </Navigation.Provider>
  );
}

export function App() {
  return (
    <>
      <BandeauMiseAJour />
      <FournisseurJeu>
        <Ecrans />
      </FournisseurJeu>
    </>
  );
}
