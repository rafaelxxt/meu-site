// Converte as fotos de fonte/fotos/ para WebP nos tamanhos em que aparecem (srcset) e a imagem de
// compartilhamento. Rode da raiz do projeto: npm run imagens
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const FONTE = 'fonte/fotos';
const SAIDA = 'public/img';
await mkdir(SAIDA, { recursive: true });

const fotos = [
  { nome: 'experiencia-3d', larguras: [640, 960, 1280, 1920] },
  { nome: 'experiencia-site', larguras: [640, 960, 1280, 1920] },
  { nome: 'sobre', larguras: [560, 840, 1120] },
];

for (const { nome, larguras } of fotos) {
  for (const largura of larguras) {
    await sharp(`${FONTE}/${nome}.png`)
      .resize({ width: largura })
      .webp({ quality: 78, effort: 6 })
      .toFile(`${SAIDA}/${nome}-${largura}.webp`);
  }
  console.log(`${nome}: ${larguras.join(', ')} px`);
}

// compartilhamento (Open Graph / Twitter): 1200 × 630, JPG
await sharp(`${FONTE}/og.png`)
  .resize({ width: 1200, height: 630, fit: 'cover', position: 'centre' })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile('public/og-rs-digital.jpg');
console.log('og-rs-digital.jpg: 1200 × 630');
