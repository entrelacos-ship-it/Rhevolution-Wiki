import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);


export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export enum LogSeverity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error'
}

export interface SystemLog {
  id?: string;
  timestamp: string;
  severity: LogSeverity;
  action: string;
  details: string;
  userId: string;
}

export async function logActivity(userId: string, severity: LogSeverity, action: string, details: string) {
  try {
    const logsRef = collection(db, 'users', userId, 'system_logs');
    await addDoc(logsRef, {
      timestamp: new Date().toISOString(),
      severity,
      action,
      details,
      userId
    });
  } catch (err) {
    console.error("Failed to write system log:", err);
  }
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errMessage = error instanceof Error ? error.message : String(error);
  const userId = auth.currentUser?.uid;
  
  const errInfo: FirestoreErrorInfo = {
    error: errMessage,
    authInfo: {
      userId,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  if (userId) {
    logActivity(userId, LogSeverity.ERROR, 'Database Error', `Failed to ${operationType} at ${path || 'unknown'}: ${errMessage.substring(0, 150)}`);
  }
  
  // Silently suppress in local-dev mode — no throw to avoid crashing the UI
}

import { doc, getDocFromServer, collection, addDoc } from 'firebase/firestore';
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

