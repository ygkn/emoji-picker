// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

class FakeClipboardItem {
  readonly items: Record<string, Promise<Blob> | Blob>;
  constructor(items: Record<string, Promise<Blob> | Blob>) {
    this.items = items;
  }
}

const setup = () => {
  const user = userEvent.setup();
  render(<App />);
  // userEvent.setup() installs a clipboard stub; spy on it afterwards.
  const writeText = vi.spyOn(navigator.clipboard, 'writeText');
  const write = vi
    .spyOn(navigator.clipboard, 'write')
    .mockImplementation(async () => {});
  return { user, writeText, write };
};

beforeEach(() => {
  vi.stubGlobal('ClipboardItem', FakeClipboardItem);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App', () => {
  it('filters emoji by name, ignoring case', async () => {
    const { user } = setup();

    await user.type(screen.getByRole('searchbox'), 'Thinking');

    expect(await screen.findByText('1 emoji')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'thinking face' })).toBeTruthy();
  });

  it('tells the user when nothing matches', async () => {
    const { user } = setup();

    await user.type(screen.getByRole('searchbox'), 'zzzzzz');

    expect(
      await screen.findByText('No emoji found for "zzzzzz".'),
    ).toBeTruthy();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('enables image types only for image sources', async () => {
    const { user } = setup();
    const imageType = screen.getByRole('group', { name: /image type/i });

    // Disabled through the <fieldset>, which also hides it from AT focus.
    const svg = () => within(imageType).getByRole('radio', { name: 'svg' });
    expect(svg().matches(':disabled')).toBe(true);

    await user.click(screen.getByRole('radio', { name: 'twemoji' }));

    expect(svg().matches(':disabled')).toBe(false);
  });

  it('copies emoji as text and announces it', async () => {
    const { user, writeText } = setup();

    await user.click(screen.getByRole('button', { name: 'thinking face' }));

    expect(writeText).toHaveBeenCalledWith('🤔');
    expect(screen.getByRole('status').textContent).toContain(
      'Copied 🤔 as text to clipboard!',
    );
  });

  it('copies emoji as a PNG image', async () => {
    const fetch = vi.fn(
      async () =>
        new Response('png', { headers: { 'content-type': 'image/png' } }),
    );
    vi.stubGlobal('fetch', fetch);
    const { user, write } = setup();

    await user.click(screen.getByRole('radio', { name: 'twemoji' }));
    await user.click(screen.getByRole('radio', { name: 'png' }));
    await user.click(screen.getByRole('button', { name: 'thinking face' }));

    expect(fetch).toHaveBeenCalledWith('twemoji/72x72/1f914.png');
    const item = write.mock.calls[0]?.[0][0];
    expect(item).toBeInstanceOf(FakeClipboardItem);
    expect(Object.keys((item as unknown as FakeClipboardItem).items)).toEqual([
      'image/png',
    ]);
    expect(await screen.findByText(/Copied 🤔 as twemoji png/)).toBeTruthy();
  });

  it('reports images that cannot be found', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    );
    const { user, write } = setup();
    write.mockRejectedValue(new DOMException('Failed', 'NotAllowedError'));

    await user.click(screen.getByRole('radio', { name: 'noto' }));
    await user.click(screen.getByRole('button', { name: 'thinking face' }));

    expect(
      await screen.findByText(/Could not copy 🤔 as noto svg: Image not found/),
    ).toBeTruthy();
  });
});
