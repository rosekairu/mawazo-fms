CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE person (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(50),
  nationality VARCHAR(100),
  country_of_residence VARCHAR(100),
  gender VARCHAR(50),
  thematic_area VARCHAR(255),
  status VARCHAR(50) DEFAULT 'fellow',
  connects_opted_in BOOLEAN DEFAULT false,
  connects_consent_date TIMESTAMP,
  connects_id UUID,
  mlex_user_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE cohort (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  start_date DATE,
  end_date DATE,
  pathway VARCHAR(255)
);

CREATE TABLE fellowship_record (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id UUID REFERENCES person(id),
  cohort_id UUID REFERENCES cohort(id),
  application_date DATE,
  selection_date DATE,
  onboarding_date DATE,
  graduation_date DATE,
  fellowship_status VARCHAR(50) DEFAULT 'active',
  withdrawal_reason TEXT,
  ilp_document_url VARCHAR(500),
  ilp_last_reviewed DATE,
  pathway_chosen VARCHAR(100),
  notes TEXT
);

CREATE TABLE milestone (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id UUID REFERENCES person(id),
  fellowship_id UUID REFERENCES fellowship_record(id),
  milestone_type VARCHAR(100),
  due_date DATE,
  completed_date DATE,
  status VARCHAR(50) DEFAULT 'pending',
  notes TEXT
);

CREATE TABLE mentor (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  thematic_area VARCHAR(255),
  bio TEXT,
  availability_status VARCHAR(50) DEFAULT 'available',
  max_mentees INTEGER DEFAULT 3,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE mentorship_relationship (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fellow_id UUID REFERENCES person(id),
  mentor_id UUID REFERENCES mentor(id),
  start_date DATE,
  end_date DATE,
  status VARCHAR(50) DEFAULT 'active',
  change_request_reason TEXT,
  change_request_date TIMESTAMP,
  meeting_frequency_agreed VARCHAR(50)
);

CREATE TABLE mentorship_session (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  relationship_id UUID REFERENCES mentorship_relationship(id),
  session_date DATE,
  duration_minutes INTEGER,
  topics_covered TEXT,
  progress_notes TEXT,
  next_steps TEXT,
  logged_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE intervention (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id UUID REFERENCES person(id),
  raised_by VARCHAR(100),
  date_raised DATE DEFAULT CURRENT_DATE,
  reason TEXT,
  action_taken TEXT,
  resolved BOOLEAN DEFAULT false,
  resolved_date TIMESTAMP,
  outcome TEXT
);

CREATE TABLE learning_activity (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id UUID REFERENCES person(id),
  course_name VARCHAR(255),
  course_id VARCHAR(100),
  status VARCHAR(50),
  completion_date DATE,
  score FLOAT,
  last_synced TIMESTAMP DEFAULT NOW()
);