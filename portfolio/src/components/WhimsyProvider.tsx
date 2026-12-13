"use client";
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { paintingForPath, type Painting } from '@/lib/whimsy';
import { preloadPainting } from '@/lib/paintingAssets';
import './Whimsy.css';
import { playWhimsyChime } from '@/lib/whimsyChime';
const InteractiveNight = dynamic(() => import('./InteractiveNight'), { ssr: false });
const Context = createContext({ painting: null as Painting | null, enabled: false, active: false, toggle: () => {}, prepare: () => {} });
export const useWhimsy = () => useContext(Context);
export default function WhimsyProvider({children, choices = {}}: {children: React.ReactNode; choices?: Record<string, string>}) {
  const [enabled, setEnabled] = useState(false);
  const pathname = usePathname();
  const painting = paintingForPath(pathname, choices);
  const active = enabled && painting !== null;
  const [sparkle, setSparkle] = useState<{ x: number; y: number } | null>(null);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const stopSound = useRef<(() => void) | null>(null);
  useEffect(() => {
    const cancel = () => {
      timers.current.forEach(window.clearTimeout);
      stopSound.current?.();
      busy.current = false;
      document.documentElement.classList.remove('whimsy-switching');
    };
    // A browser may restore the entire document from its back/forward cache.
    const reset = () => {
      cancel();
      setSparkle(null);
      setEnabled(false);
    };
    window.addEventListener('pagehide', reset);
    return () => {
      window.removeEventListener('pagehide', reset);
      cancel();
    };
  }, []);
  const prepare = () => {
    if (!painting || enabled) return;
    preloadPainting(painting);
    void import('./InteractiveNight');
  };
  const toggle = () => {
    prepare();
    if (busy.current) return;
    stopSound.current?.();
    try { stopSound.current = playWhimsyChime(!enabled, choices); } catch { /* Sound is optional. */ }
    const commit = () => setEnabled(!enabled);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { commit(); return; }
    const name = document.querySelector('.name-toggle')?.getBoundingClientRect();
    setSparkle({ x: name ? name.left + name.width / 2 : innerWidth / 2, y: name ? name.top + name.height / 2 : 50 });
    busy.current = true;
    document.documentElement.classList.add('whimsy-switching');
    timers.current = [window.setTimeout(commit, 120), window.setTimeout(() => {
      setSparkle(null);
      busy.current = false;
      document.documentElement.classList.remove('whimsy-switching');
    }, 950)];
  };
  useEffect(() => {
    if (active && painting) {
      document.body.dataset.whimsy = painting.dark ? 'dark' : 'light';
      document.body.dataset.painting = painting.slug;
    }
    return () => { delete document.body.dataset.whimsy; delete document.body.dataset.painting; };
  }, [active, painting]);
  return <Context.Provider value={{enabled,active,toggle,prepare,painting}}>
    {children}
    {sparkle && <div className="whimsy-magic" aria-hidden="true" style={{ '--magic-x': `${sparkle.x}px`, '--magic-y': `${sparkle.y}px` } as React.CSSProperties}>
      <div className="whimsy-wash" />
      {Array.from({ length: 16 }, (_, index) => {
        const angle = index * Math.PI * 2 / 16;
        const radius = 60 + index % 3 * 28;
        return <i key={index} style={{ '--spark-x': `${Math.cos(angle) * radius}px`, '--spark-y': `${Math.sin(angle) * radius}px`, animationDelay: `${index % 4 * 25}ms` } as React.CSSProperties} />;
      })}
    </div>}
    {active && painting && <InteractiveNight key={painting.slug} painting={painting} />}
  </Context.Provider>;
}
