# GeoLogic

[GeoLogic 5 preview](https://jrokkerman.github.io/GeoLogic-Website/) · [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) · [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/)

This static website introduces GeoLogic 5 with iPhone screen tours and a five-question geography quiz. The [App Store listing](https://apps.apple.com/app/id1538766182) describes version 4.2.0. The site distinguishes the release from the preview on all three pages.

## App Store Connect links

| Language | Marketing | Support | Privacy |
| --- | --- | --- | --- |
| English | [Home](https://jrokkerman.github.io/GeoLogic-Website/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/) |
| Nederlands | [Home](https://jrokkerman.github.io/GeoLogic-Website/nl/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/nl/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/nl/privacy/) |
| Deutsch | [Home](https://jrokkerman.github.io/GeoLogic-Website/de/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/de/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/de/privacy/) |
| Français | [Home](https://jrokkerman.github.io/GeoLogic-Website/fr/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/fr/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/fr/privacy/) |
| Español | [Home](https://jrokkerman.github.io/GeoLogic-Website/es/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/es/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/es/privacy/) |

Direct localized paths use the language in the URL. The English entry points consult saved preferences and the browser language. Explicit choices are stored locally under `geologic.language` and `geologic.theme`. App captures show the English interface. The tour captions and the sample quiz follow the website language. The quiz runs locally without saving scores.

## Development

GitHub Pages serves the root of `main`. All HTML, scripts, images, fonts and compiled CSS are checked in. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and visit [localhost](http://127.0.0.1:8000/).

1. Install Node.js 22 or newer and run `npm ci`.
2. Edit the HTML templates, `src/site.css`, `src/locales/*.json`, or the scripts in `assets/`. The builder checks translations, substitution tokens and local assets. Preserve the order of the capitals and continents used in `assets/guide.js`.
3. Run `npm run build` to compile Tailwind CSS and generate all 15 pages. For text-only updates, `npm run build:pages` works without dependencies. Script and stylesheet links include content hashes for browser caching.
4. Check the three tours, the five quiz topics, retries, language switching, guide and support pages at mobile and desktop widths. Commit the sources and generated output together. Push to `main` to deploy.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

The blue Terrain icon, 15 travel postcards and 12 simulator screenshots come from the GeoLogic project. The device frames are CSS. The geographic silhouettes use [Natural Earth](https://www.naturalearthdata.com/) data from the app. The original hero illustration is described in [Artwork](ARTWORK.md). The site serves [DM Sans](assets/dm-sans-LICENSE.txt) and [Tailwind CSS](assets/tailwind-LICENSE.txt) locally.
