import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDEwgD_LoalwSavk5a4Bj9ObkQU5kVzp9Q",
  authDomain: "espacio-huerta.firebaseapp.com",
  projectId: "espacio-huerta",
  storageBucket: "espacio-huerta.firebasestorage.app",
  messagingSenderId: "600220557205",
  appId: "1:600220557205:web:0cda06ef9d67321ebb209c"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);