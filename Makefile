# Heart of the Woods Works
#   make serve     install dependencies if needed, then start the dev server
#   make help      list everything else

# Astro 7 needs Node 22.22 or newer. Prefer the newest Node 22+ from nvm when
# there is one, because the default `node` on PATH may be older.
NVM_NODE_BIN := $(lastword $(sort $(wildcard $(HOME)/.nvm/versions/node/v2[2-9].*/bin)))
ifneq ($(NVM_NODE_BIN),)
# Set PATH per command: the make that ships with macOS ignores an exported
# PATH when it looks up the program to run.
RUN := PATH="$(NVM_NODE_BIN):$$PATH"
endif

PORT ?= 4321
STAMP := node_modules/.package-lock.json

.DEFAULT_GOAL := help
.PHONY: help serve install build check preview deploy stop clean node-check

help: ## Show this list
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/' | awk -F '\t' '{ printf "  make %-9s %s\n", $$1, $$2 }'

node-check:
	@$(RUN) node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (a<22 || (a===22 && b<22)) { console.error("Node 22.22 or newer is required, found " + process.version + ". Install it with: nvm install 22"); process.exit(1) }'

# Reinstall only when package-lock.json is newer than the last install.
$(STAMP): package.json package-lock.json | node-check
	$(RUN) npm ci
	@touch $(STAMP)

install: node-check $(STAMP) ## Install dependencies (skipped when up to date)

serve: install ## Install if needed, then run the dev server on http://localhost:4321
	$(RUN) npx astro dev --port $(PORT)

build: install ## Build the static site into dist/
	$(RUN) npm run build

check: install ## Type-check the site and the Worker
	$(RUN) npm run check

preview: install ## Build, then serve the built site the way Cloudflare Pages does
	$(RUN) npm run preview

deploy: install ## Build, then publish to Cloudflare Pages (heart-of-the-woods-works)
	$(RUN) npm run deploy

stop: ## Stop a dev server left running in the background
	-$(RUN) npx astro dev stop

clean: ## Remove build output and caches
	rm -rf dist .astro .wrangler
