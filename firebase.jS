
/* =========================================================
   VIBEZ STORE — FIREBASE CONFIGURATION
   Firebase Modular SDK v11.6.1
   File: firebase.js
========================================================= */

import { initializeApp } from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  runTransaction
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
} from
  "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";


/* ================= FIREBASE CONFIG ================= */

const firebaseConfig = {
  apiKey: "AIzaSyCYGU-X6NH4b9SF83-wUB0VV05y9QS443A",
  authDomain: "vibez-store-47890.firebaseapp.com",
  projectId: "vibez-store-47890",
  storageBucket: "vibez-store-47890.firebasestorage.app",
  messagingSenderId: "173950062201",
  appId: "1:173950062201:web:68c9c0c46dfaa42e918ea8",
  measurementId: "G-V6PSY7QTJP"
};


/* ================= INITIALIZE SERVICES ================= */

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);


/* ================= AUTH EXPORTS ================= */

export {
  app,
  auth,
  db,
  storage,

  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile
};


/* ================= FIRESTORE EXPORTS ================= */

export {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  runTransaction
};


/* ================= STORAGE EXPORTS ================= */

export {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
};


/* =========================================================
   ADMIN PERMISSION CHECK
   Admins collection:
   admins/{uid}

   Required document fields:
   role: "admin"
   active: true
========================================================= */

export async function checkAdmin(uid) {
  if (!uid) return false;

  try {
    const adminRef = doc(db, "admins", uid);
    const adminSnapshot = await getDoc(adminRef);

    if (!adminSnapshot.exists()) return false;

    const adminData = adminSnapshot.data();

    return (
      adminData.role === "admin" &&
      adminData.active === true
    );

  } catch (error) {
    console.error("VIBEZ admin verification error:", error);
    return false;
  }
}


/* =========================================================
   IMAGE UPLOAD
   Used by the admin dashboard.

   Example:
   const result = await uploadStoreImage(file, "products");
   result.url
   result.path
========================================================= */

export async function uploadStoreImage(
  file,
  folder = "products",
  onProgress = null
) {
  if (!file) {
    throw new Error("لم يتم اختيار صورة.");
  }

  if (!auth.currentUser) {
    throw new Error("يجب تسجيل الدخول أولاً.");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP.");
  }

  const maxSize = 5 * 1024 * 1024;

  if (file.size > maxSize) {
    throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
  }

  const safeFolder = String(folder)
    .replace(/[^a-zA-Z0-9_-]/g, "");

  const extension = file.type === "image/png"
    ? "png"
    : file.type === "image/webp"
      ? "webp"
      : "jpg";

  const fileName =
    `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const storagePath =
    `${safeFolder}/${fileName}`;

  const imageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(
      imageRef,
      file,
      {
        contentType: file.type,
        customMetadata: {
          uploadedBy: auth.currentUser.uid
        }
      }
    );

    uploadTask.on(
      "state_changed",

      (snapshot) => {
        if (typeof onProgress === "function") {
          const progress =
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100;

          onProgress(Math.round(progress));
        }
      },

      (error) => {
        console.error("VIBEZ upload error:", error);
        reject(error);
      },

      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);

          resolve({
            url,
            path: storagePath,
            name: fileName
          });

        } catch (error) {
          reject(error);
        }
      }
    );
  });
}


/* ================= DELETE STORAGE IMAGE ================= */

export async function deleteStoreImage(storagePath) {
  if (!auth.currentUser) {
    throw new Error("يجب تسجيل الدخول أولاً.");
  }

  if (!storagePath || typeof storagePath !== "string") {
    throw new Error("مسار الصورة غير صحيح.");
  }

  const imageRef = ref(storage, storagePath);

  await deleteObject(imageRef);

  return true;
}


/* ================= CONNECTION STATUS ================= */

console.info("VIBEZ Firebase initialized successfully.");
