// Client-side error reporting module
(function() {
  let ws = null;
  let wsConnected = false;

  // Initialize WebSocket connection for error reporting
  function initWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    ws = new WebSocket(wsUrl);

    ws.addEventListener('open', () => {
      wsConnected = true;
      console.log('Error reporter WebSocket connected');
    });

    ws.addEventListener('close', () => {
      wsConnected = false;
      console.log('Error reporter WebSocket disconnected');
      // Attempt to reconnect after 5 seconds
      setTimeout(initWebSocket, 5000);
    });

    ws.addEventListener('error', (error) => {
      console.error('Error reporter WebSocket error:', error);
    });
  }

  // Send error to server
  function reportError(errorData) {
    const payload = {
      type: 'error',
      timestamp: new Date().toISOString(),
      page: window.location.href,
      userAgent: navigator.userAgent,
      ...errorData
    };

    // Try WebSocket first, fallback to HTTP
    if (wsConnected && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload));
      } catch (e) {
        // Fallback to HTTP if WebSocket fails
        sendErrorViaHTTP(payload);
      }
    } else {
      sendErrorViaHTTP(payload);
    }
  }

  // Fallback HTTP error reporting
  function sendErrorViaHTTP(payload) {
    fetch('/api/error', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }).catch(err => {
      // Silent fail - don't want error reporting to cause more errors
      console.error('Failed to report error via HTTP:', err);
    });
  }

  // Global error handler
  window.addEventListener('error', (event) => {
    reportError({
      message: event.message,
      stack: event.error ? event.error.stack : null,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      context: 'Global error handler'
    });
  });

  // Promise rejection handler
  window.addEventListener('unhandledrejection', (event) => {
    reportError({
      message: event.reason ? event.reason.message || String(event.reason) : 'Unhandled Promise Rejection',
      stack: event.reason ? event.reason.stack : null,
      context: 'Unhandled promise rejection'
    });
  });

  // Intercept console.error
  const originalConsoleError = console.error;
  console.error = function(...args) {
    // Call original console.error
    originalConsoleError.apply(console, args);

    // Report to server
    reportError({
      message: args.map(arg =>
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' '),
      context: 'Console error'
    });
  };

  // Initialize WebSocket connection
  initWebSocket();

  // Export reportError for manual error reporting
  window.reportError = reportError;
})();
