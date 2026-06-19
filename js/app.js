// Application Entry Bootstrapper
import { ThemeManager } from './theme-manager.js';
import { MapManager } from './map-manager.js';
import { RouteService } from './route-service.js';
import { AnalyticsManager } from './analytics.js';
import { UIManager } from './ui-manager.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Managers
    const themeManager = new ThemeManager();
    const mapManager = new MapManager();
    const routeService = new RouteService();
    const analyticsManager = new AnalyticsManager();
    const uiManager = new UIManager(mapManager, routeService, analyticsManager);

    // 2. Setup Theme First (prevents flashing colors)
    themeManager.init();

    // 3. Initialize Leaflet Map
    mapManager.init('map', (latlng, forcedType = null) => {
        uiManager.setMarkerFromMap(latlng, forcedType);
    });

    // 4. Initialize User Interface handlers
    uiManager.init();

    // 5. Build Lucide SVG Icons initially
    if (window.lucide) {
        window.lucide.createIcons();
    }
});
