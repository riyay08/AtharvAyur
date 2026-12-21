# Deploy frontend and backend to AWS

This repository is already wired for a **practical split**:

| Piece | Where it runs | How it deploys |
|--------|----------------|----------------|
| **Frontend** (Vite static build) | **S3** (optionally **CloudFront**) | GitHub Actions **`frontend`** job — uploads **`dist/`** to S3; CloudFront invalidation runs **only** if **`CLOUDFRONT_FRONTEND_ID`** is set (omit for S3 static website hosting). |
| **Backend** (FastAPI + Postgres) | **EC2** (Docker) | Job **`backend`** runs **only** if **`EC2_HOST`** is set — SSH, `git pull`, `docker compose -f docker-compose.aws.yml`. |

### Fast path: Terraform bootstrap

To provision **EC2 + Elastic IP + GitHub Actions OIDC role scoped to your S3 bucket**, use Terraform in **[`infra/terraform/README.md`](../infra/terraform/README.md)** on your workstation (needs **your** AWS credentials).

You cannot operate your AWS/GitHub credentials from Cursor. Follow Terraform + the checklist once; afterward **every push to `main`** can deploy (frontend anytime; backend once **`EC2_HOST`** / **`EC2_SSH_KEY`** exist).

---

## 1. What you need in AWS

1. **EC2 instance** (e.g. Amazon Linux 2023 or Ubuntu 22.04), **public IP or Elastic IP**, in a **VPC** with a security group that allows:
   - **TCP 22** — SSH from *somewhere* GitHub Actions can reach.  
     GitHub-hosted runners use [changing IP ranges](https://api.github.com/meta) (`actions` in the JSON). For a first setup, many teams temporarily allow `0.0.0.0/0` on port 22 **only** with key-based auth, then tighten (self-hosted runner, SSM, or IP allowlist).
   - **TCP 80 / 443** — public **HTTPS** for the API (see section 5). 80 is only the HTTP→HTTPS redirect / Let's Encrypt challenge.
   - **Do NOT open TCP 8000.** `docker-compose.aws.yml` binds the API to `127.0.0.1:8000`, and an open 8000 would let people bypass TLS (and breaks **HTTPS frontend → HTTP API** with mixed-content errors anyway).

2. **S3 bucket** — holds the built static files (`dist/`).

3. **CloudFront distribution** — origin = that S3 bucket (use OAC / OAI). Point your **frontend domain** (optional) at CloudFront.

4. **IAM role for GitHub Actions (OIDC)** — trust policy allows `sts:AssumeRoleWithWebIdentity` from GitHub for **this** repo only. Attach a policy that allows at least:
   - `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`, `s3:ListBucket` on the deploy bucket (and prefix `assets/` if you scope narrowly).
   - `cloudfront:CreateInvalidation` on your distribution ARN.

5. **DNS (optional but typical)** — e.g. Route 53: `app.example.com` → CloudFront, `api.example.com` → EC2 or ALB.

---

## 2. Prepare the EC2 host (one time)

On the instance (as the user that will own the deploy path, often `ec2-user` or `ubuntu`):

```bash
# Docker + Compose plugin (Amazon Linux 2023 example; adjust for Ubuntu)
sudo dnf install -y docker git
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"
# Log out and back in so docker group applies.

sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-$(uname -m)" \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
```

Clone the app **to the path the workflow expects** (default: `~/AtharvAyur`):

```bash
mkdir -p ~/AtharvAyur && cd ~/AtharvAyur
git clone https://github.com/riyay08/AtharvAyur.git .
# or: git clone git@github.com:riyay08/AtharvAyur.git .
cd backend
cp .env.example .env
```

Edit **`backend/.env`** on the server (never commit real secrets). For [docker-compose.aws.yml](../backend/docker-compose.aws.yml), **`DATABASE_URL` in `.env` is overridden** by Compose to use the `db` service; still set a strong **`HOLISTICA_DB_PASSWORD`** in `.env` (and the same value is used in the compose interpolation for Postgres and the API).

The API runs with `APP_ENV=production` (set in `docker-compose.aws.yml`) and **refuses to start** if any of these is unsafe — the container logs say which one:

- `JWT_SECRET_KEY` — at least 32 random characters: `openssl rand -hex 32` (changing it logs everyone out)
- `AUTH_EXPOSE_DEV_OTP` — must be `false` (default) or absent; `true` returns login codes in API responses
- `AUTH_PHONE_ENABLED` — must stay `false` (default) until a real SMS provider replaces `StubSmsSender`
- `AUTH_ALLOW_ANONYMOUS_SESSIONS` — must stay `false` (default)
- `HOLISTICA_DB_PASSWORD` — required, not `holistica` (compose aborts without it)
- `CORS_ORIGINS` — exact origins, no `*`

Minimum to think about:

- `HOLISTICA_DB_PASSWORD`, `JWT_SECRET_KEY`
- `LLM_PROVIDER`, `GROQ_API_KEY` and/or `GEMINI_API_KEY`
- `CORS_ORIGINS` — must include your **CloudFront URL** (and custom domain if any), e.g. `https://d1234567890.cloudfront.net`
- `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN` — must match the **browser origin** users see (your CloudFront / custom domain), not `localhost`
- `GOOGLE_CLIENT_ID` if you use Google sign-in

First deploy on the box:

```bash
cd ~/AtharvAyur/backend
docker compose -f docker-compose.aws.yml up -d --build
curl -fsS http://127.0.0.1:8000/health
```

---

## 3. GitHub repository configuration

In the repo: **Settings → Secrets and variables → Actions**.

### Secrets

| Name | Used by |
|------|---------|
| `EC2_SSH_KEY` | Backend job — **private** half of the SSH key whose public key is in `~/.ssh/authorized_keys` on the EC2 user |

### Variables (repository **Variables**, not secrets)

| Name | Example | Purpose |
|------|---------|---------|
| `AWS_REGION` | `us-east-1` | Region for S3 / CloudFront CLI |
| `AWS_DEPLOY_ROLE` | `arn:aws:iam::123456789012:role/github-deploy-atharvayur` | IAM role ARN for OIDC |
| `S3_BUCKET` | `atharvayur-frontend-prod` | Frontend bucket |
| `CLOUDFRONT_FRONTEND_ID` | `E1234567890ABC` | Distribution ID for invalidation |
| `VITE_API_URL` | `https://api.example.com` | **Public base URL of the API** (no trailing slash). Baked in at **build** time. |
| `EC2_HOST` | `ec2-1-2-3-4.compute-1.amazonaws.com` or Elastic IP DNS | SSH target |
| `EC2_USER` | `ec2-user` or `ubuntu` | SSH user |

**OIDC:** In IAM, create the role `AWS_DEPLOY_ROLE` with a trust policy that restricts `sub` to your repo, e.g. `repo:riyay08/AtharvAyur:ref:refs/heads/main` (and `workflow_dispatch` if you use that). Attach the S3 + CloudFront policy described above.

---

## 4. Frontend build and API URL

The workflow runs `npm run build` with `VITE_API_URL` set from **`vars.VITE_API_URL`**. The SPA then calls that host directly for API requests (see `src/services/apiClient.js`).

So:

- After you put HTTPS in front of the API, set `VITE_API_URL` to that **https** URL and redeploy (push to `main` or **Run workflow**).
- **`CORS_ORIGINS`** on the backend must list the **exact** frontend origin (CloudFront `https://...` or custom domain).

---

## 5. HTTPS for the API (strongly recommended)

CloudFront serves the site over **HTTPS**. Browsers block **mixed content** if the SPA calls **`http://`** on another host.

Pick one:

- **Bundled Caddy proxy (easiest):** the `https` profile in `docker-compose.aws.yml` terminates TLS with an automatic Let's Encrypt certificate. In `backend/.env` on the server set `COMPOSE_PROFILES=https` and `API_DOMAIN=api.example.com`, point that DNS record at the server's Elastic IP, and open **80 + 443** in the security group.
- **Reverse proxy on EC2** (your own Caddy or nginx) on **443** → proxy to `http://127.0.0.1:8000`, with Let’s Encrypt (e.g. Certbot) for `api.example.com`. Use this instead of the bundled one, not alongside it (both want ports 80/443).
- **Application Load Balancer** in front of the instance (or in front of a future ECS service) with ACM certificate and target group to port 8000. Note the compose file binds 8000 to loopback; for an ALB change that mapping to `"8000:8000"` and allow 8000 **only from the ALB's security group**, never from `0.0.0.0/0`.

Until HTTPS is in place, use a **temporary** setup only: same-protocol testing or a tunnel—not a public production app.

---

### Go-live order for closing port 8000 (do these in order; skipping ahead takes the API offline)

1. **DNS:** create `api.<your-domain>` → the server's Elastic IP.
2. **Security group:** *add* inbound TCP **80** and **443** (0.0.0.0/0). Leave 8000 for now. (Terraform: `infra/terraform/ec2.tf` now declares 80/443 and no 8000 — `terraform plan` will show 8000 being removed; apply it at step 6 or edit the group by hand.)
3. **Server `backend/.env`:** set the production values from section 2, plus `COMPOSE_PROFILES=https` and `API_DOMAIN=api.<your-domain>`.
   - If this server's Postgres volume was created with the old default password (`holistica`), changing `HOLISTICA_DB_PASSWORD` alone will lock the API out of the DB (Postgres only reads that variable on first init). Change it inside Postgres first:
     `docker compose -f docker-compose.aws.yml exec db psql -U holistica -d holistica_health -c "ALTER USER holistica PASSWORD 'NEW_PASSWORD';"`
4. **Deploy** (push to `main` or run the workflow), then check `https://api.<your-domain>/health` returns `{"status":"ok"}` and that a login works from the real site.
5. **Frontend:** set the GitHub variable `VITE_API_URL=https://api.<your-domain>` and redeploy the frontend. Confirm the site works end to end.
6. **Only now remove inbound TCP 8000** from the security group. Verify from your laptop: `curl -m 5 http://<elastic-ip>:8000/health` must time out, while the `https://` URL still works.

---

## 6. Run the pipeline

- **Automatic:** push to **`main`** (workflow triggers on `push` to `main` and on `workflow_dispatch`).
- **Manual:** Actions tab → **Deploy** → **Run workflow**.

Fix any failing step logs (tests, AWS permissions, SSH, Docker health).

---

## 7. Optional improvements

- Replace SSH-from-GitHub with **SSM Run Command**, **CodeDeploy**, or **ECS/Fargate** + ECR for stricter, keyless deploys.
- Add **WAF** on CloudFront, **RDS** instead of Postgres-in-Docker for durability, and **Secrets Manager** for env secrets.

---

## 8. Example: your S3 static website frontend

If the browser loads the app from the **S3 website endpoint** (HTTP), for example:

**`http://atharvayur.s3-website.us-east-2.amazonaws.com`**

then on the **API** host set **`CORS_ORIGINS`** to include that origin **exactly** (scheme + host, no trailing path; add more origins separated by commas if you also use localhost for dev):

```env
CORS_ORIGINS=http://atharvayur.s3-website.us-east-2.amazonaws.com,http://localhost:5173,http://127.0.0.1:5173
```

Rebuild / restart the API after changing `CORS_ORIGINS`.

### GitHub Actions `VITE_API_URL`

The frontend build must know the **API base URL** (not the S3 URL). In repo **Settings → Variables → Actions**, set `VITE_API_URL` to whatever users’ browsers will call, for example:

- `https://api.yourdomain.com` (terminate TLS in front of the API — see section 5). Plain `http://…:8000` is no longer supported: that port is closed.

After changing `VITE_API_URL`, run the **Deploy** workflow (or push to `main`) so a new `dist/` is built and uploaded.

### WebAuthn (passkeys) on `*.amazonaws.com`

Passkeys rely on a **registrable domain** you control. The default **S3 website hostname** is usually **not suitable** for production WebAuthn: browsers and RP ID rules may block or behave inconsistently compared to a **custom domain** in front of **CloudFront** (or another CDN) with `WEBAUTHN_RP_ID` / `WEBAUTHN_ORIGIN` matching that site. Email / password / phone OTP / Google sign-in can still work; plan a custom domain before relying on passkeys in production.

---

## Quick reference — files

| File | Role |
|------|------|
| [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) | CI/CD |
| [`backend/docker-compose.aws.yml`](../backend/docker-compose.aws.yml) | API + Postgres on EC2 |
| [`backend/Dockerfile`](../backend/Dockerfile) | API image |
