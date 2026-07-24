export type SeatTier = 'floor' | 'lower' | 'upper' | 'vip';
export type SeatStatus = 'available' | 'reserved' | 'sold_out';

export interface Venue {
  id: string;
  name: string;
  city: string;
  country: string;
  address: string | null;
  capacity: number;
  description: string | null;
  image_url: string | null;
  config: { stages?: number; shape?: string; roof?: string };
  created_at: string;
}

export interface StageInfo {
  id: string;
  name: string;
  color: string;
}

export interface ConcertEvent {
  id: string;
  venue_id: string;
  title: string;
  artist: string;
  genre: string;
  description: string | null;
  event_date: string;
  duration_minutes: number;
  price_from: number;
  poster_url: string | null;
  stages: StageInfo[];
  featured: boolean;
  created_at: string;
}

export interface Seat {
  id: string;
  event_id: string;
  section: string;
  row_label: string;
  number: number;
  tier: SeatTier;
  status: SeatStatus;
  price: number;
  x: number;
  y: number;
  z: number;
  view_rating: number;
  distance_to_stage: number;
  sound_score: number;
  obstruction_notes: string | null;
  accessible: boolean;
}

export type AmenityType =
  | 'food'
  | 'restroom'
  | 'merch'
  | 'medical'
  | 'parking'
  | 'exit';

export interface Amenity {
  id: string;
  venue_id: string;
  name: string;
  type: AmenityType;
  x: number;
  y: number;
  z: number;
  description: string | null;
}

export interface FoodItem {
  id: string;
  amenity_id: string;
  name: string;
  price: number;
  prep_minutes: number;
  description: string | null;
  image_url: string | null;
}

export interface FoodOrder {
  id: string;
  user_id: string;
  amenity_id: string;
  items: { name: string; price: number; qty: number }[];
  total: number;
  status: string;
  pickup_counter: string | null;
  prep_estimate_minutes: number;
  created_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  genres: string[];
  budget_min: number;
  budget_max: number;
  city: string | null;
}

export interface TicketOrder {
  id: string;
  user_id: string;
  event_id: string;
  seats: { section: string; row: string; number: number; price: number }[];
  total: number;
  status: string;
  qr_payload: string | null;
  created_at: string;
}

export interface CartSeat {
  seat: Seat;
  quantity: number;
}
