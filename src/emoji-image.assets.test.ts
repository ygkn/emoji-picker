/**
 * Verifies that every emoji in emoji-datasource resolves to an image file in
 * the twemoji / noto-emoji submodules. This guards Renovate submodule bumps:
 * noto-emoji once moved its images to 2D/ and the app silently broke.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import emojiJson from 'emoji-datasource/emoji.json';
import { describe, expect, it } from 'vitest';
import {
  type ImageSource,
  type ImageType,
  imageCandidates,
} from './emoji-image';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));

const cases: [ImageSource, ImageType][] = [
  ['twemoji', 'svg'],
  ['twemoji', 'png'],
  ['noto', 'svg'],
  ['noto', 'png'],
];

describe.each(cases)('%s %s images', (source, type) => {
  it('exist for every emoji', () => {
    const missing = emojiJson
      .filter(
        (emoji) =>
          !imageCandidates(emoji.unified, source, type).some((path) =>
            existsSync(publicDir + path),
          ),
      )
      .map((emoji) => `${emoji.unified} (${emoji.short_name})`);

    expect(
      missing,
      'Run `git submodule update --init --depth 1` if every image is missing',
    ).toEqual([]);
  });
});
