import {onCall, onRequest} from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";
import * as cors from "cors";

admin.initializeApp();

const corsHandler = cors({origin: true});

interface CreateUserRequest {
  email: string;
  password: string;
  embassyCode: string;
  role: "admin" | "super_admin" | "user";
  assignedBy?: string;
}

export const createUserAccount = onCall(async (request) => {
  // Verify the caller is a super_admin
  const callerUid = request.auth?.uid;
  
  if (!callerUid) {
    throw new Error("Authentication required");
  }

  // Check if caller is super_admin
  const callerDoc = await admin.firestore()
    .collection("users")
    .doc(callerUid)
    .get();
  
  const callerRole = callerDoc.data()?.role;
  
  if (callerRole !== "super-admin") {
    throw new Error("Insufficient permissions. Only super-admins can create users.");
  }

  const data = request.data as CreateUserRequest;
  const {email, password, embassyCode, role} = data;

  // Validate input
  if (!email || !password || !embassyCode || !role) {
    throw new Error("Missing required fields");
  }

  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }

  if (role !== "user" && role !== "admin" && role !== "super-admin") {
    throw new Error("Invalid role");
  }

  try {
    // Create the user account using Admin SDK
    const userRecord = await admin.auth().createUser({
      email: email,
      password: password,
    });

    logger.info(`Created user account: ${userRecord.uid}`);

    // Create the user document in Firestore
    await admin.firestore().collection("users").doc(userRecord.uid).set({
      uid: userRecord.uid,
      email: email,
      embassyCode: embassyCode,
      role: role,
      assignedAt: admin.firestore.FieldValue.serverTimestamp(),
      assignedBy: callerUid,
    });

    logger.info(`Created user document for: ${userRecord.uid}`);

    return {
      success: true,
      userId: userRecord.uid,
      message: `User ${email} created successfully`,
    };
  } catch (error: any) {
    logger.error("Error creating user:", error);
    
    if (error.code === "auth/email-already-exists") {
      throw new Error("Email already in use");
    }
    
    throw new Error(error.message || "Failed to create user");
  }
});

// REST endpoint for creating users (for client-side calls)
export const createUser = onRequest({cors: true}, async (req, res) => {
  try {
    // Verify Firebase ID token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({error: "Missing authorization header"});
    }

    const token = authHeader.split(" ")[1];
    let decodedToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(token);
    } catch {
      return res.status(401).json({error: "Invalid token"});
    }

    const callerUid = decodedToken.uid;

    // Check if caller is admin or super-admin
    const callerDoc = await admin.firestore()
      .collection("users")
      .doc(callerUid)
      .get();
    
    const callerRole = callerDoc.data()?.role;
    const callerEmbassy = callerDoc.data()?.embassyCode;
    
    if (callerRole !== "admin" && callerRole !== "super-admin") {
      return res.status(403).json({error: "Insufficient permissions"});
    }

    const {email, password, role} = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({error: "Missing email or password"});
    }

    if (password.length < 6) {
      return res.status(400).json({error: "Password must be at least 6 characters"});
    }

    // Only allow admins to create users with 'user' role in their embassy
    if (role !== "user") {
      return res.status(400).json({error: "Only 'user' role is allowed"});
    }

    try {
      // Create the user account using Admin SDK
      const userRecord = await admin.auth().createUser({
        email: email,
        password: password,
      });

      logger.info(`Created user account: ${userRecord.uid}`);

      // Create the user document in Firestore
      await admin.firestore().collection("users").doc(userRecord.uid).set({
        uid: userRecord.uid,
        email: email,
        embassyCode: callerEmbassy,
        role: "user",
        assignedAt: admin.firestore.FieldValue.serverTimestamp(),
        assignedBy: callerUid,
      });

      logger.info(`Created user document for: ${userRecord.uid}`);

      return res.json({
        success: true,
        userId: userRecord.uid,
        message: `User ${email} created successfully`,
      });
    } catch (error: any) {
      logger.error("Error creating user:", error);
      
      if (error.code === "auth/email-already-exists") {
        return res.status(400).json({error: "Email already in use"});
      }
      
      return res.status(500).json({error: error.message || "Failed to create user"});
    }
  } catch (error: any) {
    logger.error("Unexpected error:", error);
    return res.status(500).json({error: "Internal server error"});
  }
});
