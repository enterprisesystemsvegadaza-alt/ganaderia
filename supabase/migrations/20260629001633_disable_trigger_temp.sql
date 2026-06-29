/*
# Temporarily disable handle_new_user trigger

1. Drops the trigger on_auth_user_created to allow manual user creation via Admin API
2. The trigger will be re-enabled after the admin user is created
*/

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
