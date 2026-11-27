// Schémas de secours pour les exercices absents de Free Exercise DB :
// une silhouette simple, position de départ puis d'arrivée.
type Pt = [number, number];

interface Pose {
  h: Pt; s: Pt; p: Pt;
  k1: Pt; f1: Pt; k2: Pt; f2: Pt;
  e1: Pt; m1: Pt; e2: Pt; m2: Pt;
  /** pointe des pieds ; sinon déduite du sens */
  t1?: Pt; t2?: Pt;
}

interface Decor {
  sol?: boolean;
  pieds?: boolean;
  sens?: 1 | -1;
  mur?: number;
  marche?: [number, number, number, number];
  poteau?: number;
  elastique?: (pose: Pose) => [Pt, Pt];
  coussin?: [number, number, number, number];
  cale?: [number, number, number, number];
}

interface Schema {
  decor: Decor;
  depart: Pose;
  arrivee: Pose;
}

const debout = (dx = 0, dy = 0): Pose => {
  const t = (x: number, y: number): Pt => [x + dx, y + dy];
  return {
    h: t(60, 30), s: t(60, 40), p: t(60, 68), k1: t(61, 90), f1: t(60, 112), k2: t(59, 90), f2: t(58, 112),
    e1: t(62, 55), m1: t(64, 68), e2: t(58, 55), m2: t(57, 68),
  };
};

const quatrePattes: Pose = {
  h: [90, 76], s: [80, 82], p: [52, 82], k1: [52, 104], f1: [30, 110], k2: [54, 104], f2: [32, 110],
  e1: [80, 97], m1: [80, 112], e2: [82, 97], m2: [82, 112],
};

const chienTeteEnBas: Pose = {
  h: [78, 96], s: [70, 90], p: [44, 70], k1: [33, 91], f1: [22, 112], k2: [35, 91], f2: [24, 112],
  e1: [75, 101], m1: [80, 112], e2: [77, 101], m2: [82, 112],
};

const surUneJambe = (dy = 0): Pose => ({
  ...debout(0, dy), k2: [74, 78 + dy], f2: [68, 98 + dy], e1: [70, 52 + dy], m1: [80, 60 + dy], e2: [50, 52 + dy], m2: [40, 60 + dy],
});

export const SCHEMAS: Record<string, Schema> = {
  chaiseMur: {
    decor: { mur: 30 },
    depart: { ...debout(-22), e1: [40, 54], m1: [42, 66], e2: [39, 54], m2: [40, 66] },
    arrivee: {
      h: [36, 52], s: [36, 62], p: [36, 90], k1: [58, 90], f1: [58, 112], k2: [57, 90], f2: [56, 112],
      e1: [44, 74], m1: [54, 84], e2: [43, 74], m2: [52, 84],
    },
  },
  spanishSquat: {
    decor: { poteau: 104, elastique: (p) => [p.k1, [104, p.k1[1]]] },
    depart: { ...debout(-10), e1: [58, 52], m1: [68, 56], e2: [57, 52], m2: [66, 56] },
    arrivee: {
      h: [40, 48], s: [37, 58], p: [30, 86], k1: [52, 90], f1: [52, 112], k2: [51, 90], f2: [50, 112],
      e1: [48, 62], m1: [60, 62], e2: [47, 63], m2: [58, 63],
    },
  },
  stepDown: {
    decor: { marche: [14, 90, 48, 22] },
    depart: {
      h: [46, 8], s: [46, 18], p: [46, 46], k1: [46, 68], f1: [46, 90], k2: [56, 66], f2: [66, 86],
      e1: [56, 30], m1: [68, 32], e2: [55, 31], m2: [66, 33],
    },
    arrivee: {
      h: [56, 27], s: [52, 36], p: [42, 62], k1: [60, 72], f1: [46, 90], k2: [60, 78], f2: [68, 100],
      e1: [62, 44], m1: [76, 44], e2: [61, 45], m2: [74, 45],
    },
  },
  nordic: {
    decor: { cale: [18, 100, 16, 8], pieds: false },
    depart: {
      h: [52, 46], s: [52, 56], p: [52, 84], k1: [52, 110], f1: [28, 110], k2: [54, 110], f2: [30, 110],
      e1: [60, 66], m1: [54, 72], e2: [59, 67], m2: [53, 73],
    },
    arrivee: {
      h: [99, 72], s: [91, 78], p: [69, 96], k1: [52, 110], f1: [28, 110], k2: [54, 110], f2: [30, 110],
      e1: [98, 90], m1: [104, 104], e2: [99, 91], m2: [106, 105],
    },
  },
  petitsSauts: {
    decor: {},
    depart: { ...debout(), k1: [64, 89], k2: [62, 89], f1: [60, 110], f2: [58, 110], t1: [66, 112], t2: [64, 112] },
    arrivee: debout(0, -10),
  },
  molletMarche: {
    decor: { marche: [10, 96, 48, 16], sens: -1 },
    depart: { ...debout(-4, -22), f1: [62, 90], t1: [52, 96], f2: [60, 90], t2: [50, 96], e1: [46, 34], m1: [36, 40] },
    arrivee: { ...debout(-3, -14), f1: [64, 102], t1: [54, 96], f2: [62, 102], t2: [52, 96], e1: [47, 42], m1: [37, 48] },
  },
  releveurs: {
    decor: { mur: 30 },
    depart: {
      h: [36, 30], s: [37, 40], p: [42, 68], k1: [46, 90], f1: [50, 112], k2: [45, 90], f2: [49, 112],
      e1: [39, 54], m1: [41, 66], e2: [38, 54], m2: [40, 66],
    },
    arrivee: {
      h: [36, 30], s: [37, 40], p: [42, 68], k1: [46, 90], f1: [50, 112], k2: [45, 90], f2: [49, 112],
      e1: [39, 54], m1: [41, 66], e2: [38, 54], m2: [40, 66], t1: [56, 104], t2: [55, 104],
    },
  },
  birdDog: {
    decor: { pieds: false },
    depart: quatrePattes,
    arrivee: { ...quatrePattes, k1: [30, 82], f1: [8, 82], e2: [96, 80], m2: [111, 78] },
  },
  rowingElastique: {
    decor: { poteau: 106, elastique: (p) => [p.m1, [106, 48]] },
    depart: { ...debout(-10), e1: [66, 44], m1: [82, 46], e2: [65, 45], m2: [80, 47] },
    arrivee: { ...debout(-10), e1: [36, 52], m1: [50, 46], e2: [37, 53], m2: [51, 47] },
  },
  archer: {
    decor: { pieds: false },
    depart: {
      h: [92, 80], s: [82, 84], p: [50, 96], k1: [34, 103], f1: [16, 110], k2: [35, 104], f2: [17, 111],
      e1: [82, 98], m1: [82, 112], e2: [92, 98], m2: [102, 112],
    },
    arrivee: {
      h: [90, 99], s: [80, 102], p: [50, 104], k1: [34, 107], f1: [16, 110], k2: [35, 108], f2: [17, 111],
      e1: [72, 100], m1: [82, 112], e2: [95, 106], m2: [110, 112],
    },
  },
  ytw: {
    decor: { sol: false, pieds: false },
    depart: {
      h: [60, 30], s: [60, 42], p: [60, 80], k1: [55, 96], f1: [54, 112], k2: [65, 96], f2: [66, 112],
      e1: [49, 28], m1: [38, 14], e2: [71, 28], m2: [82, 14],
    },
    arrivee: {
      h: [60, 30], s: [60, 42], p: [60, 80], k1: [55, 96], f1: [54, 112], k2: [65, 96], f2: [66, 112],
      e1: [44, 42], m1: [28, 42], e2: [76, 42], m2: [92, 42],
    },
  },
  pike: {
    decor: { pieds: false },
    depart: chienTeteEnBas,
    arrivee: { ...chienTeteEnBas, s: [72, 100], h: [82, 106], e1: [64, 104], e2: [66, 105] },
  },
  nonante: {
    decor: { pieds: false },
    depart: {
      h: [56, 66], s: [56, 76], p: [56, 104], k1: [76, 100], f1: [92, 110], k2: [40, 100], f2: [28, 110],
      e1: [66, 90], m1: [74, 100], e2: [48, 90], m2: [42, 104],
    },
    arrivee: {
      h: [78, 76], s: [70, 82], p: [56, 104], k1: [76, 100], f1: [92, 110], k2: [40, 100], f2: [28, 110],
      e1: [80, 94], m1: [88, 104], e2: [64, 94], m2: [72, 104],
    },
  },
  fenteRotation: {
    decor: {},
    depart: {
      h: [70, 54], s: [66, 64], p: [60, 90], k1: [82, 90], f1: [82, 112], k2: [56, 112], f2: [34, 112],
      e1: [70, 88], m1: [76, 112], e2: [68, 88], m2: [74, 112],
    },
    arrivee: {
      h: [68, 52], s: [64, 62], p: [60, 90], k1: [82, 90], f1: [82, 112], k2: [56, 112], f2: [34, 112],
      e1: [70, 88], m1: [76, 112], e2: [64, 46], m2: [64, 28],
    },
  },
  cosaque: {
    decor: { pieds: false },
    depart: {
      h: [60, 28], s: [60, 38], p: [60, 66], k1: [42, 90], f1: [26, 112], k2: [78, 90], f2: [94, 112],
      e1: [52, 52], m1: [56, 64], e2: [68, 52], m2: [64, 64],
    },
    arrivee: {
      h: [70, 56], s: [70, 66], p: [74, 94], k1: [52, 103], f1: [30, 108], k2: [92, 88], f2: [94, 112],
      e1: [64, 78], m1: [68, 88], e2: [76, 78], m2: [74, 88],
    },
  },
  flow: {
    decor: { pieds: false },
    depart: { ...quatrePattes, s: [80, 80], p: [52, 80], h: [90, 82] },
    arrivee: chienTeteEnBas,
  },
  uneJambe: {
    decor: {},
    depart: debout(),
    arrivee: surUneJambe(),
  },
  coussin: {
    decor: { coussin: [40, 104, 40, 8] },
    depart: debout(0, -8),
    arrivee: surUneJambe(-8),
  },
  parcours: {
    decor: {},
    depart: {
      ...debout(), k1: [66, 90], f1: [72, 112], k2: [56, 90], f2: [50, 112],
      e1: [72, 48], m1: [84, 50], e2: [48, 48], m2: [36, 50],
    },
    arrivee: {
      ...debout(0, -4), k1: [62, 88], f1: [62, 108], k2: [54, 86], f2: [44, 100], t1: [68, 112], t2: [48, 104],
      e1: [72, 44], m1: [84, 46], e2: [48, 44], m2: [36, 46],
    },
  },
};

function Figure({ pose, decor }: { pose: Pose; decor: Decor }) {
  const sens = decor.sens ?? 1;
  const pied = (f: Pt, t?: Pt): Pt => t ?? [f[0] + 7 * sens, f[1]];
  const ligne = (pts: Pt[]) => pts.map((p) => p.join(',')).join(' ');
  const avecPieds = decor.pieds !== false;
  const el = decor.elastique?.(pose);
  return (
    <svg viewBox="0 0 120 120" className="silhouette" aria-hidden="true">
      {decor.sol !== false && <line x1="2" y1="113" x2="118" y2="113" className="decor" />}
      {decor.mur !== undefined && <rect x={decor.mur - 6} y="8" width="6" height="105" className="decor-plein" />}
      {decor.marche && <rect x={decor.marche[0]} y={decor.marche[1]} width={decor.marche[2]} height={decor.marche[3]} className="decor-plein" />}
      {decor.poteau !== undefined && <rect x={decor.poteau} y="20" width="5" height="93" className="decor-plein" />}
      {decor.coussin && <rect x={decor.coussin[0]} y={decor.coussin[1]} width={decor.coussin[2]} height={decor.coussin[3]} rx="4" className="decor-plein" />}
      {decor.cale && <rect x={decor.cale[0]} y={decor.cale[1]} width={decor.cale[2]} height={decor.cale[3]} rx="2" className="decor-plein" />}
      {el && <line x1={el[0][0]} y1={el[0][1]} x2={el[1][0]} y2={el[1][1]} className="elastique" />}
      <g className="membre-loin">
        <polyline points={ligne([pose.p, pose.k2, pose.f2, ...(avecPieds ? [pied(pose.f2, pose.t2)] : [])])} />
        <polyline points={ligne([pose.s, pose.e2, pose.m2])} />
      </g>
      <g className="membre">
        <polyline points={ligne([pose.s, pose.p])} />
        <polyline points={ligne([pose.p, pose.k1, pose.f1, ...(avecPieds ? [pied(pose.f1, pose.t1)] : [])])} />
        <polyline points={ligne([pose.s, pose.e1, pose.m1])} />
        <circle cx={pose.h[0]} cy={pose.h[1]} r="7" className="tete" />
      </g>
    </svg>
  );
}

export function Silhouette({ cle }: { cle: string }) {
  const s = SCHEMAS[cle];
  if (!s) return null;
  return (
    <div className="deux-poses">
      <figure>
        <Figure pose={s.depart} decor={s.decor} />
        <figcaption>Départ</figcaption>
      </figure>
      <span className="fleche" aria-hidden="true">→</span>
      <figure>
        <Figure pose={s.arrivee} decor={s.decor} />
        <figcaption>Arrivée</figcaption>
      </figure>
    </div>
  );
}
