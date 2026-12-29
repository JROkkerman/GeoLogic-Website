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

Direct localized paths use the language in the URL. The English entry points consult saved preferences and the browser language. Explicit choices are stored locally under `geologic.language` and `geologic.theme`. Appearance follows system changes until the visitor chooses Light or Dark. Choose System to follow the device again.

## Website

The overview, support and privacy pages are available in five languages. On small screens the navigation menu also holds the language and appearance options. The device selector uses native radio controls and CSS. The page starts on iPad for iPadOS, including Safari in desktop mode, and on iPhone elsewhere. Device detection stays in the browser. The selected device determines which fact Pip shares. Swipe the showcase or use the selector to change devices. In the full-screen viewer, swipe or press the left and right arrow keys to browse devices. Zooming lets you pan the image. Without JavaScript, the links still open the full-size screenshots and the thumbnails follow the system appearance. Other pages load only the preferences and navigation script.

The Share button passes the localized homepage URL and the selected preview to the system share sheet. A shared `?device=iphone`, `?device=ipad`, `?device=duo` or `?device=watch` takes priority over automatic detection. Switching languages preserves the selected device. The [Duo cover](https://jrokkerman.github.io/GeoLogic-Website/?device=duo&fold=closed) and [inner display](https://jrokkerman.github.io/GeoLogic-Website/?device=duo) both show Japan. Use the fold control on the homepage or in the full-screen viewer. The URL keeps the fold state through sharing and page navigation. Reduce Motion switches screens immediately. Browsers without Web Share offer Copy Link or a selectable URL. No link is sent automatically.

Site links carry the selected device through Overview, Support and Privacy. The iPhone passport uses the simulator screenshot. The [iPad passport](https://jrokkerman.github.io/GeoLogic-Website/?device=ipad&preview=passport) and [Duo passport](https://jrokkerman.github.io/GeoLogic-Website/?device=duo&preview=passport) are responsive HTML previews assembled from eight and ten native stamps, respectively. Their journal previews have a separate map and souvenir pane when space permits. On narrow screens these panes stack.

### Apple Watch and Messages

[Apple Watch](https://jrokkerman.github.io/GeoLogic-Website/?device=watch) uses the English and Dutch Build 65 captures from `Docs/Companions`. The [interactive preview](https://jrokkerman.github.io/GeoLogic-Website/?device=watch&preview=watch) uses the site language. The build localizes `src/watch.json`, a compact snapshot of the app’s 242 WatchAtlas facts in their original order. The daily stop follows the local day using the same 73-step rotation as WristSnapshot. Three questions are drawn from a smaller sample. Complications show example XP and a streak. No round is saved or synced.

[Pip in iMessage](https://jrokkerman.github.io/GeoLogic-Website/?preview=messages) displays the six original animated PNG files from the app’s sticker pack. The picker and Reduce Motion use still WebP frames. The [postcard editor](https://jrokkerman.github.io/GeoLogic-Website/?preview=messages&card=IT) prepares a PNG locally for the device share sheet or a download. The preview link includes the sticker or destination. Notes stay in memory until the editor closes. An image a visitor saves or shares contains their visible note.

The browser history holds one entry per preview. Back, Escape and the close button restore the previous preview. Only one dialog is visible. The share action in each preview includes the current device and any selected flight, fact or outfit. The [practice question](https://jrokkerman.github.io/GeoLogic-Website/?preview=practice) uses the same answer choices as the app’s Italy example. Answers stay out of shared links and storage. The Facts widget cycles through five localized SwiftUI renders.

[Widgets and Live Activities](https://jrokkerman.github.io/GeoLogic-Website/?preview=widgets) and [Continents and rewards](https://jrokkerman.github.io/GeoLogic-Website/?preview=rewards) open in native dialogs. The previews use sample data. The seven collection sizes come from the atlas. Each collection shows one of the app’s illustrated stamps and Pip wearing its scarf.

The suitcase opens [Pip’s travel journal](https://jrokkerman.github.io/GeoLogic-Website/?preview=journal). Choose a souvenir to follow one of three flights or open the destination’s postcard. Each postcard shows the first-visit and gold editions. The journal and collection views both link to [Pip’s wardrobe](https://jrokkerman.github.io/GeoLogic-Website/?preview=wardrobe). Daily World Tour opens [Weekly leagues](https://jrokkerman.github.io/GeoLogic-Website/?preview=leagues) with an example of three daily bests. These demos use no sign-in, Game Center requests or saved progress.

Picking an outfit stores its name in `geologic.outfit` for the homepage, practice example and support page. Opening a shared outfit only previews it. Choosing Restore original Pip returns to the default. Each outfit in `assets/previews/outfits/` has a still, a wave, a blink and a nod rendered from the app. Reduce Motion uses the still.

[Pip’s home](https://jrokkerman.github.io/GeoLogic-Website/?preview=room) uses the selected outfit. Choose a window postcard and three souvenirs from the sample passport. Choosing an item on another shelf spot swaps the two. The browser stores these choices in `geologic.room` when available. Start over restores the original room. Opening a shared room previews the arrangement until the visitor edits it. The site has no connection to iCloud.

Open [Italy’s study map](https://jrokkerman.github.io/GeoLogic-Website/?preview=study) from Offline practice. The four layers include 20 regions, eight cities, two rivers and four peaks. Each shape or pin has a matching entry in the native picker. Shared links can include the selected layer and place. The [Rome to Tokyo flight](https://jrokkerman.github.io/GeoLogic-Website/?preview=flight) in the journal plays only on request. The weekly leagues preview uses the same 12-star example for cups. The separate Game Center table uses fictional players and first-attempt points.

The [Italy country path](https://jrokkerman.github.io/GeoLogic-Website/?preview=path) is a short version of the five teaching steps in Build 60. Each step requires every check to be correct. The mixed challenge requires seven of eight. Passing marks the Italy stamp in the sample passport and unlocks a view of the [native guide seal](https://jrokkerman.github.io/GeoLogic-Website/?preview=seal). Only the earned flag is stored as `geologic.guideIT` when storage is available. The website keeps lesson answers and scores out of storage, shared links and iCloud.

The four visible passport stamps and the seven collection rows link to illustrated postcards. Share sends the selected illustration as a JPEG when file sharing is available. The website creates this file in memory. Other browsers can share or copy a localized link such as [Japan](https://jrokkerman.github.io/GeoLogic-Website/?postcard=JP). The passport controls also work inside the full-screen viewer. When replacing passport screenshots, check the positions in `src/site.css` and the country order in `src/build.mjs` against each localized image. French and Spanish start with Spain. The other three languages start with France.

The former browser games are preserved in [the previous release](https://github.com/JROkkerman/GeoLogic-Website/tree/da487bb5464f55335d82d527bd33f655f23556c2). Old game fragments open the app homepage. Legacy place URLs redirect to the homepage in their original language. These redirects stay out of the sitemap. The new site leaves earlier progress on the visitor’s device and does not register a service worker. The existing network-first worker remains available for earlier offline installations.

## Development

GitHub Pages serves the root of `main`. Use Node.js 22 or later. Run `npm ci`, edit the templates and translations under `src/`, then run `npm run build` and `npm test`. Commit the generated HTML, CSS and sitemap. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and open [localhost](http://127.0.0.1:8000/).

`src/build.mjs` generates 15 pages and uses the IDs from `src/places.json` for the 1,210 old bookmarks. The CSS, JavaScript and animated artwork use content hashes. The native app and its project files are maintained separately.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

Browser tabs use a simplified close-up of Pip from `assets/favicon.svg`. The 16, 32 and 64 px PNG fallbacks use the same artwork. When refreshing the icon, export all three PNGs before rebuilding the pages to update their content hashes. The 180 px Apple touch icon keeps Pip’s passport.

Pip’s wave, blink and nod are single-play WebP clips rendered from the app’s SwiftUI drawing in `Phone/UI/PipArt.swift`. The 36-frame wave plays once on the overview and support pages. While visible, Pip blinks occasionally and nods when the visitor changes devices. Reduce Motion uses still artwork.

Tap Pip to play the [15-second greeting](https://jrokkerman.github.io/GeoLogic-Website/?preview=meet) from Build 60. A shared link opens the paused player. Reduce Motion opens the transcript and waits for Play. The native video player has its own sound and caption controls.

In Italy’s lessons, Show me demonstrates the current clue. Try it accepts map taps or a place from the picker without changing the score or seal. The speaker in either practice window controls voice and effects for the current page. Both start off and the choices are never saved.

`assets/voice/` contains the app’s IceCove clip, English speech, short effects and SwiftUI reaction sheets. Each 132 × 138 point frame has four mouth positions, with two frames per row of eight cells. The build reads the mono 24 kHz WAVs in 30 Hz windows and combines their levels with `src/speech.json` for localized captions. Playback follows the recording clock, or a silent clock with voice off. The video uses five generated WebVTT tracks, one per language.

Each language uses seven pairs of screenshots in `assets/screens/` with the suffix `-dark` for Dark Mode. The website loads the selected device thumbnail from `assets/screens/small/` and the two Meet Pip thumbnails as that section approaches the viewport. The full-size files load when opened. The capitals quiz shows Pip explaining the correct answer for Italy in a temporary Build 56 simulator session. The illustrated passport shows six sample visits in a separate Build 59 simulator session. Opening the Italy stamp in the simulator after a completed country path supplied the separate seal screenshots. The iPhone shows Italy, the portrait iPad shows Norway, and the iPhone Duo shows Japan. The Duo cover uses a 466 × 678 point simulator capture. The open Duo preview is a SwiftUI rendering at the open inner display size (951 × 669 points) using the simulator. It excludes the OS status area. The other views were captured directly from the iPhone 17 and iPad (A16) simulators. English and Dutch use the prototype’s translations. German, French and Spanish use website-only translations in a separate simulator build. The viewer identifies these previews and the two supported prototype languages.

The artwork in `assets/previews/` was rendered from Build 56’s SwiftUI views for widgets, quiz progress, stamps and Pip’s outfits. The widget and Lock Screen progress bars use a static SwiftUI style with the sample values. The compact Dynamic Island example places the app’s icon and question count in a simulated capsule. These illustrations preview the app and do not read device activity or player data.

Build 57 adds the wide facts widget, six wardrobe items, ten pairs of souvenirs and three flight maps. These exports use the simulator’s `FactCard`, `PipArt`, `Keepsake` and `FlightPath` views and geometry. The facts widget shows the localized Japan fact. Flight paths in `src/build.mjs` match their 420 × 238 point maps.

Build 58 supplies the updated passport toolbar, room layout, weekly cup thresholds and sample friends scores. The region shapes in `src/italy.json` are simplified vectors from the app’s `Shared/Resources/QuizAtlas.json` with localized region names and seats. Keep the 316 × 368 view box when updating the map.

Build 59 supplies the native `GuideSeal`, the Rome to Tokyo video from `Docs/CountryPaths/Flight.mp4` and the airplane artwork. Each `PipPlane` sheet includes 12 frames of 176 × 136 pixels in four columns. Only the active outfit loads during the 2.25-second flight. Reduce Motion shows the completed route. The placement data for `src/italy-features.json` comes from the app’s Atlas, Cities and QuizAtlas datasets. The build generates the location map from `assets/world.json`.

The five official black [App Store badges](https://developer.apple.com/app-store/marketing/guidelines/) are served locally in their original languages.

## Artwork archive

The app icon comes from `Phone/Assets.xcassets/AppIcon.appiconset/Icon.png` in GeoLogic 5. The header, footer and Apple touch icon use the 180 px export. The browser icon has rounded corners, and the social preview pairs Pip’s passport icon with the Positano postcard. The 242 travel postcards and earlier simulator screenshots come from the GeoLogic project. The device frames are CSS. The geographic silhouettes and simplified phone maps use [Natural Earth](https://www.naturalearthdata.com/) data from the app. The phone maps are static renders of the app’s atlas, terrain and water data. The retired interactive world map used simplified vectors, with point markers for small places. The principal landmass or island group was used for outline questions. See [Artwork](ARTWORK.md) for the 24 panoramas and the prompts used to create them. The site uses the system font and serves [Tailwind CSS](assets/tailwind-LICENSE.txt) locally. The archived [DM Sans](assets/dm-sans-LICENSE.txt) files remain available for earlier pages.

## Archived data sources and credits

The snapshot imported from GeoLogic includes 242 map entries, 219 capital or seat labels and 211 reviewed capital questions. Flags are available for the 237 entries with two-letter codes. The five other geographic features or regions have no standard flag in the source. The [flag-icons](https://github.com/lipis/flag-icons) 7.3.2 illustrations are included under the [MIT license](assets/flags/LICENSE.txt).

The 2024 data previously shown on place pages came from World Development Indicators, [population](https://data.worldbank.org/indicator/SP.POP.TOTL) (UN, national statistics offices and Eurostat) and [land area](https://data.worldbank.org/indicator/AG.LND.TOTL.K2) (FAO). Selected data and [GeoNames](https://www.geonames.org/) place labels and coordinates are adapted from the app under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Figures are formatted by locale. Unavailable observations are omitted. Statistical coverage may differ from the simplified map.

For a new atlas snapshot, run `python3 scripts/atlas.py <app-data-directory> <flag-icons/flags/4x3>` from the repository root with Pillow and NumPy installed, then rebuild and run the tests. The app directory must include Atlas.json, Geography.json, Water.json and the Terrain tiles. This import is optional for routine website builds. The static share previews in `assets/social` are 1200 × 630 JPEG exports of the corresponding travel art.

Language samples and currencies use [Unicode CLDR](https://github.com/unicode-org/cldr-json) 49.0.0, with its [license](assets/unicode-LICENSE.txt). Up to five languages are selected, favoring official and regional entries. Currency records are filtered by date. Time zones come from the public-domain [IANA zone.tab](https://data.iana.org/time-zones/tzdb/zone.tab). The browser formats local times and groups locations with identical current offsets. Gaps in source coverage are left blank. The app supplies the original English postcard titles. Localized captions and the twelve featured scene descriptions are in `src/captions.json` and `src/landmarks.json`. Latitude comparisons use the atlas pins and approximate great-circle distances.

To refresh those inputs, run `node scripts/places.mjs <cldr-core-folder> <zone.tab> <PostcardTitles.json> YYYY-MM-DD` and rebuild. The current snapshot uses 2026-12-28.

### Landmark references

The scene coordinates in `src/pins.json` use the published positions for [Positano](https://en.wikipedia.org/wiki/Positano), [Mount Fuji](https://en.wikipedia.org/wiki/Mount_Fuji), [the Matterhorn](https://en.wikipedia.org/wiki/Matterhorn), [Oia](https://en.wikipedia.org/wiki/Oia,_Greece), [the Eiffel Tower](https://en.wikipedia.org/wiki/Eiffel_Tower), [Sugarloaf Mountain](https://en.wikipedia.org/wiki/Sugarloaf_Mountain), [the Giza pyramids](https://en.wikipedia.org/wiki/Giza_pyramid_complex), [Maasai Mara](https://en.wikipedia.org/wiki/Maasai_Mara), [Sydney Opera House](https://en.wikipedia.org/wiki/Sydney_Opera_House), [Machu Picchu](https://en.wikipedia.org/wiki/Machu_Picchu), [Moraine Lake](https://en.wikipedia.org/wiki/Moraine_Lake) and [the Taj Mahal](https://en.wikipedia.org/wiki/Taj_Mahal).
