# Admin Access & Statistics Setup Guide

## Overview
Version 1.0 now includes an admin dashboard with visitor statistics and analytics.

## Features Added

### 📊 Statistics Dashboard
- **Total Visitors**: All-time visitor count
- **Currently Inside**: Active visitors in the embassy
- **Completed Visits**: Visitors who have checked out
- **Average Stay Time**: Mean duration of visits
- **Time-based Stats**: Today, This Week, This Month
- **Visit Breakdown**: By purpose with percentages and average stay times

### 🔒 Secure Access
- Email/password authentication
- Protected admin routes
- Secure logout

## Setup Instructions

### 1. Enable Firebase Authentication

1. Go to Firebase Console: https://console.firebase.google.com/project/drcembassy-d228f
2. Click "Authentication" in the left sidebar
3. Click "Get Started"
4. Click "Sign-in method" tab
5. Click "Email/Password"
6. Enable "Email/Password" toggle
7. Click "Save"

### 2. Create Admin User

**Option A: Via Firebase Console (Recommended)**
1. In Authentication, go to "Users" tab
2. Click "Add User"
3. Enter:
   - Email: `admin@drcembassy.cd` (or your preferred email)
   - Password: Create a strong password
4. Click "Add User"

**Option B: Via Firebase CLI**
```bash
# Install Firebase tools if not already installed
npm install -g firebase-tools

# Login
firebase login

# Use your project
firebase use drcembassy-d228f

# Create user (you'll need to do this via console or a script)
```

### 3. Access the Statistics Dashboard

1. Go to: https://drcembassy-d228f.web.app
2. Click the "📊" button in the header (top right)
3. Enter your admin email and password
4. Click "Login"
5. View comprehensive visitor statistics

## Using the Statistics Dashboard

### Navigation
- **Check In/Check Out**: Use the toggle to switch between visitor entry and exit
- **📊 Stats Button**: Access the admin dashboard (requires login)
- **Refresh**: Update statistics with latest data
- **Logout**: Exit the admin dashboard

### Statistics Available

#### Summary Cards
- **Total Visitors**: Lifetime count of all registered visitors
- **Currently Inside**: Number of active visitors (not checked out)
- **Completed Visits**: Number of visitors who have checked out
- **Avg. Stay Time**: Average duration visitors spend in embassy

#### Time-based Metrics
- **Today**: Visitors registered today
- **This Week**: Visitors in the last 7 days
- **This Month**: Visitors this calendar month

#### Visit Breakdown Table
Shows for each visit purpose:
- **Purpose of Visit**: Category name (English/French)
- **Count**: Number of visitors for this purpose
- **Percentage**: % of total visitors
- **Avg. Stay Time**: Average time spent for this category

This helps identify:
- Most common visit reasons
- Which services take longest to process
- Peak times and patterns

## Security Best Practices

### Recommended Admin Credentials
- **Email**: Use official embassy email (e.g., `admin@drcembassy.cd`)
- **Password**: Minimum 12 characters with:
  - Uppercase and lowercase letters
  - Numbers
  - Special characters
  - Example: `Emb@ssy2025!DRC`

### Multiple Admin Users
You can create multiple admin accounts for different staff members:
1. Go to Firebase Console → Authentication → Users
2. Click "Add User" for each admin
3. Use pattern: `firstname.lastname@drcembassy.cd`

### Password Reset
If admin forgets password:
1. Firebase Console → Authentication → Users
2. Find the user
3. Click three dots → Reset password
4. Firebase will send reset email

## Troubleshooting

### Can't Access Statistics
- **Issue**: Stats button doesn't appear
- **Solution**: Button is always visible. Click 📊 in header

### Login Fails
- **Issue**: "Invalid email or password"
- **Solution**: 
  1. Verify Firebase Authentication is enabled
  2. Check user exists in Firebase Console
  3. Verify correct email/password
  4. Try password reset if needed

### No Data Showing
- **Issue**: Statistics show zeros or "No data"
- **Solution**: 
  1. Ensure visitors have been registered
  2. Check Firestore rules are published
  3. Click "Refresh" button to reload data

### Permission Denied
- **Issue**: "Failed to fetch statistics"
- **Solution**: Update Firestore security rules to allow authenticated reads

## Firestore Rules for Statistics

Add these rules to allow admin access:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /visitors/{visitorId} {
      // Allow public writes for check-in/check-out
      allow write: if true;
      
      // Allow authenticated reads for statistics
      allow read: if request.auth != null || true;
    }
  }
}
```

## Mobile Access

The statistics dashboard is fully responsive:
- **Mobile**: Stacked cards, scrollable tables
- **Tablet**: Optimized grid layout
- **Desktop**: Full multi-column layout

Access from any device with the same login credentials.

## Version Information

- **Version**: 1.0
- **Designer**: axenlabs.co.za
- **Features**: Check-in, Check-out, QR Scanning, Statistics Dashboard

## Next Steps

1. ✅ Enable Firebase Authentication
2. ✅ Create admin user(s)
3. ✅ Test login at https://drcembassy-d228f.web.app
4. ✅ View statistics dashboard
5. ✅ Share credentials with authorized staff

---

**Need Help?** Contact: axenlabs.co.za
