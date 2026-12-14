#!/usr/bin/env bash
# End-to-end check through the gateway. Usage: ./scripts/smoke-test.sh [base-url]
set -euo pipefail
BASE=${1:-http://localhost:8080}
json() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d)$1))"; }
call() { curl -sS --fail-with-body -H 'content-type: application/json' "$@"; }

email="smoke$(date +%s)$RANDOM@example.com"
token=$(call -X POST "$BASE/api/users/register" -d "{\"name\":\"Smoke\",\"email\":\"$email\",\"password\":\"password123\"}" | json .token)
auth=(-H "authorization: Bearer $token")
echo "registered $email"
echo "products: $(call "$BASE/api/products" | json .length)"
call "${auth[@]}" -X PUT "$BASE/api/cart/items/2" -d '{"quantity":2}' >/dev/null
echo "added to cart"

code=$(curl -sS -o /dev/null -w '%{http_code}' -H 'content-type: application/json' "${auth[@]}" \
  -X POST "$BASE/api/orders" -d '{"paymentMethod":"fail-card"}')
[ "$code" = 402 ] || { echo "expected 402, got $code"; exit 1; }
echo "declined payment handled (402)"

status=$(call "${auth[@]}" -X POST "$BASE/api/orders" -d '{"paymentMethod":"card"}' | json .status)
[ "$status" = PAID ] || { echo "order not paid: $status"; exit 1; }
echo "order PAID"
echo "SMOKE TEST PASSED"
