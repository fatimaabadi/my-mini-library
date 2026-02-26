-- =============================================================================
-- Migration: Allow all users to checkout/checkin + email/password auth users
-- =============================================================================
-- Applied: 2026-02-26
-- =============================================================================

-- 1. Allow all authenticated users to checkout/checkin books
CREATE POLICY "Authenticated users can checkout/checkin books"
  ON books FOR UPDATE
  USING (auth.uid() IS NOT NULL);

-- 2. Test users created via auth.users INSERT (admin@minilib.com, member@minilib.com)
--    with corresponding profiles rows and auth.identities entries.
