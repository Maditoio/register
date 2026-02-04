# Camera Access Fix for Chrome

## Problem
Chrome requires HTTPS (secure connection) to access the camera, even on local networks. Safari is more permissive and allows camera access over HTTP.

## Solution
The dev server now runs with HTTPS enabled at:
- **Local**: `https://localhost:5173/`
- **Network**: `https://10.1.8.72:5173/` (or your IP address)

## Steps to Access on Chrome (Tablet/Other Devices)

### 1. Access the HTTPS URL
Navigate to: `https://[YOUR-IP]:5173/`

Example: `https://10.1.8.72:5173/`

### 2. Accept the Security Warning
Because we're using a self-signed certificate, you'll see a warning:

**On Chrome:**
1. You'll see "Your connection is not private" warning
2. Click "Advanced"
3. Click "Proceed to [IP address] (unsafe)"

**On Safari (iOS/iPadOS):**
1. Tap "Show Details"
2. Tap "visit this website"
3. Confirm you want to continue

**On Samsung Internet:**
1. Tap "Advanced"
2. Tap "Proceed"

### 3. Grant Camera Permission
After accepting the certificate:
1. Click the QR scanner button
2. Browser will ask for camera permission
3. Click "Allow"
4. Camera should now work!

## Alternative: Deploy to Firebase Hosting

For production use with automatic HTTPS, deploy to Firebase:

```bash
# Build the app
npm run build

# Deploy to Firebase
firebase deploy

# Your app will be available at:
# https://drcembassy-d228f.web.app
```

Firebase Hosting provides:
- ✅ Automatic HTTPS with valid certificates
- ✅ No security warnings
- ✅ Global CDN for fast loading
- ✅ Custom domain support

## Troubleshooting

### Camera Still Not Working?
1. **Check browser permissions**: Go to Chrome settings → Privacy → Camera
2. **Clear site data**: Chrome settings → Clear browsing data
3. **Try incognito mode**: Sometimes helps with permission issues
4. **Restart browser**: Close and reopen Chrome completely

### Certificate Expired Error?
The self-signed certificate is valid for 30 days. If expired:
1. Delete `node_modules/@vitejs/plugin-basic-ssl`
2. Run `npm install --legacy-peer-deps`
3. Restart dev server

### Can't Accept Certificate?
Some browsers/devices may not allow accepting self-signed certificates. In this case:
- Use Safari (more permissive)
- Deploy to Firebase Hosting (recommended for production)
- Use localhost only (cameras work without HTTPS on localhost)

## Security Note
Self-signed certificates are safe for development but show warnings because they're not verified by a trusted authority. For production, always use Firebase Hosting or another service with proper SSL certificates.
