import { initializeAdminApp } from '@/firebase/server-init';
import { getAuth } from 'firebase-admin/auth';
import { cookies } from 'next/headers';
import 'server-only';

// Helper function to get the user session on the server side.
export async function getServerSession() {
  try {
    const adminApp = initializeAdminApp();
    const adminAuth = getAuth(adminApp);
    const sessionCookie = cookies().get('session')?.value;

    if (!sessionCookie) {
      return null;
    }

    const decodedIdToken = await adminAuth.verifySessionCookie(sessionCookie, true);
    const user = await adminAuth.getUser(decodedIdToken.uid);
    
    return {
      isLoggedIn: true,
      user
    };

  } catch (error) {
    // Session cookie is invalid or expired.
    // Force user to login again.
    return null;
  }
}
