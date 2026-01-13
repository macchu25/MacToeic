'use client';

import { useEffect, useState } from 'react';

export function useTheme() {
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('toeic-theme');
    if (saved === 'light') {
      document.documentElement.classList.add('light-theme');
      setIsLight(true);
    }
  }, []);

  const toggleTheme = () => {
    document.documentElement.classList.toggle('light-theme');
    const isLightNow = document.documentElement.classList.contains('light-theme');
    localStorage.setItem('toeic-theme', isLightNow ? 'light' : 'dark');
    setIsLight(isLightNow);
  };

  return { isLight, toggleTheme };
}
