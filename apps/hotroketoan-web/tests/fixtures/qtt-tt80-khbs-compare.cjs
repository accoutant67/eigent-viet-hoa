'use strict';

// Narrow, synthetic-only historical TT80 comparison. No filing serialization.
const MAX_HISTORY = 32;
const synthetic = (x, prefix) => typeof x === 'string' &&
  new RegExp('^SYN-' + prefix + '-[A-Z0-9]{1,24}$').test(x);
const scopeOK = s => s?.form === '05/QTT-TNCN' && s.menuId === 'B9' &&
  s.formCode === '953' && s.formVersion === '2.9.3' && s.periodKind === 'Y' &&
  s.year === 2025 && synthetic(s.taxpayerKey, 'TAXPAYER');
const withholding = x => typeof x === 'string' && /^(?:0|[1-9]\d{0,17})$/.test(x) ? BigInt(x) : null;
const fail = code => ({ok:false, code, canExport:false});

function compareQttTt80Khbs(input) {
  const {scope, original, history, proposal} = input ?? {};
  if (!scopeOK(scope) || input.synthetic !== true) return fail('SYNTHETIC_SCOPE');
  const same = r => scopeOK(r?.scope) && r.scope.taxpayerKey === scope.taxpayerKey;
  if (!same(original) || !same(proposal) || !Array.isArray(history) ||
      history.length > MAX_HISTORY || ![...history].every(same)) return fail('RECORD_SCOPE');
  if (original.sequence !== 0 || proposal.sequence !== history.length + 1) return fail('SEQUENCE');
  if (proposal.status !== 'draft') return fail('PROPOSAL_STATUS');
  const accepted = [original, ...history];
  const receipts = new Set(), sequences = new Set();
  let baseline = original;
  for (const r of accepted) {
    if (r.status !== 'accepted') return fail('NOT_ACCEPTED');
    if (!Number.isInteger(r.sequence) || r.sequence < 0 || r.sequence >= proposal.sequence ||
        sequences.has(r.sequence)) return fail('SEQUENCE');
    if (!synthetic(r.transactionId, 'RECEIPT') || receipts.has(r.transactionId)) return fail('RECEIPT');
    if (withholding(r.field31) === null) return fail('FIELD31');
    sequences.add(r.sequence);
    receipts.add(r.transactionId);
    if (r.sequence > baseline.sequence) baseline = r;
  }
  // Bounded proof requires a complete accepted chain 0..proposal-1, not just a date-ordered list.
  if (sequences.size !== proposal.sequence) return fail('SEQUENCE');
  if (proposal.originalTransactionId !== original.transactionId) return fail('ORIGINAL_REFERENCE');
  const before = withholding(baseline.field31), after = withholding(proposal.field31);
  if (after === null) return fail('FIELD31');
  return {ok:true, canExport:false, comparisonOnly:true,
    header02:original.transactionId, header04:proposal.sequence, compareTo:baseline.transactionId,
    field:'[31]', column4:String(before), column5:String(after), column6:String(after-before),
    obligationStatus:'unverified'};
}

module.exports = {compareQttTt80Khbs};
