# Auto-deploy: GitHub to AWS Amplify

Every push to `main` deploys `site/` to the existing Amplify app, so the live URL and the QR codes stay the same:
https://main.d33fbr4snj8doh.amplifyapp.com (simulator: `/play.html`).

## What runs (`.github/workflows/pipeline.yml`)

| When | What happens |
|---|---|
| Pull request | `node scripts/check-site.mjs` only. Nothing is deployed. |
| Push or merge to `main` | Checks, then zip `site/`, upload it to Amplify, wait for the job, and confirm `index.html`, `play.html` and `lab-fixes.js` on the live site match the commit. |
| Actions tab > Check and deploy > Run workflow | Same as a push to `main` (redeploy without a code change). |

The checks fail the run if:
- any `.js` file in `site/` has a syntax error;
- an HTML page links to a local file that does not exist;
- `lab.1-3.json` do not join to the `RAW` size in `lab-merge.js` or do not parse;
- any file is 10 MB or more (CloudFront and Amplify do not compress those);
- a page or script shows a money amount (VND, USD, ₫, $): the public site must not show prices or budgets;
- `index.html` or `play.html` loses the author credit.

## One-time setup (owner only)

GitHub signs in to AWS with OpenID Connect (OIDC), so no AWS access keys are stored anywhere.

1. **Create the deploy role in AWS.** Open AWS CloudShell in the account and region of the Amplify app. Check the values at the top of `scripts/setup_github_deploy_role.sh` (repo name, app id `d33fbr4snj8doh`, region), then paste the script. It creates the GitHub OIDC provider (if missing) and a role `github-innovation-lab-deploy` that can only create and start deployments on this one Amplify app, and only from this repo's `main` branch or `production` environment. It prints the role ARN.
2. **Add the GitHub secret.** Repo > Settings > Secrets and variables > Actions > New repository secret: `AWS_ROLE_ARN` = the ARN from step 1.
3. **Optional repository variables** (same page, Variables tab), only if they differ from the defaults: `AWS_REGION` (default `us-east-1`), `AMPLIFY_APP_ID` (default `d33fbr4snj8doh`), `AMPLIFY_BRANCH` (default `main`), `SITE_URL`.
4. **Optional approval gate.** Repo > Settings > Environments > `production` > Required reviewers: add yourself if every deploy should wait for a click.
5. **Optional branch protection.** Repo > Settings > Branches > add a rule for `main` requiring the `check` status, so broken changes can't be merged.
6. Run it once: Actions > Check and deploy > Run workflow.

Stop uploading zips by hand once this works: a manual upload would be replaced by the next push.

## Everyday use

Edit files in `site/`, open a pull request, wait for the green check, merge. The live site updates in about two minutes. To roll back, revert the commit on `main` (or in the Amplify console, redeploy an earlier job).

Run the checks locally before pushing: `node scripts/check-site.mjs` (Node 18 or later, no install needed).

## Troubleshooting

- `Could not assume role` / `Not authorized to perform sts:AssumeRoleWithWebIdentity`: the repo name in the setup script does not match this repo, or the secret is missing. Fix and re-run the script.
- `Not authorized to perform sts:AssumeRoleWithWebIdentity` although the secret is set: GitHub may send the repo with ID numbers (`owner@123/repo@456`). The setup script now allows both forms; re-run it. CloudTrail's `AssumeRoleWithWebIdentity` events show the exact name GitHub sent.
- `AccessDenied` on `amplify:CreateDeployment`: wrong region or app id. Set `AWS_REGION` / `AMPLIFY_APP_ID` variables and re-run the setup script with the same values.
- `BadRequestException ... connected to a repository`: the Amplify app was switched to Git; this workflow is for the manual-deploy app.
- Live check fails but Amplify shows success: the CDN may still be refreshing. Re-run the job.
