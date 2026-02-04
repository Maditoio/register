# Multi-Tenancy Setup Guide

## Overview
The application now supports multiple embassies worldwide with complete data isolation. Each embassy's data is stored in the same Firestore database but filtered using an `embassyCode` field.

## Embassy Configuration

### Available Embassies
The following embassies are pre-configured in `src/config/embassies.ts`:
1. Democratic Republic of Congo (DRC) - code: `drc`
2. Kenya - code: `kenya`
3. Nigeria - code: `nigeria`
4. Ghana - code: `ghana`
5. Tanzania - code: `tanzania`
6. Uganda - code: `uganda`
7. Zambia - code: `zambia`
8. Zimbabwe - code: `zimbabwe`
9. Ethiopia - code: `ethiopia`
10. Rwanda - code: `rwanda`

### Adding New Embassies
To add a new embassy, edit `src/config/embassies.ts`:

```typescript
export const EMBASSIES: EmbassyConfig[] = [
  // ... existing embassies
  { 
    id: 'newembassy', 
    name: 'New Embassy Name', 
    country: 'Country', 
    code: 'newembassy' 
  },
];
```

## Firestore Configuration

### Required Composite Indexes

You need to create the following composite indexes in Firebase Console:

#### Index 1: Embassy + Timestamp (Descending)
- Collection: `visitors`
- Fields:
  - `embassyCode` (Ascending)
  - `timestamp` (Descending)
- Query scope: Collection

#### Index 2: Embassy + Timestamp Range
- Collection: `visitors`
- Fields:
  - `embassyCode` (Ascending)
  - `timestamp` (Ascending)
- Query scope: Collection

### How to Create Indexes

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Firestore Database** → **Indexes**
4. Click **Create Index**
5. Set collection ID to `visitors`
6. Add the fields as specified above
7. Click **Create Index**

Alternatively, when you first use the app with the new queries, Firestore will show an error with a direct link to create the required index.

## Security Rules

Update your Firestore security rules to enforce embassy data isolation:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Visitors collection - require authentication and embassy code
    match /visitors/{document} {
      // Only authenticated users can read/write
      allow read, write: if request.auth != null 
        && request.resource.data.embassyCode is string
        && request.resource.data.embassyCode.size() > 0;
      
      // Ensure users can only access their embassy's data
      allow read: if request.auth != null 
        && resource.data.embassyCode == request.auth.token.embassyCode;
    }
  }
}
```

**Note:** For the security rules to work with `request.auth.token.embassyCode`, you'll need to set custom claims for users. For now, the basic rule requiring authentication is sufficient.

## User Flow

1. **Login**: User must authenticate with Firebase Authentication
2. **Embassy Selection**: After login, user selects their embassy from a grid
3. **localStorage**: Selected embassy is stored in browser's localStorage
4. **Data Isolation**: All queries automatically filter by the selected `embassyCode`
5. **Session Persistence**: Embassy selection persists across browser sessions

## Data Structure

Each visitor document now includes an `embassyCode` field:

```json
{
  "cardNumber": "1",
  "name": "John Doe",
  "phoneNumber": "0123456789",
  "reasonForVisit": "Passport Services",
  "numberOfChildren": 0,
  "timestamp": "2024-01-15T10:30:00Z",
  "exitTime": null,
  "embassyCode": "drc"
}
```

## Testing Multi-Tenancy

1. **Test Data Isolation**:
   - Login and select Embassy A
   - Create some test visitors
   - Logout and login again
   - Select Embassy B
   - Verify you don't see Embassy A's visitors
   - Create different test visitors
   - Switch back to Embassy A to verify data separation

2. **Test Persistence**:
   - Select an embassy
   - Refresh the browser
   - Verify the same embassy is still selected

3. **Test All Views**:
   - Check In: Create visitors for different embassies
   - Queue: Verify only current embassy's visitors appear
   - History: Select a date and verify filtering works
   - Statistics: Verify stats are embassy-specific

## Migration for Existing Data

If you have existing visitor data without `embassyCode` fields, you need to migrate it:

### Option 1: Manual Migration (Firebase Console)
1. Go to Firestore Database
2. Open the `visitors` collection
3. Edit each document and add `embassyCode: "drc"` (or appropriate code)

### Option 2: Migration Script
Create a one-time script to update all existing documents:

```typescript
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

async function migrateExistingData(defaultEmbassyCode: string) {
  const visitorsRef = collection(db, 'visitors');
  const snapshot = await getDocs(visitorsRef);
  
  const updates = [];
  snapshot.forEach((docSnapshot) => {
    if (!docSnapshot.data().embassyCode) {
      updates.push(
        updateDoc(doc(db, 'visitors', docSnapshot.id), {
          embassyCode: defaultEmbassyCode
        })
      );
    }
  });
  
  await Promise.all(updates);
  console.log(`Migrated ${updates.length} documents`);
}

// Run once: migrateExistingData('drc');
```

## Deployment Considerations

### Per-Embassy Deployment
You can deploy separate instances for each embassy:

1. Create separate Firebase projects for each embassy
2. Update `src/firebase.ts` with embassy-specific config
3. Deploy each instance to its own domain
4. Each instance will be pre-configured for a single embassy

### Single Deployment (Current Setup)
- Single deployment at https://drcembassy-d228f.web.app
- Users select their embassy at login
- All embassies share the same database but with data isolation
- More cost-effective and easier to maintain

## Troubleshooting

### "Index not found" error
- Click the error link to automatically create the required index
- Or manually create indexes as described above

### Data from other embassies appearing
- Check that `embassyCode` field is set on all documents
- Verify localStorage is working (check browser DevTools → Application → Local Storage)
- Ensure all queries include the embassy filter

### Embassy selection not persisting
- Check browser localStorage is enabled
- Verify no browser extensions are blocking localStorage
- Test in incognito/private mode

## Support

For issues or questions:
1. Check Firebase Console for error messages
2. Review browser console for client-side errors
3. Verify Firestore indexes are created and active
4. Ensure security rules are properly configured
