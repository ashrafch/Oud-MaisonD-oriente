'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(window.localStorage.getItem('oude-cookie-consent') !== 'accepted');
  }, []);

  const accept = () => {
    window.localStorage.setItem('oude-cookie-consent', 'accepted');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="day fixed bottom-4 left-4 right-4 z-50 surface !bg-[#fffdf9] p-5 shadow-soft md:left-auto md:max-w-lg">
      <p className="font-semibold">Privacy e cookie</p>
      <p className="mt-1 text-sm leading-6 text-soft">Usiamo cookie tecnici per il carrello e le funzioni del sito. Leggi l’informativa per sapere come trattiamo i tuoi dati.</p>
      <div className="mt-3 flex gap-2">
        <button className="btn btn-primary" onClick={accept}>Ho capito</button>
        <Link className="btn btn-outline" href="/privacy">Privacy</Link>
      </div>
    </div>
  );
}
