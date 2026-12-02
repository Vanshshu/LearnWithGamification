
-- ENUMS
CREATE TYPE public.app_role AS ENUM ('student','admin');
CREATE TYPE public.difficulty_level AS ENUM ('BEGINNER','INTERMEDIATE','ADVANCED');
CREATE TYPE public.content_source AS ENUM ('ADMIN','AI');
CREATE TYPE public.review_status AS ENUM ('DRAFT','PENDING','PUBLISHED','REJECTED');
CREATE TYPE public.question_type AS ENUM ('MCQ','TRUE_FALSE','SHORT_ANSWER');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_emoji TEXT NOT NULL DEFAULT '🦉',
  grade_level TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  current_difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ROLES
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY roles_select_own ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- new user bootstrap
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id,'student') ON CONFLICT DO NOTHING;
  INSERT INTO public.streaks (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

-- SETTINGS
CREATE TABLE public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_settings TO authenticated, anon;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY settings_read ON public.app_settings FOR SELECT USING (true);
CREATE POLICY settings_admin ON public.app_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.app_settings (key,value,description) VALUES
 ('adaptive_thresholds','{"reinforce_below":50,"practice_below":70,"maintain_below":90}','Score bands driving adaptive difficulty'),
 ('xp_rules','{"lesson":20,"quiz":30,"high_score_bonus":20,"daily_login":10,"challenge":50,"coins_per_100_xp":10}','XP and coin awards'),
 ('level_rules','{"xp_per_level":200}','XP needed per level');

-- SUBJECTS
CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '📘',
  color TEXT NOT NULL DEFAULT 'sky',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects TO authenticated;
GRANT SELECT ON public.subjects TO anon;
GRANT ALL ON public.subjects TO service_role;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY subjects_read ON public.subjects FOR SELECT USING (is_published OR public.has_role(auth.uid(),'admin'));
CREATE POLICY subjects_admin ON public.subjects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_subjects_updated BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- TOPICS
CREATE TABLE public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  prerequisites TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subject_id, slug)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.topics TO authenticated;
GRANT SELECT ON public.topics TO anon;
GRANT ALL ON public.topics TO service_role;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
CREATE POLICY topics_read ON public.topics FOR SELECT USING (is_published OR public.has_role(auth.uid(),'admin'));
CREATE POLICY topics_admin ON public.topics FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_topics_updated BEFORE UPDATE ON public.topics FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- LEARNING OBJECTIVES
CREATE TABLE public.learning_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.topics ON DELETE CASCADE,
  objective TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_objectives TO authenticated;
GRANT SELECT ON public.learning_objectives TO anon;
GRANT ALL ON public.learning_objectives TO service_role;
ALTER TABLE public.learning_objectives ENABLE ROW LEVEL SECURITY;
CREATE POLICY objectives_read ON public.learning_objectives FOR SELECT USING (true);
CREATE POLICY objectives_admin ON public.learning_objectives FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- LEARNING CONTENT
CREATE TABLE public.learning_contents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.topics ON DELETE CASCADE,
  objective_id UUID REFERENCES public.learning_objectives ON DELETE SET NULL,
  title TEXT NOT NULL,
  difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  sections JSONB NOT NULL DEFAULT '[]',
  summary TEXT NOT NULL DEFAULT '',
  key_points TEXT[] NOT NULL DEFAULT '{}',
  revision_notes TEXT NOT NULL DEFAULT '',
  estimated_minutes INTEGER NOT NULL DEFAULT 10,
  source public.content_source NOT NULL DEFAULT 'ADMIN',
  status public.review_status NOT NULL DEFAULT 'PUBLISHED',
  created_by UUID REFERENCES auth.users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_contents TO authenticated;
GRANT ALL ON public.learning_contents TO service_role;
ALTER TABLE public.learning_contents ENABLE ROW LEVEL SECURITY;
CREATE POLICY contents_read ON public.learning_contents FOR SELECT TO authenticated
  USING (status = 'PUBLISHED' OR created_by = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY contents_admin ON public.learning_contents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_contents_updated BEFORE UPDATE ON public.learning_contents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- QUIZZES
CREATE TABLE public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.topics ON DELETE CASCADE,
  title TEXT NOT NULL,
  difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  time_limit_seconds INTEGER NOT NULL DEFAULT 300,
  passing_score INTEGER NOT NULL DEFAULT 60,
  source public.content_source NOT NULL DEFAULT 'ADMIN',
  status public.review_status NOT NULL DEFAULT 'PUBLISHED',
  created_by UUID REFERENCES auth.users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quizzes TO authenticated;
GRANT ALL ON public.quizzes TO service_role;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
CREATE POLICY quizzes_read ON public.quizzes FOR SELECT TO authenticated
  USING (status = 'PUBLISHED' OR created_by = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY quizzes_admin ON public.quizzes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_quizzes_updated BEFORE UPDATE ON public.quizzes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- QUESTIONS (answers hidden from students via server-side grading)
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  question_type public.question_type NOT NULL DEFAULT 'MCQ',
  options TEXT[] NOT NULL DEFAULT '{}',
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  points INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questions TO authenticated;
GRANT ALL ON public.questions TO service_role;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY questions_admin ON public.questions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- QUIZ ATTEMPTS
CREATE TABLE public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES public.quizzes ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.topics ON DELETE CASCADE,
  score NUMERIC(5,2) NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 0,
  time_taken_seconds INTEGER NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.quiz_attempts TO authenticated;
GRANT ALL ON public.quiz_attempts TO service_role;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY attempts_own ON public.quiz_attempts FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.quiz_attempts ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions ON DELETE CASCADE,
  user_answer TEXT NOT NULL DEFAULT '',
  is_correct BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.attempt_answers TO authenticated;
GRANT ALL ON public.attempt_answers TO service_role;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY answers_own ON public.attempt_answers FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.quiz_attempts a WHERE a.id = attempt_id AND (a.user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));

-- PROGRESS
CREATE TABLE public.progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.topics ON DELETE CASCADE,
  lessons_completed INTEGER NOT NULL DEFAULT 0,
  quizzes_taken INTEGER NOT NULL DEFAULT 0,
  best_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  last_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  mastery NUMERIC(5,2) NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  current_difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  is_completed BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, topic_id)
);
GRANT SELECT, INSERT, UPDATE ON public.progress TO authenticated;
GRANT ALL ON public.progress TO service_role;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY progress_own ON public.progress FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- XP
CREATE TABLE public.xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  coins INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.xp_transactions TO authenticated;
GRANT ALL ON public.xp_transactions TO service_role;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY xp_own ON public.xp_transactions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- BADGES / ACHIEVEMENTS
CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '🏅',
  criteria JSONB NOT NULL DEFAULT '{}',
  xp_reward INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.badges TO authenticated;
GRANT ALL ON public.badges TO service_role;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY badges_read ON public.badges FOR SELECT TO authenticated USING (true);
CREATE POLICY badges_admin ON public.badges FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badges ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_id)
);
GRANT SELECT ON public.achievements TO authenticated;
GRANT ALL ON public.achievements TO service_role;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY achievements_own ON public.achievements FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- STREAKS
CREATE TABLE public.streaks (
  user_id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_active_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.streaks TO authenticated;
GRANT ALL ON public.streaks TO service_role;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
CREATE POLICY streaks_own ON public.streaks FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- CHALLENGES
CREATE TABLE public.challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  goal_type TEXT NOT NULL DEFAULT 'COMPLETE_LESSON',
  goal_count INTEGER NOT NULL DEFAULT 1,
  xp_reward INTEGER NOT NULL DEFAULT 50,
  coin_reward INTEGER NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.challenges TO authenticated;
GRANT ALL ON public.challenges TO service_role;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY challenges_read ON public.challenges FOR SELECT TO authenticated USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY challenges_admin ON public.challenges FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.challenge_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES public.challenges ON DELETE CASCADE,
  day DATE NOT NULL DEFAULT CURRENT_DATE,
  progress_count INTEGER NOT NULL DEFAULT 0,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id, day)
);
GRANT SELECT ON public.challenge_progress TO authenticated;
GRANT ALL ON public.challenge_progress TO service_role;
ALTER TABLE public.challenge_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY challenge_progress_own ON public.challenge_progress FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- RECOMMENDATIONS
CREATE TABLE public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  topic_id UUID REFERENCES public.topics ON DELETE CASCADE,
  action TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  difficulty public.difficulty_level NOT NULL DEFAULT 'BEGINNER',
  is_dismissed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.recommendations TO authenticated;
GRANT ALL ON public.recommendations TO service_role;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
CREATE POLICY recs_own ON public.recommendations FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY recs_update_own ON public.recommendations FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- AI INTERACTIONS
CREATE TABLE public.ai_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  topic_id UUID REFERENCES public.topics ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'TUTOR',
  question TEXT NOT NULL DEFAULT '',
  answer TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_interactions TO authenticated;
GRANT ALL ON public.ai_interactions TO service_role;
ALTER TABLE public.ai_interactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY ai_own ON public.ai_interactions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'INFO',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notif_own ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY notif_update_own ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- SEED SUBJECTS
INSERT INTO public.subjects (name,slug,description,icon,color,sort_order) VALUES
 ('Mathematics','mathematics','Numbers, algebra, geometry and more.','🔢','amber',1),
 ('Science','science','Understand the world around you.','🔬','emerald',2),
 ('English','english','Reading, grammar and communication.','📖','sky',3),
 ('Computer Science','computer-science','Computers, coding and logic.','💻','violet',4),
 ('General Knowledge','general-knowledge','Everyday awareness and current affairs.','🌏','rose',5);

INSERT INTO public.topics (subject_id,title,slug,description,difficulty,estimated_minutes,sort_order)
SELECT s.id, t.title, t.slug, t.description, t.diff::public.difficulty_level, t.mins, t.ord
FROM public.subjects s
JOIN (VALUES
 ('mathematics','Number System','number-system','Place value, integers, fractions and decimals.','BEGINNER',15,1),
 ('mathematics','Algebra','algebra','Variables, expressions and simple equations.','INTERMEDIATE',20,2),
 ('mathematics','Geometry','geometry','Shapes, angles, area and perimeter.','INTERMEDIATE',20,3),
 ('mathematics','Percentage','percentage','Percentages in daily life.','BEGINNER',15,4),
 ('mathematics','Probability','probability','Chance and likelihood of events.','ADVANCED',25,5),
 ('science','Living Things','living-things','Plants, animals and their needs.','BEGINNER',15,1),
 ('science','Force and Motion','force-and-motion','Push, pull, speed and friction.','INTERMEDIATE',20,2),
 ('science','Matter','matter','Solids, liquids, gases and changes.','BEGINNER',15,3),
 ('science','Human Body','human-body','Organs and body systems.','INTERMEDIATE',20,4),
 ('english','Grammar Basics','grammar-basics','Nouns, verbs and sentence building.','BEGINNER',15,1),
 ('english','Reading Comprehension','reading-comprehension','Understand and answer from a passage.','INTERMEDIATE',20,2),
 ('english','Vocabulary','vocabulary','Build useful everyday words.','BEGINNER',10,3),
 ('english','Writing Skills','writing-skills','Paragraphs, letters and essays.','ADVANCED',25,4),
 ('computer-science','Computer Basics','computer-basics','Parts of a computer and how it works.','BEGINNER',15,1),
 ('computer-science','Internet and Safety','internet-and-safety','Using the internet safely.','BEGINNER',15,2),
 ('computer-science','Introduction to Programming','intro-programming','Logic, steps and simple code.','INTERMEDIATE',25,3),
 ('general-knowledge','India at a Glance','india-at-a-glance','States, capitals and symbols.','BEGINNER',15,1),
 ('general-knowledge','Environment','environment','Nature, pollution and conservation.','BEGINNER',15,2),
 ('general-knowledge','Health and Hygiene','health-and-hygiene','Staying clean and healthy.','BEGINNER',10,3)
) AS t(subject_slug,title,slug,description,diff,mins,ord) ON t.subject_slug = s.slug;

INSERT INTO public.learning_objectives (topic_id, objective, sort_order)
SELECT tp.id, o.objective, o.ord FROM public.topics tp
JOIN (VALUES
 ('number-system','Understand place value and how numbers are built',1),
 ('number-system','Compare and order integers',2),
 ('number-system','Work with fractions and decimals',3),
 ('percentage','Convert between fractions, decimals and percentages',1),
 ('percentage','Find a percentage of a quantity',2),
 ('algebra','Understand variables and expressions',1),
 ('algebra','Solve simple linear equations',2),
 ('grammar-basics','Identify nouns, verbs and adjectives',1),
 ('grammar-basics','Build correct simple sentences',2),
 ('computer-basics','Name the main parts of a computer',1),
 ('computer-basics','Explain input, process and output',2)
) AS o(topic_slug,objective,ord) ON o.topic_slug = tp.slug;

-- SAMPLE LESSON + QUIZ for Number System
INSERT INTO public.learning_contents (topic_id,title,difficulty,sections,summary,key_points,revision_notes,estimated_minutes)
SELECT id,'Understanding the Number System','BEGINNER',
 '[{"heading":"What is a number system?","body":"A number system is a way of writing and naming numbers. We mostly use the decimal system, which uses ten digits: 0 to 9."},
   {"heading":"Place value","body":"In 4,382 the digit 4 means 4 thousands, 3 means 3 hundreds, 8 means 8 tens and 2 means 2 ones. The position of a digit decides its value."},
   {"heading":"Types of numbers","body":"Natural numbers (1,2,3...), whole numbers (0,1,2...), integers (...-2,-1,0,1,2...), fractions like 1/2 and decimals like 0.5."},
   {"heading":"Example","body":"Write 7/10 as a decimal. Since 7/10 means 7 parts out of 10, the answer is 0.7."}]'::jsonb,
 'Numbers are built from digits whose value depends on their place. Natural numbers, whole numbers, integers, fractions and decimals are all part of the number system.',
 ARRAY['Place value decides a digit''s worth','0 is a whole number but not a natural number','Fractions and decimals show parts of a whole'],
 'Revise: place value chart, comparing integers, converting simple fractions to decimals.',12
FROM public.topics WHERE slug='number-system';

WITH q AS (
  INSERT INTO public.quizzes (topic_id,title,difficulty,time_limit_seconds,passing_score)
  SELECT id,'Number System Practice Quiz','BEGINNER',300,60 FROM public.topics WHERE slug='number-system'
  RETURNING id
)
INSERT INTO public.questions (quiz_id,prompt,question_type,options,correct_answer,explanation,sort_order)
SELECT q.id, v.prompt, v.qtype::public.question_type, v.options, v.answer, v.explanation, v.ord FROM q,
(VALUES
 ('In the number 5,274, what is the place value of 2?','MCQ',ARRAY['2','20','200','2000'],'200','2 is in the hundreds place, so its value is 200.',1),
 ('Zero is a natural number.','TRUE_FALSE',ARRAY['True','False'],'False','Natural numbers start from 1. Zero is a whole number.',2),
 ('Write 3/4 as a decimal.','SHORT_ANSWER',ARRAY[]::text[],'0.75','3 divided by 4 equals 0.75.',3),
 ('Which number is the greatest?','MCQ',ARRAY['-5','0','-12','3'],'3','Positive numbers are always greater than zero and negatives.',4),
 ('Which of these is an integer?','MCQ',ARRAY['1/2','0.25','-7','2.5'],'-7','Integers are whole numbers including negatives.',5)
) AS v(prompt,qtype,options,answer,explanation,ord);

-- BADGES
INSERT INTO public.badges (code,name,description,icon,criteria,xp_reward) VALUES
 ('FIRST_LESSON','First Lesson','Completed your very first lesson.','🌱','{"type":"lessons","count":1}',10),
 ('TEN_LESSONS','10 Lessons Completed','Completed ten lessons.','📚','{"type":"lessons","count":10}',50),
 ('QUIZ_MASTER','Quiz Master','Passed five quizzes.','🧠','{"type":"quizzes_passed","count":5}',50),
 ('PERFECT_SCORE','Perfect Score','Scored 100% in a quiz.','💯','{"type":"perfect_score","count":1}',30),
 ('STREAK_7','7 Day Streak','Learned seven days in a row.','🔥','{"type":"streak","count":7}',70),
 ('FAST_LEARNER','Fast Learner','Finished a quiz in under two minutes with a passing score.','⚡','{"type":"fast_quiz","count":1}',20);

INSERT INTO public.challenges (title,description,goal_type,goal_count,xp_reward,coin_reward) VALUES
 ('Daily Learner','Complete 1 lesson today.','COMPLETE_LESSON',1,50,10),
 ('Quiz Warm-up','Attempt 1 quiz today.','COMPLETE_QUIZ',1,50,10);
