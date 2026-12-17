#!/usr/bin/env bash
set -euo pipefail

new_tools=()

cd "$(dirname "$0")"

step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[31merror:\033[0m %s\n' "$1" >&2; exit 1; }

step "Checking Node.js"
command -v node >/dev/null || fail "Node.js 20.19+ or 22.12+ is required. Install it from https://nodejs.org or with nvm."
node -e '
  const [maj, min] = process.versions.node.split(".").map(Number);
  const ok = (maj === 20 && min >= 19) || (maj === 22 && min >= 12) || maj > 22;
  process.exit(ok ? 0 : 1);
' || fail "Node.js $(node --version) is too old for Vite. Use 20.19+ or 22.12+."
echo "node $(node --version)"

step "Checking uv"
if ! command -v uv >/dev/null; then
  echo "uv not found, installing it to ~/.local/bin"
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
  new_tools+=("$HOME/.local/bin")
fi
uv --version

step "Checking moon"
if ! command -v moon >/dev/null; then
  echo "moon not found, installing it to ~/.moon/bin"
  curl -fsSL https://moonrepo.dev/install/moon.sh | bash
  export PATH="$HOME/.moon/bin:$PATH"
  new_tools+=("$HOME/.moon/bin")
fi
moon --version

step "Installing API dependencies"
(cd api && uv sync)

step "Installing dashboard dependencies"
(cd api-demo && npm ci)

step "Running checks"
moon run :lint :format :check :test :build

step "Ready"
cat <<'MSG'
Start the API and the dashboard:

  moon run :dev

API:        http://127.0.0.1:8000/api/health/
Dashboard:  http://localhost:5173
MSG
if (( ${#new_tools[@]} )); then
  echo
  echo "Tools were installed this run. Open a new shell, or run:"
  echo "  export PATH=\"$(IFS=:; echo "${new_tools[*]}"):\$PATH\""
fi
