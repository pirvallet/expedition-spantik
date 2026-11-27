// Courbes en SVG, sans bibliothèque (l'appli doit marcher hors ligne).
// Une seule échelle par graphique ; touche une barre ou un point pour lire la valeur.
import { useState } from 'react';
import { R } from '../../engine/regles';
import { dateCourte } from '../../engine/dates';
import type { PointJauge, PointSemaine } from '../../engine/courbes';

const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
const virgule = (n: number) => String(n).replace('.', ',');

/** Barre dont seul le haut est arrondi, posée sur la ligne de base. */
function barre(x: number, y: number, w: number, h: number, r = 4) {
  if (h <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

export function BarresCharge({ points }: { points: PointSemaine[] }) {
  const [sel, setSel] = useState(points.length - 1);
  if (points.length === 0) return <p className="mute">Les courbes apparaîtront après la première semaine.</p>;
  const W = 320, H = 150, G = 34, B = 18, T = 8;
  const max = Math.max(1, ...points.map((p) => Math.max(p.charge, p.prevue))) * 1.1;
  const pas = (W - G) / points.length;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const graduations = [0, max / 2, max].map((v) => Math.round(v / 100) * 100);
  const p = points[Math.min(sel, points.length - 1)];
  return (
    <figure className="courbe">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Charge réalisée et prévue par semaine">
        {graduations.map((v) => (
          <g key={v}>
            <line x1={G} x2={W} y1={y(v)} y2={y(v)} className="grille" />
            <text x={G - 4} y={y(v) + 4} className="axe" textAnchor="end">{nf(v)}</text>
          </g>
        ))}
        {points.map((pt, i) => {
          const x = G + i * pas + 1;
          const w = Math.max(2, pas - 2);
          return (
            <g key={pt.lundi} onClick={() => setSel(i)} className={i === sel ? 'sel' : ''}>
              <rect x={G + i * pas} y={0} width={pas} height={H} fill="transparent" />
              <path d={barre(x, y(pt.charge), w, y(0) - y(pt.charge))} className="barre-charge" />
              {pt.prevue > 0 && <line x1={x} x2={x + w} y1={y(pt.prevue)} y2={y(pt.prevue)} className="repere-prevu" />}
            </g>
          );
        })}
        <text x={G} y={H - 4} className="axe">{dateCourte(points[0].lundi)}</text>
        <text x={W} y={H - 4} className="axe" textAnchor="end">{dateCourte(points[points.length - 1].lundi)}</text>
      </svg>
      <figcaption>
        <span className="legende"><i className="pastille-charge" /> réalisée</span>
        <span className="legende"><i className="pastille-prevue" /> prévue</span>
        <span className="lecture">Semaine du {dateCourte(p.lundi)} : <b>{nf(p.charge)}</b> sur {nf(p.prevue)} prévus</span>
      </figcaption>
    </figure>
  );
}

export function LigneJauge({ points }: { points: PointJauge[] }) {
  const valides = points.filter((p) => p.ratio !== null);
  const [sel, setSel] = useState<number | null>(null);
  if (valides.length < 2) return <p className="mute">La courbe de la jauge apparaîtra après les {R.jauge.calibrageJours} jours de calibrage.</p>;
  const W = 320, H = 140, G = 34, B = 18, T = 8, MAX = 2;
  const Z = R.jauge.zones;
  const pas = (W - G) / Math.max(1, points.length - 1);
  const x = (i: number) => G + i * pas;
  const y = (v: number) => T + (H - T - B) * (1 - Math.min(v, MAX) / MAX);
  let d = '';
  points.forEach((p, i) => {
    if (p.ratio === null) return;
    const prec = points[i - 1];
    d += `${!prec || prec.ratio === null ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.ratio).toFixed(1)} `;
  });
  const iSel = sel ?? points.length - 1;
  const pSel = points[iSel];
  const zones: [number, number, string][] = [
    [0, Z.basSous, 'var(--ice)'],
    [Z.basSous, Z.orangeAuDessus, 'var(--good)'],
    [Z.orangeAuDessus, Z.rougeAuDessus, 'var(--warn)'],
    [Z.rougeAuDessus, MAX, 'var(--bad)'],
  ];
  return (
    <figure className="courbe">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Évolution de la jauge de forme">
        {zones.map(([a, b, c]) => <rect key={a} x={G} width={W - G} y={y(b)} height={y(a) - y(b)} fill={c} opacity={0.18} />)}
        {[Z.basSous, Z.orangeAuDessus, Z.rougeAuDessus].map((v) => (
          <text key={v} x={G - 4} y={y(v) + 4} className="axe" textAnchor="end">{virgule(v)}</text>
        ))}
        <path d={d} className="ligne-jauge" />
        {pSel.ratio !== null && <circle cx={x(iSel)} cy={y(pSel.ratio)} r={4.5} className="point-jauge" />}
        {points.map((p, i) => (
          <rect key={p.date} x={x(i) - pas / 2} y={0} width={pas} height={H} fill="transparent" onClick={() => setSel(i)} />
        ))}
        <text x={G} y={H - 4} className="axe">{dateCourte(points[0].date)}</text>
        <text x={W} y={H - 4} className="axe" textAnchor="end">{dateCourte(points[points.length - 1].date)}</text>
      </svg>
      <figcaption>
        <span className="lecture">{dateCourte(pSel.date)} : {pSel.ratio === null ? 'calibrage' : <b>{virgule(pSel.ratio)}</b>}</span>
      </figcaption>
    </figure>
  );
}

export function PetiteCourbe({ nom, unite, points }: { nom: string; unite: string; points: { date: string; valeur: number }[] }) {
  const W = 150, H = 64, M = 8;
  const vals = points.map((p) => p.valeur);
  const min = Math.min(...vals), max = Math.max(...vals);
  const etendue = max - min || 1;
  const x = (i: number) => M + (points.length > 1 ? (i * (W - 2 * M)) / (points.length - 1) : (W - 2 * M) / 2);
  const y = (v: number) => M + (H - 2 * M) * (1 - (v - min) / etendue);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.valeur).toFixed(1)}`).join(' ');
  const dernier = points[points.length - 1];
  const premier = points[0];
  return (
    <figure className="petite-courbe">
      <figcaption><b>{nom}</b> <span className="mute">{unite}</span></figcaption>
      {points.length > 1 && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nom} : de ${premier.valeur} à ${dernier.valeur}`}>
          <path d={d} className="ligne-jauge" />
          {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.valeur)} r={i === points.length - 1 ? 4.5 : 3} className="point-jauge" />)}
        </svg>
      )}
      <div className="mute">
        {points.length > 1 ? <>{virgule(premier.valeur)} → <b className="encre">{virgule(dernier.valeur)}</b></> : <>Référence : <b className="encre">{virgule(dernier.valeur)}</b></>}
      </div>
    </figure>
  );
}
