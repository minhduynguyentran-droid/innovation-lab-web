# Swinburne Innovation Lab website and simulator

Public promotional site for the Qualcomm × Arduino Innovation Lab at Swinburne Vietnam, with a 3D walk-through simulator (`play.html`). Static files, no build step: three.js r128 and GSAP from CDNs.

- `site/`: everything that is deployed (`index.html` at the root).
- `model-source/lab.json`: the joined 3D lab model (not deployed). After changing it, re-split into `site/lab.1-3.json` and update `RAW` in `site/lab-merge.js`:
  `python3 -c "d=open('model-source/lab.json','rb').read();n=-(-len(d)//3);[open(f'site/lab.{i+1}.json','wb').write(d[i*n:(i+1)*n]) for i in range(3)]"`
- `scripts/check-site.mjs`: pre-deploy checks (run by CI).
- `scripts/setup_github_deploy_role.sh`: one-time AWS setup for auto-deploy.
- `scripts/deploy_cloudshell.sh`: older S3 + CloudFront option (not used by CI).

Deployment: see [DEPLOY.md](DEPLOY.md). Merging to `main` deploys to https://main.d33fbr4snj8doh.amplifyapp.com.

Public site rule: no prices, budgets or quantities.

Credit: Duy Nguyen (Daniel) - Industry Liaison Officer at Swinburne Vietnam in HCMC. 3D people: Microsoft Rocketbox (MIT).
