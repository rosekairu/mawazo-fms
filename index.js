const express = require('express');
const pool = require('./db');
require('dotenv').config();

const session = require('express-session');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'mawazo-fms-secret-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  res.redirect('/home');
}

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', './views');

// Public home page
app.get('/home', (req, res) => {
  res.render('home');
});

// Login page
app.get('/login', (req, res) => {
  if (req.session && req.session.user) return res.redirect('/');
  res.render('login', {});
});

// Login submit
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query(`SELECT * FROM staff_user WHERE email = $1`, [email]);
    if (result.rows.length === 0) {
      return res.render('login', { error: 'Invalid email or password' });
    }
    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.render('login', { error: 'Invalid email or password' });
    }
    req.session.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role
    };
    res.redirect('/');
  } catch (err) {
    res.render('login', { error: err.message });
  }
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/home');
});

// Dashboard
app.get('/', requireAuth, async (req, res) => {
  try {
    const activeF = await pool.query(`SELECT COUNT(*) FROM person WHERE status = 'fellow'`);
    const alumniC = await pool.query(`SELECT COUNT(*) FROM person WHERE status = 'alumni'`);
    const mentorC = await pool.query(`SELECT COUNT(*) FROM mentor`);
    const flagsC = await pool.query(`
      SELECT p.full_name, p.id as person_id, i.reason
      FROM intervention i
      JOIN person p ON p.id = i.person_id
      WHERE i.resolved = false
    `);
    const cohorts = await pool.query(`
      SELECT c.name, COUNT(f.id) as fellow_count
      FROM cohort c
      LEFT JOIN fellowship_record f ON f.cohort_id = c.id
      GROUP BY c.id, c.name
      ORDER BY c.start_date DESC
    `);
    const overdues = await pool.query(`
      SELECT COUNT(*) FROM milestone
      WHERE status = 'pending' AND due_date < CURRENT_DATE
    `);
    res.render('index', {
      stats: {
        active_fellows: activeF.rows[0].count,
        alumni: alumniC.rows[0].count,
        open_flags: parseInt(flagsC.rows.length) + parseInt(overdues.rows[0].count),
        mentors: mentorC.rows[0].count,
      },
      flags: flagsC.rows,
      cohorts: cohorts.rows,
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Fellows JSON API
app.get('/fellows', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, f.fellowship_status, f.pathway_chosen, c.name as cohort_name
      FROM person p
      LEFT JOIN fellowship_record f ON f.person_id = p.id
      LEFT JOIN cohort c ON c.id = f.cohort_id
      WHERE p.status = 'fellow'
      ORDER BY p.full_name
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add fellow form
app.get('/fellows/new', requireAuth, async (req, res) => {
  const cohorts = await pool.query(`SELECT id, name FROM cohort ORDER BY start_date DESC`);
  res.render('fellow_new', { cohorts: cohorts.rows });
});

// Add fellow submit
app.post('/fellows/new', requireAuth, async (req, res) => {
  const { full_name, email, phone, nationality, country_of_residence, gender,
    thematic_area, cohort_id, onboarding_date, application_date, selection_date, notes } = req.body;
  try {
    const personResult = await pool.query(`
      INSERT INTO person (full_name, email, phone, nationality, country_of_residence, gender, thematic_area, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'fellow') RETURNING id
    `, [full_name, email, phone || null, nationality || null, country_of_residence || null, gender || null, thematic_area]);
    const personId = personResult.rows[0].id;
    await pool.query(`
      INSERT INTO fellowship_record (person_id, cohort_id, application_date, selection_date, onboarding_date, fellowship_status, notes)
      VALUES ($1, $2, $3, $4, $5, 'active', $6)
    `, [personId, cohort_id, application_date || null, selection_date || null, onboarding_date, notes || null]);
    const cohorts = await pool.query(`SELECT id, name FROM cohort ORDER BY start_date DESC`);
    res.render('fellow_new', { success: true, newId: personId, cohorts: cohorts.rows });
  } catch (err) {
    const cohorts = await pool.query(`SELECT id, name FROM cohort ORDER BY start_date DESC`);
    res.render('fellow_new', { error: err.message, form: req.body, cohorts: cohorts.rows });
  }
});

// Fellow JSON
app.get('/fellows/:id/json', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const person = await pool.query(
      `SELECT p.*, f.*, c.name as cohort_name FROM person p
       LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    const milestones = await pool.query(`SELECT * FROM milestone WHERE person_id = $1 ORDER BY due_date`, [id]);
    const mentorship = await pool.query(
      `SELECT mr.*, m.full_name as mentor_name, m.thematic_area as mentor_thematic_area
       FROM mentorship_relationship mr LEFT JOIN mentor m ON m.id = mr.mentor_id
       WHERE mr.fellow_id = $1 ORDER BY mr.start_date DESC`, [id]
    );
    const sessions = await pool.query(
      `SELECT ms.* FROM mentorship_session ms
       JOIN mentorship_relationship mr ON mr.id = ms.relationship_id
       WHERE mr.fellow_id = $1 ORDER BY ms.session_date DESC`, [id]
    );
    const learning = await pool.query(`SELECT * FROM learning_activity WHERE person_id = $1 ORDER BY last_synced DESC`, [id]);
    const interventions = await pool.query(`SELECT * FROM intervention WHERE person_id = $1 ORDER BY date_raised DESC`, [id]);
    res.json({ profile: person.rows[0], milestones: milestones.rows, mentorship: mentorship.rows, sessions: sessions.rows, learning: learning.rows, interventions: interventions.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edit fellow form
app.get('/fellows/:id/edit', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT p.*, f.fellowship_status, f.pathway_chosen, f.graduation_date,
        f.notes, f.onboarding_date, c.name as cohort_name
       FROM person p LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    res.render('fellow_edit', { fellow: result.rows[0] });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Edit fellow submit
app.post('/fellows/:id/edit', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { full_name, email, phone, nationality, country_of_residence, gender,
    thematic_area, fellowship_status, pathway_chosen, mlex_user_id, graduation_date, notes } = req.body;
  try {
    await pool.query(`
      UPDATE person SET full_name=$1, email=$2, phone=$3, nationality=$4,
        country_of_residence=$5, gender=$6, thematic_area=$7, mlex_user_id=$8 WHERE id=$9
    `, [full_name, email, phone || null, nationality || null, country_of_residence || null, gender || null, thematic_area, mlex_user_id || null, id]);
    await pool.query(`
      UPDATE fellowship_record SET fellowship_status=$1, pathway_chosen=$2, graduation_date=$3, notes=$4 WHERE person_id=$5
    `, [fellowship_status, pathway_chosen || null, graduation_date || null, notes || null, id]);
    const result = await pool.query(
      `SELECT p.*, f.fellowship_status, f.pathway_chosen, f.graduation_date,
        f.notes, f.onboarding_date, c.name as cohort_name
       FROM person p LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    res.render('fellow_edit', { fellow: result.rows[0], success: true });
  } catch (err) {
    const result = await pool.query(
      `SELECT p.*, f.fellowship_status, f.pathway_chosen, f.graduation_date,
        f.notes, f.onboarding_date, c.name as cohort_name
       FROM person p LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    res.render('fellow_edit', { fellow: result.rows[0], error: err.message });
  }
});

// Log session form
app.get('/fellows/:id/sessions/new', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const person = await pool.query(
      `SELECT p.*, f.fellowship_status, c.name as cohort_name FROM person p
       LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    const relationship = await pool.query(
      `SELECT mr.*, m.full_name as mentor_name FROM mentorship_relationship mr
       JOIN mentor m ON m.id = mr.mentor_id
       WHERE mr.fellow_id = $1 AND mr.status = 'active' LIMIT 1`, [id]
    );
    res.render('session_new', { fellow: person.rows[0], relationship: relationship.rows[0] || null });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Raise intervention form
app.get('/fellows/:id/interventions/new', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const person = await pool.query(
      `SELECT p.*, f.fellowship_status, c.name as cohort_name FROM person p
       LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    res.render('intervention_new', { fellow: person.rows[0] });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Fellow profile view
app.get('/fellows/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const person = await pool.query(
      `SELECT p.*, f.fellowship_status, f.pathway_chosen, f.onboarding_date,
        f.graduation_date, f.notes, c.name as cohort_name
       FROM person p LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [id]
    );
    const milestones = await pool.query(`SELECT * FROM milestone WHERE person_id = $1 ORDER BY due_date`, [id]);
    const mentorship = await pool.query(
      `SELECT mr.*, m.full_name as mentor_name, m.thematic_area as mentor_thematic_area
       FROM mentorship_relationship mr LEFT JOIN mentor m ON m.id = mr.mentor_id
       WHERE mr.fellow_id = $1 ORDER BY mr.start_date DESC`, [id]
    );
    const sessions = await pool.query(
      `SELECT ms.* FROM mentorship_session ms
       JOIN mentorship_relationship mr ON mr.id = ms.relationship_id
       WHERE mr.fellow_id = $1 ORDER BY ms.session_date DESC`, [id]
    );
    const learning = await pool.query(`SELECT * FROM learning_activity WHERE person_id = $1 ORDER BY last_synced DESC`, [id]);
    const interventions = await pool.query(`SELECT * FROM intervention WHERE person_id = $1 ORDER BY date_raised DESC`, [id]);
    res.render('fellow', {
      fellow: person.rows[0],
      milestones: milestones.rows,
      mentorship: mentorship.rows,
      sessions: sessions.rows,
      learning: learning.rows,
      interventions: interventions.rows,
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Fellows list view
app.get('/fellows-view', requireAuth, async (req, res) => {
  try {
    const fellowsResult = await pool.query(`
      SELECT p.*, f.fellowship_status, f.pathway_chosen, c.name as cohort_name
      FROM person p LEFT JOIN fellowship_record f ON f.person_id = p.id
      LEFT JOIN cohort c ON c.id = f.cohort_id
      WHERE p.status = 'fellow' ORDER BY p.full_name
    `);
    const overdues = await pool.query(`
      SELECT p.full_name, p.id as person_id, m.milestone_type, m.due_date, 'milestone_overdue' as flag_type
      FROM milestone m JOIN person p ON p.id = m.person_id
      WHERE m.status = 'pending' AND m.due_date < CURRENT_DATE
    `);
    const interventions = await pool.query(`
      SELECT p.full_name, p.id as person_id, i.reason, i.date_raised, 'intervention_open' as flag_type
      FROM intervention i JOIN person p ON p.id = i.person_id WHERE i.resolved = false
    `);
    res.render('fellows', {
      fellows: fellowsResult.rows,
      flags: { milestone_overdues: overdues.rows, open_interventions: interventions.rows }
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Alumni view
app.get('/alumni-view', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, f.fellowship_status, f.pathway_chosen, f.graduation_date, c.name as cohort_name
      FROM person p LEFT JOIN fellowship_record f ON f.person_id = p.id
      LEFT JOIN cohort c ON c.id = f.cohort_id
      WHERE p.status = 'alumni' ORDER BY f.graduation_date DESC, p.full_name
    `);
    const cohorts = await pool.query(`
      SELECT DISTINCT c.name FROM cohort c
      JOIN fellowship_record f ON f.cohort_id = c.id
      JOIN person p ON p.id = f.person_id
      WHERE p.status = 'alumni' ORDER BY c.name DESC
    `);
    res.render('alumni', { alumni: result.rows, cohorts: cohorts.rows });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Mentors JSON
app.get('/mentors', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, COUNT(mr.id) FILTER (WHERE mr.status = 'active') as active_mentees
      FROM mentor m LEFT JOIN mentorship_relationship mr ON mr.mentor_id = m.id
      GROUP BY m.id ORDER BY m.full_name
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add mentor form
app.get('/mentors/new', requireAuth, (req, res) => {
  res.render('mentor_new', {});
});

// Add mentor submit
app.post('/mentors/new', requireAuth, async (req, res) => {
  const { full_name, email, thematic_area, max_mentees, bio } = req.body;
  try {
    await pool.query(`
      INSERT INTO mentor (full_name, email, thematic_area, max_mentees, bio, availability_status)
      VALUES ($1, $2, $3, $4, $5, 'available')
    `, [full_name, email, thematic_area, max_mentees || 3, bio || null]);
    res.render('mentor_new', { success: true });
  } catch (err) {
    res.render('mentor_new', { error: err.message, form: req.body });
  }
});

// Edit mentor form
app.get('/mentors/:id/edit', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`SELECT * FROM mentor WHERE id = $1`, [id]);
    res.render('mentor_edit', { mentor: result.rows[0] });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Edit mentor submit
app.post('/mentors/:id/edit', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { full_name, email, thematic_area, max_mentees, availability_status, bio } = req.body;
  try {
    await pool.query(`
      UPDATE mentor SET full_name=$1, email=$2, thematic_area=$3,
        max_mentees=$4, availability_status=$5, bio=$6 WHERE id=$7
    `, [full_name, email, thematic_area, max_mentees || 3, availability_status, bio || null, id]);
    const result = await pool.query(`SELECT * FROM mentor WHERE id = $1`, [id]);
    res.render('mentor_edit', { mentor: result.rows[0], success: true });
  } catch (err) {
    const result = await pool.query(`SELECT * FROM mentor WHERE id = $1`, [id]);
    res.render('mentor_edit', { mentor: result.rows[0], error: err.message });
  }
});

// Mentors view
app.get('/mentors-view', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*,
        COUNT(mr.id) FILTER (WHERE mr.status = 'active') as active_mentees,
        CASE WHEN COUNT(mr.id) FILTER (WHERE mr.status = 'active') >= m.max_mentees THEN 'at_capacity'
          ELSE 'available' END as computed_status
      FROM mentor m LEFT JOIN mentorship_relationship mr ON mr.mentor_id = m.id
      GROUP BY m.id ORDER BY m.full_name
    `);
    res.render('mentors', { mentors: result.rows });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Flags JSON
app.get('/flags', requireAuth, async (req, res) => {
  try {
    const overdues = await pool.query(`
      SELECT p.full_name, p.id as person_id, m.milestone_type, m.due_date, 'milestone_overdue' as flag_type
      FROM milestone m JOIN person p ON p.id = m.person_id
      WHERE m.status = 'pending' AND m.due_date < CURRENT_DATE
    `);
    const interventions = await pool.query(`
      SELECT p.full_name, p.id as person_id, i.reason, i.date_raised, 'intervention_open' as flag_type
      FROM intervention i JOIN person p ON p.id = i.person_id WHERE i.resolved = false
    `);
    res.json({ milestone_overdues: overdues.rows, open_interventions: interventions.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Flags view
app.get('/flags-view', requireAuth, async (req, res) => {
  try {
    const overdues = await pool.query(`
      SELECT p.full_name, p.id as person_id, m.milestone_type, m.due_date
      FROM milestone m JOIN person p ON p.id = m.person_id
      WHERE m.status = 'pending' AND m.due_date < CURRENT_DATE
    `);
    const interventions = await pool.query(`
      SELECT p.full_name, p.id as person_id, i.reason, i.date_raised, i.raised_by
      FROM intervention i JOIN person p ON p.id = i.person_id WHERE i.resolved = false
    `);
    res.render('flags', { overdues: overdues.rows, interventions: interventions.rows });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Log session submit
app.post('/sessions/new', requireAuth, async (req, res) => {
  const { fellow_id, relationship_id, session_date, duration_minutes,
    topics_covered, progress_notes, next_steps, logged_by } = req.body;
  try {
    await pool.query(`
      INSERT INTO mentorship_session (relationship_id, session_date, duration_minutes, topics_covered, progress_notes, next_steps, logged_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [relationship_id, session_date, duration_minutes, topics_covered, progress_notes || null, next_steps || null, logged_by]);
    const person = await pool.query(
      `SELECT p.*, f.fellowship_status, c.name as cohort_name FROM person p
       LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [fellow_id]
    );
    const relationship = await pool.query(
      `SELECT mr.*, m.full_name as mentor_name FROM mentorship_relationship mr
       JOIN mentor m ON m.id = mr.mentor_id
       WHERE mr.fellow_id = $1 AND mr.status = 'active' LIMIT 1`, [fellow_id]
    );
    res.render('session_new', { fellow: person.rows[0], relationship: relationship.rows[0] || null, success: true });
  } catch (err) {
    const person = await pool.query(`SELECT * FROM person WHERE id = $1`, [fellow_id]);
    const relationship = await pool.query(
      `SELECT mr.*, m.full_name as mentor_name FROM mentorship_relationship mr
       JOIN mentor m ON m.id = mr.mentor_id
       WHERE mr.fellow_id = $1 AND mr.status = 'active' LIMIT 1`, [fellow_id]
    );
    res.render('session_new', { fellow: person.rows[0], relationship: relationship.rows[0] || null, error: err.message, form: req.body });
  }
});

// Raise intervention submit
app.post('/interventions/new', requireAuth, async (req, res) => {
  const { fellow_id, raised_by, date_raised, reason, action_taken } = req.body;
  try {
    await pool.query(`
      INSERT INTO intervention (person_id, raised_by, date_raised, reason, action_taken, resolved)
      VALUES ($1, $2, $3, $4, $5, false)
    `, [fellow_id, raised_by, date_raised, reason, action_taken || null]);
    const person = await pool.query(
      `SELECT p.*, f.fellowship_status, c.name as cohort_name FROM person p
       LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [fellow_id]
    );
    res.render('intervention_new', { fellow: person.rows[0], success: true });
  } catch (err) {
    const person = await pool.query(
      `SELECT p.*, f.fellowship_status, c.name as cohort_name FROM person p
       LEFT JOIN fellowship_record f ON f.person_id = p.id
       LEFT JOIN cohort c ON c.id = f.cohort_id WHERE p.id = $1`, [fellow_id]
    );
    res.render('intervention_new', { fellow: person.rows[0], error: err.message, form: req.body });
  }
});

app.listen(PORT, () => {
  console.log(`Mawazo FMS running on port ${PORT}`);
});