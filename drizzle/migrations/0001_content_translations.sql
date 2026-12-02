CREATE TABLE public.content_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table text NOT NULL,
  source_id uuid NOT NULL,
  language text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  source_hash text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_table, source_id, language)
);
COMMENT ON TABLE public.content_translations IS 'Translated copies of user-facing fields of content rows, keyed by original table + id + language. Originals are never modified.';
CREATE INDEX content_translations_lookup ON public.content_translations (language, source_table, source_id);

GRANT SELECT ON public.content_translations TO anon, authenticated;
GRANT ALL ON public.content_translations TO service_role;

ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Translations of shared content are readable"
ON public.content_translations FOR SELECT TO anon, authenticated
USING (source_table IN ('subjects','topics','learning_objectives','learning_contents','quizzes','questions','badges','challenges'));

CREATE TRIGGER content_translations_updated_at
BEFORE UPDATE ON public.content_translations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();