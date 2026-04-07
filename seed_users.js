const pool = require('./db');
const bcrypt = require('bcryptjs');

async function seedUsers() {
  try {
    const users = [
      { full_name: 'Ashley Muthaka', email: 'ashley@mawazo.org', password: 'mawazo2026', role: 'DoO' },
      { full_name: 'Digital Systems Officer', email: 'rose@mawazo.org', password: 'mawazo2026', role: 'DS Officer' },
    ];

    for (const user of users) {
      const hash = await bcrypt.hash(user.password, 10);
      await pool.query(`
        INSERT INTO staff_user (full_name, email, password_hash, role)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
      `, [user.full_name, user.email, hash, user.role]);
      console.log(`Created: ${user.email}`);
    }

    console.log('Done');
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

seedUsers();