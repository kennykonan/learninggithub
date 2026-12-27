/* Firebase web config (optional). Leave as null and the site runs as plain static hosting;
   the Katana contact form then opens the visitor's email app.
   To enable Firestore enquiries + Analytics, paste your config from
   Firebase console > Project settings > Your apps > Web app, e.g.:

   window.FIREBASE_CONFIG = {
     apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...",
     messagingSenderId: "...", appId: "...", measurementId: "G-XXXX"   // measurementId optional
   };
*/
window.FIREBASE_CONFIG = null;
