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
| 日本語 | [Home](https://jrokkerman.github.io/GeoLogic-Website/ja/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/ja/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/ja/privacy/) |
| 한국어 | [Home](https://jrokkerman.github.io/GeoLogic-Website/ko/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/ko/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/ko/privacy/) |
| العربية | [Home](https://jrokkerman.github.io/GeoLogic-Website/ar/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/ar/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/ar/privacy/) |
| עברית | [Home](https://jrokkerman.github.io/GeoLogic-Website/he/) | [Support](https://jrokkerman.github.io/GeoLogic-Website/he/support/) | [Privacy](https://jrokkerman.github.io/GeoLogic-Website/he/privacy/) |

Direct localized paths use the language in the URL. English entry points respect a saved language preference. A first visit uses the language in the link. Explicit choices are stored locally under `geologic.language` and `geologic.theme`. Appearance follows system changes until the visitor chooses Light or Dark. Choose System to follow the device again.

## Website

The [world atlas](https://jrokkerman.github.io/GeoLogic-Website/places/) contains a directory and 242 individual country, territory and geographic reference pages in nine languages. Every place has a stable URL, a captioned illustration, an outline, an Apple Maps link and a Discovery flight. The directory can be filtered by continent, name, capital or code. A country page links to its land neighbours, and can list regions, cities, rivers, mountains and other features. Proper names often retain the source spelling. Time zones use the visitor’s clock. All facts and links remain readable with scripts disabled.

The overview shows the iPhone, iPad and Duo previews. [Duo’s cover](https://jrokkerman.github.io/GeoLogic-Website/?device=duo&fold=closed) and [inner display](https://jrokkerman.github.io/GeoLogic-Website/?device=duo) are both available in the main view and the enlarged viewer. Changing the language preserves the destination and selected device. The passport and postcards link back to the atlas. Shared links open the selected preview without automatically playing audio.

## Discovery map

The homepage section at `#discovery` starts with Rome to Tokyo. Tap a country to fly, or set both stops with the native pickers. After landing, the destination becomes the starting point for the next trip. The distance switches between kilometres and miles. Map gestures support panning, with separate zoom and world controls. The map uses the same aircraft, colours, design and Pip outfit as the boarding pass. It requires no location permission.

Tap the arrival postcard to see an illustration, the atlas pin and the area where available. Every arrival opens the matching localised atlas entry. Italy, France and the Netherlands also have regional reference tables. Recent flights lists up to three distinct routes in this tab’s session storage. Clear history removes them. The system share sheet or copy button shares a [route link](https://jrokkerman.github.io/GeoLogic-Website/discovery/?route=NL-IT#discovery) with the two atlas IDs. Following a link never starts playback.

The website uses the app’s 242 atlas pins and projected outlines. The flight follows 80 great-circle segments. Reduce Motion skips the animation. Three effects play on a user-initiated flight, with a separate sound switch. The audio files are copies of FlightChime.wav, Propeller.wav and Touchdown.wav from the app’s Phone/PipMedia folder. The normal build uses the checked-in map textures. To regenerate them from the iOS terrain tiles, run `node scripts/discovery.cjs` with `sharp` and `@napi-rs/canvas` available. The optional argument is the app’s Shared/Resources directory.

## Search and sharing

[Discovery](https://jrokkerman.github.io/GeoLogic-Website/discovery/), the atlas and regional lessons for [Italy](https://jrokkerman.github.io/GeoLogic-Website/learn/italy/), [France](https://jrokkerman.github.io/GeoLogic-Website/learn/france/) and [the Netherlands](https://jrokkerman.github.io/GeoLogic-Website/learn/netherlands/) are linked from static HTML. Each of the 2,250 pages has a canonical URL, corresponding language links, a social preview, and structured data. The [XML sitemap](https://jrokkerman.github.io/GeoLogic-Website/sitemap.xml) and [text fallback](https://jrokkerman.github.io/GeoLogic-Website/sitemap.txt) list the same clean URLs.

Use the HTTPS project root including the trailing slash as the Search Console URL-prefix property. Keep the verification file at the project root. After deployment, check the sitemap report and inspect a sample of new URLs. In Performance compare clicks and impressions by page, query and country once data is available. Track branded queries separately from searches for countries and capitals.

## Development

GitHub Pages serves the root of `main`. Use Node.js 22 or later. Run `npm ci`, edit the templates and translations under `src/`, then run `npm run build` and `npm test`. Commit the generated HTML, CSS and sitemap. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and open [localhost](http://127.0.0.1:8000/).

The build generates complete pages, including the paths previously used as bookmarks. Assets use content hashes. To update the region and feature lists from GeoLogic’s offline datasets, use `node scripts/atlas-details.mjs <app-resources-directory>`. Routine builds use the snapshot in this repository.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

Browser tabs use a simplified close-up of Pip from `assets/favicon.svg`. The 16, 32 and 64 px PNG fallbacks use the same artwork. When refreshing the icon, export all three PNGs before rebuilding the pages to update their content hashes. The 180 px Apple touch icon keeps Pip’s passport.

Pip’s wave, blink and nod are single-play WebP clips rendered from the app’s SwiftUI drawing in `Phone/UI/PipArt.swift`. The 36-frame wave plays once on the overview and support pages. While visible, Pip blinks occasionally and nods when the visitor changes devices. Reduce Motion uses still artwork.

Tap Pip to play the [15-second greeting](https://jrokkerman.github.io/GeoLogic-Website/?preview=meet) from Build 60. A shared link opens the paused player. Reduce Motion opens the transcript and waits for Play. The native video player has its own sound and caption controls.

Pip’s greeting uses the app’s original English audio and timed captions in each website language.

The four lounge previews in assets/screens use the app’s Build 98 simulator captures from Docs/Dashboard. France98 is the iPhone, Pad98 the portrait iPad, Duo98 the cover and Book98 the simulated unfolded view fitted to the inner screen. These captures use the original English and Dutch interfaces in all five website languages. The quiz and passport screens retain localized light and dark variants. The viewer fetches full-size files on demand. The runway comes from AntarcticRunway in the app’s asset catalog. The interactive plane uses the drawing geometry from PipPlane.swift and colours from PlanePaint.swift.

Build 59 supplies the Rome to Tokyo video from `Docs/CountryPaths/Flight.mp4` and the airplane artwork. Each `PipPlane` sheet includes 12 frames of 176 × 136 pixels in four columns. Only the active outfit loads during the 2.25-second flight. Reduce Motion shows the completed route.

The nine official black [App Store badges](https://developer.apple.com/app-store/marketing/guidelines/) are served locally in their original languages.

## Artwork archive

The app icon comes from `Phone/Assets.xcassets/AppIcon.appiconset/Icon.png` in GeoLogic 5. The header, footer and Apple touch icon use the 180 px export. The browser icon has rounded corners, and the social preview pairs Pip’s passport icon with the Positano postcard. The 242 travel postcards and earlier simulator screenshots come from the GeoLogic project. The device frames are CSS. The geographic silhouettes and simplified phone maps use [Natural Earth](https://www.naturalearthdata.com/) data from the app. The phone maps are static renders of the app’s atlas, terrain and water data. The retired interactive world map used simplified vectors, with point markers for small places. The principal landmass or island group was used for outline questions. See [Artwork](ARTWORK.md) for the 24 panoramas and the prompts used to create them. The site uses the system font and serves [Tailwind CSS](assets/tailwind-LICENSE.txt) locally. The archived [DM Sans](assets/dm-sans-LICENSE.txt) files remain available for earlier pages.

## Atlas data sources and credits

The snapshot imported from GeoLogic includes 242 map entries with capital, seat or other location labels where applicable. Flags are available for the 237 entries with two-letter codes. The five other geographic features or regions have no standard flag in the source. The [flag-icons](https://github.com/lipis/flag-icons) 7.3.2 illustrations are included under the [MIT license](assets/flags/LICENSE.txt).

The 2024 data shown on place pages came from World Development Indicators, [population](https://data.worldbank.org/indicator/SP.POP.TOTL) (UN, national statistics offices and Eurostat) and [land area](https://data.worldbank.org/indicator/AG.LND.TOTL.K2) (FAO). Selected data and [GeoNames](https://www.geonames.org/) place labels and coordinates are adapted from the app under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Figures are formatted by locale. Unavailable observations are omitted. Statistical coverage may differ from the simplified map.

For a new atlas snapshot, run `python3 scripts/atlas.py <app-data-directory> <flag-icons/flags/4x3>` from the repository root with Pillow and NumPy installed, then rebuild and run the tests. The app directory must include Atlas.json, Geography.json, Water.json and the Terrain tiles. This import is optional for routine website builds. The static share previews in `assets/social` are 1200 × 630 JPEG exports of the corresponding travel art.

Language samples and currencies use [Unicode CLDR](https://github.com/unicode-org/cldr-json) 49.0.0, with its [license](assets/unicode-LICENSE.txt). Up to five languages are selected, favoring official and regional entries. Currency records are filtered by date. Time zones come from the public-domain [IANA zone.tab](https://data.iana.org/time-zones/tzdb/zone.tab). The browser formats local times. Gaps in source coverage are left blank. The app supplies the original English postcard titles. Localized captions and the twelve featured scene descriptions are in `src/captions.json` and `src/landmarks.json`. Latitude comparisons use the atlas pins and approximate great-circle distances.

To refresh those inputs, run `node scripts/places.mjs <cldr-core-folder> <zone.tab> <PostcardTitles.json> YYYY-MM-DD` and rebuild. The current snapshot uses 2026-12-28.

### Landmark references

The scene coordinates in `src/pins.json` use the published positions for [Positano](https://en.wikipedia.org/wiki/Positano), [Mount Fuji](https://en.wikipedia.org/wiki/Mount_Fuji), [the Matterhorn](https://en.wikipedia.org/wiki/Matterhorn), [Oia](https://en.wikipedia.org/wiki/Oia,_Greece), [the Eiffel Tower](https://en.wikipedia.org/wiki/Eiffel_Tower), [Sugarloaf Mountain](https://en.wikipedia.org/wiki/Sugarloaf_Mountain), [the Giza pyramids](https://en.wikipedia.org/wiki/Giza_pyramid_complex), [Maasai Mara](https://en.wikipedia.org/wiki/Maasai_Mara), [Sydney Opera House](https://en.wikipedia.org/wiki/Sydney_Opera_House), [Machu Picchu](https://en.wikipedia.org/wiki/Machu_Picchu), [Moraine Lake](https://en.wikipedia.org/wiki/Moraine_Lake) and [the Taj Mahal](https://en.wikipedia.org/wiki/Taj_Mahal).
