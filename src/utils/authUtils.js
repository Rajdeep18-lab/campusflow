/**
 * Maps Firebase Auth error codes to user-friendly messages.
 */
export const getAuthErrorMessage = (error) => {
  if (!error) return 'An unexpected error occurred.';
  const code = error.code || '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Please sign in instead.';
    case 'auth/invalid-email':
      return 'The email address is invalid. Please check the spelling.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console (Authentication → Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API key configuration. Please verify VITE_FIREBASE_API_KEY in your environment variables.';
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not configured for this project. Enable it in the Firebase Console.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
      return 'No account found with this email address.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again or reset your password.';
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please verify your details.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing sign-in.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign in again before completing this action.';
    case 'auth/too-many-requests':
      return 'Access temporarily disabled due to too many failed attempts. Please try again later.';
    case 'auth/quota-exceeded':
      return 'Authentication quota temporarily exceeded. Please try again shortly.';
    case 'auth/network-request-failed':
      return 'Network connection issue. Please check your internet connection.';
    default:
      return error.message || 'Authentication failed. Please try again.';
  }
};
