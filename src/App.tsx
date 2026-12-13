import {
  type FC,
  type MouseEventHandler,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react';
import {
  copyEmoji,
  display,
  type EmojiSource,
  groupEmoji,
  type ImageType,
  queryEmoji,
  randomEmoji,
} from './emoji';

const placeholderEmoji = randomEmoji();

const placeholder = [
  placeholderEmoji.short_name,
  placeholderEmoji.name.toLowerCase() === placeholderEmoji.short_name
    ? ''
    : placeholderEmoji.name.toLowerCase(),
  display(placeholderEmoji.unified),
  placeholderEmoji.text,
]
  .filter(Boolean)
  .map((text) => `"${text}"`)
  .join(' or ');

const sources: readonly EmojiSource[] = ['unicode', 'twemoji', 'noto'];
const imageTypes: readonly ImageType[] = ['svg', 'png'];

const NOTICE_TIMEOUT_MS = 4000;

type Notice = { kind: 'success' | 'error'; message: string };

const RadioGroup = <Value extends string>({
  legend,
  name,
  values,
  current,
  onChange,
  disabled = false,
  description,
  className,
}: {
  legend: string;
  name: string;
  values: readonly Value[];
  current: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
  description?: string | undefined;
  className: string;
}) => {
  const descriptionId = useId();
  return (
    <fieldset
      className="flex flex-wrap items-center gap-x-4 gap-y-1"
      disabled={disabled}
      aria-describedby={description === undefined ? undefined : descriptionId}
    >
      <legend className="float-left mr-2 font-bold">{legend}</legend>
      {values.map((value) => (
        <label key={value} className="label cursor-pointer gap-2">
          <input
            type="radio"
            name={name}
            value={value}
            className={`radio ${className}`}
            checked={value === current}
            onChange={() => onChange(value)}
          />
          <span className="text-base-content">{value}</span>
        </label>
      ))}
      {description !== undefined && (
        <span id={descriptionId} className="text-sm text-base-content/70">
          {description}
        </span>
      )}
    </fieldset>
  );
};

export const App: FC = () => {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<EmojiSource>('unicode');
  const [imageType, setImageType] = useState<ImageType>('svg');
  const [notice, setNotice] = useState<Notice | null>(null);

  // Keep typing responsive while ~1,900 buttons re-render.
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(() => queryEmoji(deferredQuery), [deferredQuery]);
  const grouped = useMemo(() => groupEmoji(results), [results]);

  useEffect(() => {
    // Errors stay until dismissed so they can be read at any pace.
    if (notice?.kind !== 'success') {
      return;
    }
    const timer = setTimeout(() => setNotice(null), NOTICE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleClickEmoji = useCallback<MouseEventHandler<HTMLButtonElement>>(
    async (event) => {
      const unified = event.currentTarget.dataset['emojiUnified'];
      if (unified === undefined) {
        throw new Error('data-emoji-unified is undefined');
      }

      const format = source === 'unicode' ? 'text' : `${source} ${imageType}`;
      try {
        await copyEmoji(unified, source, imageType);
        setNotice({
          kind: 'success',
          message: `Copied ${display(unified)} as ${format} to clipboard!`,
        });
      } catch (error) {
        setNotice({
          kind: 'error',
          message: `Could not copy ${display(unified)} as ${format}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        });
      }
    },
    [source, imageType],
  );

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-4 p-4">
      <header className="flex flex-col items-center gap-2">
        <h1 className="text-3xl font-black">
          <span aria-hidden="true">😃 </span>
          Emoji Picker
        </h1>
        <p>Pick and copy emoji as text or image</p>
      </header>

      <search className="flex flex-col gap-3 bg-base-100 py-2 sm:sticky sm:top-0 sm:z-10">
        <label className="flex w-full flex-col gap-2">
          <span>Search emoji</span>
          <input
            type="search"
            name="query"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            className="input input-primary w-full"
            placeholder={placeholder}
            autoComplete="off"
          />
        </label>
        <RadioGroup
          legend="Copy as"
          name="source"
          values={sources}
          current={source}
          onChange={setSource}
          className="radio-primary"
        />
        <RadioGroup
          legend="Image type"
          name="image-type"
          values={imageTypes}
          current={imageType}
          onChange={setImageType}
          disabled={source === 'unicode'}
          description={
            source === 'unicode'
              ? 'Choose twemoji or noto to copy as an image.'
              : undefined
          }
          className="radio-secondary"
        />
      </search>

      <main className="flex w-full flex-col gap-4">
        <p className="text-sm text-base-content/70">
          {results.length === 0
            ? `No emoji found for "${deferredQuery.trim()}".`
            : `${results.length} emoji`}
        </p>
        {Array.from(grouped).map(([category, subcategories]) => (
          <details key={category} className="w-full space-y-2" open>
            <summary className="cursor-pointer">
              <h2 className="inline text-lg font-bold">{category}</h2>
            </summary>

            {Array.from(subcategories).map(([subcategory, items]) => (
              <section key={subcategory} className="space-y-1">
                <h3 className="text-base-content/80">{subcategory}</h3>
                <ul className="flex flex-wrap gap-1">
                  {items.map((emoji) => (
                    <li key={emoji.unified}>
                      <button
                        type="button"
                        className="btn btn-square btn-ghost text-2xl"
                        onClick={handleClickEmoji}
                        data-emoji-unified={emoji.unified}
                        aria-label={emoji.name.toLowerCase()}
                        title={emoji.name.toLowerCase()}
                      >
                        {display(emoji.unified)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </details>
        ))}
      </main>

      <footer className="text-center text-sm text-base-content/70">
        <p>
          Emoji data from{' '}
          <a className="link" href="https://github.com/iamcal/emoji-data">
            emoji-data
          </a>
          . Images from{' '}
          <a className="link" href="https://github.com/jdecked/twemoji">
            Twemoji
          </a>{' '}
          (CC-BY 4.0) and{' '}
          <a className="link" href="https://github.com/googlefonts/noto-emoji">
            Noto Emoji
          </a>{' '}
          (Apache 2.0).
        </p>
      </footer>

      {/* Always rendered so screen readers pick up changes to its content. */}
      <div className="toast toast-center z-20" role="status">
        {notice !== null && (
          <div
            className={`alert ${
              notice.kind === 'success' ? 'alert-success' : 'alert-error'
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
