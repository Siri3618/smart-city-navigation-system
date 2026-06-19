// UI Manager Module
import { CONFIG } from './config.js';

export class UIManager {
    constructor(mapManager, routeService, analyticsManager) {
        this.map = mapManager;
        this.routeService = routeService;
        this.analytics = analyticsManager;

        // Selection states
        this.selectedVehicle = 'electric'; // Default selected card
        this.routes = [];
        this.activeRouteIndex = 0;
        this.startCoord = null;
        this.endCoord = null;
        this.startLabel = "";
        this.endLabel = "";

        // Debounce handles
        this.debounceTimeout = null;
    }

    init() {
        this.setupDOMReferences();
        this.bindEvents();
        this.setupVehicleSelector();
        this.showToast('Smart City Platform Initialized. Select starting point.', 'info');
    }

    setupDOMReferences() {
        this.startInput = document.getElementById('start-location');
        this.endInput = document.getElementById('end-location');
        this.startLocateBtn = document.getElementById('locate-start-btn');
        this.endLocateBtn = document.getElementById('locate-end-btn');
        this.startSuggestions = document.getElementById('start-suggestions');
        this.endSuggestions = document.getElementById('end-suggestions');

        this.findRouteBtn = document.getElementById('find-route-btn');
        this.clearBtn = document.getElementById('clear-btn');
        this.hazardToggle = document.getElementById('hazard-toggle');

        this.routeAlternativesContainer = document.getElementById('route-alternatives-container');
        this.directionsPanel = document.getElementById('directions-panel');
        this.directionsList = document.getElementById('directions-list');
        
        // HUD displays
        this.hudTime = document.getElementById('hud-time');
        this.hudDistance = document.getElementById('hud-distance');
        this.hudCO2 = document.getElementById('hud-co2');
        this.hudSavings = document.getElementById('hud-savings');
        this.hudFuel = document.getElementById('hud-fuel');
        this.hudFuelUnit = document.getElementById('hud-fuel-unit');
        
        this.safetyIndexFill = document.getElementById('safety-index-fill');
        this.safetyIndexVal = document.getElementById('safety-index-val');
        this.trafficIndexFill = document.getElementById('traffic-index-fill');
        this.trafficIndexVal = document.getElementById('traffic-index-val');
        this.ecoIndexFill = document.getElementById('eco-index-fill');
        this.ecoIndexVal = document.getElementById('eco-index-val');

        // AI Insights Card
        this.aiTitle = document.getElementById('ai-route-title');
        this.aiReasoning = document.getElementById('ai-reasoning');
        this.aiSuggestion = document.getElementById('ai-suggestion');
        this.aiAlertsList = document.getElementById('ai-alerts-list');
    }

    bindEvents() {
        // Find route button
        this.findRouteBtn.addEventListener('click', () => this.calculateRoutes());
        this.clearBtn.addEventListener('click', () => this.clearAll());

        // Hazard toggle
        this.hazardToggle.addEventListener('change', (e) => {
            this.map.toggleHazards(e.target.checked);
            this.showToast(e.target.checked ? 'Hazards enabled on map' : 'Hazards hidden', 'info');
        });

        // Autocomplete search handlers
        this.startInput.addEventListener('input', (e) => this.handleAutocomplete(e, 'start'));
        this.endInput.addEventListener('input', (e) => this.handleAutocomplete(e, 'end'));

        // Geolocation buttons
        this.startLocateBtn.addEventListener('click', () => this.locateUser('start'));
        this.endLocateBtn.addEventListener('click', () => this.locateUser('end'));

        // Close suggestions click outside
        document.addEventListener('click', (e) => {
            if (!this.startInput.contains(e.target) && !this.startSuggestions.contains(e.target)) {
                this.startSuggestions.classList.add('hidden');
            }
            if (!this.endInput.contains(e.target) && !this.endSuggestions.contains(e.target)) {
                this.endSuggestions.classList.add('hidden');
            }
        });
    }

    setupVehicleSelector() {
        const vehicleGrid = document.getElementById('vehicle-cards-grid');
        if (!vehicleGrid) return;

        vehicleGrid.innerHTML = '';
        Object.keys(CONFIG.VEHICLE_PROFILES).forEach(key => {
            const profile = CONFIG.VEHICLE_PROFILES[key];
            const isActive = key === this.selectedVehicle;

            const card = document.createElement('div');
            card.className = `vehicle-card ${isActive ? 'active' : ''}`;
            card.dataset.vehicle = key;
            
            // Set icons mapping
            let lucideIcon = 'car';
            if (profile.icon === 'zap') lucideIcon = 'zap';
            else if (profile.icon === 'truck') lucideIcon = 'truck';
            else if (profile.icon === 'bike') lucideIcon = 'bike';

            card.innerHTML = `
                <div class="card-icon">
                    <i data-lucide="${lucideIcon}"></i>
                </div>
                <div class="card-info">
                    <span class="card-name">${profile.name}</span>
                    <span class="card-meta">${profile.co2Factor > 0 ? `${profile.co2Factor} kg/km` : 'Eco Friendly'}</span>
                </div>
            `;

            card.addEventListener('click', () => {
                document.querySelectorAll('.vehicle-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                this.selectedVehicle = key;
                this.showToast(`Switched vehicle: ${profile.name}`, 'info');
                
                // Recalculate if route already plotted
                if (this.routes.length > 0) {
                    this.updateAnalyticsDashboard();
                }
            });

            vehicleGrid.appendChild(card);
        });

        // Initialize Lucide icons on generated DOM
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    handleAutocomplete(event, type) {
        const query = event.target.value;
        const suggestionsBox = type === 'start' ? this.startSuggestions : this.endSuggestions;

        clearTimeout(this.debounceTimeout);
        if (query.trim().length < 3) {
            suggestionsBox.classList.add('hidden');
            return;
        }

        // Render skeleton loader list
        suggestionsBox.classList.remove('hidden');
        suggestionsBox.innerHTML = `
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
        `;

        this.debounceTimeout = setTimeout(async () => {
            const results = await this.routeService.geocode(query);
            if (results.length === 0) {
                suggestionsBox.innerHTML = `<div class="no-results">No locations found</div>`;
                return;
            }

            suggestionsBox.innerHTML = '';
            results.forEach(result => {
                const item = document.createElement('div');
                item.className = 'suggestion-item';
                item.textContent = result.name;
                item.addEventListener('mousedown', (e) => {
                    e.preventDefault(); // Prevents input blur before selecting
                    if (type === 'start') {
                        this.startCoord = { lat: result.lat, lng: result.lng };
                        this.startInput.value = result.name;
                        this.startLabel = result.name;
                        this.map.setStart(this.startCoord, 'Start Location');
                    } else {
                        this.endCoord = { lat: result.lat, lng: result.lng };
                        this.endInput.value = result.name;
                        this.endLabel = result.name;
                        this.map.setDestination(this.endCoord, 'Destination Location');
                    }
                    suggestionsBox.classList.add('hidden');
                    this.updateActionButtons();
                    this.map.panTo(result);
                });
                suggestionsBox.appendChild(item);
            });
        }, 400);
    }

    async locateUser(type) {
        const input = type === 'start' ? this.startInput : this.endInput;
        input.value = "Locating...";
        
        try {
            const pos = await this.routeService.getCurrentLocation();
            input.value = `📍 Current Location (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`;
            
            if (type === 'start') {
                this.startCoord = { lat: pos.lat, lng: pos.lng };
                this.startLabel = 'Your Location';
                this.map.setStart(this.startCoord, this.startLabel);
            } else {
                this.endCoord = { lat: pos.lat, lng: pos.lng };
                this.endLabel = 'Your Location';
                this.map.setDestination(this.endCoord, this.endLabel);
            }
            this.updateActionButtons();
            this.map.panTo(pos);
            this.showToast('Location fetched successfully.', 'success');
        } catch (error) {
            input.value = "";
            this.showToast('Could not fetch location. Set manually.', 'error');
            console.error(error);
        }
    }

    updateActionButtons() {
        if (this.startCoord && this.endCoord) {
            this.findRouteBtn.disabled = false;
        } else {
            this.findRouteBtn.disabled = true;
        }
    }

    /**
     * Map clicked coordination hook
     */
    setMarkerFromMap(latlng, forcedType = null) {
        // Toggle helper
        let type = forcedType;
        if (!type) {
            type = (!this.startCoord) ? 'start' : 'end';
        }

        const label = `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;

        if (type === 'start') {
            this.startCoord = latlng;
            this.startLabel = label;
            this.startInput.value = label;
            this.map.setStart(latlng, 'Start Pin');
        } else {
            this.endCoord = latlng;
            this.endLabel = label;
            this.endInput.value = label;
            this.map.setDestination(latlng, 'Destination Pin');
        }

        this.updateActionButtons();
    }

    async calculateRoutes() {
        if (!this.startCoord || !this.endCoord) return;

        this.findRouteBtn.disabled = true;
        this.findRouteBtn.innerHTML = `<span class="spinner"></span> Calculating...`;
        this.showToast('Fetching route options...', 'info');

        // Apply loading skeletons to HUD cards
        this.toggleSkeletonHUD(true);

        try {
            this.routes = await this.routeService.fetchRoutes(this.startCoord, this.endCoord);
            this.activeRouteIndex = 0;

            // Draw route geometry
            this.map.drawRoutes(this.routes, this.activeRouteIndex, (index) => {
                this.switchActiveRoute(index);
            });

            // Update UI widgets
            this.renderRouteAlternatives();
            this.updateAnalyticsDashboard();
            this.showToast('Routes calculated successfully!', 'success');
            
            // Show details card
            document.getElementById('stats-panel').classList.remove('hidden');
            this.directionsPanel.classList.remove('hidden');
            document.getElementById('ai-insights-panel').classList.remove('hidden');
            
        } catch (error) {
            this.showToast(error.message || 'Routing failed.', 'error');
            this.toggleSkeletonHUD(false);
        } finally {
            this.findRouteBtn.disabled = false;
            this.findRouteBtn.innerHTML = 'Find Route';
        }
    }

    switchActiveRoute(index) {
        if (index === this.activeRouteIndex) return;
        this.activeRouteIndex = index;
        
        this.map.drawRoutes(this.routes, index, (idx) => {
            this.switchActiveRoute(idx);
        });

        // Re-render
        this.renderRouteAlternatives();
        this.updateAnalyticsDashboard();
        this.showToast(`Selected: ${this.routes[index].tag}`, 'info');
    }

    renderRouteAlternatives() {
        this.routeAlternativesContainer.innerHTML = '';
        
        this.routes.forEach((route, index) => {
            const isActive = index === this.activeRouteIndex;
            const card = document.createElement('div');
            card.className = `route-alt-card ${isActive ? 'active' : ''}`;
            
            const minutes = Math.round(route.duration / 60);
            const km = (route.distance / 1000).toFixed(1);

            // Compute overall quality score for AI badge logic
            const safetyDetails = this.analytics.evaluateRouteSafety(route);
            const profile = CONFIG.VEHICLE_PROFILES[this.selectedVehicle];
            const rawScore = (safetyDetails.safetyScore * 0.45) + (safetyDetails.trafficScore * 0.3) + (profile.ecoScoreBase * 0.25);
            route.overallScore = Math.round(rawScore);

            card.innerHTML = `
                <div class="route-tag-header">
                    <span class="route-tag-pill">${route.tag}</span>
                    ${route.overallScore > 72 && index === 0 ? '<span class="ai-badge-header">AI Choice</span>' : ''}
                </div>
                <div class="route-alt-meta">
                    <span class="route-time-text">${minutes} min</span>
                    <span class="route-distance-text">${km} km</span>
                </div>
                <div class="route-score-indicator">
                    <span class="score-label">Integrity Index:</span>
                    <span class="score-value">${route.overallScore}/100</span>
                </div>
            `;

            card.addEventListener('click', () => this.switchActiveRoute(index));
            this.routeAlternativesContainer.appendChild(card);
        });
    }

    updateAnalyticsDashboard() {
        if (this.routes.length === 0) return;
        const activeRoute = this.routes[this.activeRouteIndex];
        const stats = this.analytics.calculateStats(activeRoute, this.selectedVehicle);

        this.toggleSkeletonHUD(false);

        // Populate numeric values
        this.hudTime.textContent = `${Math.round(stats.durationMin)} min`;
        this.hudDistance.textContent = `${stats.distanceKm.toFixed(1)} km`;
        this.hudCO2.textContent = `${stats.co2.toFixed(2)} kg`;
        
        if (stats.carbonSaved > 0) {
            this.hudSavings.innerHTML = `<span class="saved-value">-${stats.carbonSaved.toFixed(2)} kg</span>`;
            this.hudSavings.classList.add('green-glow');
        } else {
            this.hudSavings.textContent = '--';
            this.hudSavings.classList.remove('green-glow');
        }

        // Fuel display
        if (this.selectedVehicle === 'bike') {
            this.hudFuel.textContent = `${Math.round(stats.fuelUsed)}`;
            this.hudFuelUnit.textContent = 'kcal';
        } else {
            this.hudFuel.textContent = `${stats.fuelUsed.toFixed(1)}`;
            this.hudFuelUnit.textContent = stats.fuelUnit;
        }

        // Indices
        this.setIndexProgress(this.safetyIndexFill, this.safetyIndexVal, stats.safetyScore, 'safety');
        this.setIndexProgress(this.trafficIndexFill, this.trafficIndexVal, stats.trafficScore, 'traffic');
        this.setIndexProgress(this.ecoIndexFill, this.ecoIndexVal, stats.ecoScore, 'eco');

        // Render Carbon chart
        this.analytics.renderCarbonChart('carbon-chart', stats.allEmissions);

        // Populate turn-by-turn list
        this.renderDirections(activeRoute.steps);

        // Generate AI recommendations
        this.renderAIInsights(activeRoute, stats);
    }

    setIndexProgress(fillElement, valElement, score, type) {
        valElement.textContent = `${score}%`;
        fillElement.style.width = `${score}%`;
        
        // Color coding colors
        fillElement.className = 'progress-bar-fill'; // reset
        if (score >= 80) {
            fillElement.classList.add('bg-success');
        } else if (score >= 50) {
            fillElement.classList.add('bg-warning');
        } else {
            fillElement.classList.add('bg-danger');
        }
    }

    toggleSkeletonHUD(isLoading) {
        const hudCards = document.querySelectorAll('.hud-card .value');
        hudCards.forEach(card => {
            if (isLoading) {
                card.innerHTML = `<div class="skeleton-text"></div>`;
            }
        });
    }

    renderDirections(steps) {
        this.directionsList.innerHTML = '';
        if (steps.length === 0) {
            this.directionsList.innerHTML = '<div class="no-directions">No detailed directions available</div>';
            return;
        }

        steps.forEach(step => {
            const li = document.createElement('li');
            li.className = 'direction-step';
            li.innerHTML = `
                <div class="step-icon">
                    <i data-lucide="${step.icon}"></i>
                </div>
                <div class="step-desc">
                    <p class="step-instruction">${step.instruction}</p>
                    <span class="step-dist">${step.distance}</span>
                </div>
            `;
            this.directionsList.appendChild(li);
        });

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    renderAIInsights(route, stats) {
        this.aiTitle.textContent = `${route.tag} Recommended Configuration`;
        
        // Context-aware explanation synthesis
        let reasoning = '';
        const hazardCount = stats.hazardDeductions.length;
        
        if (this.selectedVehicle === 'bike') {
            reasoning = `Using a bicycle on this ${stats.distanceKm.toFixed(1)} km path completely eliminates direct carbon output. `;
        } else if (this.selectedVehicle === 'electric') {
            reasoning = `Your electric vehicle operates at nearly 85% carbon efficiency relative to petrol baselines. `;
        }

        if (hazardCount === 0) {
            reasoning += `This path is fully clear of simulated hazard zones. Safety ratings are elevated at ${stats.safetyScore}% with smooth flow parameters.`;
        } else {
            const highHazards = stats.hazardDeductions.filter(d => d.severity === 'high');
            if (highHazards.length > 0) {
                reasoning += `Warning: This route brushes near high-severity hazard areas, including "${highHazards[0].title}". Recommend activating live hazard avoidance maps.`;
            } else {
                reasoning += `This path intercepts ${hazardCount} minor simulated hazards (construction/traffic). Traffic rating estimated at ${stats.trafficScore}%.`;
            }
        }

        this.aiReasoning.textContent = reasoning;

        // Custom suggestion
        if (this.selectedVehicle === 'bike') {
            this.aiSuggestion.innerHTML = `<i data-lucide="award"></i> Great! Biking this route saves <b>${stats.carbonSaved.toFixed(2)} kg of CO2</b>. Excellent health indices.`;
        } else if (this.selectedVehicle === 'electric') {
            this.aiSuggestion.innerHTML = `<i data-lucide="zap"></i> EV charging stats: consuming roughly <b>${stats.fuelUsed.toFixed(1)} kWh</b>. Clean energy grid.`;
        } else {
            this.aiSuggestion.innerHTML = `<i data-lucide="info"></i> Switch to electric car or bike options below to reduce estimated footprint to zero.`;
        }

        // Alerts summary list
        this.aiAlertsList.innerHTML = '';
        if (stats.hazardDeductions.length === 0) {
            this.aiAlertsList.innerHTML = '<li class="no-alerts-item"><i data-lucide="check-circle-2"></i> All road sectors reporting optimal conditions.</li>';
        } else {
            stats.hazardDeductions.forEach(h => {
                const li = document.createElement('li');
                li.className = `alert-item severity-${h.severity}`;
                li.innerHTML = `<i data-lucide="alert-triangle"></i> <span><b>${h.title}:</b> ${h.severity.toUpperCase()} risk (${h.type}) - Safety index -${h.deduction}%</span>`;
                this.aiAlertsList.appendChild(li);
            });
        }

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check-circle';
        else if (type === 'error') icon = 'x-circle';
        else if (type === 'warning') icon = 'alert-triangle';

        toast.innerHTML = `
            <i data-lucide="${icon}"></i>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);
        
        if (window.lucide) {
            window.lucide.createIcons();
        }

        // Fade in
        setTimeout(() => toast.classList.add('visible'), 50);

        // Remove
        setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 400);
        }, 3500);
    }

    clearAll() {
        this.map.clearAll();
        this.routes = [];
        this.startCoord = null;
        this.endCoord = null;
        this.startLabel = "";
        this.endLabel = "";
        this.startInput.value = '';
        this.endInput.value = '';
        this.updateActionButtons();
        
        // Hide details cards
        document.getElementById('stats-panel').classList.add('hidden');
        this.directionsPanel.classList.add('hidden');
        document.getElementById('ai-insights-panel').classList.add('hidden');
        this.routeAlternativesContainer.innerHTML = '';
        
        this.showToast('Dashboard details cleared.', 'info');
    }
}
