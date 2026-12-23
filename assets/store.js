// 저장소: 실제는 Firebase, localhost에서만 시험용 파일을 쓴다
import { firebaseConfig } from "./config.js";
const V = "https://www.gstatic.com/firebasejs/10.12.5/";
export async function openStore() {
  if (["localhost", "127.0.0.1"].includes(location.hostname) && !firebaseConfig) return local();
  if (!firebaseConfig) return null;
  const [{ initializeApp }, A, F] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")]);
  // 이 값들은 공개돼도 되지만 Firestore 규칙이 없으면 자료가 열린다
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app), db = F.getFirestore(app); auth.languageCode = "ko";
  const ref = n => F.doc(db, "board", n);
  return {
    onUser: cb => A.onAuthStateChanged(auth, cb),
    login: () => { const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return A.signInWithPopup(auth, p); },
    logout: () => A.signOut(auth),
    load: async () => { const [d, t] = await Promise.all([F.getDoc(ref("data")), F.getDoc(ref("docs"))]); return d.exists() && t.exists() ? { data: d.data(), docs: JSON.parse(t.data().json) } : null; },
    watch: cb => F.onSnapshot(ref("data"), s => { if (s.exists() && !s.metadata.hasPendingWrites) cb(s.data()); }, () => { }),
    init: async x => { const b = F.writeBatch(db); b.set(ref("data"), x.data); b.set(ref("docs"), { json: JSON.stringify(x.docs) }); await b.commit(); },
    set: (path, v) => F.updateDoc(ref("data"), new F.FieldPath(...path), v)
  };
}
function local() {
  let cb, st = null; const u = { email: "test@localhost" };
  return { onUser: f => { cb = f; f(null); }, login: async () => cb(u), logout: async () => cb(null), load: async () => st, watch: () => () => { }, init: async x => { st = structuredClone(x); }, set: async (p, v) => { if (window.__fail) throw new Error("시험 오류"); let o = st.data; p.slice(0, -1).forEach(k => o = o[k]); o[p.at(-1)] = structuredClone(v); } };
}
