# GeoLogic

[GeoLogic 5 preview](https://jrokkerman.github.io/GeoLogic-Website/) · [Support](https://jrokkerman.github.io/GeoLogic-Website/support/) · [Privacy](https://jrokkerman.github.io/GeoLogic-Website/privacy/)

This static website introduces GeoLogic 5 with an interactive iPhone, screen tours, a postcard gallery and a daily geography quiz. The [App Store listing](https://apps.apple.com/app/id1538766182) describes version 4.2.0. All five languages include the interactive preview, support and privacy pages, and 242 individual destination pages.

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

- Use the arrow buttons or swipe on the phone to explore twelve destinations. The panorama and map change with the theme. The motion control pauses the animated sky and water. The site respects reduced motion.
- Search the [world map](https://jrokkerman.github.io/GeoLogic-Website/#map) and [postcards](https://jrokkerman.github.io/GeoLogic-Website/#postcards) by local name, English name, code or capital. Zoom with the buttons, pinch, or focus the map and use +, −, the arrows and Home. Each entry has a localized page such as [Japan](https://jrokkerman.github.io/GeoLogic-Website/places/jp/), with a locator, facts, related places, a save button and a lesson.
- Open a place or answer correctly in a completed round to earn a [passport](https://jrokkerman.github.io/GeoLogic-Website/#passport) stamp. The map highlights collected places. Achievements track stamps, continent coverage, perfect daily rounds and streaks.
- The [daily challenge](https://jrokkerman.github.io/GeoLogic-Website/#daily) selects five different topics and continents using the visitor’s local calendar date. Each completed day counts once towards the streak, even with zero correct answers. Replaying keeps a separate best score for each difficulty. All three levels count towards the same streak. Older scores stay unranked because they have no saved difficulty. Difficulty changes the number and similarity of choices. Players can download an illustrated PNG result. Sharing uses the system share sheet where supported, with text and clipboard fallbacks.
- [Practice](https://jrokkerman.github.io/GeoLogic-Website/#practice) lets players choose a region, topic, level and length. Small pools stop at the available question count. Review up to 20 missed questions at a time. Correct answers in completed rounds remove matching questions from the list. Practice and review leave daily scores unchanged.
- The browser stores bookmarked IDs under `geologic.saved`, daily scores under `geologic.levels.v1` (legacy `geologic.daily.v1` remains readable), topic counts, review dates and expedition progress under `geologic.learning.v1`, visited IDs under `geologic.passport.v1` and missed question identifiers under `geologic.review.v1`. The chosen answers stay out of storage. When local storage is unavailable, progress lasts for the current page. Website progress stays separate from the iOS app.

## Learning and sharing

- [Map quiz](https://jrokkerman.github.io/GeoLogic-Website/#map-quiz) uses the atlas geometry and lettered pins. Pick a highlighted region or pin, or use the matching keyboard-accessible button. Regional continent practice asks which candidate belongs to the selected region.
- [Your journey](https://jrokkerman.github.io/GeoLogic-Website/#journey) tracks the last seven days, overall topic accuracy, weakest places and level records. Only completed rounds count. One, two and four different correctly answered topics for a place earn bronze, silver and gold. Switch the atlas to Medals to see the colors. Current recall tracks the latest answer for each attempted topic separately. Old medals and stamps remain valid. Dates are shown only when recorded.
- Mistakes enter immediate review and a separate schedule. The first recall is due the following local day. Correct scheduled recalls advance by 3, 7 and 14 days. A miss restarts the schedule. The dashboard lists due items, and matching practice rounds prioritize them.
- [Expeditions](https://jrokkerman.github.io/GeoLogic-Website/#expeditions) cover the Alps, an African safari and the Mediterranean. Each correct stop persists, including successful retries. Complete all five for the passport badge.
- A friend link uses a versioned URL fragment containing the question and option IDs, variant, order and score. Difficulty comes from the number of choices. Opening it replays the same round in the recipient’s language and compares results locally. Shared rounds do not affect the daily streak. Scores are self-reported. There are no accounts or server-side leaderboards.
- [Offline download](https://jrokkerman.github.io/GeoLogic-Website/#offline) saves all place pages for the current language, quizzes and media on request. HTTPS or localhost is required. The service worker only handles requests inside this site’s scope. Downloads resume from cached files, and a completed refresh replaces the previous pack for that language. The browser may evict data. Removing the pack does not reset progress. Install through the browser menu, or use Add to Home Screen in Safari.

## Games and profiles

- The [Play hub](https://jrokkerman.github.io/GeoLogic-Website/#play) shows difficulty, rules and personal records. [Local profiles](https://jrokkerman.github.io/GeoLogic-Website/#profiles) keep progress in separate browser storage keys. Existing progress stays with the first explorer. All users of the browser can switch profiles. Theme, language and offline packs are shared.
- [Type the answer](https://jrokkerman.github.io/GeoLogic-Website/#typing) uses place and capital names from all five catalogs. It accepts accents, common aliases and unambiguous single edits in longer names. An exact match for another place takes precedence over typo correction. Typed challenges use a separate link format.
- [Weekly challenges](https://jrokkerman.github.io/GeoLogic-Website/#weekly) rotate through six themes every Monday by local date. Eight correct answers out of ten earn that week’s illustrated passport badge. [Practice for you](https://jrokkerman.github.io/GeoLogic-Website/#smart) prioritizes scheduled reviews, missed questions, distant guesses and topics last attempted at least a week ago.
- [Border challenge](https://jrokkerman.github.io/GeoLogic-Website/#borders) uses breadth-first search over the atlas’s reciprocal land borders within one continent. The simplified atlas determines the crossings. Easy routes need 2–3 crossings, standard 4–5 and expert 6–9. A shortest path earns a star and 50 XP. Longer journeys earn 20 XP.
- Each correct quiz answer earns 10 XP. A completed Pinpoint round earns its score divided by 100, rounded. Level 1 starts at 0 XP, level 2 at 100, level 3 at 400 and level 4 at 900. Pinpoint keeps the most recent 100 complete rounds, tracks mean error and percent within 500 km, and compares two equal groups of up to five recent rounds. Rematches keep the cities and opponent.
- The [3D globe](https://jrokkerman.github.io/GeoLogic-Website/#globe) projects the local atlas onto a sphere. Drag or use arrow keys to rotate. Plus, minus and Home control zoom and reset. The daylight boundary is an approximation based on season and UTC. Amber markers identify the illustrated scenes. [Compare places](https://jrokkerman.github.io/GeoLogic-Website/#compare) uses atlas pins for distance, 2024 statistics where available and the browser clock for local times.

## Playing and moving progress

- [Pinpoint capitals](https://jrokkerman.github.io/GeoLogic-Website/#pinpoint) gives players five capital cities. Select a location by tapping, clicking or using arrow keys, then confirm. Zoom with the buttons or plus and minus keys. Scores are rounded from 1,000 × exp(−distance in km / 1,600). Links include only the five place IDs and the sender’s total.
- [Collections](https://jrokkerman.github.io/GeoLogic-Website/#collections) can start with bookmarks or a new selection. The link encodes the topic and place IDs. Names stay in the local journal. Each play draws up to 20 questions. Mixed practice exhausts its eligible places before repeating one.
- [The passport](https://jrokkerman.github.io/GeoLogic-Website/#passport) has a continent selector, dated stamps, awards, a printable PNG poster and JSON backup controls. Restore validates the file before asking to replace the active explorer’s progress. Preferences, downloads and app data stay separate. Daily best scores remain independent of first scores. For friend challenges the browser remembers the first score for up to 200 distinct question sets.
- The hero location links to a comparison between the scene and the capital. Nearby places use straight-line distances to the atlas pins. The city or landmark marks the subject of the illustration.

## Development

GitHub Pages serves the root of `main`. All HTML, scripts, images, fonts and compiled CSS are checked in. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and visit [localhost](http://127.0.0.1:8000/).

1. Install Node.js 22 or newer and run `npm ci`.
2. Edit the HTML templates, `src/site.css`, `src/travel.css`, `src/journey.css`, `src/progress.css`, `src/journey-tools.css`, `src/games.css`, `src/locales/*.json`, or the scripts in `assets/`. The builder checks translations, substitution tokens and local assets. Preserve the atlas region order in each language.
3. Run `npm run build` to compile Tailwind CSS and generate all 1,225 pages, five shared catalogs, install manifests, an offline file list and the sitemap. For text-only updates, `npm run build:pages` works without dependencies. Script and stylesheet links include content hashes for browser caching.
4. Run `npm test` to check the catalog, destination assets, daily questions and progress tracking.
5. Check the phone tabs, theme, search, saves, tours, quiz, sharing, language switching and support pages at mobile and desktop widths. Commit the sources and generated output together. Push to `main` to deploy.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

The blue Terrain icon, 242 travel postcards and 12 simulator screenshots come from the GeoLogic project. The device frames are CSS. The geographic silhouettes and simplified phone maps use [Natural Earth](https://www.naturalearthdata.com/) data from the app. The phone maps are static renders of the app’s atlas, terrain and water data. The interactive world map uses simplified vectors, with point markers for small places. The principal landmass or island group is used for outline questions. See [Artwork](ARTWORK.md) for the 24 panoramas and the prompts used to create them. The site serves [DM Sans](assets/dm-sans-LICENSE.txt) and [Tailwind CSS](assets/tailwind-LICENSE.txt) locally.

## Data sources and credits

The snapshot imported from GeoLogic includes 242 map entries, 219 capital or seat labels and 211 reviewed capital questions. Flags are available for the 237 entries with two-letter codes. The five other geographic features or regions have no standard flag in the source. The [flag-icons](https://github.com/lipis/flag-icons) 7.3.2 illustrations are included under the [MIT license](assets/flags/LICENSE.txt).

The 2024 data shown on place pages come from World Development Indicators, [population](https://data.worldbank.org/indicator/SP.POP.TOTL) (UN, national statistics offices and Eurostat) and [land area](https://data.worldbank.org/indicator/AG.LND.TOTL.K2) (FAO). Selected data and [GeoNames](https://www.geonames.org/) place labels and coordinates are adapted from the app under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Figures are formatted by locale. Unavailable observations are omitted. Statistical coverage may differ from the simplified map.

For a new atlas snapshot, run `python3 scripts/atlas.py <app-data-directory> <flag-icons/flags/4x3>` from the repository root with Pillow and NumPy installed, then rebuild and run the tests. The app directory must include Atlas.json, Geography.json, Water.json and the Terrain tiles. This import is optional for routine website builds. The static share previews in `assets/social` are 1200 × 630 JPEG exports of the corresponding travel art.

Language samples and currencies use [Unicode CLDR](https://github.com/unicode-org/cldr-json) 49.0.0, with its [license](assets/unicode-LICENSE.txt). Up to five languages are selected, favoring official and regional entries. Currency records are filtered by date. Time zones come from the public-domain [IANA zone.tab](https://data.iana.org/time-zones/tzdb/zone.tab). The browser formats local times and groups locations with identical current offsets. Gaps in source coverage are left blank. The app supplies the original English postcard titles. Localized captions and the twelve featured scene descriptions are in `src/captions.json` and `src/landmarks.json`. Latitude comparisons use the atlas pins and approximate great-circle distances.

To refresh those inputs, run `node scripts/places.mjs <cldr-core-folder> <zone.tab> <PostcardTitles.json> YYYY-MM-DD` and rebuild. The current snapshot uses 2026-12-28.

### Landmark references

The scene coordinates in `src/pins.json` use the published positions for [Positano](https://en.wikipedia.org/wiki/Positano), [Mount Fuji](https://en.wikipedia.org/wiki/Mount_Fuji), [the Matterhorn](https://en.wikipedia.org/wiki/Matterhorn), [Oia](https://en.wikipedia.org/wiki/Oia,_Greece), [the Eiffel Tower](https://en.wikipedia.org/wiki/Eiffel_Tower), [Sugarloaf Mountain](https://en.wikipedia.org/wiki/Sugarloaf_Mountain), [the Giza pyramids](https://en.wikipedia.org/wiki/Giza_pyramid_complex), [Maasai Mara](https://en.wikipedia.org/wiki/Maasai_Mara), [Sydney Opera House](https://en.wikipedia.org/wiki/Sydney_Opera_House), [Machu Picchu](https://en.wikipedia.org/wiki/Machu_Picchu), [Moraine Lake](https://en.wikipedia.org/wiki/Moraine_Lake) and [the Taj Mahal](https://en.wikipedia.org/wiki/Taj_Mahal).
