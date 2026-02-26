# Deployment Steps

## Prerequisites

Before deploying, ensure you have:
- **AWS CLI** configured with appropriate credentials
- **AWS Account** with access to Amplify, Lambda, and API Gateway
- **Supabase Project** created with Google OAuth configured
- **OpenAI API Key** with available credits
- **Node.js** (v18+) and **npm** installed

---

## Part 1: Supabase Setup

### Step 1: Create Supabase Project
1. Go to [supabase.com/dashboard](https://supabase.com/dashboard)
2. Create a new project
3. Note your **Project URL** and **Anon Key** from Settings → API

### Step 2: Run Database Schema
1. Go to SQL Editor in Supabase Dashboard
2. Paste and run the contents of `supabase/schema.sql`
3. This creates:
   - `profiles` table with RLS policies
   - `books` table with RLS policies
   - `get_my_role()` helper function
   - `updated_at` trigger on books

### Step 3: Configure Google OAuth
1. Go to Authentication → Providers → Google
2. Enable Google provider
3. Set up OAuth credentials in Google Cloud Console:
   - Create OAuth 2.0 Client ID
   - Add authorized redirect URI: `https://<your-supabase-project>.supabase.co/auth/v1/callback`
4. Enter Client ID and Client Secret in Supabase

### Step 4: Bootstrap Admin User
1. Sign in to the app for the first time (this creates a `profiles` row with `role = 'member'`)
2. Go to Supabase Dashboard → Table Editor → `profiles`
3. Find your row and update `role` to `admin`
   ```sql
   UPDATE profiles SET role = 'admin' WHERE id = '<YOUR_USER_UUID>';
   ```
4. Find your UUID in Authentication → Users

### Step 5: Fix RLS (If Needed)
If you encounter infinite recursion errors in RLS policies:
1. Run `supabase/migrate-fix-rls.sql` in the SQL Editor
2. This drops and recreates all policies using the `SECURITY DEFINER` helper function

---

## Part 2: Local Development

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment
Create `.env.local` in the project root:
```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>

OPENAI_API_KEY=<your-openai-api-key>
OPENAI_MODEL=gpt-4.1

# Empty for local dev (Vite proxy handles /api routing)
VITE_AI_API_URL=
```

### Step 3: Start Development Servers
```bash
npm run dev
```
This starts:
- **Vite dev server** on `http://localhost:8080` (frontend)
- **Express API server** on `http://localhost:3001` (AI backend)
- Vite proxies `/api` requests to the Express server

### Step 4: Verify
1. Open `http://localhost:8080`
2. Sign in with Google
3. Test book CRUD operations
4. Test AI summary generation

---

## Part 3: Deploy Frontend to AWS Amplify

### Step 1: Build the Frontend
```bash
npm run build
```
This creates a `dist/` directory with the production SPA bundle.

### Step 2: Create AWS Amplify App (First Time)
```bash
aws amplify create-app --name mini-library --platform WEB
```
Note the returned `appId`.

### Step 3: Configure SPA Rewrite Rules
The app needs SPA rewrite rules to handle client-side routing. Apply the rules from `amplify-rules.json`:

```bash
aws amplify update-app \
  --app-id <your-app-id> \
  --custom-rules '[{"source":"</^[^.]+$|\\.(?\!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>","target":"/index.html","status":"200"}]'
```

This ensures that all routes (e.g., `/books`, `/admin`) serve `index.html` instead of returning 404.

### Step 4: Create a Branch
```bash
aws amplify create-branch --app-id <your-app-id> --branch-name main
```

### Step 5: Create Deployment
```bash
aws amplify create-deployment --app-id <your-app-id> --branch-name main
```
This returns a `jobId` and `zipUploadUrl`.

### Step 6: Package and Upload
Create a ZIP of the `dist/` directory. You can use the included utility:
```bash
node create-zip.mjs
```
This creates `dist-deploy-fixed.zip`.

Upload the ZIP to the provided URL:
```bash
curl -T dist-deploy-fixed.zip "<zipUploadUrl>"
```

### Step 7: Start Deployment
```bash
aws amplify start-deployment --app-id <your-app-id> --branch-name main --job-id <jobId>
```

### Step 8: Set Environment Variables in Amplify
In the Amplify Console, set the following environment variables for the branch:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_AI_API_URL` (set to your API Gateway endpoint after Lambda deployment)

---

## Part 4: Deploy AI Backend to AWS Lambda

### Step 1: Package Lambda Function
```bash
cd lambda-ai
npm install
cd ..
```

Create a ZIP file containing `lambda-ai/index.mjs` and `lambda-ai/node_modules/`:
```bash
cd lambda-ai
zip -r ../lambda-ai-deploy.zip index.mjs node_modules/
cd ..
```

### Step 2: Create Lambda Function (First Time)
```bash
aws lambda create-function \
  --function-name library-ai-summarize \
  --runtime nodejs20.x \
  --handler index.handler \
  --zip-file fileb://lambda-ai-deploy.zip \
  --role arn:aws:iam::<account-id>:role/<lambda-execution-role> \
  --timeout 30 \
  --memory-size 256
```

### Step 3: Set Lambda Environment Variables
```bash
aws lambda update-function-configuration \
  --function-name library-ai-summarize \
  --environment "Variables={OPENAI_API_KEY=<your-key>,OPENAI_MODEL=gpt-4.1}"
```

### Step 4: Update Lambda Code (Subsequent Deploys)
```bash
aws lambda update-function-code \
  --function-name library-ai-summarize \
  --zip-file fileb://lambda-ai-deploy.zip
```

### Step 5: Create API Gateway
1. Go to API Gateway Console → Create API → HTTP API
2. Add integration: Lambda function `library-ai-summarize`
3. Configure route: `POST /api/ai/summarize`
4. Configure CORS:
   - Allow Origin: `*` (or your Amplify domain)
   - Allow Methods: `POST, OPTIONS`
   - Allow Headers: `Content-Type`
5. Deploy the API
6. Note the API endpoint URL

### Step 6: Update Frontend AI URL
Set `VITE_AI_API_URL` to the API Gateway endpoint URL in:
- `.env.local` (for local development pointing to production)
- Amplify environment variables (for production build)

Rebuild and redeploy the frontend if needed.

---

## Part 5: Post-Deployment Verification

### Checklist
- [ ] Frontend loads at Amplify URL
- [ ] Google OAuth login works (redirect URI must include Amplify domain in Supabase config)
- [ ] Books list loads from Supabase
- [ ] Book CRUD operations work (as admin/librarian)
- [ ] Checkout/checkin workflow works
- [ ] AI Summary button generates summary and tags
- [ ] AI summary persists after page reload
- [ ] Admin panel shows all users and allows role changes
- [ ] Members have read-only access (cannot see write actions)
- [ ] 404 page renders for unknown routes
- [ ] SPA routing works (direct navigation to `/books/123` doesn't 404)

### Security Checklist
- [ ] `OPENAI_API_KEY` is NOT in the client bundle (`dist/`)
- [ ] `.env.local` is gitignored
- [ ] Supabase RLS policies are active on both tables
- [ ] Rate limiting is active on the AI endpoint
- [ ] Google OAuth redirect URIs are restricted to your domains

---

## Part 6: Updating an Existing Deployment

### Frontend Update
```bash
# 1. Build
npm run build

# 2. Create new deployment
aws amplify create-deployment --app-id <app-id> --branch-name main

# 3. Package
node create-zip.mjs

# 4. Upload
curl -T dist-deploy-fixed.zip "<new-zipUploadUrl>"

# 5. Deploy
aws amplify start-deployment --app-id <app-id> --branch-name main --job-id <new-jobId>
```

### Lambda Update
```bash
# 1. Repackage
cd lambda-ai && zip -r ../lambda-ai-deploy.zip index.mjs node_modules/ && cd ..

# 2. Update
aws lambda update-function-code \
  --function-name library-ai-summarize \
  --zip-file fileb://lambda-ai-deploy.zip
```

### Database Migration
1. Write your SQL migration
2. Run it in Supabase Dashboard → SQL Editor
3. Test with a non-admin user to verify RLS policies

---

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| Blank page on Amplify | Missing SPA rewrite rules | Apply `amplify-rules.json` custom rules |
| Google login fails | Missing redirect URI | Add Amplify URL to Supabase Auth → Google → Redirect URIs |
| AI Summary returns 503 | Missing `OPENAI_API_KEY` on Lambda | Set environment variable in Lambda config |
| AI Summary returns 429 | OpenAI quota exhausted | Add credits at platform.openai.com/billing |
| RLS infinite recursion | Missing `get_my_role()` function | Run `supabase/migrate-fix-rls.sql` |
| Profile not created | RLS blocking insert | Ensure "Users can insert own profile" policy exists |
| CORS error on AI endpoint | API Gateway CORS not configured | Add CORS headers in API Gateway settings |
| Books not loading | Supabase URL/key mismatch | Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` |
