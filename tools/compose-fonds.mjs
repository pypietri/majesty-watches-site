import sharp from 'sharp';
async function cut(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H, seen = new Uint8Array(N), st = [];
  const bg = i => { const r = data[i*4], g = data[i*4+1], b = data[i*4+2]; return Math.min(r,g,b) > 228 && Math.max(r,g,b) - Math.min(r,g,b) < 18; };
  for (let x = 0; x < W; x++) st.push(x, N - W + x); for (let y = 0; y < H; y++) st.push(y*W, y*W + W - 1);
  while (st.length) { const i = st.pop(); if (seen[i] || !bg(i)) continue; seen[i] = 1; data[i*4+3] = 0; const x = i % W; if (x > 0) st.push(i-1); if (x < W-1) st.push(i+1); if (i >= W) st.push(i-W); if (i < N-W) st.push(i+W); }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ background: { r:0,g:0,b:0,alpha:0 }, threshold: 10 }).png().toBuffer();
}
for (const [src, out, h] of [['/tmp/mk/ap16202.jpg', 'public/images/site/vendre-fond.jpg', 760], ['/tmp/mk/pp5712.jpg', 'public/images/site/recherche-fond.jpg', 700]]) {
  const w = await sharp(await cut(src)).resize({ height: h }).png().toBuffer();
  const m = await sharp(w).metadata();
  const shadow = await sharp(await sharp(w).extend({ top: 70, bottom: 70, left: 70, right: 70, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()).ensureAlpha().modulate({ brightness: 0 }).linear(1, 0).blur(28).composite([{ input: Buffer.from([0,0,0,60]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: 'dest-in' }]).png().toBuffer();
  const cx = 520, top = Math.round((1000 - h) / 2) - 20;
  await sharp({ create: { width: 1000, height: 1000, channels: 3, background: '#F2F2F0' } })
    .composite([{ input: shadow, left: cx - Math.round(m.width/2) + 18 - 70, top: top + 30 - 70 }, { input: w, left: cx - Math.round(m.width/2), top }])
    .jpeg({ quality: 90 }).toFile(out);
  console.log(out, m.width, m.height);
}
