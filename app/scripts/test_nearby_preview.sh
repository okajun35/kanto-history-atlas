#!/usr/bin/env bash
# Check find_nearby_sites on a non-production Amplify Gen 3 backend with synthetic test points.
# The test rows are deleted when the script exits.
set -euo pipefail

if [[ $# -gt 1 ]]; then
  echo "usage: $0 [environment]" >&2
  exit 2
fi

ENV_NAME="${1:-preview}"
if [[ "$ENV_NAME" == "production" ]]; then
  echo "error: production is not allowed because this script writes temporary test rows" >&2
  exit 1
fi

cd "$(dirname "$0")/.."
export AWS_AMPLIFY_TELEMETRY=0 AWS_REGION=ap-northeast-1 CI=true

info=$(aws amplifygen3 backend info --env "$ENV_NAME" --output json)
API=$(python3 -c 'import json,sys; d=json.loads(sys.argv[1]); d=d.get("data",d); print(d["BackendUrl"])' "$info")
KEY=$(python3 -c 'import json,sys; d=json.loads(sys.argv[1]); d=d.get("data",d); print(d["PublishableKey"])' "$info")

if [[ -z "$API" || -z "$KEY" ]]; then
  echo "error: backend info did not include the required values" >&2
  exit 1
fi

delete_test_rows() {
  aws amplifygen3 db query --env "$ENV_NAME" "delete from public.historical_sites where slug like 'test-%'" >/dev/null
}

# Remove rows left behind by an interrupted earlier run before inserting fresh ones.
delete_test_rows

cleanup() {
  if delete_test_rows; then
    echo "cleanup: test rows deleted"
  else
    echo "warning: failed to delete test rows" >&2
  fi
}
trap cleanup EXIT

# A at (139.70, 35.30); B about 1 km east; C about 10 km east. Synthetic points, not historical sites.
aws amplifygen3 db query --env "$ENV_NAME" "insert into public.historical_sites (slug, name, site_type, geom, publish_status) values
 ('test-a','テスト地点A','test', st_setsrid(st_makepoint(139.70, 35.30),4326)::geography, 'published'),
 ('test-b','テスト地点B','test', st_setsrid(st_makepoint(139.70 + 1000/(111320*cos(radians(35.30))), 35.30),4326)::geography, 'published'),
 ('test-c','テスト地点C','test', st_setsrid(st_makepoint(139.70 + 10000/(111320*cos(radians(35.30))), 35.30),4326)::geography, 'published'),
 ('test-d','テスト地点D（下書き）','test', st_setsrid(st_makepoint(139.7001, 35.3001),4326)::geography, 'draft')" >/dev/null
echo "inserted 4 test rows"

post_rpc() {
  local payload=$1
  curl -sS -w '\n%{http_code}' -X POST "$API/rest/rpc/find_nearby_sites" \
    -H "apikey: $KEY" \
    -H 'content-type: application/json' \
    -d "$payload"
}

get_direct_table() {
  curl -sS -w '\n%{http_code}' "$API/rest/historical_sites?select=slug" \
    -H "apikey: $KEY"
}

failures=()

record_failure() {
  local label=$1
  local detail=$2
  echo "FAILED: $label — $detail"
  failures+=("$label")
}

expect_status() {
  local actual=$1
  local expected=$2
  local label=$3
  if [[ "$actual" != "$expected" ]]; then
    record_failure "$label" "HTTP $actual (expected HTTP $expected)"
  fi
}

echo "check: radius 5000 m"
valid_response=$(post_rpc '{"lon":139.70,"lat":35.30,"radius_m":5000}')
valid_status=${valid_response##*$'\n'}
valid_body=${valid_response%$'\n'*}
if [[ "$valid_status" != "200" ]]; then
  record_failure "半径 5000 m の結果" "HTTP $valid_status (expected HTTP 200)"
else
  if ! python3 - "$valid_body" <<'PY'
import json
import sys

try:
    rows = json.loads(sys.argv[1])
except Exception as error:
    print(f"FAILED detail: response is not valid JSON: {error}")
    sys.exit(1)

if not isinstance(rows, list):
    print(f"FAILED detail: expected a JSON array, got {type(rows).__name__}")
    sys.exit(1)

problems = []
if len(rows) != 2:
    problems.append(f"expected exactly 2 rows, got {len(rows)}")
else:
    slugs = [row.get("slug") if isinstance(row, dict) else None for row in rows]
    if slugs != ["test-a", "test-b"]:
        problems.append(f"expected slugs ['test-a', 'test-b'], got {slugs!r}")

    second = rows[1]
    if not isinstance(second, dict):
        problems.append("second row is not a JSON object")
    else:
        distance = second.get("distance_m")
        if isinstance(distance, bool) or not isinstance(distance, (int, float)):
            problems.append(f"test-b distance_m is not numeric: {distance!r}")
        elif not 950 <= distance <= 1050:
            problems.append(f"expected test-b distance_m in [950, 1050], got {distance!r}")

if problems:
    for problem in problems:
        print(f"FAILED detail: {problem}")
    sys.exit(1)
PY
then
    record_failure "半径 5000 m の結果" "response JSON did not match the expected rows or distance"
  fi
fi

echo "check: invalid lon 200"
invalid_lon_response=$(post_rpc '{"lon":200,"lat":35.30,"radius_m":5000}')
invalid_lon_status=${invalid_lon_response##*$'\n'}
expect_status "$invalid_lon_status" "400" "経度 200 の呼び出し"

echo "check: invalid radius 100000"
invalid_radius_response=$(post_rpc '{"lon":139.70,"lat":35.30,"radius_m":100000}')
invalid_radius_status=${invalid_radius_response##*$'\n'}
expect_status "$invalid_radius_status" "400" "半径 100000 m の呼び出し"

echo "check: direct table read"
direct_response=$(get_direct_table)
direct_status=${direct_response##*$'\n'}
if [[ "$direct_status" != "401" && "$direct_status" != "403" ]]; then
  record_failure "テーブルの直接読み取り" "HTTP $direct_status (expected HTTP 401 or 403)"
fi

if ((${#failures[@]} > 0)); then
  echo "failed items:"
  printf ' - %s\n' "${failures[@]}"
  exit 1
fi

echo "ALL PASSED"
