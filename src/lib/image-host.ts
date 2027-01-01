/**
 * The only website docs and comments can show images from: PixelVault's CDN. The
 * security policy in next.config.ts blocks the others, because whoever runs them
 * could track readers.
 */
export const IMAGE_HOST = "img.pixelvault.dev";

/** Set NEXT_PUBLIC_PIXELVAULT_API to upload to a PixelVault on your machine. */
export const PIXELVAULT_API = process.env.NEXT_PUBLIC_PIXELVAULT_API || "https://api.pixelvault.dev";

/**
 * Whether the editor can upload images. PixelVault only lets draftmark.app
 * connect accounts (CONNECTED_APPS in its API), so other installations can't.
 */
export function canUploadImages(): boolean {
  return window.location.origin === "https://draftmark.app" || !!process.env.NEXT_PUBLIC_PIXELVAULT_API;
}
