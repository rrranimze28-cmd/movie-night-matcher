import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAyILNvWOLc8JXsoTETirYo4MQ2ByhrhHE",
  authDomain: "movie-night-matcher-e01f4.firebaseapp.com",
  projectId: "movie-night-matcher-e01f4",
  storageBucket: "movie-night-matcher-e01f4.firebasestorage.app",
  messagingSenderId: "468119814843",
  appId: "1:468119814843:web:b1874391ca0781953c1f9e",
  measurementId: "G-YSWHWRH6ER"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);