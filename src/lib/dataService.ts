import { demoAmenities, demoEvents, demoFoodItems, demoVenues, getDemoSeats } from '@/lib/demoData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Amenity, ConcertEvent, FoodItem, Seat, Venue } from '@/types/database';

export async function loadCatalog(): Promise<{ events: ConcertEvent[]; venues: Venue[] }> {
  if (!supabase) return { events: demoEvents, venues: demoVenues };
  const [{ data: events, error: eventsError }, { data: venues, error: venuesError }] = await Promise.all([
    supabase.from('events').select('*').order('event_date', { ascending: true }),
    supabase.from('venues').select('*'),
  ]);
  if (eventsError || venuesError) throw new Error(eventsError?.message ?? venuesError?.message);
  return { events: (events ?? []) as ConcertEvent[], venues: (venues ?? []) as Venue[] };
}

export async function loadVenue(eventId: string, venueId: string): Promise<{
  seats: Seat[];
  amenities: Amenity[];
  foodItems: FoodItem[];
}> {
  if (!supabase) {
    return {
      seats: getDemoSeats(eventId),
      amenities: demoAmenities.filter((item) => item.venue_id === venueId),
      foodItems: demoFoodItems,
    };
  }

  const [seatsResult, amenitiesResult] = await Promise.all([
    supabase.from('seats').select('*').eq('event_id', eventId),
    supabase.from('amenities').select('*').eq('venue_id', venueId),
  ]);
  if (seatsResult.error || amenitiesResult.error) {
    throw new Error(seatsResult.error?.message ?? amenitiesResult.error?.message);
  }
  const amenities = (amenitiesResult.data ?? []) as Amenity[];
  const foodAmenityIds = amenities.filter((item) => item.type === 'food').map((item) => item.id);
  let foodItems: FoodItem[] = [];
  if (foodAmenityIds.length > 0) {
    const result = await supabase.from('food_items').select('*').in('amenity_id', foodAmenityIds);
    if (result.error) throw new Error(result.error.message);
    foodItems = (result.data ?? []) as FoodItem[];
  }
  return { seats: (seatsResult.data ?? []) as Seat[], amenities, foodItems };
}

export async function createTicketOrder(input: {
  userId: string;
  eventId: string;
  seats: { section: string; row: string; number: number; price: number }[];
  total: number;
  qrPayload: string;
}) {
  if (!supabase) return { id: `demo-${crypto.randomUUID()}`, error: null };
  const { data, error } = await supabase
    .from('ticket_orders')
    .insert({
      user_id: input.userId,
      event_id: input.eventId,
      seats: input.seats,
      total: input.total,
      status: 'confirmed',
      qr_payload: input.qrPayload,
    })
    .select()
    .maybeSingle();
  return { id: data?.id as string | undefined, error: error?.message ?? null };
}

export async function createFoodOrder(input: {
  userId: string;
  amenityId: string;
  items: { name: string; price: number; qty: number }[];
  total: number;
  counter: string;
  prepMinutes: number;
}) {
  if (!supabase) return { error: null };
  const { error } = await supabase.from('food_orders').insert({
    user_id: input.userId,
    amenity_id: input.amenityId,
    items: input.items,
    total: input.total,
    status: 'preparing',
    pickup_counter: input.counter,
    prep_estimate_minutes: input.prepMinutes,
  });
  return { error: error?.message ?? null };
}

export { isSupabaseConfigured };
