# Shibata Digital Twin

[日本語](README.md) | [English](README.en.md)

Shibata Digital Twin is a browser-based 3D geospatial application for public administration, education, and disaster preparedness. It visualizes real-world data from Shibata City, Niigata Prefecture, Japan. The application is built with Vite, React, TypeScript, and CesiumJS, and requires no backend, database, API key, or Cesium ion token.

**Live application:** [Open Shibata Digital Twin](https://kumi0708.github.io/shibata-digital-twin/)

## What it is useful for

| Use case | What you can do | How it helps |
|---|---|---|
| Public administration and urban planning | View building heights and uses together with public facilities, parks, and stations on one 3D map | Makes local characteristics and facility distribution easier to understand and communicate |
| Disaster preparedness | Overlay designated shelters and emergency evacuation sites with flood inundation zones for individual river systems | Supports disaster education, evacuation planning, and community briefings |
| School and community learning | Find familiar buildings and stations, and compare 2D/3D views and aerial imagery | Enables geography, disaster preparedness, and urban-planning lessons using real local data |
| Open-data development | Visualize PLATEAU, municipal open data, and GSI map tiles in one application | Provides a reusable implementation example for integrating public data into a web application |

The flood layers are intended to help users understand hazard information. They do not provide real-time flood forecasts or evacuation decisions. During an emergency, consult [Shibata City's official disaster information](https://www.city.shibata.lg.jp/1008718/index.html).

## Implemented features

- Phase 1: GSI pale map and nationwide latest aerial imagery, Shibata City PLATEAU FY2025 building LOD1/LOD2, original/height/use-based building styles, 2D/3D modes, home view, building attributes, loading/error/retry states, local facility search, and a responsive interface
- Phase 2: Official designated shelters and emergency evacuation sites from Shibata City, PLATEAU-related parks, landmarks, and stations, plus maximum-scale flood inundation zones for three river systems
- Phase 3: Population, household, and five-year age-group statistics as of June 30, 2025; area rankings; and a population-density map joined to the 2020 Population Census small-area boundaries from e-Stat. The interface reports 99.5% population coverage and a 96.4% area join rate.

## Getting started

Node.js 22 or later is recommended.

```bash
npm install
npm run dev
```

To build and preview a production version:

```bash
npm run build
npm run preview
```

## Tests and data updates

```bash
npm test
npm run typecheck
npm run data:fetch
npm run data:validate
```

`data:fetch` downloads the PLATEAU-related data ZIP archive, official Shibata City CSV files, and e-Stat boundary Shapefile again. The data pipeline validates character encodings (CP932/Shift_JIS), required columns, coordinates, missing values, and duplicates. It converts the boundaries from JGD2011 to WGS84, joins population records and boundaries using normalized area names, and records the join rate and unmatched areas in a manifest. Large CityGML and 3D Tiles datasets are not committed to Git; the application loads them from official distribution URLs at runtime.

## How to use the application

1. Open the [live application](https://kumi0708.github.io/shibata-digital-twin/). The initial view shows the area around Shibata City Hall with LOD1 buildings.
2. Use the left **Layers** panel to select the building LOD, building style, and base map. On a narrow screen, open the panel with the `☷` button in the upper-right corner.
3. Select **Height** to color buildings by measured height, or **Use** to color them by their PLATEAU use attribute. **Original** displays the textures and materials supplied with the model.
4. Turn shelters, parks, stations, and other facility layers on or off individually. Select flood inundation layers by river system.
5. Search the locally loaded facilities using the search box. Selecting a result moves the camera to that location.
6. Under **Population statistics**, enable **Population density by area** to shade small-area boundaries by population density. The 2D view makes comparisons between areas easier.
7. Select a building, facility, or population area to view available attributes, reference dates, and data sources in the right-hand details panel.
8. Use the Home, 2D, and 3D buttons together with mouse or touch controls to reset the view, switch modes, zoom, rotate, and tilt.

### Suggested layer combinations

- Compare building scale in the urban area: `LOD1 + Height + Pale map`
- Examine building use: `LOD1 + Use + Pale map`
- Compare buildings with current land use: `LOD1 + Height or Use + Aerial imagery`
- Inspect building shapes and source-model appearance: `LOD2 + Original + Aerial imagery`
- Disaster-preparedness learning: enable shelters and only the flood layer for the river being studied

## Data sources and terms of use

- Base maps: GSI Tiles (pale map and nationwide latest aerial imagery). Real-time tile distribution may be used without an application when proper attribution is displayed.
- 3D city model: Project PLATEAU / Shibata City FY2025. Use is subject to the PLATEAU Site Policy, including the Government of Japan Standard Terms of Use 1.0 and CC BY 4.0 where applicable.
- Shelters and population: Shibata City Open Data, CC BY 4.0.
- Small-area boundaries: Portal Site of Official Statistics of Japan (e-Stat), 2020 Population Census boundaries.

See [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) for source URLs, acquisition dates, HTTP/CORS checks, attributes, update dates, and detailed terms.

## Known limitations

- Terrain uses `EllipsoidTerrainProvider` (the WGS84 ellipsoid), not real elevation terrain. This is always disclosed in the application's footer.
- Flood layers represent the maximum-scale scenario included in the FY2025 dataset. They are not real-time forecasts. Always consult Shibata City's official disaster information when making evacuation decisions.
- The PLATEAU distribution service is in trial operation, so endpoint URLs and availability may change.
- Some rows in Shibata City's official shelter CSV assign the same ID to different facilities. The original ID is retained, while the application generates an internal ID that also includes the row number.
- The PLATEAU-related data contains multiple records for Shibata Station at the same coordinates because it serves multiple railway lines. These records are combined into one location with all line attributes preserved.
- Suppressed population rows (`X` or `*`) are excluded from totals; only their aggregate destination rows (`@`) are counted.
- Population data is based on the Basic Resident Register as of June 30, 2025, while the boundaries are from the 2020 Population Census. These boundaries may not match current residential addressing boundaries. The map shades only the 270 of 280 areas successfully joined by normalized area name; the 10 unmatched areas are not filled using estimates.

## GitHub Pages deployment

A push to the `main` branch, or a manual GitHub Actions run, triggers `.github/workflows/deploy.yml`. The workflow builds the application for the `/shibata-digital-twin/` subpath and copies Cesium's `Workers`, `Assets`, `Widgets`, and `ThirdParty` directories into `dist/cesium/`.
