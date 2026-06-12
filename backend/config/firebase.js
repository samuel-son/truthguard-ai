/**
 * Firebase Admin SDK Configuration
 * Initializes Firestore and Firebase Auth for server-side operations
 */

const admin = require('firebase-admin');

let db;
let auth;

/**
 * Initialize Firebase Admin if not already initialized
 */
function initializeFirebase() {
  if (admin.apps.length === 0) {
    const serviceAccount = {
      type: 'service_account',
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      client_id: process.env.FIREBASE_CLIENT_ID,
      auth_uri: process.env.FIREBASE_AUTH_URI || 'https://accounts.google.com/o/oauth2/auth',
      token_uri: process.env.FIREBASE_TOKEN_URI || 'https://oauth2.googleapis.com/token'
    };

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`
    });

    console.log('✅ Firebase Admin initialized');
  }

  db = admin.firestore();
  auth = admin.auth();

  return { db, auth, admin };
}

const firebase = initializeFirebase();

module.exports = {
  db: firebase.db,
  auth: firebase.auth,
  admin: firebase.admin,
  FieldValue: admin.firestore.FieldValue,
  Timestamp: admin.firestore.Timestamp
};
