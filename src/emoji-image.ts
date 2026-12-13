import type { Emoji } from 'emoji-datasource/emoji.json';

export type ImageSource = 'twemoji' | 'noto';
export type ImageType = 'svg' | 'png';

const VARIATION_SELECTOR_16 = 'fe0f';
const ZERO_WIDTH_JOINER = '200d';
const REGIONAL_INDICATOR_A = 0x1f1e6;
const TAG_LATIN_SMALL_A = 0xe0061;

const codePoints = (unified: Emoji['unified']): string[] =>
  unified.toLowerCase().split('-');

const withoutVariationSelector = (codes: string[]): string[] =>
  codes.filter((code) => code !== VARIATION_SELECTOR_16);

const unique = (paths: string[]): string[] => Array.from(new Set(paths));

/**
 * Twemoji names files by code points without leading zeros, joined by "-".
 * U+FE0F is dropped unless the sequence contains a ZWJ, but a few ZWJ
 * sequences drop it as well, so both spellings are candidates.
 */
const twemojiNames = (unified: Emoji['unified']): string[] => {
  const codes = codePoints(unified).map((code) => code.replace(/^0+/, ''));
  const stripped = withoutVariationSelector(codes).join('-');
  return codes.includes(ZERO_WIDTH_JOINER)
    ? unique([codes.join('-'), stripped])
    : [stripped];
};

/** Noto names files "emoji_u" + code points joined by "_", without U+FE0F. */
const notoName = (unified: Emoji['unified']): string =>
  `emoji_u${withoutVariationSelector(codePoints(unified)).join('_')}`;

/**
 * Returns the region code used by Noto's region-flags PNGs ("JP", "GB-ENG")
 * for flag emoji, or undefined for anything else.
 */
export const flagRegionCode = (
  unified: Emoji['unified'],
): string | undefined => {
  const codes = codePoints(unified).map((code) => Number.parseInt(code, 16));
  const [first, ...rest] = codes;
  if (first === undefined) {
    return undefined;
  }

  const isRegionalIndicator = (code: number) =>
    code >= REGIONAL_INDICATOR_A && code < REGIONAL_INDICATOR_A + 26;
  if (codes.length === 2 && codes.every(isRegionalIndicator)) {
    return String.fromCharCode(
      ...codes.map((code) => code - REGIONAL_INDICATOR_A + 65),
    );
  }

  // Subdivision flags: U+1F3F4 + tag letters + U+E007F (CANCEL TAG)
  const tags = rest.slice(0, -1);
  if (
    first === 0x1f3f4 &&
    rest.at(-1) === 0xe007f &&
    tags.length > 2 &&
    tags.every((code) => code >= TAG_LATIN_SMALL_A && code < 0xe007b)
  ) {
    const letters = String.fromCharCode(
      ...tags.map((code) => code - TAG_LATIN_SMALL_A + 97),
    ).toUpperCase();
    return `${letters.slice(0, 2)}-${letters.slice(2)}`;
  }

  return undefined;
};

/**
 * Candidate URLs (relative to the app base) for an emoji image, most likely
 * first. The asset test checks that every emoji resolves to at least one.
 */
export const imageCandidates = (
  unified: Emoji['unified'],
  source: ImageSource,
  type: ImageType,
): string[] => {
  if (source === 'twemoji') {
    const dir = type === 'svg' ? 'twemoji/svg' : 'twemoji/72x72';
    return twemojiNames(unified).map((name) => `${dir}/${name}.${type}`);
  }

  const region = flagRegionCode(unified);
  if (region !== undefined) {
    // Noto has no 72px flag PNGs; fall back to the flat region-flags set.
    return type === 'svg'
      ? [`noto-emoji/flags-svg/${notoName(unified)}.svg`]
      : [`noto-emoji/flags-png/${region}.png`];
  }
  return [
    `noto-emoji/${type === 'svg' ? 'svg' : '72'}/${notoName(unified)}.${type}`,
  ];
};

if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe('imageCandidates', () => {
    it('strips leading zeros and FE0F for twemoji', () => {
      expect(imageCandidates('0023-FE0F-20E3', 'twemoji', 'svg')).toEqual([
        'twemoji/svg/23-20e3.svg',
      ]);
    });

    it('tries both FE0F spellings of ZWJ sequences for twemoji', () => {
      expect(
        imageCandidates('1F441-FE0F-200D-1F5E8-FE0F', 'twemoji', 'png'),
      ).toEqual([
        'twemoji/72x72/1f441-fe0f-200d-1f5e8-fe0f.png',
        'twemoji/72x72/1f441-200d-1f5e8.png',
      ]);
    });

    it('joins code points with underscores for noto', () => {
      expect(
        imageCandidates('1F468-200D-1F469-200D-1F467', 'noto', 'png'),
      ).toEqual(['noto-emoji/72/emoji_u1f468_200d_1f469_200d_1f467.png']);
    });

    it('uses region flags for noto flags', () => {
      expect(imageCandidates('1F1EF-1F1F5', 'noto', 'png')).toEqual([
        'noto-emoji/flags-png/JP.png',
      ]);
      expect(imageCandidates('1F1EF-1F1F5', 'noto', 'svg')).toEqual([
        'noto-emoji/flags-svg/emoji_u1f1ef_1f1f5.svg',
      ]);
    });
  });

  describe('flagRegionCode', () => {
    it('handles country and subdivision flags', () => {
      expect(flagRegionCode('1F1EF-1F1F5')).toBe('JP');
      expect(flagRegionCode('1F3F4-E0067-E0062-E0073-E0063-E0074-E007F')).toBe(
        'GB-SCT',
      );
      expect(flagRegionCode('1F3F4')).toBeUndefined();
      expect(flagRegionCode('1F1EF')).toBeUndefined();
    });
  });
}
