"use client";
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { paintingForPath } from '@/lib/whimsy';
import './Whimsy.css';
const InteractiveNight = dynamic(() => import('./InteractiveNight'), { ssr: false });
const KEY = 'portfolio-whimsy';
let memoryChoice: boolean | undefined;
const subscribe = (notify: () => void) => {
  window.addEventListener('whimsy-change', notify);
  window.addEventListener('storage', notify);
  return () => { window.removeEventListener('whimsy-change', notify); window.removeEventListener('storage', notify); };
};
const snapshot = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return memoryChoice ?? false; } };
const serverSnapshot = () => false;
const Context = createContext({ enabled: false, active: false, toggle: () => {} });
export const useWhimsy = () => useContext(Context);
export default function WhimsyProvider({children}: {children: React.ReactNode}) {
  const enabled = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const pathname = usePathname();
  const painting = paintingForPath(pathname);
  const active = enabled && painting !== null;
  const toggle = () => {
    memoryChoice = !enabled;
    try { localStorage.setItem(KEY, memoryChoice ? 'on' : 'off'); } catch { /* tab-local fallback */ }
    window.dispatchEvent(new Event('whimsy-change'));
  };
  useEffect(() => {
    if (active && painting) {
      document.body.dataset.whimsy = painting.dark ? 'dark' : 'light';
      document.body.dataset.painting = painting.slug;
    }
    return () => { delete document.body.dataset.whimsy; delete document.body.dataset.painting; };
  }, [active, painting]);
  return <Context.Provider value={{enabled,active,toggle}}>
    {children}
    {active && painting && <InteractiveNight key={painting.slug} painting={painting} />}
  </Context.Provider>;
}
