import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * This is a special version of `useColorScheme` for the web.
 * 
 * On the web, we need to wait for the page to "hydrate" (load fully) before
 * we know for sure what the user's theme preference is.
 * This prevents the screen from flashing the wrong color for a split second.
 */
export function useColorScheme() {
  const [hasHydrated, setHasHydrated] = useState(false);

  // This effect runs once after the component mounts
  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const colorScheme = useRNColorScheme();

  if (hasHydrated) {
    return colorScheme;
  }

  // Default to light mode while loading
  return 'light';
}
