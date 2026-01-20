// SkyWatch Pro - Main Application Controller
class SkyWatchApp {
    constructor() {
        this.map = null;
        this.aircraftMarkers = new Map();
        this.aircraftData = new Map();
        this.trails = new Map();
        this.websocket = null;
        this.updateInterval = null;
        this.currentTime = new Date();
        
        // Configuration
        this.config = {
            updateInterval: 2000, // 2 seconds
            mapCenter: [40.7128, -74.0060], // New York
            mapZoom: 6,
            maxTrailPoints: 50,
            simulationMode: true // Use simulated data for demo
        };
        
        this.init();
    }
    
    init() {
        this.initializeMap();
        this.initializeParticleBackground();
        this.initializeClock();
        this.initializeEventListeners();
        this.initializeWebSocket();
        this.loadInitialData();
        this.startUpdateLoop();
        
        console.log('SkyWatch Pro initialized');
    }
    
    initializeMap() {
        // Initialize Leaflet map
        this.map = L.map('map', {
            center: this.config.mapCenter,
            zoom: this.config.mapZoom,
            zoomControl: false,
            attributionControl: false
        });
        
        // Add dark tile layer
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap contributors © CARTO',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(this.map);
        
        // Add custom controls
        L.control.zoom({
            position: 'bottomright'
        }).addTo(this.map);
        
        console.log('Map initialized');
    }
    
    initializeParticleBackground() {
        const canvas = document.getElementById('particle-canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const particles = [];
        const particleCount = 50;
        
        // Create particles
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                size: Math.random() * 2 + 1,
                opacity: Math.random() * 0.5 + 0.2
            });
        }
        
        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            particles.forEach(particle => {
                particle.x += particle.vx;
                particle.y += particle.vy;
                
                // Wrap around edges
                if (particle.x < 0) particle.x = canvas.width;
                if (particle.x > canvas.width) particle.x = 0;
                if (particle.y < 0) particle.y = canvas.height;
                if (particle.y > canvas.height) particle.y = 0;
                
                // Draw particle
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 212, 255, ${particle.opacity})`;
                ctx.fill();
            });
            
            requestAnimationFrame(animate);
        };
        
        animate();
        
        // Handle resize
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });
    }
    
    initializeClock() {
        const updateClock = () => {
            this.currentTime = new Date();
            document.getElementById('current-time').textContent = 
                this.currentTime.toUTCString().split(' ')[4] + ' UTC';
        };
        
        updateClock();
        setInterval(updateClock, 1000);
    }
    
    initializeEventListeners() {
        // Search functionality
        document.getElementById('search-input').addEventListener('input', (e) => {
            this.filterAircraft(e.target.value);
        });
        
        // Filter controls
        document.getElementById('airline-filter').addEventListener('change', () => {
            this.applyFilters();
        });
        
        document.getElementById('status-filter').addEventListener('change', () => {
            this.applyFilters();
        });
        
        // Map controls
        document.getElementById('center-map').addEventListener('click', () => {
            this.centerMapOnAircraft();
        });
        
        document.getElementById('show-trails').addEventListener('change', (e) => {
            this.toggleTrails(e.target.checked);
        });
        
        document.getElementById('show-labels').addEventListener('change', (e) => {
            this.toggleLabels(e.target.checked);
        });
        
        // Export data
        document.querySelector('.btn-primary').addEventListener('click', () => {
            this.exportData();
        });
    }
    
    initializeWebSocket() {
        if (this.config.simulationMode) {
            console.log('Running in simulation mode');
            return;
        }
        

    }
    
    loadInitialData() {
        // Generate initial aircraft data for demonstration
        this.generateSampleAircraft();
        this.updateAircraftList();
        this.updateStatistics();
    }
    
    generateSampleAircraft() {
        const airlines = ['UAL', 'DAL', 'AAL', 'BAW', 'DLH', 'KLM', 'AFR', 'SWR'];
        const aircraftTypes = ['B737', 'A320', 'B777', 'A330', 'B787', 'A350'];
        const statuses = ['climbing', 'descending', 'cruising', 'ground'];
        
        for (let i = 0; i < 25; i++) {
            const icao24 = this.generateIcao24();
            const airline = airlines[Math.floor(Math.random() * airlines.length)];
            const flightNumber = Math.floor(Math.random() * 9000) + 1000;
            const callsign = `${airline}${flightNumber}`;
            
            const aircraft = {
                icao24: icao24,
                callsign: callsign,
                origin_country: this.getRandomCountry(),
                longitude: -74.0060 + (Math.random() - 0.5) * 10,
                latitude: 40.7128 + (Math.random() - 0.5) * 10,
                baro_altitude: Math.floor(Math.random() * 30000) + 5000,
                velocity: Math.floor(Math.random() * 400) + 200,
                true_track: Math.floor(Math.random() * 360),
                vertical_rate: Math.floor(Math.random() * 2000) - 1000,
                on_ground: Math.random() < 0.1,
                status: statuses[Math.floor(Math.random() * statuses.length)],
                last_contact: Date.now(),
                aircraft_type: aircraftTypes[Math.floor(Math.random() * aircraftTypes.length)],
                airline: airline,
                registration: this.generateRegistration(airline)
            };
            
            this.aircraftData.set(icao24, aircraft);
            this.addAircraftToMap(aircraft);
        }
    }
    
    generateIcao24() {
        const chars = '0123456789abcdef';
        let result = '';
        for (let i = 0; i < 6; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    
    generateRegistration(airline) {
        const prefix = airline === 'UAL' ? 'N' : 
                      airline === 'BAW' ? 'G' : 
                      airline === 'DLH' ? 'D' : 'N';
        return prefix + Math.floor(Math.random() * 90000) + 10000;
    }
    
    getRandomCountry() {
        const countries = ['United States', 'United Kingdom', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Canada'];
        return countries[Math.floor(Math.random() * countries.length)];
    }
    
    addAircraftToMap(aircraft) {
        if (this.aircraftMarkers.has(aircraft.icao24)) {
            return;
        }
        
        // Create custom aircraft icon
        const icon = this.createAircraftIcon(aircraft);
        
        // Create marker
        const marker = L.marker([aircraft.latitude, aircraft.longitude], {
            icon: icon,
            rotationAngle: aircraft.true_track
        }).addTo(this.map);
        
        // Add click event
        marker.on('click', () => {
            this.showAircraftDetails(aircraft);
        });
        
        this.aircraftMarkers.set(aircraft.icao24, marker);
        
        // Initialize trail
        this.trails.set(aircraft.icao24, [{
            lat: aircraft.latitude,
            lng: aircraft.longitude,
            timestamp: Date.now()
        }]);
        
        // Add trail to map
        this.updateAircraftTrail(aircraft.icao24);
    }
    
    createAircraftIcon(aircraft) {
        const statusColor = aircraft.status === 'climbing' ? '#10b981' :
                           aircraft.status === 'descending' ? '#f59e0b' :
                           aircraft.status === 'cruising' ? '#00d4ff' : '#6b7280';
        
        const iconHtml = `
            <div style="
                width: 20px;
                height: 20px;
                background: ${statusColor};
                border: 2px solid white;
                border-radius: 50%;
                position: relative;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            ">
                <div style="
                    width: 0;
                    height: 0;
                    border-left: 4px solid transparent;
                    border-right: 4px solid transparent;
                    border-bottom: 8px solid white;
                    position: absolute;
                    top: -6px;
                    left: 50%;
                    transform: translateX(-50%);
                "></div>
            </div>
        `;
        
        return L.divIcon({
            html: iconHtml,
            className: 'aircraft-marker',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        });
    }
    
    updateAircraftPositions() {
        this.aircraftData.forEach((aircraft, icao24) => {
            // Simulate movement
            const speed = aircraft.velocity / 3600; // Convert to degrees per second
            const heading = aircraft.true_track * Math.PI / 180;
            
            aircraft.longitude += Math.sin(heading) * speed * 0.1;
            aircraft.latitude += Math.cos(heading) * speed * 0.1;
            
            // Add some random movement
            aircraft.longitude += (Math.random() - 0.5) * 0.001;
            aircraft.latitude += (Math.random() - 0.5) * 0.001;
            
            // Update altitude
            aircraft.baro_altitude += aircraft.vertical_rate * 0.1;
            if (aircraft.baro_altitude < 0) aircraft.baro_altitude = 0;
            if (aircraft.baro_altitude > 45000) aircraft.baro_altitude = 45000;
            
            // Update marker position
            const marker = this.aircraftMarkers.get(icao24);
            if (marker) {
                marker.setLatLng([aircraft.latitude, aircraft.longitude]);
                
                // Animate the update
                anime({
                    targets: marker.getElement(),
                    scale: [1.2, 1],
                    duration: 300,
                    easing: 'easeOutQuad'
                });
            }
            
            // Update trail
            this.updateAircraftTrail(icao24);
        });
    }
    
    updateAircraftTrail(icao24) {
        const aircraft = this.aircraftData.get(icao24);
        const trail = this.trails.get(icao24);
        
        if (!aircraft || !trail) return;
        
        // Add new point
        trail.push({
            lat: aircraft.latitude,
            lng: aircraft.longitude,
            timestamp: Date.now()
        });
        
        // Limit trail length
        if (trail.length > this.config.maxTrailPoints) {
            trail.shift();
        }
        
        // Remove old trail line
        const existingTrail = this.map._layers;
        Object.keys(existingTrail).forEach(key => {
            const layer = existingTrail[key];
            if (layer.options && layer.options.id === `trail-${icao24}`) {
                this.map.removeLayer(layer);
            }
        });
        
        // Draw new trail
        if (trail.length > 1) {
            const latLngs = trail.map(point => [point.lat, point.lng]);
            const trailLine = L.polyline(latLngs, {
                color: '#00d4ff',
                weight: 2,
                opacity: 0.6,
                id: `trail-${icao24}`
            }).addTo(this.map);
        }
    }
    
    updateAircraftList() {
        const container = document.getElementById('aircraft-list');
        const countElement = document.getElementById('aircraft-count');
        
        container.innerHTML = '';
        
        let visibleCount = 0;
        
        this.aircraftData.forEach(aircraft => {
            if (this.isAircraftVisible(aircraft)) {
                visibleCount++;
                
                const item = document.createElement('div');
                item.className = 'flight-row p-3 rounded-lg border border-gray-700 hover:border-cyan-400 transition-all';
                item.innerHTML = `
                    <div class="flex items-center justify-between">
                        <div>
                            <div class="font-medium text-white">${aircraft.callsign}</div>
                            <div class="text-xs text-gray-400">${aircraft.airline} • ${aircraft.aircraft_type}</div>
                        </div>
                        <div class="text-right">
                            <div class="text-sm font-medium ${this.getStatusColor(aircraft.status)}">${aircraft.status.toUpperCase()}</div>
                            <div class="text-xs text-gray-400">${aircraft.baro_altitude.toLocaleString()} ft</div>
                        </div>
                    </div>
                `;
                
                item.addEventListener('click', () => {
                    this.showAircraftDetails(aircraft);
                });
                
                container.appendChild(item);
            }
        });
        
        countElement.textContent = visibleCount;
    }
    
    isAircraftVisible(aircraft) {
        const searchTerm = document.getElementById('search-input').value.toLowerCase();
        const airlineFilter = document.getElementById('airline-filter').value;
        const statusFilter = document.getElementById('status-filter').value;
        
        if (searchTerm && !aircraft.callsign.toLowerCase().includes(searchTerm)) {
            return false;
        }
        
        if (airlineFilter && !aircraft.airline.includes(airlineFilter)) {
            return false;
        }
        
        if (statusFilter && aircraft.status !== statusFilter) {
            return false;
        }
        
        return true;
    }
    
    getStatusColor(status) {
        switch (status) {
            case 'climbing': return 'text-green-400';
            case 'descending': return 'text-yellow-400';
            case 'cruising': return 'text-cyan-400';
            case 'ground': return 'text-gray-400';
            default: return 'text-white';
        }
    }
    
    updateStatistics() {
        let totalAircraft = 0;
        let totalAltitude = 0;
        let maxSpeed = 0;
        const airlineCounts = {};
        
        this.aircraftData.forEach(aircraft => {
            if (this.isAircraftVisible(aircraft)) {
                totalAircraft++;
                totalAltitude += aircraft.baro_altitude;
                maxSpeed = Math.max(maxSpeed, aircraft.velocity);
                airlineCounts[aircraft.airline] = (airlineCounts[aircraft.airline] || 0) + 1;
            }
        });
        
        document.getElementById('total-aircraft').textContent = totalAircraft;
        document.getElementById('avg-altitude').textContent = 
            totalAircraft > 0 ? Math.round(totalAltitude / totalAircraft).toLocaleString() + ' ft' : '0 ft';
        document.getElementById('max-speed').textContent = maxSpeed + ' kts';
        
        const busiestAirline = Object.keys(airlineCounts).reduce((a, b) => 
            airlineCounts[a] > airlineCounts[b] ? a : b, '--');
        document.getElementById('busy-airline').textContent = busiestAirline;
    }
    
    showAircraftDetails(aircraft) {
        const modal = document.getElementById('aircraft-modal');
        
        // Populate modal data
        document.getElementById('modal-title').textContent = `${aircraft.callsign} Details`;
        document.getElementById('modal-callsign').textContent = aircraft.callsign;
        document.getElementById('modal-icao24').textContent = aircraft.icao24;
        document.getElementById('modal-origin').textContent = aircraft.origin_country;
        document.getElementById('modal-altitude').textContent = aircraft.baro_altitude.toLocaleString();
        document.getElementById('modal-speed').textContent = aircraft.velocity;
        document.getElementById('modal-heading').textContent = aircraft.true_track + '°';
        document.getElementById('modal-lat').textContent = aircraft.latitude.toFixed(4);
        document.getElementById('modal-lon').textContent = aircraft.longitude.toFixed(4);
        document.getElementById('modal-last-update').textContent = new Date(aircraft.last_contact).toUTCString();
        document.getElementById('modal-status').textContent = aircraft.status.toUpperCase();
        
        // Show modal
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        
        // Initialize mini map
        setTimeout(() => {
            this.initializeMiniMap(aircraft);
        }, 100);
        
        // Animate modal appearance
        anime({
            targets: modal.querySelector('.data-card'),
            scale: [0.8, 1],
            opacity: [0, 1],
            duration: 300,
            easing: 'easeOutQuad'
        });
    }
    
    initializeMiniMap(aircraft) {
        const miniMapContainer = document.getElementById('modal-mini-map');
        miniMapContainer.innerHTML = '';
        
        const miniMap = L.map('modal-mini-map', {
            center: [aircraft.latitude, aircraft.longitude],
            zoom: 10,
            zoomControl: false,
            attributionControl: false
        });
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap contributors © CARTO',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(miniMap);
        
        // Add aircraft marker
        const icon = this.createAircraftIcon(aircraft);
        L.marker([aircraft.latitude, aircraft.longitude], {
            icon: icon,
            rotationAngle: aircraft.true_track
        }).addTo(miniMap);
        
        // Add trail
        const trail = this.trails.get(aircraft.icao24);
        if (trail && trail.length > 1) {
            const latLngs = trail.map(point => [point.lat, point.lng]);
            L.polyline(latLngs, {
                color: '#00d4ff',
                weight: 2,
                opacity: 0.6
            }).addTo(miniMap);
        }
    }
    
    filterAircraft(searchTerm) {
        this.updateAircraftList();
        this.updateStatistics();
    }
    
    applyFilters() {
        this.updateAircraftList();
        this.updateStatistics();
    }
    
    centerMapOnAircraft() {
        if (this.aircraftData.size > 0) {
            const aircraftArray = Array.from(this.aircraftData.values());
            const randomAircraft = aircraftArray[Math.floor(Math.random() * aircraftArray.length)];
            
            this.map.setView([randomAircraft.latitude, randomAircraft.longitude], 10);
            
            // Highlight the aircraft
            const marker = this.aircraftMarkers.get(randomAircraft.icao24);
            if (marker) {
                anime({
                    targets: marker.getElement(),
                    scale: [1, 1.5, 1],
                    duration: 1000,
                    easing: 'easeInOutQuad'
                });
            }
        }
    }
    
    toggleTrails(show) {
        if (!show) {
            // Remove all trails
            const existingTrail = this.map._layers;
            Object.keys(existingTrail).forEach(key => {
                const layer = existingTrail[key];
                if (layer.options && layer.options.id && layer.options.id.startsWith('trail-')) {
                    this.map.removeLayer(layer);
                }
            });
        } else {
            // Redraw trails
            this.aircraftData.forEach((aircraft, icao24) => {
                this.updateAircraftTrail(icao24);
            });
        }
    }
    
    toggleLabels(show) {
        // This would toggle aircraft labels on the map
        console.log('Toggle labels:', show);
    }
    
    exportData() {
        const data = Array.from(this.aircraftData.values());
        const csvContent = this.convertToCSV(data);
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aircraft-data-${new Date().toISOString()}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        // Show success notification
        this.showNotification('Data exported successfully', 'success');
    }
    
    convertToCSV(data) {
        const headers = ['Callsign', 'ICAO24', 'Origin Country', 'Latitude', 'Longitude', 'Altitude', 'Speed', 'Heading', 'Status'];
        const csvData = [headers.join(',')];
        
        data.forEach(aircraft => {
            const row = [
                aircraft.callsign,
                aircraft.icao24,
                aircraft.origin_country,
                aircraft.latitude,
                aircraft.longitude,
                aircraft.baro_altitude,
                aircraft.velocity,
                aircraft.true_track,
                aircraft.status
            ];
            csvData.push(row.join(','));
        });
        
        return csvData.join('\n');
    }
    
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `fixed top-20 right-4 p-4 rounded-lg shadow-lg z-50 ${
            type === 'success' ? 'bg-green-600' : 
            type === 'warning' ? 'bg-yellow-600' : 
            type === 'error' ? 'bg-red-600' : 'bg-blue-600'
        } text-white`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Animate in
        anime({
            targets: notification,
            translateX: [300, 0],
            opacity: [0, 1],
            duration: 300,
            easing: 'easeOutQuad'
        });
        
        // Remove after 3 seconds
        setTimeout(() => {
            anime({
                targets: notification,
                translateX: [0, 300],
                opacity: [1, 0],
                duration: 300,
                easing: 'easeInQuad',
                complete: () => {
                    document.body.removeChild(notification);
                }
            });
        }, 3000);
    }
    
    startUpdateLoop() {
        this.updateInterval = setInterval(() => {
            this.updateAircraftPositions();
            this.updateAircraftList();
            this.updateStatistics();
            
            // Occasionally trigger alerts for demonstration
            if (Math.random() < 0.05) {
                this.triggerRandomAlert();
            }
        }, this.config.updateInterval);
    }
    
    triggerRandomAlert() {
        const alerts = [
            'Emergency squawk 7500 detected',
            'Aircraft below minimum altitude',
            'Loss of ADS-B signal',
            'Unusual flight pattern detected'
        ];
        
        const alertMessage = alerts[Math.floor(Math.random() * alerts.length)];
        this.showAlert(alertMessage);
    }
    
    showAlert(message) {
        const alertElement = document.getElementById('alert-notification');
        document.getElementById('alert-message').textContent = message;
        
        alertElement.classList.add('show');
        
        setTimeout(() => {
            alertElement.classList.remove('show');
        }, 5000);
    }
}

// Global functions for modal and alert management
function closeModal() {
    const modal = document.getElementById('aircraft-modal');
    anime({
        targets: modal.querySelector('.data-card'),
        scale: [1, 0.8],
        opacity: [1, 0],
        duration: 200,
        easing: 'easeInQuad',
        complete: () => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    });
}

function closeAlert() {
    document.getElementById('alert-notification').classList.remove('show');
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.skyWatchApp = new SkyWatchApp();
});
