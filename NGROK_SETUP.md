# Using ngrok to Expose Your Application

ngrok creates a secure tunnel to your local server, making it accessible from anywhere in the world. This is perfect for testing the accelerometer app on mobile devices without dealing with firewall configuration.

## Quick Setup

### Step 1: Sign Up for ngrok (Free)

1. Go to https://ngrok.com
2. Click "Sign up" (it's free!)
3. Create an account

### Step 2: Get Your Authtoken

1. After signing in, go to https://dashboard.ngrok.com/get-started/your-authtoken
2. Copy your authtoken (it looks like: `2abc...xyz123`)

### Step 3: Configure ngrok

Run this command in your terminal (replace `YOUR_AUTHTOKEN` with the token you copied):

```bash
npx ngrok authtoken YOUR_AUTHTOKEN
```

This only needs to be done once.

### Step 4: Start Your App with ngrok

```bash
npm run start:ngrok
```

That's it! You'll see a public URL like `https://abc123.ngrok.io` that you can access from any device.

## Benefits of Using ngrok

- Works from anywhere (not just local network)
- No firewall configuration needed
- HTTPS enabled automatically (required for iOS accelerometer access in production)
- Easy to share with others

## Alternative: Local Network Only

If you prefer to use only your local network:

1. Run the firewall setup script:
   - Right-click `setup-firewall.bat` and select "Run as administrator"

2. Start the server:
   ```bash
   npm start
   ```

3. Connect from devices on the same Wi-Fi network using the displayed IP address

## Troubleshooting

### "authentication failed" error
- Make sure you've run the `npx ngrok authtoken` command with your actual token

### Port 3000 already in use
- Kill any existing Node.js processes
- Or restart your computer

### Can't access the ngrok URL
- Check that the server started successfully
- Make sure both the server and ngrok tunnel are running
