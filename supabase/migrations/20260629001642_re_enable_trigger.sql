/*
# Re-enable handle_new_user trigger

1. Re-creates the trigger on_auth_user_created on auth.users
2. This trigger auto-creates a profile row when a new auth user is created
*/

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
