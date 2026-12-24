'use client';

import { useEffect, useState } from 'react';

/** Carrello e preferiti salvati esistono solo nel browser: prima di leggerli non si sa se sono vuoti. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
