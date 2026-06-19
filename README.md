# Project Title

Smart City Navigation System

An advanced, portfolio-grade urban navigation dashboard that combines route planning with real-time hazard mitigation, carbon footprint analysis, and AI-driven travel recommendations.

## Project Overview

Modern urban mobility requires tools that look beyond the simple metrics of duration and distance. City travelers need tools that help them weigh safety risks, like active road blocks or flooded zones, alongside environmental factors like carbon footprint and fuel efficiency. The Smart City Navigation System is an interactive, frontend-only platform designed to fill this void for next-generation cities.

With this platform, users can geocode starting points and destinations using the OpenStreetMap Nominatim engine or pin them directly on an interactive Leaflet map. The system contacts OSRM routing APIs to calculate multiple alternative paths, analyzing each against a simulated database of city hazards (accidents, construction, floods, and congestion). An AI module evaluates safety and carbon indices to recommend the best route, displaying step-by-step turn directions, safety indices, and carbon emissions.

This application was engineered using clean, modular vanilla JavaScript principles. Built with dark and light themes, glassmorphic HUD overlays, responsive styling, and Chart.js visualizations, it serves as a high-performance demonstration of API integration, geolocation handling, and responsive interface design.

## Key Concepts Used

* **Modular ES6 JavaScript Architecture:** Separating logic into discrete managers (Theme, Map, UI) and services (OSRM routing, geocoding) to ensure clean maintainable code.
* **Geographic Information Systems (GIS):** Integrating Leaflet.js to plot custom coordinates, custom SVG route geometries, and translucent hazard circle markers.
* **Geocoding & Autocomplete:** Fetching location queries from Nominatim API with bounding boxes and debounced search triggers.
* **Calculations & Scoring Algorithms:** Developing math formulas to grade route safety, calculate carbon footprint profiles, and evaluate congestion.
* **Data Visualization:** Rendering responsive bar charts using Chart.js to compare emissions across various vehicle classes.
* **Glassmorphism CSS design:** Utilizing backdrop filters, variable color mappings, hover animations, and dark/light color systems.

## Features

### Interactive Geocoding & Location Search

Allows searching city locations with instant autocomplete lists powered by Nominatim OpenStreetMap search. Users can also locate their coordinates with one click.

### Alternative Route Intelligence

Plots multiple routes from OSRM driving APIs. It analyzes alternative paths, tags the "Fastest" and "Shortest" routes, and lists step-by-step directions.

### Simulated City Hazard Overlays

Simulates live hazard zones (accident sites, construction closures, traffic bottlenecks, and flood risks) with customizable severity ranges.

### Sustainability Hub & Emissions Chart

Calculates exact carbon footprint weights and fuel totals. Shows carbon savings against standard petrol vehicles and lists values inside an interactive Chart.js bar chart.

### Smart Analytics HUD

Grading dashboards show Route Safety Indices, Congestion Flow ratings, and Carbon Efficiency scores (0-100) calculated by analyzing hazard overlaps.

### AI Engine Recommendations

Reviews alternative paths to flag the best combination with an "AI Choice" badge and prints explanation summaries details.

### Premium Dark & Light Themes

Toggleable theme mode that shifts dashboard color maps, icon classes, Chart.js axis coordinates, and Leaflet tile styles using a custom CSS color inversion filter.

## Project Structure

```
smart-urban-route-navigator/
├── index.html
├── style.css
├── js/
│   ├── app.js
│   ├── config.js
│   ├── theme-manager.js
│   ├── map-manager.js
│   ├── route-service.js
│   ├── analytics.js
│   └── ui-manager.js
└── script.js (deprecated legacy script)
```

* **index.html**: Page wrapper containing control panels, geocoding inputs, canvas mounts, and script/style tags.
* **style.css**: Core stylesheet containing CSS layout rules, dark/light themes, custom animations, scrollbars, and responsiveness.
* **js/config.js**: Centralized configuration file for endpoints, vehicle indices, and hazard database lists.
* **js/theme-manager.js**: Applies, toggles, and caches dashboard theme states.
* **js/map-manager.js**: Handles Leaflet map lifecycle, layers, and markers.
* **js/route-service.js**: Handles Nominatim geocoding and OSRM route calculations.
* **js/analytics.js**: Handles statistics computations, safety grades, and Chart.js drawing.
* **js/ui-manager.js**: Orchestrates DOM element changes, toast overlays, and panels.
* **js/app.js**: System bootstrapper.

## Technologies Used

Frontend:

* HTML5
* CSS3 (Vanilla Custom Properties & Grid/Flexbox layouts)
* JavaScript (ES6+ Modules, Fetch, Geolocation)
* Leaflet.js (Map overlays)
* OpenStreetMap & OSRM API (Tile hosting and routing)
* Chart.js (Data visualization)
* Lucide Icons (Dashboard SVGs)

## How to Run the Project

### Requirements

* A modern web browser supporting ES Modules (ES6+).
* An internet connection (to load tiles and CDN styles/scripts).
* A local web server (required to serve modular JS files via CORS policy, such as Python http.server or node server packages).

### Setup Steps

1. Clone the repository

```bash
git clone <repo-url>
cd smart-urban-route-navigator
```

2. Install dependencies

```bash
# This is a client-side vanilla application. No package installation is required!
# However, you can run a local development server using Node.js:
npm install -g serve
```

3. Start development server

```bash
# Serve the directory
serve .
```

4. Build project

```bash
# No compilation or build steps are necessary for this project.
# Open index.html from your local web server.
```

## Future Improvements

* **Crowdsourced Traffic Alerts:** Implement double-click map events to allow users to submit traffic jams or pothole locations to a local storage database.
* **Elevation Profile Maps:** Fetch elevation profiles from public topographic APIs to adjust bike calories calculations.
* **Multi-Modal Route Options:** Integrate OSRM walking/cycling API profiles to route bikes along bicycle lanes instead of car lanes.

## Learning Outcomes

* **Modular GIS Integration:** Mastered Leaflet map instances, coordinate systems, custom SVG markers, and GeoJSON overlay manipulation.
* **Advanced Web API Processing:** Handled complex asynchronous requests to Nominatim geocoders and parsed OSRM route geometries, alternative properties, and turn instruction metadata.
* **Design Systems & CSS Variables:** Constructed a light/dark system using CSS variables, translucent backdrop blurs, transition filters, and custom layouts.
* **JavaScript Architecture Design:** Applied Separation of Concerns design principles by modularizing logic into managers, service layers, config files, and core bootstrappers.
