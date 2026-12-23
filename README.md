# BellRun

BellRun is a daily, two-minute stock-trading arcade simulation built with React and Vite. Players choose four companies to trade with simulated cash, optional short positions and leverage, automated stop/target orders, and compare their results with an equal-split buy-and-hold benchmark.

Before a run, players can search a curated pool of 100 large-cap companies and save any four as their lineup. The selected companies are used consistently for the day's market, watchlist, and equal-split benchmark.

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
