import { collection, addDoc, serverTimestamp, query, getDocs, doc, updateDoc, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase';
import { Visitor } from '../types';
import { getCurrentEmbassy } from '../config/embassies';

// Sanitize input by removing potentially harmful characters
const sanitizeString = (input: string): string => {
  return input.replace(/[<>{}]/g, '').trim();
};

// Validate visitor data before saving
const validateVisitorData = (data: Omit<Visitor, 'timestamp'>): { valid: boolean; error?: string } => {
  // Validate card number
  const cardNum = parseInt(data.cardNumber);
  if (isNaN(cardNum) || cardNum < 1 || cardNum > 200) {
    return { valid: false, error: 'Invalid card number' };
  }

  // Validate name
  if (!data.name || data.name.length < 2 || data.name.length > 100) {
    return { valid: false, error: 'Invalid name' };
  }

  // Validate phone number (exactly 10 digits only, no other formats)
  const phoneDigits = data.phoneNumber.replace(/\D/g, '');
  
  // Must be exactly 10 digits, no letters or special characters allowed
  if (phoneDigits.length !== 10 || phoneDigits !== data.phoneNumber.trim()) {
    return { valid: false, error: 'Phone number must be exactly 10 digits with no special characters' };
  }

  // Validate reason for visit
  if (!data.reasonForVisit || data.reasonForVisit.length === 0) {
    return { valid: false, error: 'Invalid reason for visit' };
  }

  // Validate number of children if present
  if (data.numberOfChildren !== undefined) {
    const numChildren = Number(data.numberOfChildren);
    if (isNaN(numChildren) || numChildren < 1 || numChildren > 100) {
      return { valid: false, error: 'Invalid number of children' };
    }
  }

  return { valid: true };
};

export const saveVisitor = async (visitorData: Omit<Visitor, 'timestamp'>) => {
  try {
    // Validate data
    const validation = validateVisitorData(visitorData);
    if (!validation.valid) {
      return { success: false, error: validation.error || 'Invalid data' };
    }

    // Sanitize all string inputs
    const sanitizedData = {
      cardNumber: sanitizeString(visitorData.cardNumber),
      name: sanitizeString(visitorData.name),
      phoneNumber: sanitizeString(visitorData.phoneNumber),
      reasonForVisit: sanitizeString(visitorData.reasonForVisit),
      ...(visitorData.numberOfChildren && { 
        numberOfChildren: Number(visitorData.numberOfChildren) 
      })
    };

    const embassyCode = getCurrentEmbassy();
    console.log('Attempting to save visitor:', sanitizedData, 'Embassy:', embassyCode);
    const docRef = await addDoc(collection(db, 'visitors'), {
      ...sanitizedData,
      embassyCode,
      timestamp: serverTimestamp()
    });
    console.log('Visitor saved successfully with ID:', docRef.id);
    return { success: true, id: docRef.id };
  } catch (error: any) {
    console.error('Error adding visitor:', error);
    console.error('Error code:', error?.code);
    console.error('Error message:', error?.message);
    
    if (error?.code === 'permission-denied') {
      return { 
        success: false, 
        error: 'Permission denied. Please update Firestore rules to allow writes to the visitors collection.' 
      };
    }
    
    return { success: false, error: error?.message || 'Failed to save visitor' };
  }
};

// Get active visitors (no exit time recorded)
export const getActiveVisitors = async () => {
  try {
    const embassyCode = getCurrentEmbassy();
    const visitorsRef = collection(db, 'visitors');
    const q = query(
      visitorsRef,
      where('embassyCode', '==', embassyCode),
      orderBy('timestamp', 'desc'),
      limit(100)
    );
    const querySnapshot = await getDocs(q);
    const visitors = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      .filter((visitor: any) => !visitor.exitTime); // Filter out visitors who have already exited
    return { success: true, visitors };
  } catch (error: any) {
    console.error('Error fetching active visitors:', error);
    
    if (error?.code === 'permission-denied') {
      return { 
        success: false, 
        error: 'Permission denied. Please update Firestore rules in the Firebase Console.' 
      };
    }
    
    return { success: false, error: error?.message || 'Failed to fetch visitors' };
  }
};

// Record exit time for a visitor
export const recordExit = async (visitorId: string) => {
  try {
    const visitorRef = doc(db, 'visitors', visitorId);
    await updateDoc(visitorRef, {
      exitTime: serverTimestamp()
    });
    return { success: true };
  } catch (error: any) {
    console.error('Error recording exit:', error);
    return { success: false, error: error?.message || 'Failed to record exit' };
  }
};

// Real-time listener for active visitors
export const subscribeToActiveVisitors = (
  callback: (visitors: any[]) => void,
  onError?: (error: any) => void
) => {
  const embassyCode = getCurrentEmbassy();
  const visitorsRef = collection(db, 'visitors');
  const q = query(
    visitorsRef,
    where('embassyCode', '==', embassyCode),
    orderBy('timestamp', 'desc'),
    limit(100)
  );
  
  const unsubscribe = onSnapshot(
    q,
    (querySnapshot) => {
      const visitors = querySnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter((visitor: any) => !visitor.exitTime);
      callback(visitors);
    },
    (error) => {
      console.error('Error in active visitors listener:', error);
      if (onError) onError(error);
    }
  );
  
  return unsubscribe;
};
