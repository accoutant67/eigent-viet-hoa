# Isolated BCTC retained-closing restoration proof

Baseline is the existing b723074c runtime reconstruction at ac0100-root/vendor-candidate. The only runtime delta is dist/bctc-readiness.js, replaced with the exact file already validated in ac0100-root/stage. Before SHA256 7c485daaa6ba1c0b01973f7f83ed4ba0fee3dab4b22fbee846f1f1d3e8773173; after bf5acea3d155311c401ed9870f537a757289f27da6e85d463b82655fbbce1f8a. The unchanged runner script is copied to both isolation directories from stage, not counted as a runtime patch.

Targeted same-test red/green: 2/5→5/5. Broader readiness and accounting chain: 20/23→23/23. Baseline mirrored B02/B09 of +8 and mirrored B01a/B09 motion of +6 each passed incorrectly against independently posted +7; invalid proof also passed. The one-file restore re-enables these three rejection conditions. Missing optional proof still makes no inference about other movements.

Full runner, with three pinned assets verified, improves 1,074 to 1,077 passes and 9 to 6 failures (1,107 total, 24 skips). Coverage matrix 38/38. Remaining known failures are four invoice and two manifest tests, not addressed by this patch. The proof is for the BCTC readiness module only: no HTML consumer is wired in this exact runtime, no browser/HTKK interoperability or deployment claim.
