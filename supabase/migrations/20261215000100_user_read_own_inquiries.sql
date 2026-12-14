-- Allow authenticated users to view their own submitted mentor applications / inquiries
-- matched strictly by their authenticated profile email.
CREATE POLICY "Users can read own inquiries by email"
  ON public.inquiries FOR SELECT
  USING (
    auth.uid() IS NOT NULL
    AND LOWER(email) = LOWER(COALESCE((SELECT email FROM public.profiles WHERE id = auth.uid()), ''))
  );
