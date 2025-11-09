// Observer functionality
let ws = null;
let canvas = null;
let ctx = null;

// Position tracking (derived from acceleration via double integration)
let velocity = { x: 0, y: 0 };
let position = { x: 0, y: 0 };
let lastTimestamp = null;

// Display state
let currentAcceleration = 0;
let trail = []; // Store position trail for visualization
const MAX_TRAIL_LENGTH = 100;

// DOM elements
const connectionStatus = document.getElementById('connectionStatus');
const connectionText = document.getElementById('connectionText');
const accelIndicator = document.getElementById('accelIndicator');
const accelValue = document.getElementById('accelValue');
const posXElement = document.getElementById('posX');
const posYElement = document.getElementById('posY');

// Initialize canvas
function initCanvas() {
  canvas = document.getElementById('positionCanvas');
  ctx = canvas.getContext('2d');

  // Set canvas size to window size
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Start animation loop
  requestAnimationFrame(draw);
}

// Resize canvas to fill viewport
function resizeCanvas() {
  const container = document.querySelector('.observer-container');
  const header = document.querySelector('.observer-header');
  const indicator = document.querySelector('.acceleration-indicator');
  const infoPanel = document.querySelector('.info-panel');

  const headerHeight = header.offsetHeight;
  const indicatorHeight = indicator.offsetHeight;
  const infoPanelHeight = infoPanel.offsetHeight;
  const totalReservedHeight = headerHeight + indicatorHeight + infoPanelHeight + 60; // 60px for margins

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight - totalReservedHeight;
}

// Initialize WebSocket connection
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.addEventListener('open', () => {
    console.log('WebSocket connected');
    connectionText.textContent = 'Connected';
    connectionStatus.classList.add('connected');

    // Register as observer
    ws.send(JSON.stringify({ type: 'register', role: 'observer' }));
  });

  ws.addEventListener('message', (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.type === 'accelerometer') {
        handleAccelerometerData(data);
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  });

  ws.addEventListener('close', () => {
    console.log('WebSocket disconnected');
    connectionText.textContent = 'Disconnected';
    connectionStatus.classList.remove('connected');
    setTimeout(initWebSocket, 2000);
  });

  ws.addEventListener('error', (error) => {
    console.error('WebSocket error:', error);
  });
}

// Handle incoming accelerometer data
function handleAccelerometerData(data) {
  const accel = data.acceleration;
  const timestamp = data.timestamp;

  // Calculate time delta in seconds
  if (lastTimestamp === null) {
    lastTimestamp = timestamp;
    return;
  }

  const dt = (timestamp - lastTimestamp) / 1000; // Convert ms to seconds
  lastTimestamp = timestamp;

  // Update velocity (integrate acceleration)
  // Note: Mobile accelerometer coordinates may need adjustment based on device orientation
  velocity.x += accel.x * dt;
  velocity.y += accel.y * dt;

  // Update position (integrate velocity)
  position.x += velocity.x * dt;
  position.y += velocity.y * dt;

  // Add to trail
  trail.push({ x: position.x, y: position.y });
  if (trail.length > MAX_TRAIL_LENGTH) {
    trail.shift();
  }

  // Calculate acceleration magnitude
  currentAcceleration = Math.sqrt(accel.x ** 2 + accel.y ** 2 + accel.z ** 2);

  // Update displays
  updateAccelerationDisplay(currentAcceleration);
  updatePositionDisplay(position);
}

// Update acceleration indicator
function updateAccelerationDisplay(magnitude) {
  accelValue.textContent = `${magnitude.toFixed(2)} m/s²`;

  // Color code based on magnitude
  let color;
  if (magnitude < 2) {
    color = '#4CAF50'; // Green - low
  } else if (magnitude < 5) {
    color = '#FF9800'; // Orange - medium
  } else if (magnitude < 10) {
    color = '#FF5722'; // Red-orange - high
  } else {
    color = '#F44336'; // Red - very high
  }

  accelIndicator.style.backgroundColor = color;
}

// Update position display
function updatePositionDisplay(pos) {
  posXElement.textContent = `${pos.x.toFixed(2)} m`;
  posYElement.textContent = `${pos.y.toFixed(2)} m`;
}

// Draw visualization
function draw() {
  // Clear canvas
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw grid
  drawGrid();

  // Draw trail
  if (trail.length > 1) {
    ctx.strokeStyle = '#2196F3';
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let i = 0; i < trail.length; i++) {
      const screenPos = worldToScreen(trail[i]);

      if (i === 0) {
        ctx.moveTo(screenPos.x, screenPos.y);
      } else {
        ctx.lineTo(screenPos.x, screenPos.y);
      }

      // Draw fading trail
      const alpha = i / trail.length;
      ctx.globalAlpha = alpha * 0.5;
    }

    ctx.stroke();
    ctx.globalAlpha = 1.0;
  }

  // Draw current position
  const screenPos = worldToScreen(position);
  ctx.fillStyle = '#FF4081';
  ctx.beginPath();
  ctx.arc(screenPos.x, screenPos.y, 8, 0, Math.PI * 2);
  ctx.fill();

  // Draw direction indicator based on velocity
  if (Math.abs(velocity.x) > 0.1 || Math.abs(velocity.y) > 0.1) {
    const angle = Math.atan2(velocity.y, velocity.x);
    const arrowLength = 20;

    ctx.strokeStyle = '#FF4081';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(screenPos.x, screenPos.y);
    ctx.lineTo(
      screenPos.x + Math.cos(angle) * arrowLength,
      screenPos.y + Math.sin(angle) * arrowLength
    );
    ctx.stroke();
  }

  // Draw center origin
  const center = worldToScreen({ x: 0, y: 0 });
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(center.x - 10, center.y);
  ctx.lineTo(center.x + 10, center.y);
  ctx.moveTo(center.x, center.y - 10);
  ctx.lineTo(center.x, center.y + 10);
  ctx.stroke();

  requestAnimationFrame(draw);
}

// Draw grid
function drawGrid() {
  const gridSize = 1; // 1 meter grid
  const scale = 50; // pixels per meter

  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;

  // Vertical lines
  for (let x = -20; x <= 20; x += gridSize) {
    const screenPos = worldToScreen({ x: x, y: 0 });
    ctx.beginPath();
    ctx.moveTo(screenPos.x, 0);
    ctx.lineTo(screenPos.x, canvas.height);
    ctx.stroke();
  }

  // Horizontal lines
  for (let y = -20; y <= 20; y += gridSize) {
    const screenPos = worldToScreen({ x: 0, y: y });
    ctx.beginPath();
    ctx.moveTo(0, screenPos.y);
    ctx.lineTo(canvas.width, screenPos.y);
    ctx.stroke();
  }
}

// Convert world coordinates to screen coordinates
function worldToScreen(worldPos) {
  const scale = 50; // pixels per meter
  return {
    x: canvas.width / 2 + worldPos.x * scale,
    y: canvas.height / 2 - worldPos.y * scale // Invert Y axis (screen Y goes down, world Y goes up)
  };
}

// Reset position and velocity
function reset() {
  position = { x: 0, y: 0 };
  velocity = { x: 0, y: 0 };
  trail = [];
  lastTimestamp = null;
}

// Add reset button handler (could be added to UI later)
window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    reset();
  }
});

// Initialize
initCanvas();
initWebSocket();
