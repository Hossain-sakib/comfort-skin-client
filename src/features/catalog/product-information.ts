export type InformationBlock =
  | { type: 'text'; title: string; text: string }
  | { type: 'image'; title: string; src: string; alt: string }
  | { type: 'video' | 'link'; title: string; src: string };
