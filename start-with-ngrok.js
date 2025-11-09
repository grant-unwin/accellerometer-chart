const ngrok = require('ngrok');
const { spawn } = require('child_process');
const QRCode = require('qrcode');

const PORT = 3000;

console.log('Starting Accelerometer Visualizer with ngrok...\n');

// Start the Express server
const server = spawn('node', ['server.js'], {
  stdio: 'inherit',
  shell: true
});

// Wait a bit for the server to start
setTimeout(async () => {
  try {
    // Kill any existing ngrok tunnels first
    await ngrok.kill().catch(() => {});

    // Start ngrok tunnel
    console.log('\n========================================');
    console.log('Starting ngrok tunnel...');
    console.log('========================================\n');

    // Simple configuration - just pass the port number
    const url = await ngrok.connect(PORT);

    console.log('\n========================================');
    console.log('ngrok Tunnel Established!');
    console.log('========================================');
    console.log(`\nPublic URL: ${url}`);
    console.log('\nThis URL works from anywhere in the world!');
    console.log('Share this URL with your mobile devices.\n');

    // Generate QR code for the ngrok URL
    console.log('Scan this QR code with your mobile device:\n');
    QRCode.toString(url, { type: 'terminal', small: true }, (err, qr) => {
      if (!err) {
        console.log(qr);
      }
    });

    console.log(`\nOr manually enter: ${url}`);
    console.log('\n========================================');
    console.log('\nPress Ctrl+C to stop the server and tunnel');
    console.log('========================================\n');

  } catch (error) {
    console.error('\nError starting ngrok:', error);
    console.log('\nNote: ngrok requires a free account for some features.');
    console.log('Visit https://ngrok.com to sign up if needed.\n');
  }
}, 3000);

// Handle cleanup on exit
process.on('SIGINT', async () => {
  console.log('\n\nShutting down...');
  await ngrok.kill();
  server.kill();
  process.exit();
});

process.on('SIGTERM', async () => {
  await ngrok.kill();
  server.kill();
  process.exit();
});
