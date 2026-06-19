// Analytics Module
import { CONFIG } from './config.js';

export class AnalyticsManager {
    constructor() {
        this.chart = null;
        this.currentTheme = localStorage.getItem('theme') || 'dark';
        
        // Listen for theme changes to update chart styles
        window.addEventListener('themeChanged', (e) => {
            this.currentTheme = e.detail.theme;
            if (this.chart) {
                this.updateChartStyles();
            }
        });
    }

    /**
     * Compute comprehensive statistics for a given route and vehicle
     */
    calculateStats(route, vehicleId) {
        const distanceKm = route.distance / 1000;
        const durationMin = route.duration / 60;
        const profile = CONFIG.VEHICLE_PROFILES[vehicleId];

        // 1. Carbon emissions for selected vehicle and comparison profiles
        const emissions = {};
        Object.keys(CONFIG.VEHICLE_PROFILES).forEach(key => {
            const p = CONFIG.VEHICLE_PROFILES[key];
            emissions[key] = distanceKm * p.co2Factor;
        });

        const activeCO2 = emissions[vehicleId];
        const petrolCO2 = emissions['petrol'];
        const carbonSaved = Math.max(0, petrolCO2 - activeCO2);

        // 2. Fuel / Energy consumption
        let fuelUsed = 0;
        if (profile.fuelAvg > 0) {
            fuelUsed = (distanceKm * profile.fuelAvg) / 100;
        } else if (vehicleId === 'bike') {
            // Estimate calories burned (avg 25 kcal per km)
            fuelUsed = distanceKm * 25;
        }

        // 3. Safety Score & Traffic Score
        const safetyDetails = this.evaluateRouteSafety(route);

        // 4. Eco Score
        let ecoScore = profile.ecoScoreBase;
        // Adjust eco-score based on route length/efficiency
        if (route.tag === 'Shortest Route') {
            ecoScore = Math.min(100, ecoScore + 8);
        } else if (route.tag === 'Alternative Route') {
            ecoScore = Math.max(10, ecoScore - 5);
        }

        return {
            distanceKm,
            durationMin,
            co2: activeCO2,
            carbonSaved,
            fuelUsed,
            fuelUnit: profile.fuelUnit,
            safetyScore: safetyDetails.safetyScore,
            trafficScore: safetyDetails.trafficScore,
            ecoScore: ecoScore,
            hazardDeductions: safetyDetails.deductions,
            allEmissions: emissions
        };
    }

    /**
     * Helper to compute distance in meters between two latlng coordinates
     */
    haversineDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3; // Earth's radius in meters
        const phi1 = lat1 * Math.PI / 180;
        const phi2 = lat2 * Math.PI / 180;
        const deltaPhi = (lat2 - lat1) * Math.PI / 180;
        const deltaLambda = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
                  Math.cos(phi1) * Math.cos(phi2) *
                  Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }

    /**
     * Scan OSRM route geometry for simulated hazard zone intersections
     */
    evaluateRouteSafety(route) {
        const coords = route.geometry.coordinates; // LineString coordinates are [[lng, lat], ...]
        let safetyScore = 100;
        let trafficScore = 100;
        const deductions = [];

        CONFIG.HAZARDS.forEach(hazard => {
            // Find closest approach distance
            let minDistance = Infinity;
            for (let i = 0; i < coords.length; i++) {
                const dist = this.haversineDistance(coords[i][1], coords[i][0], hazard.lat, hazard.lng);
                if (dist < minDistance) minDistance = dist;
            }

            // Route intersects hazard zone
            if (minDistance <= hazard.radius) {
                let severityDeduction = 6;
                if (hazard.severity === 'high') severityDeduction = 22;
                else if (hazard.severity === 'medium') severityDeduction = 12;

                // Safety score calculations
                if (hazard.type === 'accident' || hazard.type === 'flood' || hazard.type === 'construction') {
                    safetyScore -= severityDeduction;
                    deductions.push({
                        title: hazard.title,
                        type: hazard.type,
                        severity: hazard.severity,
                        deduction: severityDeduction
                    });
                }

                // Traffic score calculations
                if (hazard.type === 'traffic' || hazard.type === 'construction' || hazard.type === 'accident') {
                    trafficScore -= (severityDeduction * 1.2);
                }
            }
        });

        return {
            safetyScore: Math.max(10, Math.round(safetyScore)),
            trafficScore: Math.max(15, Math.round(trafficScore)),
            deductions: deductions
        };
    }

    /**
     * Draw or redraw carbon comparison chart in canvas container
     */
    renderCarbonChart(canvasId, emissionsData) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        const isDark = this.currentTheme === 'dark';
        const labelColor = isDark ? '#d1d5db' : '#4b5563';
        const gridColor = isDark ? 'rgba(75, 85, 99, 0.2)' : 'rgba(229, 231, 235, 0.8)';

        const labels = Object.keys(emissionsData).map(key => CONFIG.VEHICLE_PROFILES[key].name);
        const values = Object.keys(emissionsData).map(key => parseFloat(emissionsData[key].toFixed(2)));

        const backgroundColors = [
            'rgba(239, 68, 68, 0.75)',  // Petrol
            'rgba(249, 115, 22, 0.75)', // Diesel
            'rgba(96, 165, 250, 0.75)', // Electric
            'rgba(16, 185, 129, 0.75)'  // Bike
        ];

        const borderColors = [
            '#ef4444',
            '#f97316',
            '#60a5fa',
            '#10b981'
        ];

        if (this.chart) {
            this.chart.destroy();
        }

        // Initialize Chart.js
        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'CO2 Footprint (kg)',
                    data: values,
                    backgroundColor: backgroundColors,
                    borderColor: borderColors,
                    borderWidth: 1.5,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => `CO2: ${context.parsed.y} kg`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: labelColor,
                            font: {
                                family: 'Inter',
                                size: 10
                            }
                        }
                    },
                    y: {
                        grid: {
                            color: gridColor
                        },
                        ticks: {
                            color: labelColor,
                            font: {
                                family: 'Inter',
                                size: 10
                            }
                        },
                        title: {
                            display: true,
                            text: 'kg CO₂',
                            color: labelColor,
                            font: {
                                family: 'Inter',
                                size: 10,
                                weight: 'bold'
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Refresh axis and grid lines on theme updates without redrawing chart
     */
    updateChartStyles() {
        if (!this.chart) return;

        const isDark = this.currentTheme === 'dark';
        const labelColor = isDark ? '#d1d5db' : '#4b5563';
        const gridColor = isDark ? 'rgba(75, 85, 99, 0.2)' : 'rgba(229, 231, 235, 0.8)';

        this.chart.options.scales.x.ticks.color = labelColor;
        this.chart.options.scales.y.ticks.color = labelColor;
        this.chart.options.scales.y.grid.color = gridColor;
        this.chart.options.scales.y.title.color = labelColor;
        
        this.chart.update();
    }
}
