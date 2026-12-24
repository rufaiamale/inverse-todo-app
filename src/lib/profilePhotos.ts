import { supabase } from './supabase'

export const PROFILE_AVATAR_BUCKET = 'profile-avatars'
export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024
export const PROFILE_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export function validateProfilePhoto(file: File): string | null {
  if (!(PROFILE_PHOTO_MIME_TYPES as readonly string[]).includes(file.type)) {
    return 'Choose a JPEG, PNG, or WebP image.'
  }
  if (file.size === 0) return 'The selected image is empty.'
  if (file.size > MAX_PROFILE_PHOTO_BYTES) return 'Choose an image that is 5 MB or smaller.'
  return null
}

function avatarPath(userId: string): string {
  return `${userId}/avatar`
}

export async function uploadProfilePhoto(userId: string, file: File): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const validationError = validateProfilePhoto(file)
  if (validationError) throw new Error(validationError)
  const { error } = await supabase.storage.from(PROFILE_AVATAR_BUCKET).upload(avatarPath(userId), file, {
    upsert: true,
    contentType: file.type,
    cacheControl: '3600',
  })
  if (error) throw new Error(error.message || 'Could not upload your profile photo.')
}

export async function removeProfilePhoto(userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.storage.from(PROFILE_AVATAR_BUCKET).remove([avatarPath(userId)])
  if (error) throw new Error(error.message || 'Could not remove your profile photo.')
}

export async function createSignedProfilePhotoUrl(userId: string): Promise<string | null> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.storage
    .from(PROFILE_AVATAR_BUCKET)
    .createSignedUrl(avatarPath(userId), 60 * 60)
  if (error) {
    const message = error.message.toLowerCase()
    if (message.includes('not found') || message.includes('object does not exist')) return null
    throw new Error(error.message || 'Could not load the profile photo.')
  }
  return data.signedUrl
}
