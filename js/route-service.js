// Route Service Module
import { CONFIG } from './config.js';

export class RouteService {
    constructor() {
        this.userAgent = 'SmartUrbanRouteNavigator/1.0 (Portfolio Project for Web Development)';
    }

    /**
     * Search locations using Nominatim API with focus near Bangalore bounding box
     */
    async geocode(query) {
        if (!query || query.trim().length < 3) return [];
        
        // Target near Bangalore to optimize city search results
        const url = `${CONFIG.NOMINATIM_API_URL}?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1&viewbox=77.45,12.83,77.75,13.12&bounded=0`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Accept': 'application/json',
                    'User-Agent': this.userAgent
                }
            });
            if (!response.ok) throw new Error('Geocoding request failed');
            
            const data = await response.json();
            return data.map(item => ({
                name: item.display_name,
                lat: parseFloat(item.lat),
                lng: parseFloat(item.lon)
            }));
        } catch (error) {
            console.error('Geocoding error:', error);
            return [];
        }
    }

    /**
     * Get current user position using geolocation API
     */
    getCurrentLocation() {
        return new Promise((resolve, reject) => {
            if (!("geolocation" in navigator)) {
                reject(new Error('Geolocation is not supported by your browser.'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    resolve({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        name: 'Your Location'
                    });
                },
                (error) => {
                    reject(error);
                },
                { enableHighAccuracy: true, timeout: 5000 }
            );
        });
    }

    /**
     * Fetch routes from OSRM API with alternatives and steps enabled
     */
    async fetchRoutes(startLatLng, endLatLng) {
        const url = `${CONFIG.OSRM_API_URL}/driving/${startLatLng.lng},${startLatLng.lat};${endLatLng.lng},${endLatLng.lat}?overview=full&geometries=geojson&alternatives=true&steps=true`;
        
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('OSRM Routing request failed');
            
            const data = await response.json();
            if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
                throw new Error('No route found between selected points.');
            }

            // Map routes and classify them (e.g. Fastest, Shortest, Alternative)
            let routes = data.routes.map((route, index) => {
                const steps = this.parseSteps(route.legs);
                return {
                    geometry: route.geometry,
                    distance: route.distance, // meters
                    duration: route.duration, // seconds
                    steps: steps,
                    index: index,
                    tag: 'Alternative Route'
                };
            });

            // Find index of fastest and shortest routes
            if (routes.length > 1) {
                let fastestIdx = 0;
                let shortestIdx = 0;

                routes.forEach((r, idx) => {
                    if (r.duration < routes[fastestIdx].duration) fastestIdx = idx;
                    if (r.distance < routes[shortestIdx].distance) shortestIdx = idx;
                });

                routes[fastestIdx].tag = 'Fastest Route';
                
                if (shortestIdx !== fastestIdx) {
                    routes[shortestIdx].tag = 'Shortest Route';
                }
            } else if (routes.length === 1) {
                routes[0].tag = 'Optimal Route';
            }

            return routes;
        } catch (error) {
            console.error('Routing service error:', error);
            throw error;
        }
    }

    /**
     * Parse OSRM route steps into clear turn-by-turn lists
     */
    parseSteps(legs) {
        const turnByTurn = [];
        if (!legs) return turnByTurn;

        legs.forEach(leg => {
            if (!leg.steps) return;
            leg.steps.forEach(step => {
                const rawInstruction = step.maneuver.instruction || '';
                const type = step.maneuver.type;
                const modifier = step.maneuver.modifier || '';
                const roadName = step.name || '';
                const distanceMeters = step.distance;

                // Format distance beautifully
                const formattedDist = distanceMeters > 950 
                    ? `${(distanceMeters / 1000).toFixed(1)} km` 
                    : `${Math.round(distanceMeters)} m`;

                let instruction = rawInstruction;

                // If OSRM didn't return a text instruction, synthesize a readable one
                if (!instruction) {
                    let action = 'Head';
                    if (type === 'turn') {
                        action = `Turn ${modifier}`;
                    } else if (type === 'new name') {
                        action = 'Continue';
                    } else if (type === 'depart') {
                        action = 'Depart';
                    } else if (type === 'arrive') {
                        action = 'Arrive at destination';
                        turnByTurn.push({ instruction: action, icon: 'map-pin', distance: formattedDist });
                        return;
                    } else if (type === 'ramp') {
                        action = `Take the ramp ${modifier}`;
                    } else if (type === 'roundabout') {
                        action = 'Enter the roundabout';
                    }

                    const locationText = roadName ? ` onto ${roadName}` : '';
                    instruction = `${action}${locationText} (for ${formattedDist})`;
                } else {
                    // Prepend/Append distance for visual appeal
                    instruction = `${instruction} (${formattedDist})`;
                }

                // Associate icon type based on instruction keywords
                let icon = 'navigation';
                const lowercaseInst = instruction.toLowerCase();
                if (lowercaseInst.includes('left')) icon = 'corner-up-left';
                else if (lowercaseInst.includes('right')) icon = 'corner-up-right';
                else if (lowercaseInst.includes('arrive') || lowercaseInst.includes('destination')) icon = 'map-pin';
                else if (lowercaseInst.includes('roundabout')) icon = 'refresh-cw';
                else if (lowercaseInst.includes('continue') || lowercaseInst.includes('straight')) icon = 'arrow-up';

                turnByTurn.push({
                    instruction: instruction,
                    icon: icon,
                    distance: formattedDist
                });
            });
        });

        return turnByTurn;
    }
}
