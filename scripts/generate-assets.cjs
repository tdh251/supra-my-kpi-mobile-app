const sharp = require("sharp");
const { Buffer } = require("node:buffer");
const fs = require("node:fs");
fs.mkdirSync("assets", { recursive: true });
function svg(background, scale = 1) {
  return `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">${background ? '<rect width="1024" height="1024" rx="220" fill="#2563EB"/>' : ""}<g transform="translate(512 512) scale(${scale}) translate(-512 -512)" fill="none" stroke="white" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"><path d="M280 720H744M332 628V518M470 628V388M608 628V448M300 400L446 278L558 326L724 202"/><path d="M622 202H724V304"/></g></svg>`;
}
(async () => {
  await sharp(Buffer.from(svg(true)))
    .png()
    .toFile("assets/icon.png");
  await sharp(Buffer.from(svg(false, 0.62)))
    .png()
    .toFile("assets/adaptive-icon.png");
  await sharp(Buffer.from(svg(true)))
    .resize(512)
    .png()
    .toFile("assets/splash-icon.png");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
