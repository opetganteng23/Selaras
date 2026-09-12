require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const AdminUser = require('../server/models/AdminUser');

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'changeme';

  await mongoose.connect(process.env.MONGODB_URI);

  const existing = await AdminUser.findOne({ email });
  if (existing) {
    console.log('Admin dengan email tersebut sudah ada:', email);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await AdminUser.create({ email, passwordHash, role: 'admin' });

  console.log('Admin berhasil dibuat:', email);
  process.exit(0);
}

createAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
