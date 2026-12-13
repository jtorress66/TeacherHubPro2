/** The founder's biography, section by section: the page shows every paragraph, in order. */
export const aboutSections = [
  {
    id: 's1',
    paragraphs: ['s1p1', 's1p2', 's1p3', 's1p4', 's1p5', 's1p6', 's1p7', 's1p8', 's1p9'],
    emphasis: 's1p8',
  },
  { id: 's2', paragraphs: ['s2p1', 's2p2', 's2p3', 's2p4', 's2p5'] },
  { id: 's3', paragraphs: ['s3p1', 's3p2', 's3p3', 's3p4'] },
  { id: 's4', paragraphs: ['s4p1', 's4p2', 's4p3', 's4p4', 's4p5'] },
  { id: 's5', paragraphs: ['s5p1', 's5p2', 's5p3', 's5p4', 's5p5'] },
  { id: 's6', paragraphs: ['s6p1', 's6p2', 's6p3', 's6p4', 's6p5', 's6p6'] },
] as const;

/** The founder's personal message, quoted in full. */
export const aboutMessage = ['m1', 'm2', 'm3', 'm4', 'm5'] as const;

/** Where the founder's photo is served from. */
export const founderPhoto = { src: '/brand/founder.webp', width: 480, height: 480 } as const;
