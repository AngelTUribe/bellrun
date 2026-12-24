# Wally

Wally is a daily pixel-art stock trading game built with React and Vite. Ride a New York City elevator through a cutaway skyscraper: every $10 in portfolio value moves the elevator one floor. Each day features the same three seeded stocks and starts with $10,000 in pretend cash.

Buy 25%, 50%, or all of your available cash; sell half or all of your shares; then compare your animated portfolio chart with the Equal Split buy-and-hold benchmark. Your character, market day, and portfolio are saved in local storage. Market data loads automatically from Twelve Data when configured; there is no API-key entry in the app.

## Run locally

```sh
npm install
npm run dev
```

Without an API key, Wally generates a deterministic daily market locally; no backend or account is required. To use Twelve Data locally, set `VITE_STOCK_API_KEY` in `.env` (or `.env.local`) and restart Vite. Quick Replay loads the previous trading session and Live Market refreshes current-day intraday prices, with cached data to reduce API requests.

## Publish on GitHub Pages

1. Push this project to a GitHub repository using the `main` or `master` branch.
2. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
3. Push a commit (or run **Deploy Wally to GitHub Pages** from the Actions tab). The included workflow builds and publishes the site.
4. Once the deploy finishes, open the URL shown in the workflow summary. Project sites use `https://OWNER.github.io/REPOSITORY/`; a `OWNER.github.io` repository uses the root URL.

Vite selects the correct base path automatically during the Pages build. To enable real market data, add a repository Actions variable named `VITE_STOCK_API_KEY` under **Settings → Secrets and variables → Actions → Variables**. The Pages workflow passes it to Vite during the build. The built-in simulated market works if this variable is absent or a market-data request fails.

**Note:** Vite embeds `VITE_*` values in the public client bundle, so a stock API key used by this GitHub Pages app is visible to visitors. Apply any available provider restrictions and usage limits; use a server-side proxy if the key must remain private.

## Checks

```sh
npm run lint
npm run build
```
