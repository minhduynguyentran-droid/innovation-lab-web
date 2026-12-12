bash -c "$(cat <<'SCRIPT'
set -euo pipefail
REGION=us-east-1
ZIP=~/innovation-lab-site.zip
WORK=~/innovation-lab-site
STATE=~/.innovation-lab.env
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET="swinburne-innovation-lab-${ACCOUNT}"
[ -f "$ZIP" ] || { echo "Khong thay $ZIP. Vao Actions > Upload file, chon innovation-lab-site.zip roi chay lai."; exit 1; }
rm -rf "$WORK" && mkdir -p "$WORK" && unzip -q -o "$ZIP" -d "$WORK"
SITE="$WORK/site"

echo "== 1/4 S3 bucket: $BUCKET"
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" >/dev/null
fi
aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

echo "== 2/4 Upload website"
aws s3 sync "$SITE" "s3://$BUCKET" --delete --only-show-errors \
  --exclude "*.html" --exclude "fonts/*" --exclude "*.js" --exclude "*.css" \
  --cache-control "public,max-age=86400"
aws s3 sync "$SITE" "s3://$BUCKET" --only-show-errors --exclude "*" --include "*.js" --include "*.css" --cache-control "public,max-age=3600"
aws s3 cp "$SITE/fonts" "s3://$BUCKET/fonts" --recursive --only-show-errors --content-type "font/woff2" --cache-control "public,max-age=31536000,immutable"
# the 3D model ships as lab.1.json to lab.3.json (each under 10 MB, so CloudFront compresses them automatically)
aws s3 sync "$SITE" "s3://$BUCKET" --only-show-errors --exclude "*" --include "*.html" --content-type "text/html; charset=utf-8" --cache-control "no-cache"

[ -f "$STATE" ] && source "$STATE"
if [ -z "${DIST_ID:-}" ]; then
  echo "== 3/4 CloudFront (lan dau)"
  OAC_NAME="${BUCKET}-oac"
  OAC_ID=$(aws cloudfront list-origin-access-controls --query "OriginAccessControlList.Items[?Name=='${OAC_NAME}'].Id | [0]" --output text)
  if [ -z "$OAC_ID" ] || [ "$OAC_ID" = "None" ]; then
    cat > /tmp/oac.json <<EOF
{"Name":"${OAC_NAME}","Description":"Innovation Lab website","SigningProtocol":"sigv4","SigningBehavior":"always","OriginAccessControlOriginType":"s3"}
EOF
    OAC_ID=$(aws cloudfront create-origin-access-control --origin-access-control-config file:///tmp/oac.json --query OriginAccessControl.Id --output text)
  fi
  cat > /tmp/dist.json <<EOF
{
  "CallerReference": "innovation-lab-$(date +%s)",
  "Comment": "Qualcomm x Arduino Innovation Lab - Swinburne Vietnam",
  "Enabled": true,
  "DefaultRootObject": "index.html",
  "HttpVersion": "http2and3",
  "IsIPV6Enabled": true,
  "PriceClass": "PriceClass_200",
  "Origins": {"Quantity": 1, "Items": [{
    "Id": "s3-site",
    "DomainName": "${BUCKET}.s3.${REGION}.amazonaws.com",
    "OriginAccessControlId": "${OAC_ID}",
    "S3OriginConfig": {"OriginAccessIdentity": ""}
  }]},
  "DefaultCacheBehavior": {
    "TargetOriginId": "s3-site",
    "ViewerProtocolPolicy": "redirect-to-https",
    "AllowedMethods": {"Quantity": 2, "Items": ["GET", "HEAD"], "CachedMethods": {"Quantity": 2, "Items": ["GET", "HEAD"]}},
    "Compress": true,
    "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
    "ResponseHeadersPolicyId": "67f7725c-6f97-4210-82d7-5512b31e9d03"
  }
}
EOF
  OUT=$(aws cloudfront create-distribution --distribution-config file:///tmp/dist.json --query "Distribution.[Id,ARN,DomainName]" --output text)
  read -r DIST_ID DIST_ARN DOMAIN <<< "$OUT"
  printf 'DIST_ID=%s\nDIST_ARN=%s\nDOMAIN=%s\n' "$DIST_ID" "$DIST_ARN" "$DOMAIN" > "$STATE"
  cat > /tmp/policy.json <<EOF
{"Version":"2012-10-17","Statement":[{"Sid":"AllowCloudFrontRead","Effect":"Allow","Principal":{"Service":"cloudfront.amazonaws.com"},"Action":"s3:GetObject","Resource":"arn:aws:s3:::${BUCKET}/*","Condition":{"StringEquals":{"AWS:SourceArn":"${DIST_ARN}"}}}]}
EOF
  aws s3api put-bucket-policy --bucket "$BUCKET" --policy file:///tmp/policy.json
else
  echo "== 3/4 CloudFront da co ($DIST_ID), xoa cache"
  aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" --query Invalidation.Id --output text >/dev/null
fi

echo "== 4/4 Cho CloudFront trien khai (5-15 phut)..."
aws cloudfront wait distribution-deployed --id "$DIST_ID" || true
echo ""
echo "XONG. Website: https://${DOMAIN}"
SCRIPT
)"
