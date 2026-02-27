class VoiceNavigationApp {
    constructor() {
        this.map = null;
        this.currentPosition = { lat: 11.0168, lng: 76.9558 };
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isListening = false;
        this.BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
            ? '' : 'https://innohackbackend.onrender.com';
        this.socket = io(this.BASE_URL || '/');
        this.currentInstructions = [];
        this.currentStepIndex = 0;
        this.destination = '';
        this.navWatchId = null;
        this.navTimer = null;
        this.lastTap = 0;
        this.init();
        this.initDoubleTap();
    }

    init() {
        this.initMap();
        this.initVoiceRecognition();
        this.initEventListeners();
        this.getCurrentLocation();
        this.speak("Voice Navigation ready. Say 'Take me to school' or type your destination.");
    }

    initMap() {
        const mapContainer = document.getElementById('map');
        if (!mapContainer) {
            console.error('Map container not found');
            return;
        }
        
        // Remove existing map if any
        if (this.map) {
            this.map.remove();
        }
        
        this.map = L.map('map', {
            rotate: true,
            bearing: 0,
            touchRotate: true,
            rotateControl: {
                closeOnZeroBearing: false
            }
        }).setView([this.currentPosition.lat, this.currentPosition.lng], 13);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
        }).addTo(this.map);
        
        // Add rotation controls
        this.addRotationControls();
        
        // Update compass on map rotation
        this.map.on('rotate', (e) => {
            const bearing = this.map.getBearing ? this.map.getBearing() : 0;
            const compass = document.getElementById('compass');
            if (compass) {
                compass.style.transform = `rotate(${-bearing}deg)`;
            }
        });
    }
    
    addRotationControls() {
        const RotateControl = L.Control.extend({
            options: { position: 'topright' },
            onAdd: (map) => {
                const container = L.DomUtil.create('div', 'leaflet-control-rotate leaflet-bar');
                container.innerHTML = `
                    <button id="rotateLeft" title="Rotate Left">↶</button>
                    <button id="rotateRight" title="Rotate Right">↷</button>
                    <button id="resetRotation" title="Reset North">⬆</button>
                `;
                
                L.DomEvent.disableClickPropagation(container);
                
                container.querySelector('#rotateLeft').onclick = () => {
                    const bearing = this.map.getBearing ? this.map.getBearing() : 0;
                    this.map.setBearing ? this.map.setBearing(bearing - 15) : null;
                    this.speak('Rotated left');
                };
                
                container.querySelector('#rotateRight').onclick = () => {
                    const bearing = this.map.getBearing ? this.map.getBearing() : 0;
                    this.map.setBearing ? this.map.setBearing(bearing + 15) : null;
                    this.speak('Rotated right');
                };
                
                container.querySelector('#resetRotation').onclick = () => {
                    this.map.setBearing ? this.map.setBearing(0) : null;
                    this.speak('Map reset to north');
                };
                
                return container;
            }
        });
        
        this.map.addControl(new RotateControl());
        
        // Enable rotation with Shift + drag
        let isRotating = false;
        let startBearing = 0;
        
        this.map.on('mousedown', (e) => {
            if (e.originalEvent.shiftKey) {
                isRotating = true;
                startBearing = this.map.getBearing ? this.map.getBearing() : 0;
            }
        });
        
        this.map.on('mousemove', (e) => {
            if (isRotating && e.originalEvent.shiftKey) {
                const center = this.map.getSize().divideBy(2);
                const angle = Math.atan2(
                    e.containerPoint.x - center.x,
                    center.y - e.containerPoint.y
                ) * 180 / Math.PI;
                this.map.setBearing ? this.map.setBearing(angle) : null;
            }
        });
        
        this.map.on('mouseup', () => {
            isRotating = false;
        });
    }

    initVoiceRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';

            this.recognition.onstart = () => {
                this.isListening = true;
                this.updateStatus('Listening...');
                const btn = document.getElementById('startListening') || document.getElementById('bigVoiceBtn');
                if (btn) btn.textContent = '🛑 Stop';
            };
            this.recognition.onresult = (event) => {
                const command = event.results[0][0].transcript.trim();
                this.updateStatus(`You said: "${command}"`);
                this.processCommand(command);
            };
            this.recognition.onend = () => {
                this.isListening = false;
                const btn = document.getElementById('startListening') || document.getElementById('bigVoiceBtn');
                if (btn) btn.textContent = '🎤 Start Voice Input';
            };
            this.recognition.onerror = (event) => {
                this.isListening = false;
                this.updateStatus('Voice error: ' + event.error + '. Try typing your destination.');
                const btn = document.getElementById('startListening') || document.getElementById('bigVoiceBtn');
                if (btn) btn.textContent = '🎤 Start Voice Input';
            };
        } else {
            this.updateStatus('Voice recognition not supported. Please type your destination.');
            const btn = document.getElementById('startListening');
            if (btn) btn.style.display = 'none';
        }
    }

    initEventListeners() {
        const startBtn = document.getElementById('startListening') || document.getElementById('bigVoiceBtn');
        const voiceBtn = document.getElementById('voiceBtn');
        const emergencyBtn = document.getElementById('emergencyBtn') || document.getElementById('sosBtn');
        const getRouteBtn = document.getElementById('getRoute') || document.getElementById('searchBtn');
        
        if (startBtn) {
            startBtn.addEventListener('click', () => this.toggleListening());
        }
        if (voiceBtn) {
            voiceBtn.addEventListener('click', () => this.toggleListening());
        }
        if (emergencyBtn) {
            emergencyBtn.addEventListener('click', () => this.triggerEmergency());
        }
        if (getRouteBtn) {
            getRouteBtn.addEventListener('click', () => {
                const destination = document.getElementById('destination').value;
                if (destination) {
                    this.speak(`Getting route to ${destination}`);
                    this.getRoute(destination);
                } else {
                    this.speak('Please enter a destination first');
                }
            });
        }
    }

    processCommand(command) {
        const lowerCommand = command.toLowerCase();
        
        // Emergency detection
        if (lowerCommand.includes('emergency') || 
            lowerCommand.includes('help me') || 
            lowerCommand.includes('sos') ||
            lowerCommand.includes('i am in danger') ||
            lowerCommand.includes('im in danger') ||
            lowerCommand.includes('danger') ||
            lowerCommand.includes('help')) {
            this.speak('Emergency detected! Activating emergency alert now');
            this.triggerEmergency();
            return;
        }

        const destination = lowerCommand
            .replace('i want to go to', '')
            .replace('i want to navigate to', '')
            .replace('i want to take me to', '')
            .replace('i want to', '')
            .replace('take me to', '')
            .replace('navigate to', '')
            .replace('go to', '')
            .trim();

        if (destination && destination.length > 1) {
            document.getElementById('destination').value = destination;
            this.speak(`Getting route to ${destination}`);
            this.getRoute(destination);
        } else {
            this.speak("Please say 'Take me to' followed by your destination");
        }
    }

    // ── Geocode with Nominatim (free, no API key) ─────────────────────────
    async geocodeDestination(destination) {
        const query = encodeURIComponent(destination + ', Coimbatore, India');
        const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`;
        const response = await fetch(url, { headers: { 'Accept-Language': 'en' } });
        if (!response.ok) throw new Error('Geocoding failed');
        const results = await response.json();
        if (!results || results.length === 0) throw new Error('Location not found: ' + destination);
        return { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) };
    }

    // ── Route with OSRM (free, no API key) ───────────────────────────────
    async fetchOSRMRoute(start, end) {
        const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?steps=true&geometries=geojson&overview=full`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('OSRM routing failed');
        const data = await response.json();
        if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) throw new Error('No route found');
        return data.routes[0];
    }

    buildInstruction(step) {
        const type     = step.maneuver.type;
        const modifier = step.maneuver.modifier || '';
        const name     = step.name ? `onto ${step.name}` : '';
        const dist     = step.distance > 0 ? `for ${Math.round(step.distance)} meters` : '';
        if (type === 'depart')     return `Head ${modifier} ${name} ${dist}`.replace(/\s+/g, ' ').trim();
        if (type === 'arrive')     return 'You have arrived at your destination';
        if (type === 'turn')       return `Turn ${modifier} ${name} ${dist}`.replace(/\s+/g, ' ').trim();
        if (type === 'roundabout') return `Enter roundabout, then exit ${name}`.replace(/\s+/g, ' ').trim();
        if (type === 'merge')      return `Merge ${modifier} ${name}`.replace(/\s+/g, ' ').trim();
        if (type === 'fork')       return `Keep ${modifier} at fork ${name}`.replace(/\s+/g, ' ').trim();
        if (type === 'continue')   return `Continue ${modifier} ${name} ${dist}`.replace(/\s+/g, ' ').trim();
        return `${type} ${modifier} ${name} ${dist}`.replace(/\s+/g, ' ').trim();
    }

    // ── Main route entry point ────────────────────────────────────────────
    async getRoute(destination) {
        this.updateStatus(`Searching for ${destination}...`);
        try {
            const destCoords = await this.geocodeDestination(destination);
            this.updateStatus(`Found ${destination}. Calculating route...`);

            const route = await this.fetchOSRMRoute(this.currentPosition, destCoords);

            const instructions = route.legs[0].steps.map(step => ({
                instruction: this.buildInstruction(step),
                endLocation: {
                    lat: step.maneuver.location[1],
                    lng: step.maneuver.location[0]
                }
            }));

            const routeData = {
                instructions,
                totalDistance: route.distance,
                totalDuration: route.duration,
                geometry: route.geometry
            };

            this.displayRoute(routeData, destination, destCoords);

        } catch (error) {
            console.error('Route error:', error);
            this.updateStatus(`Could not find route: ${error.message}`);
            this.speak(`Sorry, could not find a route to ${destination}. Please check the destination name.`);
        }
    }

    // ── Display route on map ──────────────────────────────────────────────
    displayRoute(routeData, destination, destCoords) {
        // Remove only polylines, keep markers
        this.map.eachLayer((layer) => {
            if (layer instanceof L.Polyline || layer instanceof L.Marker) {
                this.map.removeLayer(layer);
            }
        });

        // Add current location marker
        L.marker([this.currentPosition.lat, this.currentPosition.lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
            })
        }).addTo(this.map).bindPopup('Your Location');

        // Draw route line
        if (routeData.geometry && routeData.geometry.coordinates) {
            const coords = routeData.geometry.coordinates.map(coord => [coord[1], coord[0]]);
            const routeLine = L.polyline(coords, { 
                color: '#0066FF', 
                weight: 6, 
                opacity: 0.8 
            }).addTo(this.map);
            
            // Fit map to show entire route
            this.map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
        }

        // Add destination marker
        L.marker([destCoords.lat, destCoords.lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
            })
        }).addTo(this.map).bindPopup(destination).openPopup();

        const km   = (routeData.totalDistance / 1000).toFixed(1);
        // Extended walking time: 20 minutes per km (slower pace for accessibility)
        const mins = Math.round((routeData.totalDistance / 1000) * 20);

        const stepsList = routeData.instructions.map((step, i) =>
            `<div id="step-${i}" style="padding:6px 4px; border-bottom:1px solid #eee;">
                <strong>Step ${i + 1}:</strong> ${step.instruction}
            </div>`
        ).join('');

        document.getElementById('routeStats').innerHTML = `
            <div><strong>Destination:</strong> ${destination}</div>
            <div><strong>Distance:</strong> ${Math.round(routeData.totalDistance)} meters (${km} km)</div>
            <div><strong>Walking Time:</strong> ${mins} minutes</div>
            <div style="margin-top:10px;"><strong>All Steps:</strong></div>
            <div id="allSteps" style="max-height:300px; overflow-y:auto;">${stepsList}</div>
        `;

        // Save to navigation history (optional - for future use)
        const history = JSON.parse(localStorage.getItem('navigationHistory') || '[]');
        history.push({
            destination: destination,
            distance: parseFloat(km),
            timestamp: new Date().toISOString()
        });
        localStorage.setItem('navigationHistory', JSON.stringify(history));
        console.log('Navigation saved to history:', { destination, distance: km });

        if (routeData.instructions && routeData.instructions.length > 0) {
            this.currentInstructions = routeData.instructions;
            this.currentStepIndex = 0;
            this.destination = destination;
            this.speak(`Route found to ${destination}. Distance ${km} kilometers, about ${mins} minutes walking time. Starting navigation now.`);
            if (this.navTimer) clearTimeout(this.navTimer);
            this.navTimer = setTimeout(() => this.startTurnByTurnNavigation(), 4000);
        }
    }

    // ── Navigation ────────────────────────────────────────────────────────
    startTurnByTurnNavigation() {
        if (this.navWatchId !== null) {
            navigator.geolocation.clearWatch(this.navWatchId);
            this.navWatchId = null;
        }

        this.speakStepsSequentially(0);

        if (navigator.geolocation) {
            this.navWatchId = navigator.geolocation.watchPosition(
                (position) => {
                    this.currentPosition = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                },
                (err) => console.warn('GPS watch error:', err.message),
                { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
            );
        }
    }

    speakStepsSequentially(index) {
        if (index >= this.currentInstructions.length) {
            const instrEl = document.getElementById('currentInstruction');
            if (instrEl) {
                instrEl.innerHTML = '<strong>✅ Arrived!</strong> You have reached your destination.';
            }
            const arrivedUtterance = new SpeechSynthesisUtterance('You have arrived at your destination.');
            arrivedUtterance.rate   = 0.85;
            arrivedUtterance.pitch  = 1;
            arrivedUtterance.volume = 1;
            this.synthesis.speak(arrivedUtterance);
            if (this.navWatchId !== null) {
                navigator.geolocation.clearWatch(this.navWatchId);
                this.navWatchId = null;
            }
            return;
        }

        this.currentStepIndex = index;
        const step = this.currentInstructions[index];

        // Update current instruction panel
        const instrEl = document.getElementById('currentInstruction');
        if (instrEl) {
            instrEl.innerHTML = `<strong>Step ${index + 1} of ${this.currentInstructions.length}:</strong> ${step.instruction}`;
        }

        // Highlight active step
        this.currentInstructions.forEach((_, i) => {
            const el = document.getElementById(`step-${i}`);
            if (el) {
                el.style.backgroundColor = i === index ? '#cce5ff' : '';
                el.style.fontWeight      = i === index ? 'bold'    : 'normal';
            }
        });

        // Scroll into view
        const activeEl = document.getElementById(`step-${index}`);
        if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        // Cancel any ongoing speech
        if (this.synthesis.speaking) this.synthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(step.instruction);
        utterance.rate   = 0.85;
        utterance.pitch  = 1;
        utterance.volume = 1;
        this.synthesis.speak(utterance);

        // Poll until speech finishes, then move to next step
        const waitAndAdvance = () => {
            if (this.synthesis.speaking) {
                setTimeout(waitAndAdvance, 300);
            } else {
                setTimeout(() => this.speakStepsSequentially(index + 1), 2000);
            }
        };

        // Start polling after short delay to let speech begin
        setTimeout(waitAndAdvance, 500);
    }

    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3;
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    async getCurrentLocation() {
        if (!navigator.geolocation) {
            this.updateStatus('Using default location (Coimbatore)');
            return;
        }
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true, timeout: 10000
                });
            });
            this.currentPosition = { lat: position.coords.latitude, lng: position.coords.longitude };
            this.map.setView([this.currentPosition.lat, this.currentPosition.lng], 15);
            L.marker([this.currentPosition.lat, this.currentPosition.lng])
                .addTo(this.map)
                .bindPopup('Your location')
                .openPopup();
            this.updateStatus('Location found');
        } catch (error) {
            this.updateStatus('Using default location (Coimbatore)');
        }
    }

    toggleListening() {
        if (!this.recognition) {
            this.updateStatus('Voice recognition not available. Please type your destination.');
            return;
        }
        if (this.isListening) {
            this.recognition.stop();
        } else {
            try {
                this.recognition.start();
            } catch (error) {
                this.updateStatus('Voice permission denied. Please allow microphone access.');
            }
        }
    }

    async triggerEmergency() {
        const btn = document.getElementById('emergencyBtn') || document.getElementById('sosBtn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '🚨 Sending...';
        }
        this.speak('Emergency alert activated. Sending alert to emergency contact.');
        
        try {
            const response = await fetch(`${this.BASE_URL}/api/emergency`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: 'guest_' + Date.now(),
                    userName: 'Guest User',
                    phoneNumber: '+919342523040',
                    location: this.currentPosition,
                    message: `EMERGENCY ALERT! Location: ${this.currentPosition.lat}, ${this.currentPosition.lng}. Please help immediately!`
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.speak('Emergency alert sent successfully. Help is on the way.');
                if (btn) btn.textContent = '✅ Alert Sent';
                this.updateStatus(`Emergency alert sent. ID: ${result.emergencyId}`);
            } else {
                throw new Error('Alert failed');
            }
        } catch (error) {
            console.error('Emergency error:', error);
            this.speak('Emergency alert logged. Please call 112 for immediate help.');
            if (btn) btn.textContent = '✅ Alert Logged';
            this.updateStatus('Emergency alert logged. Call 112 or 9342523040 for help');
        }
        
        if (btn) {
            setTimeout(() => {
                btn.disabled = false;
                btn.textContent = '🚨 Emergency SOS';
            }, 10000);
        }
    }

    speak(text) {
        if (this.synthesis.speaking) this.synthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate   = 0.85;
        utterance.pitch  = 1;
        utterance.volume = 1;
        this.synthesis.speak(utterance);
    }

    updateStatus(message) {
        const statusEl = document.getElementById('voiceStatus') || document.getElementById('status');
        if (statusEl) {
            statusEl.textContent = message;
        }
        console.log('Status:', message);
    }
    
    initDoubleTap() {
        document.body.addEventListener('touchstart', (e) => {
            const currentTime = new Date().getTime();
            const tapLength = currentTime - this.lastTap;
            
            if (tapLength < 300 && tapLength > 0) {
                this.speak('Double tap detected. Activating emergency alert.');
                this.triggerEmergency();
            }
            this.lastTap = currentTime;
        });
        
        document.body.addEventListener('dblclick', () => {
            this.speak('Double click detected. Activating emergency alert.');
            this.triggerEmergency();
        });
    }
}