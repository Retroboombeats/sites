# Retroboom Beats: going live

## How it fits
- GitHub repo `retroboombeats-site` holds this folder. Netlify builds it (`npm run build` into `public/`) on every push.
- `beats.json` and `beats/<id>/art.jpg` and `preview.mp3` are public and committed by the upload pipeline.
- `beats/<id>/beat.mp3`, `beat.wav` and `stems.zip` are private. They go to a Cloudflare R2 bucket, never to git (see .gitignore).
- Checkout: cart, then `/.netlify/functions/checkout`, then Stripe Checkout, then `success.html`, which lists downloads. `download` checks the order was paid and the license covers the file, then gives a 10-minute link from R2.
- Every beat in `beats.json` gets its own page at `/beats/<id>/` when Netlify builds, plus a preview picture for shared links (`beat-page.mjs`, `build.mjs`). The build also writes `sitemap.xml` and `robots.txt`.
- Visitor stats use Umami. They stay off until `WEBSITE_ID` is set in `stats.js`.
- Prices are set server-side in `netlify/functions/_shared.mjs` (USD). The "Buy 2, get 1 free" deal is applied there too.

## Clinton's steps (in order)
1. Connect GitHub to Claude: https://claude.ai/connect-github. Create an empty repo `retroboombeats-site`.
2. Netlify: Add new site, then Import from GitHub, then pick `retroboombeats-site`. The build settings come from netlify.toml.
3. Netlify: Site configuration, then Environment variables. Add these yourself and never paste them in chat:
   - `STRIPE_SECRET_KEY`: Stripe Dashboard, then Developers, then API keys. Use the test key (`sk_test_...`) first.
   - `SITE_URL`: e.g. https://retroboombeats.com
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`: from Cloudflare R2. This is a free account, with a 10 GB free tier.
4. Domain on Truehost: in Netlify, go to Domain management and add your domain. Netlify shows DNS records. Add them in Truehost under DNS management, or switch the nameservers to Netlify's.
5. Test a purchase with Stripe's test card 4242 4242 4242 4242. Then swap in the live Stripe key.
