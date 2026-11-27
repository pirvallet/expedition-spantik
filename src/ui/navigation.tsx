import { createContext, useContext } from 'react';

export type Onglet = 'jour' | 'carte' | 'arbres' | 'forme' | 'carnet' | 'reglages';

export const Navigation = createContext<(o: Onglet) => void>(() => {});
export const useAller = () => useContext(Navigation);
