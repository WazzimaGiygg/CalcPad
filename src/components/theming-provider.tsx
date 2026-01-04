"use client";

import React, { useEffect } from 'react';

export function ThemingProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const currentHour = new Date().getHours();
    const isDayTime = currentHour >= 6 && currentHour < 18;
    
    if (isDayTime) {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
      document.documentElement.style.colorScheme = 'light';

    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    }
  }, []);

  return <>{children}</>;
}
