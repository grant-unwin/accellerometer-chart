# Accelerometer Visualizer

A real-time accelerometer data visualization application that allows multiple mobile devices to record motion data and display it on observer devices over a local network.

## Features

- **Real-time WebSocket Communication**: Low-latency data streaming from recorders to observers
- **QR Code Access**: Easy mobile device connection via QR code
- **Multiple Observers**: Multiple devices can observe the same recorder simultaneously
- **Adjustable Sample Rate**: Configure data capture frequency (10-100 Hz)
- **Visual Position Tracking**: See real-world X/Y movement on a grid-based canvas
- **Acceleration Magnitude Indicator**: Color-coded display showing current acceleration
- **Client-side Error Reporting**: Automatic error logging from browsers to server console
- **Responsive Design**: Works on mobile and desktop browsers

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server (choose one):

   **Option A - Local Network Only:**
   ```bash
   npm start
   ```

   **Option B - Public Access with ngrok (Recommended for easy setup):**
   ```bash
   npm run start:ngrok
   ```

   Note: ngrok requires a free account. Get your authtoken from https://dashboard.ngrok.com/get-started/your-authtoken

   Then configure ngrok:
   ```bash
   npx ngrok authtoken YOUR_AUTHTOKEN_HERE
   ```

3. The server will display:
   - A QR code for easy mobile access
   - Local URL: `http://localhost:3000`
   - Network URL (local network or ngrok public URL)

## Usage

### Recording Device (Mobile)

1. Scan the QR code or navigate to the network URL on your mobile device
2. Click **RECORD** button
3. Grant motion/accelerometer permissions when prompted
4. Adjust sample rate if needed (default: 100 Hz)
5. Click **Start Recording**
6. Move your device to capture accelerometer data

### Observer Device (Mobile or Desktop)

1. Navigate to the URL on any device
2. Click **OBSERVE** button
3. You'll see:
   - Real-time position graph showing device movement
   - Acceleration magnitude with color indicator:
     - Green: < 2 m/s� (low)
     - Orange: 2-5 m/s� (medium)
     - Red-Orange: 5-10 m/s� (high)
     - Red: > 10 m/s� (very high)
   - Current X/Y position values
   - Movement trail visualization

### Controls

- **Recorder**: Adjust sample rate slider to change data capture frequency
- **Observer**: Press 'R' key to reset position tracking

## Technical Details

### Architecture

- **Backend**: Node.js with Express and WebSocket (ws library)
- **Frontend**: Vanilla JavaScript with Canvas API
- **Communication**: WebSocket for real-time bidirectional communication
- **Position Calculation**: Double integration of acceleration data (acceleration � velocity � position)

### Data Flow

1. Recorder captures device motion events
2. Data sent via WebSocket at configured sample rate
3. Server broadcasts to all connected observers
4. Observers integrate acceleration to calculate position
5. Position rendered on canvas with trail visualization

### Error Reporting

Client-side errors are automatically reported to the server console including:
- Uncaught exceptions
- Unhandled promise rejections
- Console errors
- Error context (page, user agent, timestamp, stack trace)

## Browser Compatibility

- **iOS**: Safari 13+ (requires motion permission)
- **Android**: Chrome, Firefox
- **Desktop**: Any modern browser (for observer mode)

## Troubleshooting

### No accelerometer data on mobile
- Ensure you've granted motion permissions
- iOS requires HTTPS for production (use localhost for testing)
- Try rotating device to trigger initial motion event

### Connection issues
- Ensure all devices are on the same network
- Check firewall settings allow port 3000
- Verify the network IP address is correct

### Position drift
- This is normal due to integration errors
- Press 'R' on observer to reset position
- Consider implementing drift correction for production use

## Future Enhancements

- Data persistence and replay
- Multiple recorder sessions
- Gyroscope data integration
- Export data to CSV/JSON
- Calibration tools
- WebRTC for peer-to-peer connections