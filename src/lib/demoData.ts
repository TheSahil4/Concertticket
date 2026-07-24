import type { Amenity, ConcertEvent, FoodItem, Seat, Venue } from '@/types/database';

const createdAt = '2026-07-01T00:00:00.000Z';

function poster(title: string, artist: string, from: string, to: string) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
        </linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="18"/></filter>
      </defs>
      <rect width="1200" height="800" fill="#08080a"/>
      <circle cx="250" cy="180" r="260" fill="${from}" opacity=".42" filter="url(#glow)"/>
      <circle cx="950" cy="650" r="320" fill="${to}" opacity=".38" filter="url(#glow)"/>
      <path d="M0 610 Q300 470 600 610 T1200 610 V800 H0Z" fill="url(#g)" opacity=".38"/>
      <text x="70" y="590" fill="white" font-family="Arial,sans-serif" font-size="78" font-weight="700">${title}</text>
      <text x="74" y="660" fill="#d1d5db" font-family="Arial,sans-serif" font-size="34">${artist}</text>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const demoVenues: Venue[] = [
  {
    id: 'venue-neon',
    name: 'Neon Dome',
    city: 'Los Angeles',
    country: 'USA',
    address: '800 Pulse Avenue',
    capacity: 42000,
    description: 'A next-generation indoor arena built for immersive live shows.',
    image_url: null,
    config: { stages: 3, shape: 'bowl', roof: 'closed' },
    created_at: createdAt,
  },
  {
    id: 'venue-harbor',
    name: 'Harbor Lights Arena',
    city: 'San Francisco',
    country: 'USA',
    address: '12 Embarcadero Way',
    capacity: 28000,
    description: 'Waterfront concerts with panoramic skyline views.',
    image_url: null,
    config: { stages: 2, shape: 'bowl', roof: 'open' },
    created_at: createdAt,
  },
];

export const demoEvents: ConcertEvent[] = [
  {
    id: 'event-aurora',
    venue_id: 'venue-neon',
    title: 'Electric Aurora',
    artist: 'Nova V',
    genre: 'Electronic',
    description: 'A luminous, multi-stage electronic experience.',
    event_date: '2026-08-15T19:30:00.000Z',
    duration_minutes: 210,
    price_from: 79,
    poster_url: poster('Electric Aurora', 'NOVA V', '#7c3aed', '#06b6d4'),
    stages: [
      { id: 'main', name: 'Pulse Main Stage', color: '#7C3AED' },
      { id: 'dome', name: 'Prism Dome', color: '#06B6D4' },
      { id: 'grove', name: 'Afterglow', color: '#F59E0B' },
    ],
    featured: true,
    created_at: createdAt,
  },
  {
    id: 'event-midnight',
    venue_id: 'venue-harbor',
    title: 'Midnight Coast',
    artist: 'The Satellites',
    genre: 'Indie Rock',
    description: 'Indie anthems beside the bay.',
    event_date: '2026-09-04T20:00:00.000Z',
    duration_minutes: 150,
    price_from: 64,
    poster_url: poster('Midnight Coast', 'THE SATELLITES', '#1d4ed8', '#ec4899'),
    stages: [
      { id: 'main', name: 'Harbor Stage', color: '#3B82F6' },
      { id: 'dome', name: 'Moon Deck', color: '#EC4899' },
    ],
    featured: true,
    created_at: createdAt,
  },
  {
    id: 'event-afterhours',
    venue_id: 'venue-neon',
    title: 'Afterhours',
    artist: 'Kairo',
    genre: 'House',
    description: 'A late-night house music showcase.',
    event_date: '2026-10-10T21:00:00.000Z',
    duration_minutes: 240,
    price_from: 52,
    poster_url: poster('Afterhours', 'KAIRO', '#059669', '#0891b2'),
    stages: [{ id: 'main', name: 'Pulse Main Stage', color: '#10B981' }],
    featured: false,
    created_at: createdAt,
  },
];

export const demoAmenities: Amenity[] = [
  { id: 'food-1', venue_id: 'venue-neon', name: 'Pulse Kitchen', type: 'food', x: -18, y: 1, z: 42, description: 'Burgers, bowls, and quick bites.' },
  { id: 'food-2', venue_id: 'venue-neon', name: 'Synth Sips', type: 'food', x: 18, y: 1, z: 42, description: 'Cold drinks and festival snacks.' },
  { id: 'restroom-1', venue_id: 'venue-neon', name: 'North Restrooms', type: 'restroom', x: -23, y: 1, z: 30, description: 'Accessible facilities available.' },
  { id: 'exit-1', venue_id: 'venue-neon', name: 'North Exit', type: 'exit', x: 0, y: 1, z: 58, description: 'Main north concourse exit.' },
  { id: 'merch-1', venue_id: 'venue-neon', name: 'Artist Merch', type: 'merch', x: 22, y: 1, z: 52, description: 'Official tour merchandise.' },
];

export const demoFoodItems: FoodItem[] = [
  { id: 'food-item-1', amenity_id: 'food-1', name: 'Neon Smash Burger', price: 14, prep_minutes: 10, description: 'Double patty, neon sauce, crispy onions.', image_url: null },
  { id: 'food-item-2', amenity_id: 'food-1', name: 'Electric Veggie Bowl', price: 12, prep_minutes: 8, description: 'Rice, roasted vegetables, chili-lime dressing.', image_url: null },
  { id: 'food-item-3', amenity_id: 'food-2', name: 'Prism Lemonade', price: 6, prep_minutes: 3, description: 'Sparkling citrus lemonade.', image_url: null },
  { id: 'food-item-4', amenity_id: 'food-2', name: 'Afterglow Popcorn', price: 7, prep_minutes: 2, description: 'Sweet-and-salty kettle corn.', image_url: null },
];

export function getDemoSeats(eventId: string): Seat[] {
  const seats: Seat[] = [];
  const sections = [
    { name: 'Floor A', tier: 'floor' as const, z: 12, price: 129 },
    { name: 'Lower 101', tier: 'lower' as const, z: 25, price: 99 },
    { name: 'Upper 201', tier: 'upper' as const, z: 40, price: 69 },
  ];

  sections.forEach((section, sectionIndex) => {
    for (let row = 0; row < 5; row++) {
      for (let number = 1; number <= 14; number++) {
        const x = (number - 7.5) * 2.4;
        const z = section.z + row * 2.2;
        const soldOut = (number + row + sectionIndex) % 9 === 0;
        seats.push({
          id: `${eventId}-${sectionIndex}-${row}-${number}`,
          event_id: eventId,
          section: section.name,
          row_label: String.fromCharCode(65 + row),
          number,
          tier: section.tier,
          status: soldOut ? 'sold_out' : 'available',
          price: section.price + (4 - row) * 5,
          x,
          y: sectionIndex * 1.4 + row * 0.35,
          z,
          view_rating: Math.max(3, 5 - sectionIndex),
          distance_to_stage: Math.round(Math.sqrt(x * x + (z + 5) * (z + 5))),
          sound_score: sectionIndex === 2 ? 4 : 5,
          obstruction_notes: number === 1 && row === 4 ? 'Side-angle view near the section rail.' : null,
          accessible: row === 0 && (number === 1 || number === 14),
        });
      }
    }
  });
  return seats;
}
