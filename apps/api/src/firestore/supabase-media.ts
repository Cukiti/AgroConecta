import { uuidSchema } from '@agroconecta/contracts';

export function mediaName(key: string, variant: 'full' | 'thumbnail') {
  return `${uuidSchema.parse(key)}-${variant}.webp`;
}

export class SupabaseMedia {
  private readonly base: string;
  private readonly headers: HeadersInit;
  private readonly bucket: string;

  constructor() {
    const url = new URL(process.env.SUPABASE_URL ?? '');
    if (
      url.protocol !== 'https:' ||
      !url.hostname.endsWith('.supabase.co') ||
      url.href !== `${url.origin}/`
    )
      throw new Error('SUPABASE_URL must be the HTTPS project origin');
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!key?.startsWith('sb_secret_')) throw new Error('SUPABASE_SECRET_KEY is required');
    const bucket = process.env.SUPABASE_MEDIA_BUCKET ?? 'agroconecta-private-media';
    if (!/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(bucket))
      throw new Error('Invalid Supabase bucket name');

    this.base = `${url.origin}/storage/v1`;
    this.headers = { apikey: key };
    this.bucket = bucket;
  }

  private request(path: string, options: RequestInit = {}) {
    return fetch(this.base + path, {
      ...options,
      headers: { ...this.headers, ...options.headers },
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  }

  async verifyPrivateBucket() {
    const response = await this.request(`/bucket/${this.bucket}`);
    if (!response.ok || (await response.json()).public !== false)
      throw new Error('Supabase Storage requires an existing private bucket');
  }

  async save(name: string, bytes: Buffer, overwrite = false) {
    const response = await this.request(`/object/${this.bucket}/${name}`, {
      method: 'POST',
      headers: {
        'content-type': 'image/webp',
        'cache-control': 'private,no-store',
        'x-upsert': String(overwrite),
      },
      body: new Uint8Array(bytes),
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error(`Supabase Storage upload HTTP ${response.status}`);
  }

  async erase(name: string) {
    const response = await this.request(`/object/${this.bucket}/${name}`, { method: 'DELETE' });
    await response.body?.cancel();
    if (!response.ok && response.status !== 404)
      throw new Error(`Supabase Storage delete HTTP ${response.status}`);
  }

  async read(name: string) {
    const response = await this.request(`/object/authenticated/${this.bucket}/${name}`);
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Supabase Storage download HTTP ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }
}
