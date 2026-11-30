import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

async function generateIcons() {
  const iconsDir = path.resolve('public/icons');
  await fs.mkdir(iconsDir, { recursive: true });
  const svgBuffer = await fs.readFile(path.join(iconsDir, 'icon.svg'));

  await sharp(svgBuffer).resize(192, 192).png().toFile(path.join(iconsDir, 'icon-192.png'));
  await sharp(svgBuffer).resize(512, 512).png().toFile(path.join(iconsDir, 'icon-512.png'));
  await sharp(svgBuffer).resize(180, 180).png().toFile(path.join(iconsDir, 'apple-touch-icon-180.png'));

  // Maskable 512 with safe-zone padding
  const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    <rect width="512" height="512" fill="#141312"/>
    <g transform="translate(51.2, 51.2) scale(0.8)">
      ${svgBuffer.toString().replace(/<svg[^>]*>|<\/svg>/g, '')}
    </g>
  </svg>`;
  await sharp(Buffer.from(maskableSvg))
    .resize(512, 512)
    .png()
    .toFile(path.join(iconsDir, 'icon-maskable-512.png'));

  // iOS Splash Screen (1170x2532 portrait)
  const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1170 2532" width="1170" height="2532">
    <rect width="1170" height="2532" fill="#0E0D0C"/>
    <g transform="translate(429, 1010) scale(0.61)">
      ${svgBuffer.toString().replace(/<svg[^>]*>|<\/svg>/g, '')}
    </g>
  </svg>`;
  await sharp(Buffer.from(splashSvg))
    .resize(1170, 2532)
    .png()
    .toFile(path.join(iconsDir, 'apple-splash-1170x2532.png'));
}

generateIcons().catch((err) => {
  console.error(err);
  process.exit(1);
});
