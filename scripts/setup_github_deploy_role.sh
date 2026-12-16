#!/usr/bin/env bash
# One-time AWS setup so GitHub Actions can deploy the site to Amplify without stored keys.
# Run it in AWS CloudShell (same account and region as the Amplify app):
#   1. Edit the four values below if they differ.
#   2. Paste the whole script into CloudShell.
#   3. Copy the role ARN it prints into GitHub: repo Settings > Secrets and variables >
#      Actions > New repository secret, name AWS_ROLE_ARN.
# Safe to run again: it reuses the OIDC provider and updates the role and policy.
set -euo pipefail

GITHUB_REPO="minhduynguyentran-droid/innovation-lab-web"   # owner/repo
APP_ID="d33fbr4snj8doh"                                     # Amplify app id (from the app URL)
BRANCH="main"                                               # Amplify branch
REGION="${AWS_REGION:-us-east-1}"                           # region of the Amplify app
ROLE_NAME="github-innovation-lab-deploy"
# GitHub may name the repo in its sign-in token with ID numbers (owner@OWNER_ID/repo@REPO_ID), so allow both forms.
REPO_IDS=$(curl -fsSL "https://api.github.com/repos/${GITHUB_REPO}" | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d["owner"]["login"]+"@"+str(d["owner"]["id"])+"/"+d["name"]+"@"+str(d["id"]))')

ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
PROVIDER_ARN="arn:aws:iam::${ACCOUNT}:oidc-provider/token.actions.githubusercontent.com"

# Check the app exists in this region before creating anything.
aws amplify get-app --app-id "$APP_ID" --region "$REGION" --query 'app.name' --output text \
  || { echo "Amplify app $APP_ID not found in $REGION. Set REGION to the app's region."; exit 1; }

if ! aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$PROVIDER_ARN" >/dev/null 2>&1; then
  aws iam create-open-id-connect-provider \
    --url https://token.actions.githubusercontent.com \
    --client-id-list sts.amazonaws.com \
    --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1 >/dev/null
  echo "Created GitHub OIDC provider"
fi

TRUST=$(cat <<JSON
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "${PROVIDER_ARN}" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": { "token.actions.githubusercontent.com:aud": "sts.amazonaws.com" },
      "StringLike": { "token.actions.githubusercontent.com:sub": [
        "repo:${GITHUB_REPO}:environment:production",
        "repo:${GITHUB_REPO}:ref:refs/heads/${BRANCH}",
        "repo:${REPO_IDS}:environment:production",
        "repo:${REPO_IDS}:ref:refs/heads/${BRANCH}"
      ] }
    }
  }]
}
JSON
)

POLICY=$(cat <<JSON
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "DeployLabSiteOnly",
    "Effect": "Allow",
    "Action": ["amplify:CreateDeployment", "amplify:StartDeployment", "amplify:GetJob", "amplify:ListJobs"],
    "Resource": [
      "arn:aws:amplify:${REGION}:${ACCOUNT}:apps/${APP_ID}",
      "arn:aws:amplify:${REGION}:${ACCOUNT}:apps/${APP_ID}/*"
    ]
  }]
}
JSON
)

if aws iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name "$ROLE_NAME" --policy-document "$TRUST"
else
  aws iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document "$TRUST" \
    --description "GitHub Actions deploys ${GITHUB_REPO} to Amplify ${APP_ID}" >/dev/null
fi
aws iam put-role-policy --role-name "$ROLE_NAME" --policy-name amplify-deploy --policy-document "$POLICY"

echo
echo "Done. Add this as the GitHub secret AWS_ROLE_ARN:"
aws iam get-role --role-name "$ROLE_NAME" --query Role.Arn --output text
echo "If the region is not us-east-1, also add a repository variable AWS_REGION=${REGION}."
