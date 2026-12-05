import { initializeApp } from "firebase/app";
import { getDatabase, ref, set,update, remove, onValue } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAXfVWC-wI-2tuVGfChHFjs8vRQte3Qb9c",
  authDomain: "royal-tutorial.firebaseapp.com",
  databaseURL: "https://royal-tutorial-default-rtdb.firebaseio.com",
  projectId: "royal-tutorial",
  storageBucket: "royal-tutorial.firebasestorage.app",
  messagingSenderId: "927105898368",
  appId: "1:927105898368:web:5cd83b713dc719684c1365"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

// --- ROOMS ONLY ---

// Teacher goes ON
export function teacherOnline(roomId: string, teacherName: string) {
  return set(ref(db, `rooms/${roomId}/teacher`), {
    name: teacherName,
    online: true,
    startedAt: Date.now(),
    endedAt: null,
  });
} 
// Teacher goes OFF
export function teacherOffline(roomId: string) {
  return update(ref(db, `rooms/${roomId}/teacher`), {
    name: "",
    online: false,
    endedAt: Date.now(),
  });
} 
// Student joins
export function studentJoin(roomId: string, studentId: string, studentName: string) {
  return set(ref(db, `rooms/${roomId}/students/${studentId}`), {
    name: studentName,
  });
}

// Student leaves
export function studentLeave(roomId: string, studentId: string) {
  return remove(ref(db, `rooms/${roomId}/students/${studentId}`));
}

// Listen LIVE - all phones get update instantly
export function listenRooms(callback: (rooms: any) => void) {
  return onValue(ref(db, `rooms`), (snapshot:any) => {
    callback(snapshot.val() || {});
  });
} 
