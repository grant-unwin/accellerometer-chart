const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const qrcodeTerminal = require('qrcode-terminal');
const QRCode = require('qrcode');
const os = require('os');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Get local IP address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// Store connected clients by type
const clients = {
  recorders: new Set(),
  observers: new Set()
};

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('New client connected');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'register':
          // Register client as recorder or observer
          if (data.role === 'recorder') {
            clients.recorders.add(ws);
            ws.role = 'recorder';
            console.log('Recorder registered. Total recorders:', clients.recorders.size);
          } else if (data.role === 'observer') {
            clients.observers.add(ws);
            ws.role = 'observer';
            console.log('Observer registered. Total observers:', clients.observers.size);
          }
          break;

        case 'accelerometer':
          // Broadcast accelerometer data to all observers
          const accelData = JSON.stringify(data);
          clients.observers.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(accelData);
            }
          });
          break;

        case 'error':
          // Log client-side errors
          console.error('\n=== CLIENT ERROR ===');
          console.error('Timestamp:', data.timestamp);
          console.error('Page:', data.page);
          console.error('User Agent:', data.userAgent);
          console.error('Message:', data.message);
          if (data.stack) {
            console.error('Stack:', data.stack);
          }
          if (data.context) {
            console.error('Context:', data.context);
          }
          console.error('==================\n');
          break;

        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  });

  ws.on('close', () => {
    // Remove client from appropriate set
    if (ws.role === 'recorder') {
      clients.recorders.delete(ws);
      console.log('Recorder disconnected. Total recorders:', clients.recorders.size);
    } else if (ws.role === 'observer') {
      clients.observers.delete(ws);
      console.log('Observer disconnected. Total observers:', clients.observers.size);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// HTTP endpoint for error logging (fallback if WebSocket not available)
app.post('/api/error', (req, res) => {
  console.error('\n=== CLIENT ERROR (HTTP) ===');
  console.error('Timestamp:', req.body.timestamp);
  console.error('Page:', req.body.page);
  console.error('User Agent:', req.body.userAgent);
  console.error('Message:', req.body.message);
  if (req.body.stack) {
    console.error('Stack:', req.body.stack);
  }
  if (req.body.context) {
    console.error('Context:', req.body.context);
  }
  console.error('=========================\n');

  res.json({ success: true });
});

// QR code endpoint
app.get('/api/qrcode', async (req, res) => {
  try {
    // Use the request host for Cloud Run, or local IP for local development
    const host = req.get('host');
    const protocol = req.get('x-forwarded-proto') || 'http';
    const url = `${protocol}://${host}`;

    // Generate QR code as data URL
    const qrDataURL = await QRCode.toDataURL(url, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    res.json({ qrcode: qrDataURL, url: url });
  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// Start server - explicitly bind to 0.0.0.0 to accept connections from any network interface
server.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  const url = `http://${localIP}:${PORT}`;

  console.log('\n========================================');
  console.log('Accelerometer Visualizer Server Started');
  console.log('========================================');
  console.log(`\nLocal: http://localhost:${PORT}`);
  console.log(`Network: ${url}\n`);
  console.log('Listening on all network interfaces (0.0.0.0)');
  console.log('Scan this QR code with your mobile device:\n');

  // Generate QR code for easy mobile access
  qrcodeTerminal.generate(url, { small: true });

  console.log(`\nOr manually enter: ${url}`);
  console.log('\n========================================');
  console.log('\nNOTE: If you cannot connect from mobile:');
  console.log('1. Ensure firewall allows port 3000');
  console.log('2. Run this command as Administrator:');
  console.log('   netsh advfirewall firewall add rule name="Port 3000" dir=in action=allow protocol=TCP localport=3000');
  console.log('========================================\n');
});
