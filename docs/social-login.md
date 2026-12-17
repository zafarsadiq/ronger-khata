# Google and Facebook login

The custom sticker page opens a login modal when a signed-out visitor clicks "Add to cart".

## Setup
1. Google Cloud Console: create a Web OAuth client. Redirect URI: `<storefront>/auth/google/callback`.
2. Meta for Developers: add Facebook Login to an app. Redirect URI: `<storefront>/auth/facebook/callback`.
   The app needs the `email` permission, a privacy policy URL, and must be live for public users.
3. `apps/backend/.env`: set the `GOOGLE_*` and `FACEBOOK_*` values from `.env.template`.
4. `apps/storefront/.env.local`: `SOCIAL_LOGIN=google,facebook`
5. Restart both apps.

Use the same host in the browser and in the callback URLs (`www` and non-`www` differ).

## Behaviour
- A social sign-in whose email already belongs to a password account is refused with a message.
  Accounts are not linked automatically.
- A Facebook account without an email cannot sign up.
- Admin users can only use email and password.
