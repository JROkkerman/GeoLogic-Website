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

Direct localized paths use the language in the URL. English entry points respect a saved language preference. A first visit uses the language in the link. Explicit choices are stored locally under `geologic.language` and `geologic.theme`. Appearance follows system changes until the visitor chooses Light or Dark. Choose System to follow the device again.

## Website

The overview, support and privacy pages are available in five languages. On small screens the navigation menu also holds the language and appearance options. The device selector uses native radio controls and CSS. The page starts on iPad for iPadOS, including Safari in desktop mode, and on iPhone elsewhere. Device detection stays in the browser. All three previews start with Pip in Antarctica. Swipe the showcase or use the selector to change devices. In the full-screen viewer, swipe or press the left and right arrow keys to browse devices. Zooming lets you pan the image. Without JavaScript, the links still open the full-size screenshots and the localized quiz and passport thumbnails follow the system appearance. Other pages load only the preferences and navigation script.

The Share button passes the localized homepage URL and the selected preview to the system share sheet. A shared `?device=iphone`, `?device=ipad` or `?device=duo` takes priority over automatic detection. Switching languages preserves the selected device. The [Duo cover](https://jrokkerman.github.io/GeoLogic-Website/?device=duo&fold=closed) and [inner display](https://jrokkerman.github.io/GeoLogic-Website/?device=duo) both show the departure lounge. Use the fold control on the homepage or in the full-screen viewer. The URL keeps the fold state through sharing and page navigation. Reduce Motion switches screens immediately. Browsers without Web Share offer Copy Link or a selectable URL. No link is sent automatically.

Site links carry the selected device through Overview, Support and Privacy. The [iPhone passport](https://jrokkerman.github.io/GeoLogic-Website/?preview=passport) has two pages of four stamps each. Swipe or use the arrow buttons to turn the page. Both pages use Build 104 simulator captures in light and dark mode. The Dutch page shows the Dutch app. The other languages use the English app capture, with localised controls. The [iPad passport](https://jrokkerman.github.io/GeoLogic-Website/?device=ipad&preview=passport) and [Duo passport](https://jrokkerman.github.io/GeoLogic-Website/?device=duo&preview=passport) are responsive HTML previews with ten native stamps across two pages. Share links to the second page include `page=2`. Their journal previews have a separate map and souvenir pane when space permits. On narrow screens these panes stack.

## Discovery map

The homepage section at `#discovery` starts with Rome to Tokyo. Tap a country to fly, or set both stops with the native pickers. After landing, the destination becomes the starting point for the next trip. The distance switches between kilometres and miles. Map gestures support panning, with separate zoom and world controls. The map uses the same aircraft, colours, design and Pip outfit as the boarding pass. It requires no location permission.

Tap the arrival postcard to see an illustration, the atlas pin and the area where available. Flights to Italy, France and the Netherlands offer a direct route to their sample lessons. Recent flights lists up to three distinct routes in this tab’s session storage. Clear history removes them. The system share sheet or copy button shares a [route link](https://jrokkerman.github.io/GeoLogic-Website/discovery/?route=NL-IT#discovery) with the two atlas IDs. Following a link never starts playback.

The website uses the app’s 242 atlas pins and projected outlines. The flight follows 80 great-circle segments. Reduce Motion skips the animation. Three effects play on a user-initiated flight, with a separate sound switch. The audio files are copies of FlightChime.wav, Propeller.wav and Touchdown.wav from the app’s Phone/PipMedia folder. The normal build uses the checked-in map textures. To regenerate them from the iOS terrain tiles, run `node scripts/discovery.cjs` with `sharp` and `@napi-rs/canvas` available. The optional argument is the app’s Shared/Resources directory.

## Search and sharing

[Discovery](https://jrokkerman.github.io/GeoLogic-Website/discovery/) and the pages for [Italy](https://jrokkerman.github.io/GeoLogic-Website/learn/italy/), [France](https://jrokkerman.github.io/GeoLogic-Website/learn/france/) and [the Netherlands](https://jrokkerman.github.io/GeoLogic-Website/learn/netherlands/) are linked directly on every localized homepage. The lesson tables work without JavaScript. Their quizzes use the same rows and keep scores in memory. The French lesson covers regional capitals. The separate stamp exam still covers departments and prefectures.

The build writes the same 35 canonical URLs to [sitemap.xml](https://jrokkerman.github.io/GeoLogic-Website/sitemap.xml) and a [plain-text fallback](https://jrokkerman.github.io/GeoLogic-Website/sitemap.txt). It excludes preview parameters and legacy redirects. Automatic device detection leaves the navigation URLs clean. Choosing a device or following an explicit preview link preserves the selection. The JSON-LD connects the localized pages to one App Store release and describes a path from each language’s homepage to its guides, support and privacy pages. Keep price, version and supported languages aligned with the App Store. Regenerate the 25 localized social previews after an artwork or headline change with `node scripts/social.cjs` in an environment with Playwright and WebKit.

Use [the project homepage](https://jrokkerman.github.io/GeoLogic-Website/) as the Search Console URL prefix and App Store Connect marketing URL. Keep the Google verification HTML file at the project root. Check the [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fjrokkerman.github.io%2FGeoLogic-Website%2F) for processing status. Only a robots.txt at the host root would apply to this GitHub Pages project. The listing’s support URL is [the support page](https://jrokkerman.github.io/GeoLogic-Website/support/). Both addresses have Dutch variants under `/nl/`.

## Other previews

The [postcard editor](https://jrokkerman.github.io/GeoLogic-Website/?preview=postcards&card=IT) prepares an image locally for the device share sheet or a download. The preview link includes the destination. Notes stay in memory until the editor closes. A saved or shared image includes the visible note.

The companion previews remain on hold. Commit `67b4bd3` preserves their source and artwork. Previous postcard links still open the selected destination. Other retired preview links open the overview.

The browser history holds one entry per preview. Back, Escape and the close button restore the previous preview. Only one dialog is visible. The share action in each preview includes the current device and any selected flight, fact or outfit. The [practice question](https://jrokkerman.github.io/GeoLogic-Website/?preview=practice) uses the same answer choices as the app’s Italy example. Answers stay out of shared links and storage. The Facts widget cycles through five localized SwiftUI renders.

[Widgets and Live Activities](https://jrokkerman.github.io/GeoLogic-Website/?preview=widgets) and [Continents and rewards](https://jrokkerman.github.io/GeoLogic-Website/?preview=rewards) open in native dialogs. The previews use sample data. The seven collection sizes come from the atlas. Each collection shows one of the app’s illustrated stamps and Pip wearing its scarf.

The suitcase opens [Pip’s travel journal](https://jrokkerman.github.io/GeoLogic-Website/?preview=journal). Choose a souvenir to follow one of three flights or open the destination’s postcard. Each postcard shows the first-visit and gold editions. The journal and collection views both link to [Pip’s wardrobe](https://jrokkerman.github.io/GeoLogic-Website/?preview=wardrobe). Daily World Tour opens [Weekly leagues](https://jrokkerman.github.io/GeoLogic-Website/?preview=leagues) with ten pilot leagues and an example of three daily bests. These demos use no sign-in, Game Center requests or saved progress.

Picking an outfit stores its name in `geologic.outfit` for the homepage, practice example and support page. Opening a shared outfit only previews it. Choosing Restore original Pip returns to the default. Each outfit in `assets/previews/outfits/` has a still, a wave, a blink and a nod rendered from the app. Reduce Motion uses the still.

Open the [boarding pass](https://jrokkerman.github.io/GeoLogic-Website/?preview=boarding&to=NL) to choose Italy, France or the Netherlands and customise Pip’s plane. Try Scout, Mariner, Courier, Swift, Heritage or Voyager in [Pip’s plane](https://jrokkerman.github.io/GeoLogic-Website/?preview=boarding&paint=1). The six SVG models use the Build 103 silhouettes with five designs and eight paint colours. Selecting a model in the web preview does not unlock it in the app. Reduce Motion skips takeoff and card animation. Each country has 12 study cards. Test yourself hides the answer. Reveal answer restores it. The stamp exams require 10/12, 15/18 and 20/24 correct for bronze, silver and gold. Retrying preserves the highest border. The geologic.flights browser preference stores the aircraft, design, paint, last sample destination and borders. Shared links can open the picker or a lesson without including the saved customisations.

Open [Italy’s study map](https://jrokkerman.github.io/GeoLogic-Website/?preview=study) from Offline practice. The four layers include 20 regions, eight cities, two rivers and four peaks. Each shape or pin has a matching entry in the native picker. Shared links can include the selected layer and place. The [Rome to Tokyo flight](https://jrokkerman.github.io/GeoLogic-Website/?preview=flight) in the journal plays only on request. The weekly leagues preview shows promotion for the top seven of 30 Commercial Pilots. The separate Game Center table uses fictional players and first-attempt points.

The [Italian map lessons](https://jrokkerman.github.io/GeoLogic-Website/?preview=path) have five guided steps. Each step requires every check to be correct. The last step opens the Italy boarding pass. The sample passport stays in this browser. Exam scores and answers are not stored.

The interactive passport stamps and the seven collection rows link to illustrated postcards. Share sends the selected illustration as a JPEG when file sharing is available. The website creates this file in memory. Other browsers can share or copy a localized link such as [Japan](https://jrokkerman.github.io/GeoLogic-Website/?postcard=JP). The passport controls also work inside the full-screen viewer. When replacing passport screenshots, check the positions in `src/site.css` and the country order in `src/build.mjs` against each localized image. French and Spanish start with Spain. The other three languages start with France.

The former browser games are preserved in [the previous release](https://github.com/JROkkerman/GeoLogic-Website/tree/da487bb5464f55335d82d527bd33f655f23556c2). Old game fragments open the app homepage. Legacy place URLs redirect to the homepage in their original language. These redirects stay out of the sitemap. The new site leaves earlier progress on the visitor’s device and does not register a service worker. The existing network-first worker remains available for earlier offline installations.

## Development

GitHub Pages serves the root of `main`. Use Node.js 22 or later. Run `npm ci`, edit the templates and translations under `src/`, then run `npm run build` and `npm test`. Commit the generated HTML, CSS and sitemap. To preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory and open [localhost](http://127.0.0.1:8000/).

`src/build.mjs` generates 35 pages and uses the IDs from `src/places.json` for the 1,210 old bookmarks. The CSS, JavaScript and animated artwork use content hashes. The native app and its project files are maintained separately.

Before a release, review the support answers and privacy text against the shipping build and update every language. In particular, recheck purchases, analytics, ads, account or cloud features and data retention. The preview and version 4.2.0 have different data practices. The website itself is hosted under the [GitHub Pages data collection policy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

## Assets

Browser tabs use a simplified close-up of Pip from `assets/favicon.svg`. The 16, 32 and 64 px PNG fallbacks use the same artwork. When refreshing the icon, export all three PNGs before rebuilding the pages to update their content hashes. The 180 px Apple touch icon keeps Pip’s passport.

Pip’s wave, blink and nod are single-play WebP clips rendered from the app’s SwiftUI drawing in `Phone/UI/PipArt.swift`. The 36-frame wave plays once on the overview and support pages. While visible, Pip blinks occasionally and nods when the visitor changes devices. Reduce Motion uses still artwork.

Tap Pip to play the [15-second greeting](https://jrokkerman.github.io/GeoLogic-Website/?preview=meet) from Build 60. A shared link opens the paused player. Reduce Motion opens the transcript and waits for Play. The native video player has its own sound and caption controls.

In Italy’s lessons, Show me demonstrates the current clue. Try it accepts map taps or a place from the picker without changing the score or stamp. The speaker in either practice window controls voice and effects for the current page. Both start off and the choices are never saved.

`assets/voice/` contains the app’s IceCove clip, English speech, short effects and SwiftUI reaction sheets. Each 132 × 138 point frame has four mouth positions, with two frames per row of eight cells. The build reads the mono 24 kHz WAVs in 30 Hz windows and combines their levels with `src/speech.json` for localized captions. Playback follows the recording clock, or a silent clock with voice off. The video uses five generated WebVTT tracks, one per language.

The four lounge previews in assets/screens use the app’s Build 98 simulator captures from Docs/Dashboard. France98 is the iPhone, Pad98 the portrait iPad, Duo98 the cover and Book98 the simulated unfolded view fitted to the inner screen. These captures use the original English and Dutch interfaces in all five website languages. The quiz and passport screens retain localized light and dark variants. The viewer fetches full-size files on demand. The runway comes from AntarcticRunway in the app’s asset catalog. The interactive plane uses the drawing geometry from PipPlane.swift and colours from PlanePaint.swift.

The artwork in `assets/previews/` was rendered from Build 56’s SwiftUI views for widgets, quiz progress, stamps and Pip’s outfits. The widget and Lock Screen progress bars use a static SwiftUI style with the sample values. The compact Dynamic Island example places the app’s icon and question count in a simulated capsule. These illustrations preview the app and do not read device activity or player data.

Build 57 adds the wide facts widget, six wardrobe items, ten pairs of souvenirs and three flight maps. These exports use the simulator’s `FactCard`, `PipArt`, `Keepsake` and `FlightPath` views and geometry. The facts widget shows the localized Japan fact. Flight paths in `src/build.mjs` match their 420 × 238 point maps.

The boarding pass pairs in src/course-regions.json come from the Dutch provinces and a sample of French departments in QuizAtlas.json. Weekly league examples use XP and final rankings. The region shapes in `src/italy.json` are simplified vectors from the app’s `Shared/Resources/QuizAtlas.json` with localized region names and seats. Keep the 316 × 368 view box when updating the map.

Build 59 supplies the Rome to Tokyo video from `Docs/CountryPaths/Flight.mp4` and the airplane artwork. Each `PipPlane` sheet includes 12 frames of 176 × 136 pixels in four columns. Only the active outfit loads during the 2.25-second flight. Reduce Motion shows the completed route. The placement data for `src/italy-features.json` comes from the app’s Atlas, Cities and QuizAtlas datasets. The build generates the location map from `assets/world.json`.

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
