import { mkdir, writeFile } from 'node:fs/promises';
import { createArena } from '../.contriboom/src/engine/map.ts';
import { simulate } from '../.contriboom/src/engine/simulator.ts';
import { getGitHubContributions } from '../.contriboom/src/github/client.ts';
import { renderSvg } from '../.contriboom/src/renderer/svg.ts';

const username = process.env.CONTRIBOOM_USERNAME ?? 'margerit0';
const calendar = await getGitHubContributions({
  username,
  cacheDirectory: false,
});

// Keep the rightmost 33 weeks, removing the 20 columns marked in the profile.
// Trim before simulation so the robot stays inside the visible calendar.
const days = calendar.contributions.slice(-33 * 7);
const arena = createArena(days, days.length / 7);
const replay = simulate(arena, {
  seed: 42,
  mode: 'clear',
  maxBombs: 5,
  explosionRange: 4,
  blockDamage: 'fade',
});

function alignWithLanguageCard(svg) {
  const size = svg.match(/^<svg[^>]*width="(\d+)" height="(\d+)"/);
  if (!size) throw new Error('The generator returned an unexpected SVG canvas.');
  const width = Number(size[1]);
  const height = Number(size[2]);
  // Match the image heights at the README's 60% / 37% display widths.
  const canvasHeight = Math.max(height, Math.round(width * 165 * 37 / (300 * 60)));
  const top = (height - canvasHeight) / 2;
  return svg
    .replace(`height="${height}"`, `height="${canvasHeight}"`)
    .replace(`viewBox="0 0 ${width} ${height}"`, `viewBox="0 ${top} ${width} ${canvasHeight}"`)
    .replace(/^(<svg[^>]*>)/, `$1\n<rect x="0" y="${top}" width="${width}" height="${canvasHeight}" fill="#ffffff"/>`);
}

const output = 'images/contriboom';
await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(`${output}/game.svg`, alignWithLanguageCard(renderSvg(replay, { label: `@${calendar.login}`, theme: 'github' }))),
  writeFile(`${output}/game-static.svg`, alignWithLanguageCard(renderSvg(replay, { label: `@${calendar.login}`, theme: 'github', animated: false }))),
]);
console.log(`Generated ${arena.width} weeks; ${replay.stats.destroyed}/${replay.stats.totalBoxes} blocks cleared.`);
