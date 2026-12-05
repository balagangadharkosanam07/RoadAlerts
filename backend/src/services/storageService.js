import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

export async function uploadAlertImage(file, folderPrefix) {
  if (!supabaseAdmin) {
    const err = new Error(
      'Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
    );
    err.status = 503;
    throw err;
  }

  const ext = MIME_TO_EXT[file.verifiedMime] || 'jpg';
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const storagePath = `${folderPrefix}/${fileName}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from(env.supabaseStorageBucket)
    .upload(storagePath, file.buffer, {
      contentType: file.verifiedMime,
      upsert: false
    });

  if (uploadError) {
    const err = new Error(`Failed to store image evidence: ${uploadError.message}`);
    err.status = 502;
    throw err;
  }

  const { data: publicData } = supabaseAdmin.storage
    .from(env.supabaseStorageBucket)
    .getPublicUrl(storagePath);

  return {
    storageBucket: env.supabaseStorageBucket,
    storagePath,
    publicUrl: publicData.publicUrl,
    mimeType: file.verifiedMime,
    sizeBytes: file.size
  };
}

export async function deleteStoredImage(storageBucket, storagePath) {
  if (!supabaseAdmin || !storagePath) return;
  try {
    await supabaseAdmin.storage.from(storageBucket).remove([storagePath]);
  } catch {
    // Best-effort cleanup
  }
}
