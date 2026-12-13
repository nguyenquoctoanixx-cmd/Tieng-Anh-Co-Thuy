/* Nạp Firebase (Auth + Firestore) từ CDN chính thức của Google. Dùng chung cho index.html và quan-ly.html. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword, setPersistence, browserLocalPersistence, inMemoryPersistence }
  from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, query, where, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

const C = window.THUYEDU;
export const app = initializeApp(C.firebase);
export const auth = getAuth(app);
export const db = getFirestore(app);
export { signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword, setPersistence, browserLocalPersistence, inMemoryPersistence,
  doc, getDoc, setDoc, collection, getDocs, query, where, serverTimestamp, initializeApp, getAuth };

/* Tên đăng nhập học sinh: chữ thường không dấu, số, dấu chấm, gạch ngang, gạch dưới. */
export const cleanName = s => String(s || '').trim().toLowerCase();
export const validName = s => /^[a-z0-9][a-z0-9._-]{2,29}$/.test(s);
export const emailOf = name => name.includes('@') ? name : `${name}@${C.studentDomain}`;
export const nameOf = email => String(email || '').split('@')[0];
export const isTeacher = user => !!user && !!C.teacherEmail && user.email === C.teacherEmail.toLowerCase();

export const loginError = e => ({
  'auth/invalid-credential': 'Sai tên đăng nhập hoặc mật khẩu.',
  'auth/wrong-password': 'Sai tên đăng nhập hoặc mật khẩu.',
  'auth/user-not-found': 'Sai tên đăng nhập hoặc mật khẩu.',
  'auth/invalid-email': 'Tên đăng nhập không hợp lệ.',
  'auth/too-many-requests': 'Nhập sai nhiều lần quá. Em đợi vài phút rồi thử lại nhé.',
  'auth/network-request-failed': 'Không có mạng. Em kiểm tra kết nối Internet nhé.',
  'auth/email-already-in-use': 'Tên đăng nhập này đã có người dùng.',
  'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.'
}[e && e.code] || 'Có lỗi: ' + ((e && e.message) || e));
