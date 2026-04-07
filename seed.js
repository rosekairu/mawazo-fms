const pool = require('./db');

async function seed() {
  try {
    // Cohorts
    await pool.query(`
      INSERT INTO cohort (name, start_date, end_date, pathway) VALUES
      ('Cohort 2018', '2018-08-01', '2019-07-31', 'Research Leadership'),
      ('Cohort 2021', '2021-08-01', '2022-07-31', 'Research Leadership'),
      ('Cohort 2023', '2023-08-01', '2024-07-31', 'Research Leadership'),
      ('Cohort 2025', '2025-08-01', '2026-07-31', 'Research Leadership')
    `);

    // People
    await pool.query(`
      INSERT INTO person (full_name, email, phone, nationality, country_of_residence, gender, thematic_area, status) VALUES
      ('Amara Diallo', 'amara.diallo@email.com', '+221 77 123 4567', 'Senegalese', 'Senegal', 'Female', 'Climate Change & Environment', 'alumni'),
      ('Zainab Traore', 'zainab.traore@email.com', '+226 70 123 4567', 'Burkinabe', 'Burkina Faso', 'Female', 'Agricultural Innovation', 'alumni'),
      ('Wanjiku Kamau', 'wanjiku.kamau@email.com', '+254 712 345 678', 'Kenyan', 'Kenya', 'Female', 'Public Health', 'alumni'),
      ('Ama Owusu', 'ama.owusu@email.com', '+233 24 123 4567', 'Ghanaian', 'Ghana', 'Female', 'Education Policy', 'alumni'),
      ('Fatima Al-Hassan', 'fatima.alhassan@email.com', '+234 801 234 5678', 'Nigerian', 'Nigeria', 'Female', 'Public Health', 'alumni'),
      ('Naledi Dlamini', 'naledi.dlamini@email.com', '+27 71 234 5678', 'South African', 'South Africa', 'Female', 'Agricultural Innovation', 'alumni'),
      ('Aissatou Bah', 'aissatou.bah@email.com', '+224 62 123 4567', 'Guinean', 'Guinea', 'Female', 'Climate Change & Environment', 'alumni'),
      ('Mercy Atieno', 'mercy.atieno@email.com', '+254 722 345 678', 'Kenyan', 'Kenya', 'Female', 'Education Policy', 'alumni'),
      ('Chioma Okonkwo', 'chioma.okonkwo@email.com', '+234 802 345 6789', 'Nigerian', 'Nigeria', 'Female', 'Public Health', 'fellow'),
      ('Imane Bouazza', 'imane.bouazza@email.com', '+212 61 123 4567', 'Moroccan', 'Morocco', 'Female', 'Climate Change & Environment', 'fellow'),
      ('Grace Akello', 'grace.akello@email.com', '+256 772 123 456', 'Ugandan', 'Uganda', 'Female', 'Agricultural Innovation', 'fellow'),
      ('Rania Mahmoud', 'rania.mahmoud@email.com', '+20 10 1234 5678', 'Egyptian', 'Egypt', 'Female', 'Education Policy', 'fellow'),
      ('Sylvie Ndikumana', 'sylvie.ndikumana@email.com', '+257 79 123 456', 'Burundian', 'Burundi', 'Female', 'Public Health', 'fellow')
    `);

    const people = await pool.query(`SELECT id, email FROM person ORDER BY created_at`);
    const p = people.rows;

    const cohorts = await pool.query(`SELECT id FROM cohort ORDER BY start_date`);
    const [c2018, c2021, c2023, c2025] = cohorts.rows.map(r => r.id);

    // Fellowship records — Cohort 2018
    await pool.query(`
      INSERT INTO fellowship_record (person_id, cohort_id, application_date, selection_date, onboarding_date, graduation_date, fellowship_status, pathway_chosen) VALUES
      ($1, $2, '2018-02-01', '2018-05-01', '2018-08-01', '2019-07-31', 'graduated', 'academic'),
      ($3, $2, '2018-02-01', '2018-05-01', '2018-08-01', '2019-07-31', 'graduated', 'innovation')
    `, [p[0].id, c2018, p[1].id]);

    // Fellowship records — Cohort 2021
    await pool.query(`
      INSERT INTO fellowship_record (person_id, cohort_id, application_date, selection_date, onboarding_date, graduation_date, fellowship_status, pathway_chosen) VALUES
      ($1, $2, '2021-02-01', '2021-05-01', '2021-08-01', '2022-07-31', 'graduated', 'policy'),
      ($3, $2, '2021-02-01', '2021-05-01', '2021-08-01', '2022-07-31', 'graduated', 'academic'),
      ($4, $2, '2021-02-01', '2021-05-01', '2021-08-01', '2022-07-31', 'graduated', 'policy')
    `, [p[2].id, c2021, p[3].id, p[4].id]);

    // Fellowship records — Cohort 2023
    await pool.query(`
      INSERT INTO fellowship_record (person_id, cohort_id, application_date, selection_date, onboarding_date, graduation_date, fellowship_status, pathway_chosen) VALUES
      ($1, $2, '2023-02-01', '2023-05-01', '2023-08-01', '2024-07-31', 'graduated', 'academic'),
      ($3, $2, '2023-02-01', '2023-05-01', '2023-08-01', '2024-07-31', 'graduated', 'policy'),
      ($4, $2, '2023-02-01', '2023-05-01', '2023-08-01', '2024-07-31', 'graduated', 'innovation')
    `, [p[5].id, c2023, p[6].id, p[7].id]);

    // Fellowship records — Cohort 2025
    await pool.query(`
      INSERT INTO fellowship_record (person_id, cohort_id, application_date, selection_date, onboarding_date, fellowship_status) VALUES
      ($1, $2, '2025-02-01', '2025-05-01', '2025-08-01', 'active'),
      ($3, $2, '2025-02-01', '2025-05-01', '2025-08-01', 'active'),
      ($4, $2, '2025-02-01', '2025-05-01', '2025-08-01', 'active'),
      ($5, $2, '2025-02-01', '2025-05-01', '2025-08-01', 'active'),
      ($6, $2, '2025-02-01', '2025-05-01', '2025-08-01', 'active')
    `, [p[8].id, c2025, p[9].id, p[10].id, p[11].id, p[12].id]);

    // Mentors
    await pool.query(`
      INSERT INTO mentor (full_name, email, thematic_area, bio, availability_status, max_mentees) VALUES
      ('Dr. Kofi Mensah', 'kofi.mensah@university.edu', 'Climate Change & Environment', 'Associate Professor at University of Ghana with 15 years experience in climate policy research.', 'available', 3),
      ('Prof. Aisha Bello', 'aisha.bello@research.org', 'Public Health', 'Senior researcher at African Institute of Public Health. Published 40+ peer-reviewed papers.', 'available', 2),
      ('Dr. Samuel Oduya', 'samuel.oduya@policy.org', 'Education Policy', 'Former Ministry of Education advisor, now leading education research at Kenya Policy Institute.', 'at_capacity', 3),
      ('Prof. Lindiwe Dube', 'lindiwe.dube@agri.ac.za', 'Agricultural Innovation', 'Professor of Agricultural Sciences at University of Pretoria. Focus on smallholder farming.', 'available', 3),
      ('Dr. Fatou Sow', 'fatou.sow@dakar.edu', 'Public Health', 'Epidemiologist and public health researcher based at University of Dakar.', 'available', 3)
    `);

    const mentors = await pool.query(`SELECT id FROM mentor ORDER BY created_at`);
    const [m1, m2, m3, m4, m5] = mentors.rows.map(r => r.id);

    // Mentorship relationships — Cohort 2025
    await pool.query(`
      INSERT INTO mentorship_relationship (fellow_id, mentor_id, start_date, status, meeting_frequency_agreed) VALUES
      ($1, $2, '2025-09-01', 'active', 'monthly'),
      ($3, $4, '2025-09-01', 'active', 'biweekly'),
      ($5, $6, '2025-09-01', 'active', 'monthly'),
      ($7, $8, '2025-09-01', 'active', 'monthly'),
      ($9, $10, '2025-09-01', 'active', 'biweekly')
    `, [p[8].id, m1, p[9].id, m2, p[10].id, m4, p[11].id, m3, p[12].id, m5]);

    // Fellowship record IDs for cohort 2025
    const fr = await pool.query(`
      SELECT id, person_id FROM fellowship_record WHERE cohort_id = $1 ORDER BY created_at
    `, [c2025]);
    const f = fr.rows;

    // Milestones
    const milestones = [
      [f[0].person_id, f[0].id, 'proposal_submitted', '2025-10-01', '2025-09-28', 'completed', 'Submitted ahead of schedule'],
      [f[0].person_id, f[0].id, 'proposal_approved', '2025-11-01', null, 'overdue', 'Awaiting supervisor sign-off'],
      [f[1].person_id, f[1].id, 'proposal_submitted', '2025-10-01', '2025-10-03', 'completed', null],
      [f[1].person_id, f[1].id, 'proposal_approved', '2025-11-01', '2025-11-10', 'completed', null],
      [f[1].person_id, f[1].id, 'fieldwork', '2026-03-01', null, 'pending', null],
      [f[2].person_id, f[2].id, 'proposal_submitted', '2025-10-01', null, 'overdue', 'Fellow requested extension due to supervisor change'],
      [f[3].person_id, f[3].id, 'proposal_submitted', '2025-10-01', '2025-10-01', 'completed', null],
      [f[3].person_id, f[3].id, 'proposal_approved', '2025-11-01', '2025-11-15', 'completed', null],
      [f[4].person_id, f[4].id, 'proposal_submitted', '2025-10-01', null, 'overdue', 'No response from fellow in 3 weeks'],
    ];

    for (const m of milestones) {
      await pool.query(`
        INSERT INTO milestone (person_id, fellowship_id, milestone_type, due_date, completed_date, status, notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, m);
    }

    // Mentorship sessions
    const rels = await pool.query(`SELECT id FROM mentorship_relationship ORDER BY created_at`);
    const [r1, r2, r3, r4, r5] = rels.rows.map(r => r.id);

    const sessions = [
      [r1, '2025-09-15', 60, 'Research methodology and proposal planning', 'Fellow has strong foundation, clear on direction', 'Finalise proposal draft', 'Networks Lead'],
      [r1, '2025-10-20', 45, 'Proposal review before submission', 'Well structured, minor language edits needed', 'Submit to supervisor', 'Networks Lead'],
      [r2, '2025-09-20', 60, 'Research focus and ILP alignment', 'Highly motivated, clear goals', 'Define data collection tools', 'Networks Lead'],
      [r2, '2025-10-25', 60, 'Proposal feedback and revision', 'Strong proposal, approved by mentor', 'Submit for university approval', 'Networks Lead'],
      [r2, '2025-12-10', 45, 'Fieldwork planning session', 'Good progress, logistics being mapped', 'Confirm fieldwork site by January', 'Networks Lead'],
      [r3, '2025-09-18', 60, 'ILP planning and research context', 'Fellow facing challenges with supervisor', 'L&G Lead to follow up', 'Networks Lead'],
      [r4, '2025-09-22', 60, 'Research design session', 'Clear research question, methodology solid', 'Begin literature review', 'Networks Lead'],
      [r4, '2025-11-05', 45, 'Proposal review', 'Excellent proposal, approved at first review', 'Plan fieldwork timeline', 'Networks Lead'],
    ];

    for (const s of sessions) {
      await pool.query(`
        INSERT INTO mentorship_session (relationship_id, session_date, duration_minutes, topics_covered, progress_notes, next_steps, logged_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, s);
    }

    // Interventions
    await pool.query(`
      INSERT INTO intervention (person_id, raised_by, date_raised, reason, action_taken, resolved) VALUES
      ($1, 'L&G Lead', '2025-11-20', 'Proposal approval overdue — supervisor has not responded in 6 weeks', 'L&G Lead sent follow-up email. Fellow advised to escalate within university.', false),
      ($2, 'Networks Lead', '2025-10-10', 'Fellow reported supervisor conflict affecting research direction', 'Networks Lead connected fellow with academic advisor. Situation being monitored.', false),
      ($3, 'L&G Lead', '2025-11-01', 'No response from fellow for 3 weeks — emails and calls unanswered', 'DoP notified. Emergency contact attempted. Awaiting response.', false)
    `, [f[0].person_id, f[2].person_id, f[4].person_id]);

    // Learning activity
    const learning = [
      [p[8].id, 'Research Leadership Foundations', 'RL-001', 'completed', '2025-09-30', 88.5],
      [p[8].id, 'Academic Writing for Publication', 'AW-001', 'in_progress', null, null],
      [p[9].id, 'Research Leadership Foundations', 'RL-001', 'completed', '2025-09-30', 95.0],
      [p[9].id, 'Academic Writing for Publication', 'AW-001', 'completed', '2025-11-15', 91.0],
      [p[9].id, 'Fieldwork Methods and Ethics', 'FM-001', 'in_progress', null, null],
      [p[10].id, 'Research Leadership Foundations', 'RL-001', 'in_progress', null, null],
      [p[11].id, 'Research Leadership Foundations', 'RL-001', 'completed', '2025-09-30', 85.0],
      [p[11].id, 'Academic Writing for Publication', 'AW-001', 'completed', '2025-11-20', 88.0],
      [p[12].id, 'Research Leadership Foundations', 'RL-001', 'in_progress', null, null],
    ];

    for (const l of learning) {
      await pool.query(`
        INSERT INTO learning_activity (person_id, course_name, course_id, status, completion_date, score)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, l);
    }

    // Connects consent for some alumni
    await pool.query(`
      UPDATE person SET connects_opted_in = true, connects_consent_date = '2019-08-01'
      WHERE email IN ('amara.diallo@email.com', 'wanjiku.kamau@email.com', 'naledi.dlamini@email.com')
    `);

    console.log('Seed complete');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();