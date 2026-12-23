# BellRun

BellRun is a goofy, daily pixel-art stock race built with React and Vite. Everyone gets the same three seeded stocks, $10,000 in pretend cash, and a crew of five Wall Street oddballs to race from the opening bell to 4:00 PM.

Buy 25%, 50%, or all of your available cash; sell half or all of your shares; then watch your custom character track your portfolio through the day. The dashed Equal Split line is a benchmark, not a rival. Your character, day, and portfolio are saved in local storage, and the settings gear can enable a 15-second fast-forward demo.

## Run locally

```sh
npm install
npm run dev
```

Use the landing-page gear to optionally enter a free Twelve Data API key. The key is stored in this browser and requests are sent directly to Twelve Data. Without a key, BellRun generates a deterministic daily market locally; no backend or account is required.

## Publish on GitHub Pages

1. Push this project to a GitHub repository using the `main` or `master` branch.
2. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
3. Push a commit (or run **Deploy BellRun to GitHub Pages** from the Actions tab). The included workflow builds and publishes the site.
4. Once the deploy finishes, open the URL shown in the workflow summary. Project sites use `https://OWNER.github.io/REPOSITORY/`; a `OWNER.github.io` repository uses the root URL.

Vite selects the correct base path automatically during the Pages build. The built-in simulated market works without credentials. Don’t put a private Twelve Data key in a `VITE_` build variable: client-side values are visible to visitors. Players can enter their own key in the app instead.

## Checks

```sh
npm run lint
npm run build
```
