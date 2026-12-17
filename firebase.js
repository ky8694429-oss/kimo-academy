
// ======================================================
// VIBEZ — SHARED FIREBASE CONNECTION
// File: firebase.js
// Firebase Modular SDK 11.6.1
// ======================================================

import { initializeApp } from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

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
  deleteUser
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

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
  runTransaction,
  writeBatch
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import {
  getStorage,
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";


// Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCYGU-X6NH4b9SF83-wUB0VV05y9QS443A",
  authDomain: "vibez-store-47890.firebaseapp.com",
  projectId: "vibez-store-47890",
  storageBucket: "vibez-store-47890.firebasestorage.app",
  messagingSenderId: "173950062201",
  appId: "1:950062201:web:68c9c0c46dfaa42e918ea8",
  measurementId: "G-V6PSY7QTJP"
};


// Initialize once
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);


// Keep the user's session between page visits
const authPersistenceReady = setPersistence(
  auth,
  browserLocalPersistence
).catch(error => {
  console.error("VIBEZ auth persistence error:", error);
  throw error;
});


// Shared admin permission check
async function checkAdminAccess(user) {
  if (!user) return false;

  try {
    await authPersistenceReady;

    const adminSnapshot = await getDoc(
      doc(db, "admins", user.uid)
    );

    if (!adminSnapshot.exists()) return false;

    const adminData = adminSnapshot.data();

    return adminData.role === "admin" &&
      adminData.active === true;

  } catch (error) {
    console.error("VIBEZ admin verification error:", error);
    return false;
  }
}


// Shared references and helpers
export {
  app,
  auth,
  db,
  storage,
  authPersistenceReady,
  checkAdminAccess,

  // Authentication
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updateEmail,
  updatePassword,
  sendPasswordResetEmail,
  deleteUser,

  // Firestore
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
  runTransaction,
  writeBatch,

  // Storage
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
};
