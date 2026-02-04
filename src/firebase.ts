// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getFunctions } from 'firebase/functions';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAZ4r-zPt9VmlS59X7ZR3XO9XhAwRSX5fE",
  authDomain: "drcembassy-d228f.firebaseapp.com",
  projectId: "drcembassy-d228f",
  storageBucket: "drcembassy-d228f.firebasestorage.app",
  messagingSenderId: "123516637895",
  appId: "1:123516637895:web:9330af7ebe3e768a9de4e2",
  measurementId: "G-Z6RGH8C6X1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Auth
export const auth = getAuth(app);

// Initialize Functions
export const functions = getFunctions(app);
