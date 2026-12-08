import webpush from 'web-push';
import AppConfig from '../models/AppConfig.js';
import Notification from '../models/Notification.js';
import PushSubscription from '../models/PushSubscription.js';

let vapidKeysCache = null;

export async function getVapidKeys() {
  if (vapidKeysCache) return vapidKeysCache;

  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();

  if (envPublic && envPrivate) {
    vapidKeysCache = { publicKey: envPublic, privateKey: envPrivate };
  } else {
    let saved = await AppConfig.findOne({ key: 'vapid_keys' });
    if (!saved) {
      const generated = webpush.generateVAPIDKeys();
      saved = await AppConfig.create({ key: 'vapid_keys', value: generated });
      console.log('Auto-generated Web Push VAPID keys and stored in MongoDB.');
    }
    vapidKeysCache = saved.value;
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@splitwise.app',
    vapidKeysCache.publicKey,
    vapidKeysCache.privateKey
  );

  return vapidKeysCache;
}

/**
 * Saves in-app notifications and dispatches Web Push notifications
 * to all registered devices (for mobile notification bar).
 */
export async function sendNotifications(items) {
  if (!items || items.length === 0) return;

  await getVapidKeys();
  await Notification.insertMany(items);

  const recipientIds = [...new Set(items.map((n) => String(n.recipient)))];
  const subscriptions = await PushSubscription.find({
    user: { $in: recipientIds },
  });

  if (subscriptions.length === 0) return;

  const byUser = new Map();
  for (const sub of subscriptions) {
    const key = String(sub.user);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(sub);
  }

  const pushPromises = [];
  for (const item of items) {
    const userSubs = byUser.get(String(item.recipient)) || [];
    const payload = JSON.stringify({
      title: item.title,
      body: item.message,
      url: item.link || '/',
      tag: `splitwise-${item.type}-${Date.now()}`,
      amount: item.amount || 0,
    });

    for (const sub of userSubs) {
      pushPromises.push(
        webpush
          .sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            payload
          )
          .catch(async (err) => {
            if (err.statusCode === 404 || err.statusCode === 410) {
              await PushSubscription.deleteOne({ _id: sub._id });
            }
          })
      );
    }
  }

  await Promise.allSettled(pushPromises);
}
