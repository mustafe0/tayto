/** Asset pointers use Lovable's serving path; external hosts need its public origin. */
export function resolveAssetUrl(url: string, origin = import.meta.env['VITE_TAYTO_ASSET_ORIGIN'] ?? ''): string {
  if (!url.startsWith('/__l5e/assets-v1/') || !origin.trim()) return url;
  const base = new URL(origin.trim());
  if (base.protocol !== 'https:') throw new Error('The asset origin must use HTTPS.');
  return new URL(url, base.origin).href;
}