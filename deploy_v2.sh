#!/usr/bin/env bash
set -euo pipefail

LANDING_REPO="/Users/madhusha/companies/arinedge/dev/portal/research/services/arinedge_landing_page"
cd "$LANDING_REPO"
exec "$LANDING_REPO/deploy_v2.sh" "$@"
