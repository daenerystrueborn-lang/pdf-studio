export interface FontOption {
  name: string;
  family: string;
  category: 'sans-serif' | 'serif' | 'monospace' | 'display';
  google?: string;
}

export const FONTS: FontOption[] = [
  // Sans-serif
  { name: 'Inter', family: 'Inter, sans-serif', category: 'sans-serif', google: 'Inter:wght@400;700' },
  { name: 'Lato', family: 'Lato, sans-serif', category: 'sans-serif', google: 'Lato:wght@400;700' },
  { name: 'Open Sans', family: '"Open Sans", sans-serif', category: 'sans-serif', google: 'Open+Sans:wght@400;700' },
  { name: 'Montserrat', family: 'Montserrat, sans-serif', category: 'sans-serif', google: 'Montserrat:wght@400;700' },
  { name: 'Raleway', family: 'Raleway, sans-serif', category: 'sans-serif', google: 'Raleway:wght@400;700' },
  { name: 'Nunito', family: 'Nunito, sans-serif', category: 'sans-serif', google: 'Nunito:wght@400;700' },
  { name: 'Poppins', family: 'Poppins, sans-serif', category: 'sans-serif', google: 'Poppins:wght@400;700' },
  { name: 'DM Sans', family: '"DM Sans", sans-serif', category: 'sans-serif', google: 'DM+Sans:wght@400;700' },
  { name: 'Roboto', family: 'Roboto, sans-serif', category: 'sans-serif', google: 'Roboto:wght@400;700' },
  { name: 'Arial', family: 'Arial, sans-serif', category: 'sans-serif' },
  { name: 'Helvetica', family: 'Helvetica, sans-serif', category: 'sans-serif' },
  // Serif
  { name: 'Playfair Display', family: '"Playfair Display", serif', category: 'serif', google: 'Playfair+Display:wght@400;700' },
  { name: 'Merriweather', family: 'Merriweather, serif', category: 'serif', google: 'Merriweather:wght@400;700' },
  { name: 'Libre Baskerville', family: '"Libre Baskerville", serif', category: 'serif', google: 'Libre+Baskerville:wght@400;700' },
  { name: 'EB Garamond', family: '"EB Garamond", serif', category: 'serif', google: 'EB+Garamond:wght@400;700' },
  { name: 'Lora', family: 'Lora, serif', category: 'serif', google: 'Lora:wght@400;700' },
  { name: 'Georgia', family: 'Georgia, serif', category: 'serif' },
  { name: 'Times New Roman', family: '"Times New Roman", serif', category: 'serif' },
  // Display
  { name: 'Cinzel', family: 'Cinzel, serif', category: 'display', google: 'Cinzel:wght@400;700' },
  { name: 'Cormorant Garamond', family: '"Cormorant Garamond", serif', category: 'display', google: 'Cormorant+Garamond:wght@400;700' },
  { name: 'Josefin Sans', family: '"Josefin Sans", sans-serif', category: 'display', google: 'Josefin+Sans:wght@400;700' },
  { name: 'Bebas Neue', family: '"Bebas Neue", sans-serif', category: 'display', google: 'Bebas+Neue' },
  { name: 'Abril Fatface', family: '"Abril Fatface", cursive', category: 'display', google: 'Abril+Fatface' },
  // Monospace
  { name: 'Courier New', family: '"Courier New", monospace', category: 'monospace' },
  { name: 'Source Code Pro', family: '"Source Code Pro", monospace', category: 'monospace', google: 'Source+Code+Pro:wght@400;700' },
  { name: 'Fira Code', family: '"Fira Code", monospace', category: 'monospace', google: 'Fira+Code:wght@400;700' },
];

const loaded = new Set<string>();

export function loadGoogleFont(font: FontOption): void {
  if (!font.google || loaded.has(font.google)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
  document.head.appendChild(link);
  loaded.add(font.google);
}

export function getFontByName(name: string): FontOption | undefined {
  return FONTS.find(f => f.name === name);
}

export function pdfFontName(fontFamily: string): string {
  const f = fontFamily.toLowerCase();
  if (f.includes('courier') || f.includes('monospace') || f.includes('code') || f.includes('fira') || f.includes('source code')) return 'courier';
  if (f.includes('times') || f.includes('georgia') || f.includes('serif') || f.includes('garamond') ||
    f.includes('baskerville') || f.includes('merriweather') || f.includes('lora') || f.includes('playfair') ||
    f.includes('cormorant') || f.includes('cinzel') || f.includes('abril')) return 'times';
  return 'helvetica';
}
