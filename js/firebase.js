import { initializeApp } from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";

// VIBEZ — Firebase project
const firebaseConfig = {
  apiKey: "AIzaSyCYGU-X6NH4b9SF83-wUB0VV05y9QS443A",
  authDomain: "vibez-store-47890.firebaseapp.com",
  projectId: "vibez-store-47890",
  storageBucket: "vibez-store-47890.firebasestorage.app",
  messagingSenderId: "173950062201",
  appId: "1:173950062201:web:68c9c0c46dfaa42e918ea",
  measurementId: "G-V6PSY7QTJP"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export {
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,

  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,

  ref,
  uploadBytes,
  getDownloadURL
};
