<div align="center">

  # 😃 Emoji  Picker
  
  A PWA to pick and copy emoji as text or image.
  
  <https://ygkn.github.io/emoji-picker/>

  [![code check](https://github.com/ygkn/emoji-picker/actions/workflows/code-check.yml/badge.svg)](https://github.com/ygkn/emoji-picker/actions/workflows/code-check.yml) [![deploy](https://github.com/ygkn/emoji-picker/actions/workflows/deploy.yml/badge.svg)](https://github.com/ygkn/emoji-picker/actions/workflows/deploy.yml)

</div>



## ✨ Features

- Search emojis by name and short names (like GitHub, Slack and so on)
- Copy emoji as text
- Copy emoji as image
  - available formats: PNG, SVG
  - You can paste the image to your PowerPoint or Google Slides presentation, Figma design, and so on
- Installable as a PWA; copying as text works offline

## 🚀 Development

### Requirements

- **Node.js** - the version in [`.node-version`](.node-version)
- **pnpm** - the version in `packageManager` of [`package.json`](package.json)

### Installation

This repository uses git submodules for emoji images. Clone with `--recursive`, or run `git submodule update --init --depth 1` after cloning.

```sh
git clone --recursive https://github.com/ygkn/emoji-picker.git
cd emoji-picker
pnpm install
```

### Scripts

| Command           | Description                                       |
| ----------------- | ------------------------------------------------- |
| `pnpm dev`        | Start the dev server                              |
| `pnpm test`       | Run tests in watch mode                           |
| `pnpm fix`        | Format and auto-fix lint issues (Biome)           |
| `pnpm code-check` | Everything CI runs: lint, type-check, test, build |

### Maintenance

- Dependencies and the emoji image submodules are updated by [Renovate](renovate.json) every Monday morning (JST).
  Non-major updates are batched into one PR and merged automatically once CI passes; major updates get their own PR for review.
- `main` is deployed to GitHub Pages by the [deploy workflow](.github/workflows/deploy.yml). Pull requests are never deployed.
