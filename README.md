# Plants

A planting guide for the Philippines, live at https://mambo001.github.io/plants-app/

## Updating the plant list

People edit the Google Sheet. The app does not read the sheet itself: it ships with a checked copy, `public/plants.json`. GitHub refreshes that copy about 30 seconds after the last edit, and every night. Changes made to the sheet by scripts do not count as edits and wait for the night. To do it yourself, open Actions > Deploy > Run workflow, or run this and push the result:

```sh
npm run update:plants
```

The command prints what changed and which rows need fixing in the sheet.

- The sheet has one row per crop. Its `otherNames` column lists other names people may search for, and the names a plant had before, so that old links keep working.
- A row with a typo keeps its last good version. A new row stays out of the app until every cell is filled in.
- If the sheet as a whole looks wrong (a renamed header, or more than 5 plants gone at once), nothing is changed. If the plants should go, run `npm run update:plants -- --allow-removals` and push the result.

The allowed values are in `scripts/check-plants.ts`. The update reads the sheet through its Apps Script, `sheet/main.gs`.

### The update after an edit

`sheet/auto-update.gs` starts the Deploy workflow. To set it up, or when its token expires:

1. On GitHub, create a fine-grained token for this repository only, with the permission Actions: read and write.
2. In the sheet, open Extensions > Apps Script > Project Settings and save it under Script Properties as `GITHUB_TOKEN`. Everyone who can edit the sheet can read it.
3. Make sure `auto-update.gs` is there next to `main.gs`, and run `startAutoUpdate` once. It starts a deploy, or says what is wrong.

To stop it, delete its triggers under Triggers in Apps Script.

## Going live

Every push to `master` is checked, built and put live by `.github/workflows/deploy.yml`.

## Watch app

`watch/` is a small Wear OS app that shows the plant list from the site and keeps a copy for offline use. It shows what can be sown this month, and listens for the name of a plant when it opens. The rules for months, dates and names are the same as those of the site in `src/app`, so change them in both places.

A push that changes `watch/` builds it, tries it on a watch emulator and leaves the app under Artifacts of the run (`.github/workflows/watch.yml`). It does not redeploy the site. To install it, turn on Wireless debugging on the watch, connect with `adb pair` and `adb connect`, then run `adb install -r app-release.apk`.

Every version must be signed with the same key, or it cannot update the installed app. The key is in the repository secrets `WATCH_KEYSTORE` and `WATCH_KEYSTORE_PASSWORD`. GitHub does not show secrets again, so keep a backup elsewhere.

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
