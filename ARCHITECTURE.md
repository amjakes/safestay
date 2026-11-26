# SafeStay Codebase Architecture

This document maps the current repository, runtime flows, npm frameworks, page state, listing data, map integration, and image placement. It describes code that exists in the repository; it does not imply a backend or live data service.

![SafeStay codebase architecture overview](docs/safestay-architecture.svg)

## 1. Repository and application entry points

```mermaid
flowchart TD
    HTML["index.html<br/>metadata, font link, #root"] -->|module script| ENTRY["src/main.tsx<br/>React bootstrap"]
    ENTRY --> STRICT["React StrictMode"]
    STRICT --> APP["src/App.tsx<br/>active application"]
    APP --> DATA["CAMPUS and HOUSING constants"]
    APP --> CSS["src/MapPage.css<br/>Tailwind import + authored styles"]
    APP --> LCSS["leaflet/dist/leaflet.css"]
    APP --> PUBLIC["public/safestay-logo.png"]

    LEGACY["src/main.jsx"] -. "not referenced by index.html" .-> LEGACYAPP["src/App.jsx"]
    LEGACYAPP --> LEGACYCSS["src/App.css"]
    LEGACY --> INDEXCSS["src/index.css"]
```

The active browser path is `index.html -> src/main.tsx -> src/App.tsx`. `main.tsx` mounts the React component tree into `#root` and enables `StrictMode`. It does not import `src/index.css`.

The repository also contains an older JavaScript/JSX implementation. `main.jsx` imports `App.jsx` and `index.css`, but `index.html` points to `main.tsx`; therefore that branch is inactive in the current app. `App.jsx`, `App.css`, and `index.css` should be treated as a separate legacy prototype, not as active styles or behavior.

## 2. Runtime architecture

```mermaid
flowchart LR
    BROWSER["Browser"] --> HTML["index.html"]
    HTML --> BOOT["main.tsx<br/>createRoot + StrictMode"]
    BOOT --> APP["App.tsx<br/>page state + feature components"]

    APP --> NAV["Navbar"]
    APP --> HOME["Home view"]
    APP --> LIST["Accommodation list"]
    APP --> DETAIL["Property detail"]
    APP --> MAP["Map view"]
    APP --> ABOUT["About view"]

    DATA["HOUSING[] + CAMPUS"] --> SELECT["useMemo: visible listings"]
    STATE["React useState<br/>page, search, filter, map focus,<br/>budget, room type"] --> SELECT
    SELECT --> HOME
    SELECT --> LIST
    SELECT --> MAP

    LIST --> CARD["PropertyCard"]
    HOME --> CARD
    CARD --> IMG["BuildingImage"]
    CARD --> PICK["openDetail(place)<br/>selected state"]
    PICK --> DETAIL["Property detail"]
    DETAIL --> IMG
    MAP --> LEAFLET["React-Leaflet components"]
```

`App.tsx` owns both the static listing data and the feature-level UI state. The `visible` collection is derived from `HOUSING` with `useMemo`; it is not fetched from a service. Page selection is a React state union (`home`, `apartments`, `map`, `about`, `detail`), not a URL route. Reloading resets the state to its initial values.

## 3. Page and interaction flow

```mermaid
stateDiagram-v2
    [*] --> Home
    Home --> Apartments: browse or "View all"
    Home --> Detail: select featured card
    Home --> Map: navbar
    Home --> About: navbar
    Apartments --> Detail: select card or title
    Apartments --> Map: navbar
    Apartments --> Home: brand
    Detail --> Apartments: breadcrumb
    Detail --> Map: navbar
    Detail --> About: navbar
    Map --> Apartments: navbar
    About --> Apartments: browse accommodation
    About --> Map: explore map
```

The header search, home search, and listing search share the `search` state. The home submit handler prevents normal form submission, transfers the chosen room type to the listing category, changes page to `apartments`, and scrolls to the top. `openDetail(place)` stores the selected record and changes the page to `detail`.

`Log in` and `Sign up` currently navigate to About. `Request viewing`, `Contact provider`, and related detail buttons change their own label in the DOM; they do not submit an enquiry or call a server. No routing, authentication, saved-user state, or request workflow is implemented in the active path.

## 4. Framework and npm dependency map

```mermaid
flowchart TD
    subgraph Runtime["Browser runtime dependencies"]
        REACT["react 19"] --> APP["App.tsx"]
        DOM["react-dom 19"] --> BOOT["main.tsx"]
        APP --> RLF["react-leaflet 5"]
        RLF --> LEAFLET["leaflet 1.9"]
        LEAFLETCSS["Leaflet CSS"] --> APPSTYLE["MapPage.css + Leaflet styling"]
        TAILWIND["tailwindcss 4"] --> APPSTYLE
    end

    subgraph Build["Build and development tooling"]
        VITE["vite 8"] --> DEV["npm run dev / preview"]
        VITE --> OUTPUT["npm run build"]
        REACTPLUGIN["@vitejs/plugin-react"] --> VITE
        TWPLUGIN["@tailwindcss/vite"] --> VITE
        TSC["typescript 7"] --> TYPECHECK["tsc --noEmit"]
        TYPECHECK --> OUTPUT
        ESLINT["eslint + React hooks/refresh plugins"] --> LINT["npm run lint"]
    end
```

Locked versions are recorded in `package-lock.json`. `package.json` declares version ranges. Framework responsibilities in current features:

| Feature | Main implementation | Libraries involved |
| --- | --- | --- |
| Page shell and navigation | `App.tsx`, `Navbar` | React state; no router package |
| Search and category/budget filters | `App.tsx`, `useMemo` | React; built-in `Intl.NumberFormat` for KES formatting |
| Listing cards and detail view | `PropertyCard`, `BuildingImage` | React; authored CSS |
| Map and markers | `App.tsx`, `MapMotion`, `markerIcon` | React-Leaflet, Leaflet |
| Styling | `MapPage.css` | Tailwind CSS import and Vite plugin; mostly authored CSS classes |
| Build and preview | Vite configuration | Vite, React plugin, Tailwind Vite plugin |

There is no declared API client, React Router, state-management package, form framework, authentication SDK, database driver, image CDN client, or test framework.

## 5. Listing data model and filtering

```mermaid
classDiagram
    class HousingListing {
        +id: string
        +name: string
        +category: HousingCategory
        +price: PriceRange optional
        +distance: string optional
        +travelTime: string optional
        +coordinates: coordinate tuple
        +location: string optional
        +features: string array optional
        +imageUrl: string optional
    }

```

```mermaid
flowchart LR
    HOUSING["HOUSING array constant"] --> LISTINGS["9 HousingListing records"]
    CAMPUS["CAMPUS anchor constant"] --> MAP["Map view"]
    LISTINGS --> SEARCH["search and filter state"]
    SEARCH --> VISIBLE["visible records"]
    VISIBLE --> CARDS["home/list cards"]
    VISIBLE --> MARKERS["map markers"]
```

The `HousingListing` interface and the `CAMPUS` and `HOUSING` constants are defined in `src/App.tsx`. There are nine housing records. `price`, `distance`, `travelTime`, `location`, `features`, and `imageUrl` are optional in the interface, although several UI branches assume price and location are populated.

```mermaid
flowchart LR
    SOURCE["HOUSING records"] --> CAT["category match<br/>including Sunset multi-bedroom exception"]
    CAT --> TEXT["case-insensitive search<br/>name + category + location"]
    TEXT --> BUDGET["minimum-rent budget band"]
    BUDGET --> ROOM["room type match"]
    ROOM --> VISIBLE["visible listings"]
    VISIBLE --> CARDS["home/list cards"]
    VISIBLE --> MARKERS["map markers"]
```

Search and budget matching are local. Budget bands inspect each record's minimum rent. Distances and travel times are stored strings, not calculated by a route service. There are no ratings or review counts in the active listing interface.

## 6. Map subsystem

```mermaid
flowchart LR
    MAPVIEW["Map page"] --> CONTAINER["MapContainer<br/>initial campus center, zoom 14"]
    CONTAINER --> TILES["TileLayer"]
    TILES --> OSM["OpenStreetMap tile host"]
    CONTAINER --> CAMPUSMARKER["Campus Marker + Popup"]
    CONTAINER --> LISTMARKERS["Visible listing Markers + Popups"]
    LIST["Nearby stays list"] --> FOCUS["focus state"]
    CAMPUSMARKER --> FOCUS
    LISTMARKERS --> FOCUS
    FOCUS --> MOTION["MapMotion / useMap"]
    MOTION --> FLY["Leaflet flyTo"]
```

`MapContainer`, `TileLayer`, `Marker`, and `Popup` come from `react-leaflet`; `divIcon` and `latLng` come from `leaflet`. `MapMotion` uses `useMap` and an effect to animate to the focused record. Marker appearance is built from custom HTML in `markerIcon`. Clicking or hovering the adjacent listing panel changes focus. The OpenStreetMap URL is a tile source only; property coordinates and records stay local in the bundle.

## 7. Image and visual-asset placement

```mermaid
flowchart TD
    RECORD["HousingListing.imageUrl"] -->|present| PROPERTYURL["External property image URL"]
    RECORD -->|missing| FALLBACK["images[index % 3]"]
    PROPERTYURL --> BUILDING["BuildingImage div<br/>CSS background-image"]
    FALLBACK --> BUILDING
    BUILDING --> CARD["Home and list cards"]
    BUILDING --> PRIMARY["Detail gallery primary image"]
    SIDE["Two generic fallback image indexes"] --> GALLERY["Detail gallery side panels"]
    HERO["MapPage.css Unsplash background"] --> HOMEHERO["Home hero"]
    LOGO["public/safestay-logo.png"] --> HEADER["Header brand"]
    LOGO --> ICONS["favicon and apple-touch icon"]
    MAPTILES["OpenStreetMap tiles"] --> MAP["Leaflet map canvas"]
```

Current placement rules in `App.tsx` and `MapPage.css`:

- `BuildingImage` uses `background-image: url(src ?? images[index % images.length])`, with CSS `background-size: cover` and centered positioning.
- Seven of the nine active records have an explicit `imageUrl`; Keris Hostels and M.T.I Hostels use the generic fallback array.
- Explicit URLs point to external hosts (Google-hosted image URLs, Heri Homes, and Sunset Boulevard). The code records URLs but does not prove that each photo matches the named property.
- The fallback array contains three Unsplash URLs. It rotates by card index, not by property identity.
- The detail gallery's large image uses the selected property's URL/fallback. Its two smaller images always use generic fallbacks and are not a property-specific photo gallery.
- The home hero has a separate Unsplash background in CSS. The map list and markers do not show property photos.
- The logo is the only listed image asset stored under `public/`.
- There is no `onError` fallback for a URL that exists but fails to load, no `img`/`srcset` pipeline, and no local caching or image-download code.

The browser fetches external image resources at render time. The app's listing data is static, but its photos, Google font and OSM tiles require network access. A property image can be unavailable offline even though its listing text is bundled locally.

## 8. Styling and responsive behavior

```mermaid
flowchart TD
    HTMLFONT["index.html<br/>Plus Jakarta Sans stylesheet"] --> THEME["MapPage.css @theme + :root"]
    TAILWINDCSS["@import tailwindcss"] --> UTILITIES["Tailwind utilities"]
    VITEPLUGIN["@tailwindcss/vite"] --> UTILITIES
    MAPCSS["MapPage.css authored classes"] --> ACTIVE["Active SafeStay UI"]
    UTILITIES --> ACTIVE
    LEGACYCSS["App.css + index.css<br/>DM Sans / Playfair Display + dark palette"] -.-> OLD["Legacy App.jsx only"]
```

The active visual style is mostly custom CSS in `MapPage.css`, with Tailwind utilities also used on the map split container. Its design uses a light teal/blue page, property cards, map list/panel, active map labels, and responsive navigation. CSS breakpoints are defined around 1180, 760, and 560 pixels. At narrow widths, the header navigation becomes a mobile menu and listing/map layouts tighten or reflow.

The older dark-green mockup is styled by `App.css` and `index.css`, which load DM Sans and Playfair Display. Those files are not imported by the active TSX entry. `index.html` loads Plus Jakarta Sans for the active interface.

## 9. Build and release flow

```mermaid
flowchart LR
    SOURCE["src + index.html"] --> VITEDEV["npm run dev<br/>Vite development server"]
    SOURCE --> TSC["npm run typecheck<br/>tsc --noEmit"]
    SOURCE --> ESLINT["npm run lint<br/>eslint ."]
    SOURCE --> TSC --> BUILD["npm run build"]
    VITE["Vite + React + Tailwind plugins"] --> BUILD
    BUILD --> STATIC["static frontend output"]
    STATIC --> PREVIEW["npm run preview"]
```

The build script runs TypeScript checking before `vite build`. The repository is a frontend-only static app: no server process, database migration, deployment manifest, runtime environment configuration, or CI pipeline is declared in the inspected files.

## 10. Current system boundaries

```mermaid
flowchart TB
    subgraph Implemented["Implemented in browser"]
        UI["Navigation and page branches"]
        STATICDATA["Hard-coded listings and campus coordinates"]
        FILTERS["Local search and filters"]
        LEAFLETUI["Leaflet map interface"]
        IMAGEURLS["External image URL rendering"]
    end

    subgraph External["External browser resources"]
        OSM["OpenStreetMap tiles"]
        PHOTOS["Photo hosts and Unsplash"]
        FONT["Google Fonts"]
    end

    subgraph NotPresent["Not implemented in inspected code"]
        API["Listing or enquiry API"]
        DB["Persistent database"]
        AUTH["Authentication and accounts"]
        VERIFY["Listing verification workflow"]
        ROUTING["URL router and deep links"]
    end

    Implemented --> External
```

Important interpretation: “LIVE MAP,” “verified” labels, availability copy, and enquiry confirmations are interface content, not proof of live listing data, verification workflow, or successful provider communication. The map tiles are live network resources; the property data is not.

## 11. File-level guide

| File | Responsibility |
| --- | --- |
| `index.html` | Browser document, page metadata, font link, brand icons, root node, and active TSX script. |
| `src/main.tsx` | Active React root mounting `App`. |
| `src/App.tsx` | Active listing model and data, navigation, page views, search/filter logic, image helper, cards, Leaflet map. |
| `src/MapPage.css` | Active theme, page/component styling, map layout, responsive breakpoints, Tailwind import. |
| `src/vite-env.d.ts` | Vite client type declarations. |
| `vite.config.js` | React and Tailwind Vite plugins. |
| `tsconfig.json` | Strict TypeScript and bundler compiler settings. |
| `package.json` / `package-lock.json` | npm scripts, package ranges, and resolved dependency graph. |
| `public/safestay-logo.png` | Local brand mark. |
| `src/main.jsx`, `src/App.jsx`, `src/App.css`, `src/index.css` | Separate legacy prototype path, not selected by current `index.html`. |

## 12. Suggested evolution path

1. Keep the active and legacy entry paths clearly separated; remove or archive the unused JSX implementation in a separately reviewed change.
2. Move `HOUSING` into a validated data module or API and add source, review date, availability, and photo-provenance fields.
3. Add property-specific image error handling and decide whether images must work offline. Preserve appropriate image rights and host attribution.
4. Implement real provider contact/viewing requests with explicit privacy, validation, confirmation, and durable status handling.
5. Add URL routing only when shareable listing links and browser history are needed; define a real identity flow before exposing account controls.
6. Document the listing verification process and make UI verification labels depend on actual records and evidence.
7. Add automated build, type, lint, browser, accessibility, and broken-image checks in the project workflow.

---

**Review basis:** `index.html`, `package.json`, `package-lock.json`, `vite.config.js`, `tsconfig.json`, `src/main.tsx`, `src/App.tsx`, `src/MapPage.css`, `src/main.jsx`, `src/App.jsx`, `src/App.css`, `src/index.css`, and `public/safestay-logo.png`.
