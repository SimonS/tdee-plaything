import { writeFile } from "node:fs/promises";
import pixelmatch from "pixelmatch";
import sharp from "sharp";

const maxUnchangedRows = 20;

const pixels = (picture, { width, height }) =>
  sharp({
    create: { width, height, channels: 4, background: "transparent" },
  })
    .composite([{ input: picture, left: 0, top: 0 }])
    .raw()
    .toBuffer();

const changedBands = (before, after, { width, height }) => {
  const bands = [];
  for (let y = 0; y < height; y++) {
    const row = [y * width * 4, (y + 1) * width * 4];
    if (before.subarray(...row).equals(after.subarray(...row))) continue;
    const last = bands.at(-1);
    if (last && y - last.bottom <= maxUnchangedRows) last.bottom = y + 1;
    else bands.push({ top: y, bottom: y + 1 });
  }
  return bands;
};

export const comparePictures = async (before, after, diffPath) => {
  const [was, is] = await Promise.all(
    [before, after].map((picture) => sharp(picture).metadata()),
  );
  const size = {
    width: Math.max(was.width, is.width),
    height: Math.max(was.height, is.height),
  };
  const [a, b] = await Promise.all(
    [before, after].map((picture) => pixels(picture, size)),
  );
  const bands = changedBands(a, b, size);
  if (bands.length === 0) return bands;

  const diff = Buffer.alloc(a.length);
  pixelmatch(a, b, diff, size.width, size.height, {
    threshold: 0,
    includeAA: true,
  });
  await writeFile(
    diffPath,
    await sharp(diff, { raw: { ...size, channels: 4 } })
      .png()
      .toBuffer(),
  );
  return bands;
};
