import sharp from 'sharp';
// Fonds Vendre/Recherche : montre HD en gros plan, bracelet qui se fond dans le gris (#F2F2F0)
async function cut(src, seuil) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H, seen = new Uint8Array(N), st = [];
  const bg = i => { const r = data[i*4], g = data[i*4+1], b = data[i*4+2]; return data[i*4+3] < 10 || (Math.min(r,g,b) > seuil && Math.max(r,g,b) - Math.min(r,g,b) < 8); };
  for (let x = 0; x < W; x++) st.push(x, N - W + x); for (let y = 0; y < H; y++) st.push(y*W, y*W + W - 1);
  while (st.length) { const i = st.pop(); if (seen[i] || !bg(i)) continue; seen[i] = 1; data[i*4+3] = 0; const x = i % W; if (x > 0) st.push(i-1); if (x < W-1) st.push(i+1); if (i >= W) st.push(i-W); if (i < N-W) st.push(i+W); }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ background: { r:0,g:0,b:0,alpha:0 }, threshold: 10 }).png().toBuffer();
}
const S = 1000, F = 230; // taille du carré, hauteur du fondu
const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-opacity="0"/><stop offset="${F/S}" stop-opacity="1"/><stop offset="${1-F/S}" stop-opacity="1"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><rect width="${S}" height="${S}" fill="url(#g)"/></svg>`);
for (const [src, out, zoom, seuil] of [['public/images/site/ap-16202-hd.png', 'public/images/site/vendre-fond.jpg', 1.3, 256], ['public/images/site/pp-5712-hd.jpg', 'public/images/site/recherche-fond.jpg', 1.3, 247]]) {
  const c = await cut(src, seuil); const m0 = await sharp(c).metadata();
  const h = Math.min(Math.round(S * zoom), m0.height); // jamais agrandi au-delà de la source
  let w = await sharp(c).resize({ height: h }).png().toBuffer(); let m = await sharp(w).metadata();
  const mh = m.height, mw = m.width;
  if (m.height > S || m.width > S) { const eh = Math.min(S, m.height), ew = Math.min(S, m.width); w = await sharp(w).extract({ left: Math.round((m.width - ew) / 2), top: Math.round((m.height - eh) / 2), width: ew, height: eh }).png().toBuffer(); m = await sharp(w).metadata(); }
  const layer = await sharp({ create: { width: S, height: S, channels: 4, background: { r:0,g:0,b:0,alpha:0 } } })
    .composite([{ input: w, left: Math.round((S - m.width) / 2), top: Math.round((S - m.height) / 2) }]).png().toBuffer();
  const faded = await sharp(layer).composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer();
  await sharp({ create: { width: S, height: S, channels: 3, background: '#F2F2F0' } }).composite([{ input: faded }]).jpeg({ quality: 90 }).toFile(out);
  console.log(out, 'source', m0.width + 'x' + m0.height, '→ montre', mw + 'x' + mh);
}
