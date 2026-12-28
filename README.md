# GeoLogic

[GeoLogic 5 preview](https://jrokkerman.github.io/GeoLogic-Website/) · [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) · [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/)

This static website introduces GeoLogic 5 with an interactive iPhone, screen tours, a postcard gallery and a daily geography quiz. The [App Store listing](https://apps.apple.com/app/id1538766182) describes version 4.2.0. The site distinguishes the release from the preview on all three pages.

## App Store Connect links

| Language | Marketing | Support | Privacy |
| --- | --- | --- | --- |
| English | [Home](https://jrokkerman.github.io/GeoLogic-Website/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/) |
| Nederlands | [Home](https://jrokkerman.github.io/GeoLogic-Website/nl/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/nl/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/nl/privacy/) |
| Deutsch | [Home](https://jrokkerman.github.io/GeoLogic-Website/de/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/de/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/de/privacy/) |
| Français | [Home](https://jrokkerman.github.io/GeoLogic-Website/fr/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/fr/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/fr/privacy/) |
| Español | [Home](https://jrokkerman.github.io/GeoLogic-Website/es/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/es/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/es/privacy/) |

Direct localized paths use the language in the URL. The English entry points consult saved preferences and the browser language. Explicit choices are stored locally under `geologic.language` and `geologic.theme`. The simulator screenshots show the English app. The interactive phone, tour captions, gallery and quizzes follow the website language.

## Explore the preview

- Use Explore to select Italy, Japan, Switzerland, Greece or France. Each destination has its own illustrated day and night views and two map images. Learn offers practice questions. Challenge opens the daily quiz. Profile shows progress and saved postcards.
- Search the [postcards](https://jrokkerman.github.io/GeoLogic-Website/#postcards) by local name, English name, code or capital. The app atlas supplies 242 entries, including 197 with a capital. The other 45 regions and territories have no capital listed in the atlas. Filter by continent or open the saved collection.
- The [daily challenge](https://jrokkerman.github.io/GeoLogic-Website/#daily) uses the visitor’s local calendar date to select five questions. Each completed day counts once towards the streak, even with zero correct answers. Replaying keeps the best score for that day. Visitors can share their result through the system share sheet or copy it. Practice leaves daily progress unchanged.
- The browser stores bookmarked IDs under `geologic.saved` and daily scores under `geologic.daily.v1`. Streaks and personal bests are calculated from those scores. When local storage is unavailable, progress lasts for the current page. Website progress stays separate from the iOS app.

## Development

GitHub Pages serves the root of `main`. All HTML, scripts, images, fonts and compiled CSS are checked in. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and visit [localhost](http://127.0.0.1:8000/).

1. Install Node.js 22 or newer and run `npm ci`.
2. Edit the HTML templates, `src/site.css`, `src/travel.css`, `src/locales/*.json`, or the scripts in `assets/`. The builder checks translations, substitution tokens and local assets. Preserve the order of the capitals and continents used in `assets/guide.js`.
3. Run `npm run build` to compile Tailwind CSS and generate all 15 pages. For text-only updates, `npm run build:pages` works without dependencies. Script and stylesheet links include content hashes for browser caching.
4. Run `npm test` to check the catalog, destination assets, daily questions and progress tracking.
5. Check the phone tabs, theme, search, saves, tours, quiz, sharing, language switching and support pages at mobile and desktop widths. Commit the sources and generated output together. Push to `main` to deploy.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

The blue Terrain icon, 242 travel postcards and 12 simulator screenshots come from the GeoLogic project. The device frames are CSS. The geographic silhouettes and simplified phone maps use [Natural Earth](https://www.naturalearthdata.com/) data from the app. The maps are static renders of the app’s atlas, terrain and water data. See [Artwork](ARTWORK.md) for all ten panoramas and the prompts used to create them. The site serves [DM Sans](assets/dm-sans-LICENSE.txt) and [Tailwind CSS](assets/tailwind-LICENSE.txt) locally.
