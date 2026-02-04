// Example Firebase configuration
// Replace these values with your actual Firebase project credentials

export const firebaseConfigExample = {
  // Get this from Firebase Console > Project Settings > General
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  
  // Your project's auth domain
  authDomain: "your-project-id.firebaseapp.com",
  
  // Your Firebase project ID
  projectId: "your-project-id",
  
  // Your project's storage bucket
  storageBucket: "your-project-id.appspot.com",
  
  // Your messaging sender ID
  messagingSenderId: "123456789012",
  
  // Your app ID
  appId: "1:123456789012:web:abcdef1234567890"
};

// HOW TO GET YOUR FIREBASE CONFIG:
// 1. Go to https://console.firebase.google.com/
// 2. Select or create your project
// 3. Click the gear icon (⚙️) next to "Project Overview"
// 4. Click "Project settings"
// 5. Scroll down to "Your apps"
// 6. Click the "</>" (web) icon to add a web app
// 7. Register your app with a nickname
// 8. Copy the firebaseConfig object
// 9. Paste it into src/firebase.ts (replacing the placeholder values)
