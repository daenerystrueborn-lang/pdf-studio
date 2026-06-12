export interface PageImage {
  id: string;
  src: string;
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
}

export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type BorderStyle = 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
export type PageSize = 'A4' | 'A5' | 'Letter' | 'Legal';
export type Orientation = 'portrait' | 'landscape';

export interface Page {
  id: string;
  label: string;
  isCover: boolean;
  content: string;
  bgColor: string;
  bgImage: string | null;
  borderColor: string;
  borderWidth: number;
  borderStyle: BorderStyle;
  borderRadius: number;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  textAlign: TextAlign;
  lineHeight: number;
  letterSpacing: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  marginTop: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
  images: PageImage[];
  coverTitle: string;
  coverSubtitle: string;
  coverAuthor: string;
}

export interface DocSettings {
  title: string;
  pageSize: PageSize;
  orientation: Orientation;
}

export interface StudioDoc {
  id: string;
  settings: DocSettings;
  pages: Page[];
}

export const DEFAULT_PAGE: Omit<Page, 'id' | 'label' | 'isCover'> = {
  content: '',
  bgColor: '#ffffff',
  bgImage: null,
  borderColor: '#cccccc',
  borderWidth: 0,
  borderStyle: 'solid',
  borderRadius: 0,
  fontFamily: 'Inter',
  fontSize: 13,
  textColor: '#1a1a1a',
  textAlign: 'left',
  lineHeight: 1.7,
  letterSpacing: 0,
  bold: false,
  italic: false,
  underline: false,
  marginTop: 60,
  marginBottom: 60,
  marginLeft: 72,
  marginRight: 72,
  images: [],
  coverTitle: 'Document Title',
  coverSubtitle: 'Subtitle or tagline',
  coverAuthor: '',
};

export const PAGE_DIMENSIONS: Record<PageSize, { w: number; h: number }> = {
  A4: { w: 794, h: 1123 },
  A5: { w: 559, h: 794 },
  Letter: { w: 816, h: 1056 },
  Legal: { w: 816, h: 1344 },
};
