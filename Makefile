.PHONY: gen-protos gen-protos-remote typecheck test test-properties build-web package-web web-e2e check

VERSION ?= 0.1.0

gen-protos:
	node scripts/gen-protos.mjs

gen-protos-remote:
	node scripts/gen-protos.mjs --remote

typecheck:
	npm run typecheck

test:
	npm test

test-properties:
	npm run test:properties

build-web:
	npm run build:web

package-web:
	node scripts/package-web-tarball.mjs apps/remote/dist-web $(VERSION)

web-e2e:
	node scripts/verify-web-e2e.mjs apps/remote/dist-web chromium
	node scripts/verify-web-e2e.mjs apps/remote/dist-web webkit

check: typecheck test test-properties build-web
