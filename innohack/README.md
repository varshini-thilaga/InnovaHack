# Voice-Based Navigation System for Visually Impaired Users

A complete, software-only, real-time voice navigation system designed specifically for visually impaired users with advanced accessibility features.

## Features

### Core Navigation
- **Voice Input**: Speech-to-text for destination input
- **Real-time GPS**: Continuous location tracking
- **Visual Map**: Route display with high contrast design
- **Voice Instructions**: Turn-by-turn spoken directions
- **Destination Alerts**: Announcement when destination is reached

### Advanced Features
- **Voice Commands**: Complete system control via voice
- **Auto Re-routing**: Automatic recalculation when user deviates
- **Safety Alerts**: Warnings near busy roads and construction zones
- **Distance/Time Estimation**: Real-time progress updates
- **Enhanced SOS**: Emergency alerts with live location sharing
- **Personalization**: Adjustable voice speed and alert distances

### Accessibility Features
- **High Contrast UI**: Black background with bright green accents
- **Large Text**: 18px base font size for better readability
- **Keyboard Navigation**: Full keyboard accessibility with shortcuts
- **Screen Reader Support**: ARIA labels and live regions
- **Voice Feedback**: Audio confirmation for all actions

## Technology Stack

### Frontend
- **HTML5**: Semantic markup with accessibility features
- **CSS3**: High contrast, responsive design
- **JavaScript**: Voice recognition, geolocation, real-time updates
- **Leaflet.js**: Interactive mapping
- **Socket.IO Client**: Real-time communication

### Backend
- **Node.js**: Server runtime
- **Express.js**: Web framework
- **Socket.IO**: Real-time bidirectional communication
- **Axios**: HTTP client for API calls
- **OpenRouteService API**: Walking route calculation

## Alternative Routing APIs

Since OpenRouteService may not be accessible, the system supports multiple routing services:

### Option 1: MapBox (Recommended)
1. Sign up at https://www.mapbox.com/
2. Get your API key from the dashboard
3. Set `ROUTING_SERVICE=mapbox` in `.env`
4. Add `MAPBOX_API_KEY=your_key_here`

### Option 2: Google Maps
1. Go to https://console.cloud.google.com/
2. Enable the Directions API
3. Get your API key
4. Set `ROUTING_SERVICE=google` in `.env`
5. Add `GOOGLE_MAPS_API_KEY=your_key_here`

### Option 3: No API Key (Testing)
The system includes mock routing that works without any API keys:
1. Set `ROUTING_SERVICE=mock` in `.env`
2. The system will generate realistic test routes
3. Perfect for development and testing

## Quick Start (No API Required)

1. **Install dependencies**:
   ```bash
   cd d:\innohack
   npm install
   ```

2. **Create environment file**:
   ```bash
   copy .env.example .env
   ```

3. **Edit .env file** and set:
   ```
   ROUTING_SERVICE=mock
   PORT=3000
   ```

4. **Start the server**:
   ```bash
   npm start
   ```

5. **Open browser**: Go to `http://localhost:3000`

The system will work immediately with mock data, allowing you to test all features including:
- Voice commands ("Navigate to library", "Navigate to hospital")
- Emergency SOS functionality
- Safety alerts
- Auto re-routing
- All accessibility features

### Browser Permissions
- **Microphone**: Required for voice commands
- **Location**: Required for GPS navigation
- **Notifications**: Optional for emergency alerts

## How to Use

### Basic Navigation
1. **Start Voice Input**: Click the microphone button or press Alt+V
2. **Give Command**: Say "Navigate to [destination]"
3. **Follow Instructions**: Listen to spoken turn-by-turn directions
4. **Reach Destination**: System announces arrival

### Voice Commands
- `"Navigate to [destination]"` - Start navigation
- `"Where am I?"` - Get current location
- `"Repeat instruction"` - Repeat last direction
- `"How far?"` - Get remaining distance
- `"Stop navigation"` - End current route
- `"Help me"` or `"Emergency"` - Trigger SOS
- `"Speak faster/slower"` - Adjust voice speed

### Keyboard Shortcuts
- **Alt+V**: Toggle voice input
- **Alt+E**: Emergency SOS
- **Tab**: Navigate through interface elements

### Emergency Features
- **SOS Button**: Red emergency button always visible
- **Voice Activation**: Say "Help me" or "Emergency"
- **Location Sharing**: Automatically sends GPS coordinates
- **Emergency ID**: Provides unique reference number

## Architecture

### Frontend-Backend Communication

```
Frontend (Browser)          Backend (Node.js Server)
├── Voice Recognition  ←→   ├── Route Calculation
├── GPS Tracking      ←→   ├── Deviation Detection  
├── Map Display       ←→   ├── Safety Monitoring
├── Voice Synthesis   ←→   ├── Emergency Handling
└── Socket.IO Client  ←→   └── Real-time Updates
```

### API Endpoints

- `POST /api/route` - Calculate walking route
- `POST /api/check-deviation` - Check if user deviated
- `POST /api/update-progress` - Update navigation progress
- `POST /api/emergency` - Handle SOS requests
- `POST /api/safety-check` - Get safety alerts

### Real-time Features (Socket.IO)
- **Location Updates**: Continuous GPS tracking
- **Deviation Alerts**: Automatic re-routing notifications
- **Emergency Broadcasting**: SOS alert distribution
- **Route Updates**: Live navigation adjustments

## Advanced Features Explained

### 1. Voice Commands System
- Continuous speech recognition
- Natural language processing
- Context-aware command interpretation
- Multi-language support ready

### 2. Automatic Re-routing
- Real-time position monitoring
- 50-meter deviation threshold
- Instant route recalculation
- Seamless navigation continuation

### 3. Safety Alerts
- Busy road detection (simulated)
- Construction zone warnings
- Traffic pattern analysis
- Proactive safety notifications

### 4. Enhanced SOS
- One-click emergency activation
- Voice-triggered emergency calls
- GPS coordinate transmission
- Emergency contact notification
- Unique emergency ID generation

### 5. User Personalization
- Adjustable voice speed (0.5x - 2.0x)
- Customizable alert distances (10-100m)
- Persistent settings storage
- Accessibility preferences

## Accessibility Compliance

### WCAG 2.1 AA Standards
- **Perceivable**: High contrast colors, large text
- **Operable**: Keyboard navigation, voice control
- **Understandable**: Clear instructions, consistent layout
- **Robust**: Semantic HTML, ARIA attributes

### Screen Reader Support
- Proper heading structure
- Descriptive labels
- Live regions for dynamic content
- Alternative text for visual elements

## Security Considerations

- **API Keys**: Stored securely in environment variables
- **Location Data**: Transmitted over HTTPS only
- **Emergency Data**: Encrypted transmission
- **User Privacy**: No persistent location storage

## Browser Compatibility

- **Chrome**: Full support (recommended)
- **Firefox**: Full support
- **Safari**: Partial voice recognition support
- **Edge**: Full support

## Troubleshooting

### Common Issues

1. **Voice Recognition Not Working**
   - Check microphone permissions
   - Use Chrome or Firefox
   - Ensure HTTPS connection

2. **Location Not Found**
   - Enable location services
   - Check browser permissions
   - Try refreshing the page

3. **Route Calculation Fails**
   - Verify API key in .env file
   - Check internet connection
   - Ensure destination is valid

4. **No Voice Output**
   - Check system volume
   - Verify browser audio permissions
   - Try different browser

### Development Mode
```bash
npm run dev
```
Enables auto-restart and detailed logging.

## Future Enhancements

- **Offline Mode**: Cached maps and routes
- **Multi-language**: Support for multiple languages
- **Wearable Integration**: Smartwatch compatibility
- **AI Assistant**: Advanced conversational interface
- **Community Features**: Shared accessibility reports

## Contributing

This system is designed to be extensible and customizable for specific accessibility needs. Key areas for enhancement:

- Additional voice command patterns
- Integration with more mapping services
- Enhanced safety detection algorithms
- Improved emergency response systems

## License

Open source - designed for accessibility and community improvement.

---

**Note**: This system requires internet connectivity for route calculation and real-time features. Ensure proper API key configuration for full functionality.