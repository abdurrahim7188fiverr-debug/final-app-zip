import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getDeviceId } from '@/lib/customerDevice';

interface ProfileResult {
  success: boolean;
  is_returning: boolean;
  visit_count: number;
  name: string | null;
  profile_id: string;
}

/**
 * Recognises a customer by browser device ID + restaurant.
 * Auto-upserts on mount → updates last_seen + visit_count.
 * Returns whether this is a returning customer.
 */
export const useCustomerProfile = (restaurantId: string | null | undefined) => {
  const [deviceId] = useState<string>(() => getDeviceId());
  const [profile, setProfile] = useState<ProfileResult | null>(null);

  useEffect(() => {
    if (!restaurantId) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase.rpc('upsert_customer_profile', {
        _device_id: deviceId,
        _restaurant_id: restaurantId,
      });
      if (!cancelled && data) setProfile(data as unknown as ProfileResult);
    })();
    return () => { cancelled = true; };
  }, [restaurantId, deviceId]);

  return { deviceId, profile };
};

/** Past orders + reviews for THIS device at THIS restaurant only. */
export const useCustomerHistory = (restaurantId: string | null | undefined) => {
  const deviceId = getDeviceId();

  return useQuery({
    queryKey: ['customer-history', restaurantId, deviceId],
    enabled: !!restaurantId,
    queryFn: async () => {
      const [ordersRes, reviewsRes] = await Promise.all([
        supabase
          .from('orders')
          .select('id, total, status, table_number, created_at, order_items(name, quantity, price)')
          .eq('restaurant_id', restaurantId!)
          .eq('device_id', deviceId)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('customer_reviews')
          .select('id, order_id, rating, comment, created_at')
          .eq('restaurant_id', restaurantId!)
          .eq('device_id', deviceId)
          .order('created_at', { ascending: false }),
      ]);
      return {
        orders: ordersRes.data || [],
        reviews: reviewsRes.data || [],
      };
    },
  });
};

/* Stored phone (localStorage, per-user) — used by LoyaltyRedeem & CustomerReview */
import { userKey } from '@/lib/userScope';
const PHONE_BASE = 'flavor_customer_phone';
export function getStoredCustomerPhone(): string {
  try { return localStorage.getItem(userKey(PHONE_BASE)) || ''; } catch { return ''; }
}
export function setStoredCustomerPhone(p: string) {
  try { localStorage.setItem(userKey(PHONE_BASE), p); } catch { /* ignore */ }
}
