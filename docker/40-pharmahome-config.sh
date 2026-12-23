#!/bin/sh
# Generate the public runtime configuration consumed by the browser.
# SUPABASE_PUBLISHABLE_KEY must be a publishable/anon key: it is public by
# design and protected by Supabase Row Level Security. Secret/service keys
# are refused here and again by client-side validation.
set -eu

output=/usr/share/nginx/html/config.js
url=${SUPABASE_URL:-}
key=${SUPABASE_PUBLISHABLE_KEY:-${SUPABASE_ANON_KEY:-}}
instance_name=${PHARMAHOME_INSTANCE_NAME:-PharmaHome}
allow_signups=${PHARMAHOME_ALLOW_SIGNUPS:-true}
hosted_mode=${PHARMAHOME_HOSTED_MODE:-false}

case "$key" in
  sb_secret_*)
    echo "PharmaHome: refusing to publish a Supabase secret key; use SUPABASE_PUBLISHABLE_KEY." >&2
    key=""
    ;;
esac

json_escape() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr '\n\r\t' '   '
}

cat > "$output" <<EOF_CONFIG
window.__PHARMAHOME_CONFIG__ = {
  "supabaseUrl": "$(json_escape "$url")",
  "supabasePublishableKey": "$(json_escape "$key")",
  "instanceName": "$(json_escape "$instance_name")",
  "allowSignups": "$(json_escape "$allow_signups")",
  "hostedMode": "$(json_escape "$hosted_mode")"
};
EOF_CONFIG
