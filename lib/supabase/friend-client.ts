import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

const FRIEND_PHOTO_BUCKET = 'sos_imagenes';
let friendClient: SupabaseClient | null = null;

export function getFriendSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_FRIEND_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_FRIEND_SUPABASE_PUBLISHABLE_KEY;

  return url && key ? { url, key } : null;
}

export function createFriendClient(): SupabaseClient | null {
  const config = getFriendSupabasePublicConfig();
  if (!config) return null;

  friendClient ??= createSupabaseClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return friendClient;
}

export function getFriendAnimalPhotoUrl(photo: string | null, client: SupabaseClient): string | null {
  const value = photo?.trim();
  if (!value) return null;
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(value)) return value;

  const config = getFriendSupabasePublicConfig();
  if (!config) return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      const imageUrl = new URL(value);
      const projectUrl = new URL(config.url);
      const bucketPath = `/storage/v1/object/public/${FRIEND_PHOTO_BUCKET}/`;
      return imageUrl.origin === projectUrl.origin && imageUrl.pathname.startsWith(bucketPath) ? imageUrl.toString() : null;
    } catch {
      return null;
    }
  }

  const objectPath = value.replace(/^\/+/, '').replace(/^sos_imagenes\//, '');
  if (!objectPath || objectPath.split('/').some((part) => part === '.' || part === '..')) return null;
  return client.storage.from(FRIEND_PHOTO_BUCKET).getPublicUrl(objectPath).data.publicUrl;
}
