# R40 — Classic stadium adboards

## Request and result

Use the stadium decoration assets supplied on 2026-12-14 in ELEVOS. The supplied player archive was also inspected to establish what it contains.

Eight native PNG textures now decorate the direct-play pitch: Adidas, Nike, Hyundai, Powerade, Emirates, Toyota, Epson and Pocari Sweat. The touchlines have 20 image panels and four existing club supporter panels. Twelve additional image panels run along the goal lines outside the nets, with a gap around each goal mouth. Both the full-pitch and broadcast cameras use this artwork.

The assets are loaded on first match rendering. They do not add image requests while the game is idle in the lobby. The original texture aspect ratio is preserved. Source imagery is converted to browser-readable PNG without resampling; this is not an HD restoration.

## Source inspection

The user's second archive contains 39 FSH and 16 DDS files. All 55 were decoded successfully, yielding 40 distinct pixel images. Seven numbered FSH files contain test patterns; several other textures contain old event names or dates. The eight imported textures are general logo boards. Their original filenames, native dimensions and hashes are recorded in `assets/stadium/classic/manifest.json`.

The imported PNGs total 35,209 bytes. Seven are 256×22 and Powerade is 256×32. Each PNG is byte-identical to its decoded review copy. The AFC FSH textures were additionally checked against their DDS counterparts; all nine pairs decode to identical RGBA pixels.

## Rendering and failure handling

- `ui/stadium-adboards-r40.js` resolves images relative to its own script URL, supporting both `/game/` and `/previews/` entries and repository subpath hosting.
- Loading happens once. The batch commits after success, failure or a five-second per-image limit. A successful batch increments its artwork revision once.
- Late loads repaint only the advertising panels in the existing 1755×1200 pitch cache. They do not regenerate the grass, markings or crowd. Camera motion and ordinary frames reuse that cache.
- Missing individual images use another successfully loaded board. If every image fails, readable ELEVOS and club supporter text remains and the match continues.
- Panel drawing restores its Canvas transforms, clipping and smoothing settings. Field dimensions, player movement, ball physics and match settlement are not modified by the decoration.

## Validation

Local Chromium validation covered the main `/game/index.html?ui=v2` entry and the public direct-play preview:

- All eight same-origin image requests succeeded and occurred only after loading was requested for a match.
- Delayed image delivery painted exactly 32 image panels. The instrumented static turf-detail count stayed at 96,966 before and after image arrival; no grass rebuild occurred.
- Subsequent frames did not repaint images into the pitch layer. Closing and reopening a match made no additional image requests.
- Desktop 1440×900 and tablet 820×1180 dialogs remained within their viewports; full-pitch and broadcast views rendered correctly.
- Aborting all image requests produced zero loaded textures, 36 fallback text panels, and an active match.
- No browser JavaScript errors were observed in those scenarios.
- `node tests/direct-inplay-r33.cjs`: 11/11 passed, covering W reception, diagonal passes, A/C crosses and goalkeeper backpasses.
- JavaScript syntax checks and `git diff --check` passed.

## Player archive findings

The first supplied archive has 3,646 asset files after excluding three operating-system metadata files: 2,938 DDS textures and 708 EM model files. The groups are:

| Folder | DDS | EM | Observed contents |
| --- | ---: | ---: | --- |
| accessories | 233 | 0 | Boots, gloves, goggles and bands |
| bodies | 723 | 5 | Skin maps, shirt/short dirt maps and body model parts |
| heads | 1,982 | 703 | Face, hair and eye maps; head models |

Representative DDS files decode successfully. They are UV texture maps to wrap onto matching models, not finished player portraits. Most textures are 256×256. Body EM strings identify torso, shorts, sleeves, arms, hands, socks and skin/dirt material names. There are 692 numeric IDs with matching head models, face maps and body skin maps.

The player archive does not contain a player-name/stat database or completed club-kit colour textures. Separate skeleton and animation files are absent from this archive; whether relevant binary data is embedded in EM remains unverified. EM vertex/UV/normal data and rigging have not yet been converted or rendered, so no claim is made that these files are already usable as animated ELEVOS players. This change imports the stadium boards only; the player assets remain source material for a subsequent model-conversion task.
