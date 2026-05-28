import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const firebaseConfig = {
  apiKey: "AIzaSyD0U6mSgHZ_k0X49jlWAaGFwplfzrRwwcM",
  authDomain: "haccp-app-34bfe.firebaseapp.com",
  projectId: "haccp-app-34bfe",
  storageBucket: "haccp-app-34bfe.firebasestorage.app",
  messagingSenderId: "1036974086795",
  appId: "1:1036974086795:web:47a5642b0a5529b6e7128e",
  measurementId: "G-EKDWEV5HK5"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;