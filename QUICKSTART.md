# Quick Start Guide

## 🚀 Getting Started in 3 Steps

### Step 1: Configure Firebase (5 minutes)
1. Go to https://console.firebase.google.com/
2. Create a new project
3. Enable Firestore Database
4. Copy your Firebase configuration
5. Paste it into `src/firebase.ts`

**See `FIREBASE_SETUP.md` for detailed instructions**

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Run the Application
```bash
npm run dev
```

The app will open at `http://localhost:5173`

## 📱 Access on Tablet

### Find Your Computer's IP Address:

**On macOS:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**On Windows:**
```bash
ipconfig
```

### Connect Your Tablet:
1. Make sure your tablet is on the same WiFi network
2. Open browser on tablet
3. Go to: `http://[YOUR-IP]:5173`
   - Example: `http://192.168.1.10:5173`

## ✅ Features Included

- ✓ Visitor card number entry
- ✓ Name and phone number capture
- ✓ Reason for visit dropdown (Collections, Passport Application, etc.)
- ✓ Optional children count
- ✓ Firebase Firestore database storage
- ✓ Tablet-optimized touch interface
- ✓ Auto-reset form after submission
- ✓ Success/error notifications
- ✓ Responsive design for iPad and Samsung tablets

## 📊 View Registered Visitors

1. Go to Firebase Console
2. Navigate to Firestore Database
3. Click on "visitors" collection
4. See all visitor records with timestamps

## 🔒 Security

For production use:
1. Update Firestore security rules (see `FIREBASE_SETUP.md`)
2. Consider adding authentication
3. Use HTTPS (automatic with Firebase Hosting)

## 🌐 Deploy to Production

```bash
# Build for production
npm run build

# Deploy to Firebase Hosting (optional)
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

## 📝 Customization

### Change Visit Reasons:
Edit `src/types.ts` and modify the `VISIT_REASONS` array.

### Update Styling:
Edit `src/App.css` to change colors, fonts, or layout.

### Add Fields:
Modify `src/App.tsx` to add additional form fields.

## 🆘 Troubleshooting

**Can't connect on tablet?**
- Ensure tablet and computer are on same WiFi
- Check firewall settings
- Try disabling VPN

**Firebase errors?**
- Verify config in `src/firebase.ts`
- Check Firestore security rules
- Ensure internet connection

**Form not submitting?**
- Open browser console (F12) to see errors
- Verify all required fields are filled
- Check Firebase configuration

## 📞 Support

For Firebase issues: https://firebase.google.com/support
For React issues: https://react.dev/

## 🎯 Next Steps

1. ✅ Complete Firebase setup
2. ✅ Test on development machine
3. ✅ Test on tablet device
4. ⚙️ Customize for your embassy needs
5. 🚀 Deploy to production
6. 📊 Set up data export/backup procedures

---

**Ready to go! Start with `npm run dev`** 🎉
