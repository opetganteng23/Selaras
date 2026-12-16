require('dotenv').config();
// Must resolve mongoose from server/node_modules so this shares the same
// singleton connection as the AdminUser model, otherwise the model stays
// on a disconnected instance and every query hangs until it times out.
const mongoose = require('../server/node_modules/mongoose');
const bcrypt = require('../server/node_modules/bcryptjs');
const AdminUser = require('../server/models/AdminUser');

async function createAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || 'changeme';
  const name = process.env.ADMIN_NAME || 'Administrator';

  await mongoose.connect(process.env.MONGODB_URI);

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await AdminUser.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = 'admin';
    existing.isVerified = true;
    existing.isActive = true;
    await existing.save();
    console.log('Admin berhasil diperbarui:', email);
  } else {
    await AdminUser.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      isVerified: true,
      isActive: true,
    });
    console.log('Admin berhasil dibuat:', email);
  }

  process.exit(0);
}

createAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
