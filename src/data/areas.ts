/**
 * Suburbs we service. Edit freely: the Service Areas page, the quote form's
 * suburb suggestions and the structured data all read from this list.
 */
export interface Area {
  name: string;
  postcode: string;
  /** One honest line about the kind of work typical in the suburb. Optional. */
  note?: string;
  /** Approximate suburb centre, used for the distance diagram. Optional. */
  lat?: number;
  lng?: number;
}

export const baseSuburb: Area = {
  name: 'Victoria Park',
  postcode: '6100',
  note: 'Home base — our quickest suburb to get to.',
  lat: -31.9767,
  lng: 115.8963,
};

export const primaryAreas: Area[] = [
  baseSuburb,
  { name: 'South Perth', postcode: '6151', lat: -31.9746, lng: 115.864, note: 'Regular lawn and hedge care for homes and units.' },
  { name: 'Kensington', postcode: '6151', lat: -31.989, lng: 115.883, note: 'Character homes with established gardens.' },
  { name: 'Como', postcode: '6152', lat: -31.993, lng: 115.865, note: 'Lawns, verges and garden beds kept tidy.' },
  { name: 'Manning', postcode: '6152', lat: -32.015, lng: 115.868, note: 'Ongoing maintenance and one-off clean-ups.' },
  { name: 'Applecross', postcode: '6153', lat: -32.014, lng: 115.837, note: 'Hedges, shrubs and presentation for larger blocks.' },
  { name: 'Mount Pleasant', postcode: '6153', lat: -32.028, lng: 115.848, note: 'Pruning, mulching and tidy-ups.' },
  { name: 'Maylands', postcode: '6051', lat: -31.931, lng: 115.893, note: 'Rentals, end-of-lease and pre-sale clean-ups.' },
  { name: 'Canning Vale', postcode: '6155', lat: -32.075, lng: 115.917, note: 'Lawn mowing, edging and weeding for family homes.' },
];

/** Nearby suburbs we're usually happy to travel to. Shown as "also nearby". */
export const nearbyAreas: Area[] = [
  { name: 'Lathlain', postcode: '6100' },
  { name: 'Burswood', postcode: '6100' },
  { name: 'East Victoria Park', postcode: '6101' },
  { name: 'Carlisle', postcode: '6101' },
  { name: 'St James', postcode: '6102' },
  { name: 'Bentley', postcode: '6102' },
  { name: 'Rivervale', postcode: '6103' },
  { name: 'Karawara', postcode: '6152' },
  { name: 'Salter Point', postcode: '6152' },
  { name: 'Waterford', postcode: '6152' },
];

export const allAreaNames = [...primaryAreas, ...nearbyAreas].map((a) => a.name).sort();
