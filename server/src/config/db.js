import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import User from '../models/User.js';
import AppConfig from '../models/AppConfig.js';

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is missing in environment variables (.env)');
  }

  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
  await seedSuperAdmin();
}

async function seedSuperAdmin() {
  const email = (process.env.SUPERADMIN_EMAIL || 'admin@splitwise.app').toLowerCase().trim();
  const password = process.env.SUPERADMIN_PASSWORD || 'admin123';
  const name = process.env.SUPERADMIN_NAME || 'Super Admin';

  const envFingerprint = crypto
    .createHash('sha256')
    .update(`${name}|${email}|${password}`)
    .digest('hex');

  const existing = await User.findOne({ role: 'superadmin' });
  if (!existing) {
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'superadmin',
      isActive: true,
      avatarColor: '#10b981',
    });
    await AppConfig.findOneAndUpdate(
      { key: 'superadmin_env_sync' },
      { value: envFingerprint },
      { upsert: true }
    );
    console.log(`Auto-created Superadmin -> Email: ${email}`);
    return;
  }

  // If .env superadmin credentials changed since last sync, update the superadmin account
  const syncDoc = await AppConfig.findOne({ key: 'superadmin_env_sync' });
  if (!syncDoc || syncDoc.value !== envFingerprint) {
    existing.name = name;
    existing.email = email;
    existing.password = await bcrypt.hash(password, 10);
    existing.isActive = true;
    await existing.save();

    await AppConfig.findOneAndUpdate(
      { key: 'superadmin_env_sync' },
      { value: envFingerprint },
      { upsert: true }
    );
    console.log(`Synced Superadmin credentials from .env -> Email: ${email}`);
  }
}
