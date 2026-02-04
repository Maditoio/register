import { collection, doc, getDoc, setDoc, getDocs, query, where, addDoc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '../firebase';

export interface UserProfile {
  uid: string;
  email: string;
  embassyCode?: string;
  role?: 'user' | 'admin' | 'super-admin';
  assignedAt?: any;
  assignedBy?: string;
  displayName?: string;
}

export interface Embassy {
  id?: string;
  code: string;
  name: string;
  country: string;
  createdAt: any;
  active: boolean;
}

// Get user's profile with embassy assignment
export const getUserEmbassy = async (userId: string): Promise<{ success: boolean; embassyCode?: string; role?: string; error?: string }> => {
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return { 
        success: true, 
        embassyCode: data.embassyCode,
        role: data.role || 'user'
      };
    }
    
    return { success: false, error: 'No user profile found' };
  } catch (error: any) {
    console.error('Error getting user embassy:', error);
    return { success: false, error: error.message };
  }
};

// Assign user to embassy (super admin only)
export const assignUserToEmbassy = async (
  userId: string,
  email: string,
  embassyCode: string,
  role: 'user' | 'admin' | 'super-admin',
  assignedBy: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const docRef = doc(db, 'users', userId);
    await setDoc(docRef, {
      uid: userId,
      email,
      embassyCode,
      role,
      assignedAt: new Date(),
      assignedBy
    }, { merge: true });
    
    return { success: true };
  } catch (error: any) {
    console.error('Error assigning user to embassy:', error);
    return { success: false, error: error.message };
  }
};

// Get all embassies
export const getAllEmbassies = async (): Promise<{ success: boolean; embassies?: Embassy[]; error?: string }> => {
  try {
    const embassiesRef = collection(db, 'embassies');
    const q = query(embassiesRef, where('active', '==', true));
    const querySnapshot = await getDocs(q);
    
    const embassies: Embassy[] = [];
    querySnapshot.forEach((doc) => {
      embassies.push({
        id: doc.id,
        ...doc.data()
      } as Embassy);
    });
    
    return { success: true, embassies };
  } catch (error: any) {
    console.error('Error getting embassies:', error);
    return { success: false, error: error.message };
  }
};

// Create new embassy (super admin only)
export const createEmbassy = async (embassy: Omit<Embassy, 'id' | 'createdAt'>): Promise<{ success: boolean; id?: string; error?: string }> => {
  try {
    const embassiesRef = collection(db, 'embassies');
    
    // Check if embassy code already exists
    const q = query(embassiesRef, where('code', '==', embassy.code));
    const existingDocs = await getDocs(q);
    
    if (!existingDocs.empty) {
      return { success: false, error: 'Embassy code already exists' };
    }
    
    const docRef = await addDoc(embassiesRef, {
      ...embassy,
      createdAt: new Date(),
      active: true
    });
    
    return { success: true, id: docRef.id };
  } catch (error: any) {
    console.error('Error creating embassy:', error);
    return { success: false, error: error.message };
  }
};

// Get all user assignments
export const getAllUserAssignments = async (): Promise<{ success: boolean; users?: UserProfile[]; error?: string }> => {
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    
    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.embassyCode) { // Only include users with embassy assignments
        users.push(data as UserProfile);
      }
    });
    
    return { success: true, users };
  } catch (error: any) {
    console.error('Error getting user assignments:', error);
    return { success: false, error: error.message };
  }
};

// Update embassy details
export const updateEmbassy = async (embassyId: string, updates: Partial<Embassy>): Promise<{ success: boolean; error?: string }> => {
  try {
    const docRef = doc(db, 'embassies', embassyId);
    await updateDoc(docRef, updates);
    return { success: true };
  } catch (error: any) {
    console.error('Error updating embassy:', error);
    return { success: false, error: error.message };
  }
};

// Deactivate embassy
export const deactivateEmbassy = async (embassyId: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const docRef = doc(db, 'embassies', embassyId);
    await updateDoc(docRef, { active: false });
    return { success: true };
  } catch (error: any) {
    console.error('Error deactivating embassy:', error);
    return { success: false, error: error.message };
  }
};

// Remove user assignment (just remove embassy fields)
export const removeUserAssignment = async (userId: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, {
      embassyCode: deleteField(),
      role: deleteField(),
      assignedAt: deleteField(),
      assignedBy: deleteField()
    });
    return { success: true };
  } catch (error: any) {
    console.error('Error removing user assignment:', error);
    return { success: false, error: error.message };
  }
};
