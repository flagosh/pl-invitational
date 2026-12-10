// Service worker de notificaciones push (Firebase Cloud Messaging).
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:"AIzaSyCeC59REeKUY3GWEd9tVKDQFIYn4R_YC1o",authDomain:"pl-invitational-59862.firebaseapp.com",projectId:"pl-invitational-59862",storageBucket:"pl-invitational-59862.firebasestorage.app",messagingSenderId:"6919618077",appId:"1:6919618077:web:6c642ce4521d9ce3bf10f4"});
firebase.messaging();
