// Notificaciones push del PL Invitational.
// - sendPush: cuando la app crea un evento en push/{id} (birdie, bogey o salida de C/D en el Scramble),
//   lo manda a los celulares que activaron ese tipo de aviso.
// - birthdaysEve / birthdays: aviso de cumpleaños a las 20:00 del día anterior y a las 9:00 del mismo día (hora de Chile).
// - recordatorioPantallazo: una semana antes del torneo (5 de marzo 2027, 10:00) pide subir el pantallazo
//   actualizado de Chile Golf, solo a los que dijeron que sí van. La fecha se puede cambiar en state/config.cgRemind (AAAA-MM-DD).
// Todo queda dentro del uso gratuito de Firebase para un grupo de este tamaño.
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
const APP_URL = 'https://flagosh.github.io/pl-invitational/';

async function sendTo(kind, title, body, tag, onlyPids) {
  // Con onlyPids: a todos los celulares de esos jugadores que no hayan apagado ese tipo de aviso.
  const subs = onlyPids ? await db.collection('push_subs').get()
    : await db.collection('push_subs').where('p.' + kind, '==', true).get();
  const docs = subs.docs.filter(d => typeof d.data().tok === 'string'
    && (!onlyPids || (onlyPids.has(d.data().pid) && (d.data().p || {})[kind] !== false)));
  for (let i = 0; i < docs.length; i += 500) {
    const chunk = docs.slice(i, i + 500);
    const res = await admin.messaging().sendEachForMulticast({
      tokens: chunk.map(d => d.data().tok),
      notification: { title, body },
      webpush: {
        notification: { icon: APP_URL + 'icon-192.png', badge: APP_URL + 'icon-192.png', tag: tag || kind },
        fcmOptions: { link: APP_URL }
      }
    });
    // Borra los celulares que ya no aceptan avisos (app borrada, permiso quitado).
    await Promise.all(res.responses.map((r, k) => {
      const c = r.error && r.error.code;
      return c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token'
        ? chunk[k].ref.delete() : null;
    }));
  }
  return docs.length;
}

exports.sendPush = functions.firestore.document('push/{id}').onCreate(async (snap, ctx) => {
  const e = snap.data() || {};
  if (e.k === 'test') { // aviso de prueba desde Admin: solo a los celulares de quien lo manda
    if (Date.now() - (+e.at || 0) > 10 * 60 * 1000) return null;
    await sendTo('test', String(e.title || '').slice(0, 80), String(e.body || '').slice(0, 200), ctx.params.id, new Set([String(e.by || '')]));
    return null;
  }
  if (!['birdie', 'bogey', 'drive'].includes(e.k)) return null;
  if (Date.now() - (+e.at || 0) > 30 * 60 * 1000) return null; // no avisar eventos viejos
  await sendTo(e.k, String(e.title || '').slice(0, 80), String(e.body || '').slice(0, 200), ctx.params.id);
  return null;
});

// Cumpleaños: dos avisos, a las 20:00 del día anterior ("Mañana está de cumpleaños…") y a las 9:00 del mismo día ("Hoy…").
async function avisoCumple(diasAdelante, cuando) {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Santiago' }));
  now.setDate(now.getDate() + diasAdelante);
  const md = String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const [priv, namesDoc] = await Promise.all([db.collection('private').get(), db.doc('state/names').get()]);
  let names = {};
  try { names = JSON.parse((namesDoc.exists && namesDoc.data().json) || '{}'); } catch (e) { names = {}; }
  const who = priv.docs.filter(d => typeof d.data().bday === 'string' && d.data().bday.slice(5, 10) === md)
    .map(d => names[d.id] || d.id);
  if (!who.length) return null;
  const list = who.length === 1 ? who[0] : who.slice(0, -1).join(', ') + ' y ' + who.at(-1);
  const verbo = who.length === 1 ? 'está' : 'están';
  await sendTo('bday', '🎂 Cumpleaños en la Cantera', cuando + ' ' + verbo + ' de cumpleaños ' + list + '. ¡Salud!', 'bday-' + md + '-' + diasAdelante);
  return null;
}
exports.birthdaysEve = functions.pubsub.schedule('0 20 * * *').timeZone('America/Santiago').onRun(() => avisoCumple(1, 'Mañana'));
exports.birthdays = functions.pubsub.schedule('0 9 * * *').timeZone('America/Santiago').onRun(() => avisoCumple(0, 'Hoy'));

exports.recordatorioPantallazo = functions.pubsub.schedule('0 10 * * *').timeZone('America/Santiago').onRun(async () => {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Santiago' }));
  const hoy = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const cfg = (await db.doc('state/config').get()).data() || {};
  if (hoy !== (cfg.cgRemind || '2027-03-05')) return null;
  // Solo a los que dijeron que sí van (profiles/{pid}.juega == 'si').
  const van = new Set((await db.collection('profiles').where('juega', '==', 'si').get()).docs.map(d => d.id));
  await sendTo('torneo', '⛳ Falta una semana para el PL',
    'Sube tu pantallazo actualizado de Chile Golf (índice y últimas 3 salidas) para el pronóstico de la Qualy.', 'cg-' + hoy, van);
  return null;
});
