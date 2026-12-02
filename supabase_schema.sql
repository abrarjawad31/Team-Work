-- Run this SQL in your Supabase project's SQL Editor (Dashboard -> SQL Editor -> New Query)

-- 1. Profiles table (linked 1:1 with Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  department TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Automatically create a profile row whenever a new employee registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, department)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(TRIM(NEW.raw_user_meta_data->>'department'), '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Tasks (Projects) table
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'stuck', 'done')),
  due_date DATE NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ NULL
);

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS due_date DATE NULL;

-- 3. Task Assignees (Many-to-Many: employees appointed to a task/project)
CREATE TABLE IF NOT EXISTS public.task_assignees (
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (task_id, employee_id)
);

-- 4. Subtasks table (added by appointed employees inside a task)
CREATE TABLE IF NOT EXISTS public.subtasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'stuck', 'done')),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ NULL
);

-- 5. Subtask Attachments table (documents, images, PDFs, Word files)
CREATE TABLE IF NOT EXISTS public.subtask_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subtask_id UUID NOT NULL REFERENCES public.subtasks(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT DEFAULT '',
  file_size BIGINT DEFAULT 0,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Keep updated_at fresh automatically
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tasks_set_updated_at ON public.tasks;
CREATE TRIGGER tasks_set_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS subtasks_set_updated_at ON public.subtasks;
CREATE TRIGGER subtasks_set_updated_at
  BEFORE UPDATE ON public.subtasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Grant schema & table permissions to Supabase roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_assignees TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subtasks TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.subtask_attachments TO authenticated;

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtask_attachments ENABLE ROW LEVEL SECURITY;

-- Policies: All authenticated employees can view everyone's work and collaborate
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Authenticated users can view all tasks" ON public.tasks;
CREATE POLICY "Authenticated users can view all tasks"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create tasks" ON public.tasks;
CREATE POLICY "Authenticated users can create tasks"
  ON public.tasks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Authenticated users can update tasks" ON public.tasks;
DROP POLICY IF EXISTS "Appointed employees or creator can update tasks" ON public.tasks;
CREATE POLICY "Appointed employees or creator can update tasks"
  ON public.tasks FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM public.task_assignees ta
      WHERE ta.task_id = tasks.id AND ta.employee_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Creators can delete tasks" ON public.tasks;
CREATE POLICY "Creators can delete tasks"
  ON public.tasks FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Authenticated users can view task assignees" ON public.task_assignees;
CREATE POLICY "Authenticated users can view task assignees"
  ON public.task_assignees FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can assign employees" ON public.task_assignees;
DROP POLICY IF EXISTS "Creators can assign employees" ON public.task_assignees;
CREATE POLICY "Creators can assign employees"
  ON public.task_assignees FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_assignees.task_id AND t.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users can remove assignees" ON public.task_assignees;
DROP POLICY IF EXISTS "Creators can remove assignees" ON public.task_assignees;
CREATE POLICY "Creators can remove assignees"
  ON public.task_assignees FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_assignees.task_id AND t.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users can view all subtasks" ON public.subtasks;
CREATE POLICY "Authenticated users can view all subtasks"
  ON public.subtasks FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Appointed employees or creator can add subtasks" ON public.subtasks;
CREATE POLICY "Appointed employees or creator can add subtasks"
  ON public.subtasks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.task_assignees ta
      WHERE ta.task_id = subtasks.task_id AND ta.employee_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = subtasks.task_id AND t.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users can update subtasks" ON public.subtasks;
DROP POLICY IF EXISTS "Assigned employee can update own subtasks" ON public.subtasks;
CREATE POLICY "Assigned employee can update own subtasks"
  ON public.subtasks FOR UPDATE
  TO authenticated
  USING (auth.uid() = assigned_to OR auth.uid() = created_by);

DROP POLICY IF EXISTS "Authenticated users can delete subtasks" ON public.subtasks;
DROP POLICY IF EXISTS "Assigned employee can delete own subtasks" ON public.subtasks;
CREATE POLICY "Assigned employee can delete own subtasks"
  ON public.subtasks FOR DELETE
  TO authenticated
  USING (auth.uid() = assigned_to OR auth.uid() = created_by);

-- Subtask attachments policies
DROP POLICY IF EXISTS "Authenticated users can view subtask attachments" ON public.subtask_attachments;
CREATE POLICY "Authenticated users can view subtask attachments"
  ON public.subtask_attachments FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Subtask owner can add attachments" ON public.subtask_attachments;
CREATE POLICY "Subtask owner can add attachments"
  ON public.subtask_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = uploaded_by
    AND EXISTS (
      SELECT 1 FROM public.subtasks s
      WHERE s.id = subtask_attachments.subtask_id
        AND (s.assigned_to = auth.uid() OR s.created_by = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Uploader can delete own attachments" ON public.subtask_attachments;
CREATE POLICY "Uploader can delete own attachments"
  ON public.subtask_attachments FOR DELETE
  TO authenticated
  USING (auth.uid() = uploaded_by);

-- Storage bucket for subtask files (images, PDFs, Word docs, etc.)
INSERT INTO storage.buckets (id, name, public)
VALUES ('subtask-files', 'subtask-files', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can view subtask files" ON storage.objects;
CREATE POLICY "Authenticated users can view subtask files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'subtask-files');

DROP POLICY IF EXISTS "Authenticated users can upload subtask files" ON storage.objects;
CREATE POLICY "Authenticated users can upload subtask files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'subtask-files');

DROP POLICY IF EXISTS "Users can delete own subtask files" ON storage.objects;
CREATE POLICY "Users can delete own subtask files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'subtask-files' AND owner = auth.uid());
