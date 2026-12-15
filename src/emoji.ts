import emojiJson, { type Emoji } from 'emoji-datasource/emoji.json';

import {
  type ImageSource,
  type ImageType,
  imageCandidates,
} from './emoji-image';

export type { ImageType };
export type EmojiSource = 'unicode' | ImageSource;

export class ImageNotFoundError extends Error {
  constructor(unified: string, source: ImageSource, type: ImageType) {
    super(
      `Image not found for emoji: ${display(unified)} from ${source} ${type}`,
    );
    this.name = 'ImageNotFoundError';
  }
}

export const display = (emoji: Emoji['unified']): string =>
  String.fromCodePoint(...emoji.split('-').map((code) => parseInt(code, 16)));

const sortedEmoji: Emoji[] = emojiJson.toSorted(
  (a, b) => a.sort_order - b.sort_order,
);

/** Matches emoji by the character itself, its name or any short name. */
export const queryEmoji = (rawQuery: string): Emoji[] => {
  const query = rawQuery.trim().toLowerCase();
  if (query === '') {
    return sortedEmoji;
  }
  return sortedEmoji.filter(
    (emoji) =>
      display(emoji.unified) === query ||
      (emoji.non_qualified !== null &&
        display(emoji.non_qualified) === query) ||
      emoji.name.toLowerCase().includes(query) ||
      emoji.short_names.some((name) => name.includes(query)),
  );
};

export const groupEmoji = (
  emoji: Emoji[],
): Map<Emoji['category'], Map<Emoji['subcategory'], Emoji[]>> =>
  emoji.reduce((accumulator, emoji) => {
    const category = accumulator.get(emoji.category);
    if (category !== undefined) {
      const subcategory = category.get(emoji.subcategory);
      if (subcategory !== undefined) {
        subcategory.push(emoji);
      } else {
        category.set(emoji.subcategory, [emoji]);
      }
    } else {
      accumulator.set(emoji.category, new Map([[emoji.subcategory, [emoji]]]));
    }
    return accumulator;
  }, new Map());

export const randomEmoji = (): Emoji => {
  const emoji = emojiJson[Math.floor(Math.random() * emojiJson.length)];
  if (emoji === undefined) {
    throw new Error('emoji-datasource is empty');
  }
  return emoji;
};

const fetchImage = async (
  unified: Emoji['unified'],
  source: ImageSource,
  type: ImageType,
): Promise<Blob> => {
  for (const path of imageCandidates(unified, source, type)) {
    const response = await fetch(path);
    // Dev servers answer unknown paths with index.html, so check the type.
    if (
      response.ok &&
      response.headers.get('content-type')?.startsWith('image/')
    ) {
      const blob = await response.blob();
      // SVG is copied as markup so it can be pasted into design tools.
      return type === 'svg'
        ? new Blob([await blob.text()], { type: 'text/plain' })
        : blob;
    }
  }
  throw new ImageNotFoundError(unified, source, type);
};

/**
 * Copies an emoji as text, SVG markup or a PNG image.
 *
 * The ClipboardItem is created synchronously with a Promise so that Safari,
 * which requires clipboard writes to start inside the user gesture, accepts
 * it even though the image is fetched afterwards.
 */
export const copyEmoji = async (
  unified: Emoji['unified'],
  source: EmojiSource,
  type: ImageType,
): Promise<void> => {
  if (source === 'unicode') {
    await navigator.clipboard.writeText(display(unified));
    return;
  }

  const blob = fetchImage(unified, source, type);
  const mimeType = type === 'svg' ? 'text/plain' : 'image/png';
  try {
    await navigator.clipboard.write([new ClipboardItem({ [mimeType]: blob })]);
  } catch (error) {
    // Prefer ImageNotFoundError over the generic clipboard error it causes.
    await blob;
    throw error;
  }
};

if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe('display', () => {
    it('should display emoji', () => {
      expect(display('1F914')).toBe('🤔');
      expect(display('1F97A')).toBe('🥺');
      expect(display('1F468-200D-1F469-200D-1F467-200D-1F466')).toBe(
        '👨‍👩‍👧‍👦',
      );
    });
  });

  describe('queryEmoji', () => {
    it('should query emoji', () => {
      expect(queryEmoji('thinking').map((emoji) => emoji.unified)).toEqual([
        '1F914',
      ]);
    });

    it('should ignore case and surrounding spaces', () => {
      expect(queryEmoji('  Thinking ').map((emoji) => emoji.unified)).toEqual([
        '1F914',
      ]);
    });

    it('should match the emoji itself, with or without FE0F', () => {
      expect(queryEmoji('❤️').map((emoji) => emoji.unified)).toEqual([
        '2764-FE0F',
      ]);
      expect(queryEmoji('❤').map((emoji) => emoji.unified)).toEqual([
        '2764-FE0F',
      ]);
    });

    it('should return emoji in Unicode order', () => {
      expect(queryEmoji('')[0]?.category).toBe('Smileys & Emotion');
    });
  });

  describe('groupEmoji', () => {
    it('should group emoji', () => {
      const grouped = groupEmoji(emojiJson);

      expect(grouped.size).toBe(10);
      expect(grouped.has('Smileys & Emotion')).toBe(true);
      expect(grouped.get('Smileys & Emotion')?.has('face-smiling')).toBe(true);
      expect(
        grouped
          .get('Smileys & Emotion')
          ?.get('face-smiling')
          ?.every(
            (emoji) =>
              emoji.category === 'Smileys & Emotion' &&
              emoji.subcategory === 'face-smiling',
          ),
      ).toBe(true);
    });
  });
}
