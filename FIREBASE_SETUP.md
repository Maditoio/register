# Firebase Setup Guide

Follow these steps to configure Firebase for your Embassy Visitor Register application.

## Step 1: Create Firebase Project

1. Visit [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select an existing project
3. Enter project name (e.g., "embassy-visitor-register")
4. Choose whether to enable Google Analytics (optional)
5. Click "Create project"

## Step 2: Enable Firestore Database

1. In your Firebase project, click "Firestore Database" in the left menu
2. Click "Create database"
3. Choose a location closest to your embassy location
4. Select starting mode:
   - **Test mode** (for development): Allows all reads/writes
   - **Production mode** (recommended for live use): Requires authentication

## Step 3: Get Firebase Configuration

1. Go to Project Settings (gear icon in left menu)
2. Scroll down to "Your apps"
3. Click the web icon `</>`
4. Register your app with a nickname (e.g., "Visitor Register Web")
5. Copy the configuration object that looks like this:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

## Step 4: Update Your App Configuration

1. Open `src/firebase.ts` in your project
2. Replace the placeholder values with your actual Firebase config
3. Save the file

## Step 5: Set Firestore Security Rules

### For Development/Testing:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /visitors/{document=**} {
      allow read, write: if true;
    }
  }
}
```

### For Production (Recommended):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /visitors/{document=**} {
      // Allow only authorized users to read
      allow read: if request.auth != null;
      
      // Allow writes with validation
      allow create: if request.auth != null 
                    && request.resource.data.cardNumber is string
                    && request.resource.data.name is string
                    && request.resource.data.phoneNumber is string
                    && request.resource.data.reasonForVisit is string;
      
      // Prevent updates and deletes for data integrity
      allow update, delete: if false;
    }
  }
}
```

## Step 6: Optional - Enable Firebase Authentication

If you want to secure the app (recommended for production):

1. Go to Authentication in Firebase Console
2. Click "Get started"
3. Enable "Email/Password" or other sign-in methods
4. You'll need to add authentication to your app code

## Step 7: Test the Connection

1. Run your app: `npm run dev`
2. Fill out the registration form
3. Submit a test visitor
4. Check Firestore Database in Firebase Console
5. You should see a new document in the "visitors" collection

## Firestore Data Structure

Your visitor documents will be stored with this structure:

```
visitors (collection)
  └── [auto-generated-id] (document)
        ├── cardNumber: string
        ├── name: string
        ├── phoneNumber: string
        ├── reasonForVisit: string
        ├── numberOfChildren: number (optional)
        └── timestamp: timestamp
```

## Viewing Registered Visitors

To view all registered visitors:
1. Go to Firebase Console
2. Click "Firestore Database"
3. Click on "visitors" collection
4. You'll see all visitor records with their timestamps

## Exporting Data

To export visitor data:
1. In Firestore Database, select the visitors collection
2. Use Firebase CLI: `firebase firestore:export gs://your-bucket/exports`
3. Or use a Cloud Function to export to CSV/Excel

## Troubleshooting

**Error: "Firebase: Error (auth/configuration-not-found)"**
- Make sure you've replaced the config in `src/firebase.ts`

**Error: "Missing or insufficient permissions"**
- Check your Firestore security rules
- Make sure they allow writes to the visitors collection

**Data not appearing in Firestore**
- Check browser console for errors
- Verify internet connection
- Confirm Firebase config is correct

## Cost Considerations

Firebase Free Tier includes:
- 50,000 document reads/day
- 20,000 document writes/day
- 1 GB storage

This should be sufficient for most embassy visitor registers. Monitor usage in Firebase Console.

## Production Deployment

For deploying to production:

1. Build the app: `npm run build`
2. Deploy to Firebase Hosting:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init hosting
   firebase deploy
   ```
3. Your app will be available at: `https://your-project.web.app`

## Security Recommendations

1. **Use HTTPS only** (Firebase Hosting does this automatically)
2. **Enable proper security rules** in Firestore
3. **Add authentication** for staff access
4. **Regularly backup data** using Firebase exports
5. **Monitor usage** to detect unusual activity
6. **Set up data retention policies** based on embassy requirements
