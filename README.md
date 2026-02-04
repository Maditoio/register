# Embassy Visitor Register

A tablet-optimized visitor registration system for embassy use. This application allows visitors to register their details using a card number, capturing essential information for security and tracking purposes.

## Features

- **QR Code Scanning**: Quick visitor number entry by scanning QR codes on visitor cards
- **Card Number Registration**: Manual selection or QR scan for visitor card numbers (1-200)
- **Check-In/Check-Out System**: Toggle between entry and exit recording
- **Exit Time Tracking**: Record when visitors leave the embassy
- **Visitor Information**: Name, phone number, and reason for visit
- **South African Phone Validation**: Supports SA phone numbers (10 digits or 12 with +27)
- **Child Tracking**: Optional field to record number of children accompanying the visitor
- **Bilingual Visit Reasons** (English/French): 
  - Collections / Collectes
  - Passport Application / Demande de passeport
  - Service Enquiries / Demandes de renseignements
  - Visa Application / Demande de visa
  - Document Certification / Certification de documents
  - General Consultation / Consultation générale
  - Other / Autre
- **Firebase Integration**: Real-time data storage in Firebase Firestore
- **Tablet Optimized**: Touch-friendly interface for iPad and Samsung tablets with camera support
- **Responsive Design**: Works on various screen sizes
- **DRC Congo Branding**: Theme colors matching DRC flag (Blue, Yellow, Red)

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Firebase account

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select an existing one
3. Navigate to Project Settings > General
4. Under "Your apps", click the web icon (</>)
5. Register your app and copy the Firebase configuration
6. Open `src/firebase.ts` and replace the configuration:

```typescript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-auth-domain",
  projectId: "your-project-id",
  storageBucket: "your-storage-bucket",
  messagingSenderId: "your-messaging-sender-id",
  appId: "your-app-id"
};
```

### 3. Set up Firestore Database

1. In Firebase Console, go to Firestore Database
2. Click "Create database"
3. Start in test mode (for development) or production mode
4. Choose a location
5. The app will create a `visitors` collection automatically

### 4. Firestore Security Rules

For production, add these security rules in Firestore:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /visitors/{document=**} {
      allow read, write: if request.auth != null; // Adjust based on your needs
    }
  }
}
```

## Running the Application

### Development Mode

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Production Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## QR Code Setup for Visitor Cards

The system supports QR code scanning for quick visitor number entry. See [QR_CODE_GUIDE.md](./QR_CODE_GUIDE.md) for detailed instructions.

### Quick Start:
1. Generate QR codes: `python3 generate_qr_codes.py` (requires `pip install qrcode[pil]`)
2. Print the QR codes (minimum 2cm x 2cm)
3. Attach to corresponding visitor cards (1-200)
4. Test scanning with tablet camera

### Using QR Scanner:
1. On the check-in form, click "📷 Scan QR Code"
2. Allow camera permissions when prompted
3. Point camera at visitor card QR code
4. Number is automatically filled in

## Accessing on Tablets

### Option 1: Local Network Access
1. Start the dev server: `npm run dev`
2. Find your computer's local IP address
3. On your tablet, access: `http://[YOUR-IP]:5173`

### Option 2: Deploy to Firebase Hosting
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Initialize: `firebase init hosting`
4. Build: `npm run build`
5. Deploy: `firebase deploy`

## Data Structure

Visitor records in Firestore contain:

```typescript
{
  cardNumber: string;
  name: string;
  phoneNumber: string;
  reasonForVisit: string;
  numberOfChildren?: number; // Optional
  timestamp: Timestamp; // Entry time
  exitTime?: Timestamp; // Exit time (optional)
}
```

## Technologies Used

- **React 18**: UI framework
- **TypeScript**: Type safety
- **Vite**: Build tool
- **Firebase**: Backend and database
- **html5-qrcode**: QR code scanning library
- **CSS3**: Minimalist flat design

## Browser Compatibility

- Modern browsers with camera support (Chrome, Safari, Firefox, Edge)
- iOS Safari (iPad) - Camera access supported
- Samsung Internet (Samsung tablets) - Camera access supported
- **Note**: Camera permissions required for QR code scanning

## Support

For issues or questions, please check the Firebase documentation or create an issue in the project repository.
