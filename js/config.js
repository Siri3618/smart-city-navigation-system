// Global Configurations for the Smart City Navigation Platform
export const CONFIG = {
    DEFAULT_COORDS: [12.9716, 77.5946], // Bangalore coordinates as default
    DEFAULT_ZOOM: 13,
    
    // API Endpoints
    OSRM_API_URL: 'https://router.project-osrm.org/route/v1',
    NOMINATIM_API_URL: 'https://nominatim.openstreetmap.org/search',
    
    // Vehicle Profiles
    VEHICLE_PROFILES: {
        petrol: {
            id: 'petrol',
            name: 'Petrol Car',
            co2Factor: 0.12, // kg per km
            fuelAvg: 7.5, // Liters per 100 km
            fuelUnit: 'L',
            icon: 'car',
            ecoScoreBase: 40
        },
        diesel: {
            id: 'diesel',
            name: 'Diesel Car',
            co2Factor: 0.14, // kg per km
            fuelAvg: 6.0, // Liters per 100 km
            fuelUnit: 'L',
            icon: 'truck',
            ecoScoreBase: 30
        },
        electric: {
            id: 'electric',
            name: 'Electric Car',
            co2Factor: 0.02, // kg per km (average grid generation footprint)
            fuelAvg: 15.0, // kWh per 100 km
            fuelUnit: 'kWh',
            icon: 'zap',
            ecoScoreBase: 85
        },
        bike: {
            id: 'bike',
            name: 'Bicycle',
            co2Factor: 0.0, // Zero emissions
            fuelAvg: 0.0,
            fuelUnit: 'kcal',
            icon: 'bike',
            ecoScoreBase: 100
        }
    },
    
    // Simulated Hazards
    HAZARDS: [
        {
            id: 'h1',
            lat: 12.9756,
            lng: 77.5726,
            type: 'traffic',
            title: 'Majestic Congestion',
            description: 'Heavy peak-hour gridlock near primary transit hub.',
            severity: 'high', // high, medium, low
            radius: 250 // meters
        },
        {
            id: 'h2',
            lat: 12.9738,
            lng: 77.6119,
            type: 'construction',
            title: 'MG Road Metro Work',
            description: 'Single lane closures due to metro rail maintenance.',
            severity: 'medium',
            radius: 200
        },
        {
            id: 'h3',
            lat: 12.9784,
            lng: 77.6408,
            type: 'accident',
            title: 'Indiranagar Collision',
            description: 'Two-car collision blocked outer ring junction.',
            severity: 'high',
            radius: 150
        },
        {
            id: 'h4',
            lat: 12.9348,
            lng: 77.6189,
            type: 'flood',
            title: 'Koramangala Waterlogging',
            description: 'Severe waterlogging reported. Inundated subways.',
            severity: 'high',
            radius: 300
        },
        {
            id: 'h5',
            lat: 12.9698,
            lng: 77.7499,
            type: 'construction',
            title: 'Whitefield Road Patching',
            description: 'Pothole remediation in progress. Minor delays.',
            severity: 'low',
            radius: 100
        },
        {
            id: 'h6',
            lat: 12.9272,
            lng: 77.6826,
            type: 'traffic',
            title: 'Bellandur Traffic Spurt',
            description: 'Slow-moving IT corridor corridor traffic.',
            severity: 'medium',
            radius: 400
        },
        {
            id: 'h7',
            lat: 12.9250,
            lng: 77.5897,
            type: 'accident',
            title: 'Jayanagar Minor Collision',
            description: 'Bike slip-and-fall cleared. Residual slow traffic.',
            severity: 'low',
            radius: 80
        },
        {
            id: 'h8',
            lat: 13.0359,
            lng: 77.5978,
            type: 'flood',
            title: 'Hebbal Flyover Inundation',
            description: 'Drainage blockage causing deep pools in underpass.',
            severity: 'medium',
            radius: 200
        }
    ]
};
