// GET ?session_id=...&beat=...&file=beat.mp3|beat.wav|stems.zip
// Checks the order is paid and the license covers that file, then redirects to a
// short-lived link on private storage (Cloudflare R2, which speaks the S3 API).
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { TIERS, loadBeats, json, safe } from './_shared.mjs';
import { paidCart } from './order.mjs';

const s3 = () => new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
});

export default safe(async (req) => {
  const q = new URL(req.url).searchParams;
  const beat = q.get('beat'), file = q.get('file');
  const order = await paidCart(q.get('session_id')).catch(() => null);
  if (!order) return json(403, { error: 'Order not found or not paid' });
  const line = order.cart.find(([b]) => b === beat);
  if (!line || !TIERS[line[1]]?.files.includes(file)) return json(403, { error: 'Not included in your license' });
  if (file === 'stems.zip' && (await loadBeats(req)).get(beat)?.stems === false) return json(404, { error: 'No stems for this beat' });

  const url = await getSignedUrl(s3(), new GetObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key: `beats/${beat}/${file}`,
    ResponseContentDisposition: `attachment; filename="${beat}-${file}"`,
  }), { expiresIn: 600 });
  return Response.redirect(url, 302);
});
