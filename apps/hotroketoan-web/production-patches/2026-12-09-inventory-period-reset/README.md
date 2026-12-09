# Inventory period reset, production-shaped overlay (not deployed)
Pinned rollback/verification baseline: https://1ca55909.skillketoan.pages.dev/inventory . Use only after verifying an entire known-good release manifest. Do not upload this overlay by itself to Cloudflare Pages: direct upload replaces the full site.
- inventory.html old SHA-256 151411d02d2210b099e84ca488c29aa38b7345a5b3d1400364e66a246a5e850d; patch 6abbf7854d5f93d6e7c29251536719437839f454a70a2af181b111cd49757a35
- inventory-ui.js old SHA-256 91f8605fe00c645913587ea30c356cb11a913440f902af9336834a3a36fc733d; patch cc9492d395eac5364686f733148e6312ff5209677070d69d52c9bab47efc18dc
Synthetic December input reopens 11 on old and 101 on patched, with stale files rejected; no real books. Browser regression is in scripts/qa-inventory-period-scope.py.
