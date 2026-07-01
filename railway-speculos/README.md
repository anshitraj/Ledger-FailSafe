# Railway Speculos Service

This folder deploys the Ledger Speculos emulator as a separate Railway service.
The Vercel app talks to it through `SPECULOS_URL`.

## Deploy on Railway

1. Open Railway and create a project, or open your existing project.
2. Click `New` -> `GitHub Repo`.
3. Pick this repository: `anshitraj/Ledger-FailSafe`.
4. In the new service settings, set the root directory to:

   ```text
   /railway-speculos
   ```

5. Make sure Railway detects the `Dockerfile` builder.
6. Deploy the service. Railway injects `PORT`; the startup script binds Speculos to that value.
7. Go to `Settings` -> `Networking` -> `Public Networking`.
8. Click `Generate Domain`.
9. Copy the generated `https://...up.railway.app` URL.

## Verify

Open the Railway URL in the browser. The Speculos web UI should load.

You can also test:

```bash
curl -I https://YOUR-SPECULOS-DOMAIN.up.railway.app/screenshot
```

## Connect Vercel

In the Vercel project for the Next app, add:

```text
SPECULOS_URL=https://YOUR-SPECULOS-DOMAIN.up.railway.app
```

Redeploy Vercel after adding the variable.

The console chip should change from `DEMO - no device` to `LIVE - Speculos`.
