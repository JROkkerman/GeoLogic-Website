# GeoLogic

[GeoLogic 5 preview](https://jrokkerman.github.io/GeoLogic-Website/) · [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) · [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/)

GeoLogic is a geography app for iPhone and iPad. This site introduces Pip in the GeoLogic 5 preview and links to the [App Store release](https://apps.apple.com/app/id1538766182), version 4.2.0. The download does not yet include Pip.

## App Store Connect links

| Language | Marketing | Support | Privacy |
| --- | --- | --- | --- |
| English | [Home](https://jrokkerman.github.io/GeoLogic-Website/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/) |
| Nederlands | [Home](https://jrokkerman.github.io/GeoLogic-Website/nl/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/nl/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/nl/privacy/) |
| Deutsch | [Home](https://jrokkerman.github.io/GeoLogic-Website/de/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/de/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/de/privacy/) |
| Français | [Home](https://jrokkerman.github.io/GeoLogic-Website/fr/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/fr/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/fr/privacy/) |
| Español | [Home](https://jrokkerman.github.io/GeoLogic-Website/es/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/es/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/es/privacy/) |

Direct localized paths use the language in the URL. The English entry points consult saved preferences and the browser language. Explicit choices are stored locally under `geologic.language` and `geologic.theme`. The simulator screenshots show the English app. Screen descriptions follow the website language.

## Website

The overview, support and privacy pages are available in five languages. The device selector switches between iPhone, iPad and iPhone Duo using native radio controls and CSS. The only JavaScript on these pages handles language, appearance and navigation preferences.

The former browser games are preserved in [the previous release](https://github.com/JROkkerman/GeoLogic-Website/tree/da487bb5464f55335d82d527bd33f655f23556c2). Old game fragments open the app homepage. Legacy place URLs redirect to the homepage in their original language. These redirects stay out of the sitemap. The new site leaves earlier progress on the visitor’s device and does not register a service worker. The existing network-first worker remains available for earlier offline installations.

## Development

GitHub Pages serves the root of `main`. Use Node.js 22 or later. Run `npm ci`, edit the templates and translations under `src/`, then run `npm run build` and `npm test`. Commit the generated HTML, CSS and sitemap. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and open [localhost](http://127.0.0.1:8000/).

`src/build.mjs` generates 15 pages and uses the IDs from `src/places.json` for the 1,210 old bookmarks. The CSS and language script use content hashes. The native app and its project files are maintained separately.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

Pip is rendered directly from the app’s SwiftUI artwork in `Phone/UI/PipArt.swift` using the standard compass and yellow scarf. The homepage uses the curious pose and the support page uses the delighted pose. The iPhone shows the Italian map. The portrait iPad capture comes from `Docs/Map46/NorwayPad.png` (1640 × 2360). The iPhone Duo preview uses `Docs/MapTesting/Atlas-Japan.png` (1536 × 1080 after orientation). The Duo view represents the simulator’s inner display. All three are English screenshots of the preview. The five official black [App Store badges](https://developer.apple.com/app-store/marketing/guidelines/) are served locally in their original languages.

## Artwork archive

The blue Terrain icon, 242 travel postcards and 12 simulator screenshots come from the GeoLogic project. The device frames are CSS. The geographic silhouettes and simplified phone maps use [Natural Earth](https://www.naturalearthdata.com/) data from the app. The phone maps are static renders of the app’s atlas, terrain and water data. The retired interactive world map used simplified vectors, with point markers for small places. The principal landmass or island group was used for outline questions. See [Artwork](ARTWORK.md) for the 24 panoramas and the prompts used to create them. The site serves [DM Sans](assets/dm-sans-LICENSE.txt) and [Tailwind CSS](assets/tailwind-LICENSE.txt) locally.

## Archived data sources and credits

The snapshot imported from GeoLogic includes 242 map entries, 219 capital or seat labels and 211 reviewed capital questions. Flags are available for the 237 entries with two-letter codes. The five other geographic features or regions have no standard flag in the source. The [flag-icons](https://github.com/lipis/flag-icons) 7.3.2 illustrations are included under the [MIT license](assets/flags/LICENSE.txt).

The 2024 data previously shown on place pages came from World Development Indicators, [population](https://data.worldbank.org/indicator/SP.POP.TOTL) (UN, national statistics offices and Eurostat) and [land area](https://data.worldbank.org/indicator/AG.LND.TOTL.K2) (FAO). Selected data and [GeoNames](https://www.geonames.org/) place labels and coordinates are adapted from the app under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Figures are formatted by locale. Unavailable observations are omitted. Statistical coverage may differ from the simplified map.

For a new atlas snapshot, run `python3 scripts/atlas.py <app-data-directory> <flag-icons/flags/4x3>` from the repository root with Pillow and NumPy installed, then rebuild and run the tests. The app directory must include Atlas.json, Geography.json, Water.json and the Terrain tiles. This import is optional for routine website builds. The static share previews in `assets/social` are 1200 × 630 JPEG exports of the corresponding travel art.

Language samples and currencies use [Unicode CLDR](https://github.com/unicode-org/cldr-json) 49.0.0, with its [license](assets/unicode-LICENSE.txt). Up to five languages are selected, favoring official and regional entries. Currency records are filtered by date. Time zones come from the public-domain [IANA zone.tab](https://data.iana.org/time-zones/tzdb/zone.tab). The browser formats local times and groups locations with identical current offsets. Gaps in source coverage are left blank. The app supplies the original English postcard titles. Localized captions and the twelve featured scene descriptions are in `src/captions.json` and `src/landmarks.json`. Latitude comparisons use the atlas pins and approximate great-circle distances.

To refresh those inputs, run `node scripts/places.mjs <cldr-core-folder> <zone.tab> <PostcardTitles.json> YYYY-MM-DD` and rebuild. The current snapshot uses 2026-12-28.

### Landmark references

The scene coordinates in `src/pins.json` use the published positions for [Positano](https://en.wikipedia.org/wiki/Positano), [Mount Fuji](https://en.wikipedia.org/wiki/Mount_Fuji), [the Matterhorn](https://en.wikipedia.org/wiki/Matterhorn), [Oia](https://en.wikipedia.org/wiki/Oia,_Greece), [the Eiffel Tower](https://en.wikipedia.org/wiki/Eiffel_Tower), [Sugarloaf Mountain](https://en.wikipedia.org/wiki/Sugarloaf_Mountain), [the Giza pyramids](https://en.wikipedia.org/wiki/Giza_pyramid_complex), [Maasai Mara](https://en.wikipedia.org/wiki/Maasai_Mara), [Sydney Opera House](https://en.wikipedia.org/wiki/Sydney_Opera_House), [Machu Picchu](https://en.wikipedia.org/wiki/Machu_Picchu), [Moraine Lake](https://en.wikipedia.org/wiki/Moraine_Lake) and [the Taj Mahal](https://en.wikipedia.org/wiki/Taj_Mahal).
