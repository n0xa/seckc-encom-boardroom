// Configuration file for encom-boardroom
// Edit the values below to customize your deployment.
// In production Docker deployments, this file is overwritten at startup by
// docker/entrypoint.sh using docker/config.js.template and environment variables.

module.exports = {
    // Base API URL for the SecKC API endpoint.
    // Set at build time via the BOARDROOM_API_URL env var (see build.mjs
    // `define`), so the default here is the production URL. Override for dev:
    //   BOARDROOM_API_URL=http://localhost:5000/ npm run build
    // Trailing slash matters: code does API_BASE_URL + "stats/attackers".
    API_BASE_URL: process.env.BOARDROOM_API_URL || "https://mhn.h-i-r.net/seckcapi/",

    // Data delivery method: "websocket" or "polling"
    // Use "polling" if WebSocket compatibility issues occur
    DELIVERY_METHOD: "polling",

    // Maximum polling interval in milliseconds for exponential backoff
    MAX_POLLING_INTERVAL: 64000
};
