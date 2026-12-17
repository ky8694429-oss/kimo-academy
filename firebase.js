
/* =========================================================
   VIBEZ STORE
   Shared Firebase Configuration
   Firebase Modular SDK 11.6.1

   Used by:
   - index.html / store.js
   - login.html
   - account.html / account.js
   - admin.html / admin.js
========================================================= */


// =========================================================
// 1. FIREBASE SDK IMPORTS
// =========================================================

import {
  initializeApp,
  getApp,
  getApps
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";


import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updateEmail,
  updatePassword,
  sendPasswordResetEmail,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";


import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  serverTimestamp,
  increment,
  decrement,
  runTransaction,
  writeBatch,
  Timestamp,
  startAfter,
  documentId
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";


import {
  getStorage,
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";


// =========================================================
// 2. FIREBASE CONFIGURATION
// =========================================================

const firebaseConfig = {
  apiKey: "AIzaSyCYGU-X6NH4b9SF83-wUB0VV05y9QS443A",
  authDomain: "vibez-store-47890.firebaseapp.com",
  projectId: "vibez-store-47890",
  storageBucket: "vibez-store-47890.firebasestorage.app",
  messagingSenderId: "173950062201",
  appId: "1:173950062201:web:68c9c0c46dfaa42e918ea8",
  measurementId: "G-V6PSY7QTJP"
};


// =========================================================
// 3. INITIALIZE FIREBASE
// =========================================================

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);


// =========================================================
// 4. INITIALIZE SERVICES
// =========================================================

const auth = getAuth(app);

const db = getFirestore(app);

const storage = getStorage(app);


// =========================================================
// 5. AUTHENTICATION PERSISTENCE
// =========================================================

// Keep the login session when navigating between pages.
// Other modules should wait for this promise before
// relying on the initial authentication state.

const authPersistenceReady = setPersistence(
  auth,
  browserLocalPersistence
).catch(error => {
  console.error("[VIBEZ] Auth persistence error:", error);
  throw error;
});


// =========================================================
// 6. ADMIN PERMISSION CHECK
// =========================================================

// Admin permissions are stored in:
// admins/{user.uid}
//
// Required fields:
// role: "admin"
// active: true
//
// A normal authenticated customer is NOT an admin.

async function checkAdminAccess(user) {
  if (!user || !user.uid) {
    return false;
  }

  try {
    await authPersistenceReady;

    const adminRef = doc(db, "admins", user.uid);

    const adminSnapshot = await getDoc(adminRef);

    if (!adminSnapshot.exists()) {
      return false;
    }

    const adminData = adminSnapshot.data();

    return (
      adminData.role === "admin" &&
      adminData.active === true
    );

  } catch (error) {
    console.error(
      "[VIBEZ] Admin permission verification failed:",
      error
    );

    return false;
  }
}


// =========================================================
// 7. AUTH STATE HELPER
// =========================================================

// Returns a Promise that resolves with the first auth state.
// Useful when a page needs to wait for Firebase initialization.

function getCurrentUser() {
  return new Promise((resolve, reject) => {
    let unsubscribe = null;

    authPersistenceReady
      .then(() => {
        unsubscribe = onAuthStateChanged(
          auth,
          user => {
            if (unsubscribe) {
              unsubscribe();
            }

            resolve(user);
          },
          error => {
            if (unsubscribe) {
              unsubscribe();
            }

            reject(error);
          }
        );
      })
      .catch(reject);
  });
}


// =========================================================
// 8. FIRESTORE COLLECTION HELPERS
// =========================================================

const collections = {
  products: collection(db, "products"),
  categories: collection(db, "categories"),
  orders: collection(db, "orders"),
  users: collection(db, "users"),
  admins: collection(db, "admins"),
  coupons: collection(db, "coupons"),
  settings: collection(db, "settings")
};


// =========================================================
// 9. EXPORT EVERYTHING NEEDED BY THE PROJECT
// =========================================================

export {

  // Firebase app
  app,
  firebaseConfig,

  // Firebase services
  auth,
  db,
  storage,

  // Shared helpers
  authPersistenceReady,
  checkAdminAccess,
  getCurrentUser,
  collections,

  // Authentication
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updateEmail,
  updatePassword,
  sendPasswordResetEmail,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,

  // Firestore
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  serverTimestamp,
  increment,
  decrement,
  runTransaction,
  writeBatch,
  Timestamp,
  startAfter,
  documentId,

  // Storage
  getStorage,
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll
};


// =========================================================
// 10. DEVELOPMENT MESSAGE
// =========================================================

console.info(
  "%c VIBEZ FIREBASE CONNECTED ",
  "background:#111;color:#fff;padding:8px;font-weight:bold;"
);
