// Recorder functionality
let ws = null;
let isRecording = false;
let sampleInterval = null;
let lastAcceleration = { x: 0, y: 0, z: 0 };

// DOM elements
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusText = document.getElementById('statusText');
const statusIndicator = document.getElementById('status');
const sampleRateInput = document.getElementById('sampleRate');
const sampleRateValue = document.getElementById('sampleRateValue');
const permissionError = document.getElementById('permissionError');

// Data display elements
const accelXElement = document.getElementById('accelX');
const accelYElement = document.getElementById('accelY');
const accelZElement = document.getElementById('accelZ');
const magnitudeElement = document.getElementById('magnitude');

// Initialize WebSocket connection
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.addEventListener('open', () => {
    console.log('WebSocket connected');
    // Register as recorder
    ws.send(JSON.stringify({ type: 'register', role: 'recorder' }));
  });

  ws.addEventListener('close', () => {
    console.log('WebSocket disconnected');
    setTimeout(initWebSocket, 2000);
  });

  ws.addEventListener('error', (error) => {
    console.error('WebSocket error:', error);
  });
}

// Update sample rate display
sampleRateInput.addEventListener('input', (e) => {
  const rate = e.target.value;
  sampleRateValue.textContent = `${rate} Hz`;

  // If currently recording, restart with new rate
  if (isRecording) {
    stopSampling();
    startSampling(parseInt(rate));
  }
});

// Start recording
startBtn.addEventListener('click', async () => {
  try {
    // Request device motion permission (required for iOS 13+)
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') {
        showError('Motion permission denied. Please grant permission to use accelerometer.');
        return;
      }
    }

    // Check if device motion is available
    if (!window.DeviceMotionEvent) {
      showError('DeviceMotion is not supported on this device.');
      return;
    }

    isRecording = true;
    startBtn.style.display = 'none';
    stopBtn.style.display = 'block';
    statusText.textContent = 'Recording';
    statusIndicator.classList.add('recording');
    permissionError.style.display = 'none';

    const sampleRate = parseInt(sampleRateInput.value);
    startSampling(sampleRate);

  } catch (error) {
    showError(`Error starting recording: ${error.message}`);
    console.error('Error starting recording:', error);
  }
});

// Stop recording
stopBtn.addEventListener('click', () => {
  isRecording = false;
  stopSampling();
  startBtn.style.display = 'block';
  stopBtn.style.display = 'none';
  statusText.textContent = 'Not Recording';
  statusIndicator.classList.remove('recording');
});

// Start sampling accelerometer data
function startSampling(sampleRate) {
  const intervalMs = 1000 / sampleRate;

  // Listen to device motion events
  window.addEventListener('devicemotion', handleMotion);

  // Send data at specified interval
  sampleInterval = setInterval(() => {
    if (isRecording && ws && ws.readyState === WebSocket.OPEN) {
      const data = {
        type: 'accelerometer',
        timestamp: Date.now(),
        acceleration: lastAcceleration
      };
      ws.send(JSON.stringify(data));
    }
  }, intervalMs);
}

// Stop sampling
function stopSampling() {
  window.removeEventListener('devicemotion', handleMotion);
  if (sampleInterval) {
    clearInterval(sampleInterval);
    sampleInterval = null;
  }
}

// Handle device motion events
function handleMotion(event) {
  if (!event.acceleration) {
    // If acceleration without gravity is not available, use accelerationIncludingGravity
    const accel = event.accelerationIncludingGravity;
    if (accel) {
      lastAcceleration = {
        x: accel.x || 0,
        y: accel.y || 0,
        z: accel.z || 0
      };
    }
  } else {
    lastAcceleration = {
      x: event.acceleration.x || 0,
      y: event.acceleration.y || 0,
      z: event.acceleration.z || 0
    };
  }

  // Update display
  updateDisplay(lastAcceleration);
}

// Update data display
function updateDisplay(accel) {
  accelXElement.textContent = accel.x.toFixed(2);
  accelYElement.textContent = accel.y.toFixed(2);
  accelZElement.textContent = accel.z.toFixed(2);

  // Calculate magnitude
  const magnitude = Math.sqrt(accel.x ** 2 + accel.y ** 2 + accel.z ** 2);
  magnitudeElement.textContent = magnitude.toFixed(2);
}

// Show error message
function showError(message) {
  permissionError.textContent = message;
  permissionError.style.display = 'block';
}

// Initialize
initWebSocket();
