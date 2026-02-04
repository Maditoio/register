# Database-Backed Multi-Tenancy Setup

## What Changed

The system now uses **Firestore database** to store embassy assignments instead of browser localStorage. This provides:

1. **Persistent Assignment**: User-embassy assignment survives browser refresh and works across devices
2. **Centralized Management**: Super admins can create embassies and assign users
3. **Role-Based Access**: Super admins vs regular admins
4. **Security**: Assignment stored server-side, not client-side

## Firestore Collections

### `embassies` Collection
Stores all available embassies:
```json
{
  "code": "drc",
  "name": "Democratic Republic of Congo Embassy",
  "country": "DRC",
  "createdAt": "2024-11-24T10:00:00Z",
  "active": true
}
```

### `userEmbassies` Collection
Maps users to their embassies (document ID = user UID):
```json
{
  "userId": "firebase-uid-here",
  "email": "user@example.com",
  "embassyCode": "drc",
  "role": "admin" | "super_admin",
  "assignedAt": "2024-11-24T10:00:00Z",
  "assignedBy": "assigner-uid"
}
```

## Initial Setup Steps

### Step 1: Create Your First Super Admin

Since no one has access initially, you need to manually create the first super admin in Firestore:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Authentication** → note your user's UID
4. Go to **Firestore Database** → **Start collection**
5. Collection ID: `userEmbassies`
6. Document ID: `[your-firebase-uid]`
7. Add fields:
   - `userId`: `[your-firebase-uid]`
   - `email`: `[your-email@example.com]`
   - `embassyCode`: `drc` (or any embassy code)
   - `role`: `super_admin`
   - `assignedAt`: `[current timestamp]`

### Step 2: Create Initial Embassy

In the same Firestore console:

1. **Start collection**: `embassies`
2. **Auto-ID** for document
3. Add fields:
   - `code`: `drc`
   - `name`: `Democratic Republic of Congo Embassy`
   - `country`: `DRC`
   - `createdAt`: `[current timestamp]`
   - `active`: `true` (boolean)

### Step 3: Access the System

1. Login to https://drcembassy-d228f.web.app
2. You should see the main app (since you're assigned to an embassy)
3. Click the **⚙️ (gear icon)** in the header to access Embassy Management

### Step 4: Create More Embassies

In Embassy Management:
1. Go to **Embassies** tab
2. Fill in the form:
   - Embassy Code: `kenya` (lowercase, no spaces)
   - Country: `Kenya`
   - Full Embassy Name: `Kenya Embassy`
3. Click **Create Embassy**

### Step 5: Assign Users to Embassies

In Embassy Management:
1. Go to **Users** tab
2. Fill in the form:
   - User Email: `user@example.com`
   - User ID (UID): Get this from Firebase Authentication console
   - Embassy: Select from dropdown
   - Role: `admin` (regular) or `super_admin` (can manage embassies)
3. Click **Assign User**

## User Experience

### Regular Admin Flow:
1. Login
2. System loads their embassy assignment from database
3. They see only their embassy's visitors
4. No embassy selector shown - locked to assigned embassy
5. Cannot access Embassy Management

### Super Admin Flow:
1. Login
2. System loads their embassy assignment
3. They see their embassy's visitors
4. **⚙️ Manage** button appears in header
5. Can create embassies and assign users

### Unassigned User Flow:
1. Login
2. System checks for embassy assignment
3. If none found, shows error message:
   - "No Embassy Assignment"
   - "Contact administrator"
   - Logout button

## Security

### Current Security (Application Level):
- Users can only login if assigned to an embassy
- Super admins can manage embassies/users
- Regular admins locked to their embassy

### Recommended Firestore Security Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to get user's embassy
    function getUserEmbassy() {
      return get(/databases/$(database)/documents/userEmbassies/$(request.auth.uid)).data.embassyCode;
    }
    
    function getUserRole() {
      return get(/databases/$(database)/documents/userEmbassies/$(request.auth.uid)).data.role;
    }
    
    // Visitors - only access your embassy's data
    match /visitors/{visitorId} {
      allow read: if request.auth != null 
                  && resource.data.embassyCode == getUserEmbassy();
      
      allow create: if request.auth != null 
                    && request.resource.data.embassyCode == getUserEmbassy();
      
      allow update, delete: if request.auth != null 
                            && resource.data.embassyCode == getUserEmbassy();
    }
    
    // User embassy assignments - super admins only
    match /userEmbassies/{userId} {
      allow read: if request.auth != null 
                  && (request.auth.uid == userId || getUserRole() == 'super_admin');
      
      allow write: if request.auth != null 
                   && getUserRole() == 'super_admin';
    }
    
    // Embassies - read all, write super admins only
    match /embassies/{embassyId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && getUserRole() == 'super_admin';
    }
  }
}
```

## Required Firestore Indexes

Create these composite indexes:

### Index 1: Visitors by Embassy + Timestamp (Descending)
- Collection: `visitors`
- Fields:
  - `embassyCode` (Ascending)
  - `timestamp` (Descending)

### Index 2: Visitors by Embassy + Timestamp (Ascending)
- Collection: `visitors`
- Fields:
  - `embassyCode` (Ascending)
  - `timestamp` (Ascending)

The app will show an error with a link to create these when you first query.

## Testing the System

### Test 1: Create Embassy
1. Login as super admin
2. Click ⚙️ Manage
3. Create a new embassy (e.g., Kenya)
4. Verify it appears in the list

### Test 2: Assign User
1. Create a test user in Firebase Authentication
2. Note their UID
3. In Embassy Management → Users tab
4. Assign them to an embassy
5. Login as that user
6. Verify they can only see their embassy's data

### Test 3: Data Isolation
1. Create visitors as Embassy A admin
2. Logout and login as Embassy B admin
3. Verify you don't see Embassy A's visitors

### Test 4: Super Admin Access
1. Login as super admin
2. Verify ⚙️ Manage button appears
3. Regular admin should NOT see this button

## Migration from Old System

If you have existing users:

1. **Clear localStorage**: Users should clear their browser localStorage
2. **Assign Embassies**: Manually assign each user to their embassy in Firestore
3. **Add Embassy Records**: Create embassy documents for all embassies you're using

## Troubleshooting

### "No Embassy Assignment" Error
- **Cause**: User not in `userEmbassies` collection
- **Fix**: Add them via Embassy Management or manually in Firestore

### Can't See Embassy Management
- **Cause**: User role is not `super_admin`
- **Fix**: Update their role in `userEmbassies/[uid]` document to `super_admin`

### Can't Create Embassy - "Code Already Exists"
- **Cause**: Embassy with that code exists (even if inactive)
- **Fix**: Use a different code or reactivate existing embassy

### Visitors Not Loading
- **Cause**: Missing Firestore index
- **Fix**: Click the error link to create the required index

## Benefits of This Approach

✅ **Persistent**: Works across devices and browsers
✅ **Secure**: Assignment enforced by database, not client
✅ **Centralized**: Easy to manage from one place
✅ **Scalable**: Add unlimited embassies and users
✅ **Role-Based**: Different permissions for admins vs super admins
✅ **Auditable**: Track who assigned whom and when

## Next Steps

After setting up your first super admin:

1. Create all embassies you need
2. Assign existing users to their embassies
3. Update Firestore security rules
4. Test data isolation thoroughly
5. Train super admins on user management
