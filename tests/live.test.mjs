import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDirectory } from '../server/directory.mjs';
import { sourceFor, matchRecords, noticeEvidence, correctionFor, lookupSource } from '../dist/paperwork.mjs';

test('a correction conversation keeps status, scheme search and unrelated services distinct', () => {
  assert.equal(correctionFor('my scholarship applications as defective', 'auto').id, 'scholarship-remark');
  assert.equal(correctionFor('मेरी छात्रवृत्ति में सुधार चाहिए', 'auto').id, 'scholarship-remark');
  assert.equal(correctionFor('basic information', 'auto', true).id, 'scholarship-basic');
  assert.equal(correctionFor('actually rejected', 'auto', true).id, 'scholarshipStatus');
  assert.equal(correctionFor('DEFECTIVE', 'scholarships').id, 'scholarship-remark');
  assert.equal(correctionFor('National Merit Scholarship', 'auto', true), null);
  assert.equal(correctionFor('my passport is defective', 'auto', true), null);
  assert.equal(correctionFor('', 'scholarships', true), null);
  assert.equal(lookupSource('when is my deadline', 'auto', true), 'scholarships');
  assert.equal(lookupSource('birth certificate deadline', 'auto', true), 'states');
});

test('scholarship records retain the issuer’s distinct date labels', () => {
  const html =
    '<div class="col-md-10"><h6>Test fellowship</h6><span>Student Application Open till: 12-03-2031</span><span>Institute Verification Open till: 14-03-2031</span></div>';
  const [row] = parseDirectory('scholarships', html);
  assert.equal(row.title, 'Test fellowship');
  assert.deepEqual(row.details, [
    'Student Application Open till: 12-03-2031',
    'Institute Verification Open till: 14-03-2031',
  ]);
  assert.throws(() => parseDirectory('scholarships', '<p>Maintenance</p>'));
});
test('ration directory links outside trusted HTTPS government hosts lead back to NFSA', () => {
  const html =
    '<div class="box-body"><table><tr><td><a href="http://state.example/">State name</a></td></tr></table></div>';
  assert.equal(
    parseDirectory('ration', html)[0].url,
    'https://nfsa.gov.in/portal/ration_card_state_portals_aa',
  );
});
test('state-directory and service records are parsed from the source page', () => {
  assert.equal(parseDirectory('states', '<a href="/sg/BR/categories">Bihar</a>')[0].title, 'Bihar');
  assert.equal(
    parseDirectory(
      'benefits',
      '<a title="Pension calculator" href="/services/details/pension-calculator">View</a>',
    )[0].title,
    'Pension calculator',
  );
});
test('the question selects a source locally and an empty search browses actual records', () => {
  assert.equal(sourceFor('राशन कार्ड बिहार'), 'ration');
  assert.equal(sourceFor('birth certificate'), 'states');
  const items = [{ title: 'Bihar' }, { title: 'Delhi' }];
  assert.deepEqual(matchRecords(items, 'राशन कार्ड बिहार', 'ration'), items.slice(0, 1));
  assert.deepEqual(matchRecords(items, '', 'states'), items);
  assert.deepEqual(matchRecords(items, 'unlisted service', 'benefits'), []);
});
test('notice extraction preserves wording and distinguishes a date from a deadline', () => {
  const groups = noticeEvidence('Issued 15/04/2031.\nBring the signed copy.\nFee ₹375.\nOTP: 456789');
  assert.deepEqual(groups.dates, ['Issued 15/04/2031.']);
  assert.deepEqual(groups.amounts, ['Fee ₹375.']);
  assert.deepEqual(groups.actions, ['Bring the signed copy.']);
  assert.deepEqual(noticeEvidence('Hello'), { dates: [], amounts: [], actions: [] });
});
