// Map Manager Module
import { CONFIG } from './config.js';

export class MapManager {
    constructor() {
        this.map = null;
        this.startMarker = null;
        this.endMarker = null;
        this.routeLayers = []; // Array of polylines for routes
        this.hazardLayers = null; // LayerGroup for hazards
        this.activeRouteIndex = 0;
        this.onMapClickCallback = null;
        this.onRouteSelectCallback = null;
    }

    init(mapContainerId, onMapClick) {
        this.onMapClickCallback = onMapClick;

        this.map = L.map(mapContainerId, {
            zoomControl: false // Move it or style it later
        }).setView(CONFIG.DEFAULT_COORDS, CONFIG.DEFAULT_ZOOM);

        // Add standard OSM Tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(this.map);

        // Position zoom control at the bottom right
        L.control.zoom({ position: 'bottomright' }).addTo(this.map);

        // Initialize hazard layer group
        this.hazardLayers = L.layerGroup().addTo(this.map);
        this.renderHazards();

        // Listen for map click events
        this.map.on('click', (e) => {
            if (this.onMapClickCallback) {
                this.onMapClickCallback(e.latlng);
            }
        });

        // Set theme mode style on map container
        const currentTheme = localStorage.getItem('theme') || 'dark';
        const container = document.getElementById(mapContainerId);
        if (currentTheme === 'dark' && container) {
            container.classList.add('dark-theme-map');
        }

        // Try getting user location
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((pos) => {
                const { latitude, longitude } = pos.coords;
                this.map.setView([latitude, longitude], CONFIG.DEFAULT_ZOOM);
            }, null, { timeout: 5000 });
        }
    }

    setStart(latlng, labelName = "") {
        if (this.startMarker) {
            this.map.removeLayer(this.startMarker);
        }
        this.startMarker = L.marker(latlng, {
            icon: this.createCustomMarkerIcon('start-pin', true),
            draggable: true
        }).addTo(this.map);

        if (labelName) {
            this.startMarker.bindPopup(`<b>Start:</b> ${labelName}`).openPopup();
        }

        this.startMarker.on('dragend', () => {
            const newPos = this.startMarker.getLatLng();
            if (this.onMapClickCallback) {
                this.onMapClickCallback(newPos, 'start');
            }
        });
    }

    setDestination(latlng, labelName = "") {
        if (this.endMarker) {
            this.map.removeLayer(this.endMarker);
        }
        this.endMarker = L.marker(latlng, {
            icon: this.createCustomMarkerIcon('end-pin', true),
            draggable: true
        }).addTo(this.map);

        if (labelName) {
            this.endMarker.bindPopup(`<b>Destination:</b> ${labelName}`).openPopup();
        }

        this.endMarker.on('dragend', () => {
            const newPos = this.endMarker.getLatLng();
            if (this.onMapClickCallback) {
                this.onMapClickCallback(newPos, 'end');
            }
        });
    }

    createCustomMarkerIcon(type, isPulsing = false) {
        const pulseHtml = isPulsing ? `<div class="pulse-ring"></div>` : '';
        const colorClass = type === 'start-pin' ? 'bg-primary' : 'bg-danger';
        return L.divIcon({
            className: 'custom-map-marker',
            html: `<div class="marker-pin-wrapper">
                     ${pulseHtml}
                     <div class="marker-dot ${colorClass}"></div>
                   </div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });
    }

    renderHazards() {
        this.hazardLayers.clearLayers();
        CONFIG.HAZARDS.forEach(hazard => {
            let color = '#3b82f6'; // flood
            if (hazard.type === 'accident') color = '#ef4444';
            else if (hazard.type === 'construction') color = '#f97316';
            else if (hazard.type === 'traffic') color = '#a855f7';

            let opacity = 0.3;
            if (hazard.severity === 'high') opacity = 0.6;
            else if (hazard.severity === 'medium') opacity = 0.45;

            const circle = L.circle([hazard.lat, hazard.lng], {
                radius: hazard.radius,
                color: color,
                weight: 2,
                fillColor: color,
                fillOpacity: opacity
            });

            // Bind popup describing hazard details
            const severityBadge = `<span class="badge ${hazard.severity}">${hazard.severity.toUpperCase()}</span>`;
            const hazardTypeIcon = `<span class="hazard-icon-tag ${hazard.type}"></span>`;
            circle.bindPopup(`
                <div class="hazard-popup">
                    <h3>${hazard.title} ${severityBadge}</h3>
                    <p>${hazard.description}</p>
                    <span class="hazard-meta">Range: ${hazard.radius}m | Category: ${hazard.type}</span>
                </div>
            `);

            this.hazardLayers.addLayer(circle);
        });
    }

    toggleHazards(show) {
        if (show) {
            if (!this.map.hasLayer(this.hazardLayers)) {
                this.map.addLayer(this.hazardLayers);
            }
        } else {
            if (this.map.hasLayer(this.hazardLayers)) {
                this.map.removeLayer(this.hazardLayers);
            }
        }
    }

    drawRoutes(routes, selectedIndex = 0, onRouteSelect) {
        this.clearRoutes();
        this.activeRouteIndex = selectedIndex;
        this.onRouteSelectCallback = onRouteSelect;

        routes.forEach((route, index) => {
            const isActive = index === selectedIndex;
            const routeColor = isActive ? 'var(--primary-color)' : 'var(--secondary-text-muted)';
            const routeWeight = isActive ? 6 : 4;
            const routeOpacity = isActive ? 0.9 : 0.4;
            
            const polyline = L.geoJSON(route.geometry, {
                style: {
                    color: routeColor,
                    weight: routeWeight,
                    opacity: routeOpacity,
                    className: isActive ? 'active-route-line' : 'alternative-route-line'
                }
            }).addTo(this.map);

            // Clicking on a route selects it
            polyline.on('click', (e) => {
                L.DomEvent.stopPropagation(e);
                if (this.onRouteSelectCallback) {
                    this.onRouteSelectCallback(index);
                }
            });

            this.routeLayers.push(polyline);
        });

        // Fit bounds around the selected route
        if (this.routeLayers[selectedIndex]) {
            this.map.fitBounds(this.routeLayers[selectedIndex].getBounds(), {
                padding: [50, 50]
            });
        }
    }

    clearRoutes() {
        this.routeLayers.forEach(layer => this.map.removeLayer(layer));
        this.routeLayers = [];
    }

    clearAll() {
        this.clearRoutes();
        if (this.startMarker) {
            this.map.removeLayer(this.startMarker);
            this.startMarker = null;
        }
        if (this.endMarker) {
            this.map.removeLayer(this.endMarker);
            this.endMarker = null;
        }
    }

    panTo(latlng) {
        this.map.setView(latlng, CONFIG.DEFAULT_ZOOM + 1);
    }
}
