"""Verify private sanitized synthetic frames; no real workbook is required or copied to repo."""
import hashlib
import os
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

origin, folder = sys.argv[1].rstrip('/'), Path(sys.argv[2])
before = [next(folder.glob(f'0{i}-*.xlsx')) for i in range(1, 4)]
source_hashes = [hashlib.sha256(x.read_bytes()).digest() for x in before]
sheet_key = 'xl/worksheets/sheet1.xml'
targets = [[('D64', 2830000000, 'D11+D33'), ('D106', 2830000000, 'D71+D89'),
            ('D12', 1390000000, 'D13+D14'), ('E64', 1800000000, 'E11+E33'),
            ('D71',470000000,'D72+D83'),('D89',2360000000,'D90+D102'),
            ('E71',300000000,'E72+E83'),('E89',1500000000,'E90+E102'),
            ('E12',1000000000,'E13+E14'),('E106',1800000000,'E71+E89')],
           [('D14',1200000000,'D12-D13'),('D16',850000000,'D14-D15'),
            ('D22',450000000,'D16+D17-D18-D20-D21'),('D26',450000000,'D22+D25'),('D29', 360000000, 'D26-D27-D28')],
           [('D29', -330000000, 'D22+D23+D24+D25+D26+D27+D28'), ('D41', 1390000000, 'D38+D39+D40'),('D38',390000000,'D20+D29+D37')]]

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                 args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    errors, outside = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith(origin + '/') else None)
    page.goto(origin + '/bctc-frame-trial.html')
    e = lambda name: page.locator('#frame-' + str(name))
    assert page.evaluate('document.documentElement.scrollWidth') == 390
    for i, f in enumerate(before):
        e(i).set_input_files(f)
    offset_result = page.evaluate("""async () => {
      const book=AnnualBookSample.input();
      book.journal.push({id:'CT-TEST-OFFSET',date:'2025-12-22',phase:'regular',flow:null,cashCode:null,
        legs:[{account:'1331',side:'D',amount:'1'},{account:'1332',side:'C',amount:'1'}]});
      const r=AnnualBook.build(book);
      const frames=await Promise.all([0,1,2].map(i=>BctcFrameImport.read(
       document.querySelector('#frame-'+i).files[0],i)));
      if(!r.ok || r.totals.ending.assets!==2830000000n)return 'Bộ sổ lệch';
      try{FrameReports.render(frames,r);return 'Không chặn';}catch(e){return String(e.message);}
    }""")
    assert '1331 có số dư chưa có vị trí' in offset_result, offset_result
    hidden_gross = page.evaluate("""async () => {
      const s=AnnualBookSample.input(),base=AnnualBook.build(s);
      s.accounts.push({id:'515',kind:'financeIncome',debit:'0',credit:'0'},
        {id:'635',kind:'financeCost',debit:'0',credit:'0'});
      function voucher(id,phase,accounts){
        return {id,date:'2025-12-31',phase,flow:null,cashCode:null,
          legs:accounts.map(([account,side])=>({account,side,amount:'1'}))};
      }
      // Synthetic remeasurements, two accruals (no cash posting), followed by closing.
      s.journal.splice(-3,0,voucher('CT-FIN-01','regular',[['331','D'],['515','C']]),
        voucher('CT-FIN-02','regular',[['635','D'],['331','C']]));
      s.journal.push(voucher('KC-FIN-01','closing',[['515','D'],['911','C']]),
        voucher('KC-FIN-02','closing',[['911','D'],['635','C']]));
      const r=AnnualBook.build(s);
      if(!r.ok||r.income.pat!==360000000n||r.income.operating!==450000000n||
        r.totals.ending.assets!==base.totals.ending.assets||r.cash.move!==390000000n||
        r.accounts.find(x=>x.id==='515').c!==1n||r.accounts.find(x=>x.id==='635').d!==1n)
        return 'Nguồn đối chứng chưa đạt';
      const frames=await Promise.all([0,1,2].map(i=>BctcFrameImport.read(document.querySelector('#frame-'+i).files[0],i)));
      try{
        const a=FrameReports.render(frames,base),b=FrameReports.render(frames,r);
        const read=async x=>new Uint8Array(await new Blob([x.body]).arrayBuffer());
        const x=await read(a[1]),y=await read(b[1]);
        return x.length===y.length && x.every((v,i)=>v===y[i]) ?
          'Không chặn; KQKD vẫn giống từng byte dù thiếu hai dòng gross' : 'Không chặn; KQKD khác';
      }catch(e){return e.message;}
    }""")
    assert 'KQKD' in hidden_gross and '515' in hidden_gross, hidden_gross
    e('run').click()
    expect(e('status')).to_contain_text('Ba khung đúng')
    expect(e('proof')).to_contain_text('470.000.000')
    expect(e('proof')).to_contain_text('2.360.000.000')
    expect(e('proof')).to_contain_text('1.390.000.000')
    expect(e('downloads').locator('a')).to_have_count(0)
    e('export').click()
    expect(page.get_by_role('button', name='XML (chưa xác minh)')).to_be_disabled()
    e('cancel').click()
    expect(e('downloads').locator('a')).to_have_count(0)
    e('export').click()
    e('xlsx').click()
    expect(e('downloads').locator('a')).to_have_count(3)
    outs = []
    for i in range(3):
        with page.expect_download() as downloaded:
            e('downloads').locator('a').nth(i).click()
        out = root / f'out-{i}.xlsx'
        downloaded.value.save_as(out)
        outs.append(out)
    for i, (inp, out) in enumerate(zip(before, outs)):
        with ZipFile(inp) as first, ZipFile(out) as second:
            assert set(first.namelist()) == set(second.namelist())
            assert all(first.read(name) == second.read(name) for name in first.namelist() if name != sheet_key)
            x, y = first.read(sheet_key), second.read(sheet_key)
            strip = lambda xml: re.sub(rb'(<(?:x:)?v>)-?\d+(</(?:x:)?v>)', rb'\1#\2', xml)
            assert strip(x) == strip(y)
        f, g, v = (load_workbook(p, data_only=flag)['IN']
                   for p, flag in [(inp, False), (out, False), (out, True)])
        for loc, val, formula in targets[i]:
            assert v[loc].value == val, (loc, v[loc].value, val)
            assert g[loc].value == '=' + formula
        if len(sys.argv) > 3:
            ref = next(Path(sys.argv[3]).glob(f'0{i+1}-*.xlsx'))
            baseline = load_workbook(ref, data_only=True)['IN']
            assert list(v.values) == list(baseline.values)
        assert tuple(str(r) for r in f.merged_cells.ranges) == tuple(str(r) for r in g.merged_cells.ranges)
        for row in f:
            for cell in row:
                if not cell.coordinate or cell.value is None:
                    continue
                after = g[cell.coordinate]
                assert cell.style_id == after.style_id
                if cell.data_type in ('f', 's'):
                    assert cell.value == after.value
        if i > 0:
            assert all(v[f'E{j}'].value is None for j in range(13, 30 if i == 1 else 41))
    # Pair of reviewed sources can share the same classification mistake.
    page.evaluate("""()=>{const revoke=URL.revokeObjectURL.bind(URL);window.qaRevoked=[];
      URL.revokeObjectURL=u=>{window.qaRevoked.push(u);return revoke(u);};}""")
    for code in ('34', '07'):
        before_url = e('downloads').locator('a').first.get_attribute('href')
        control = page.evaluate("""(newCode) => {
          const original=AnnualBookSample.input;
          AnnualBookSample.input=()=>{
            const data=original(), v=data.journal.find(x=>x.id==='CT19');
            v.cashCode=newCode;
            if(newCode==='34')v.flow='financing';
            data.cashRegister.rows.find(x=>x.id==='CT19/2').cashCode=newCode;
            return data;
          };
          window.restoreQACashSource=()=>{AnnualBookSample.input=original;};
          const r=AnnualBook.build(AnnualBookSample.input());
          return [r.ok,r.cash.move,r.cash.ending,r.cash.operating,
                  r.cash.financing,r.cash.indicators['21'],r.cash.indicators['05'],
                  r.cash.indicators[newCode]].map(String);
        }""", code)
        assert control == (['true','390000000','1390000000','270000000','450000000','-330000000','0','-50000000'] if code=='34'
            else ['true','390000000','1390000000','220000000','500000000','-330000000','0','-140000000']), control
        e('run').click()
        expect(e('downloads').locator('a')).to_have_count(0)
        if os.getenv('BCTC_CASH_BASELINE'):
            expect(e('status')).to_contain_text('sẵn sàng chọn định dạng')
            expect(e('export')).to_be_enabled()
            e('export').click()
            e('xlsx').click()
            with page.expect_download() as exported:
                e('downloads').locator('a').nth(2).click()
            wrong_path=root / f'wrong-{code}.xlsx'
            exported.value.save_as(wrong_path)
            cash=load_workbook(wrong_path,data_only=True)['IN']
            assert cash['D17'].value==0 and cash['D41'].value==1390000000
            assert cash['D34' if code=='34' else 'D19'].value==(-50000000 if code=='34' else -140000000)
            print(f'A {code}: downloaded wrong cash-flow code while closing cash stayed correct.')
        else:
            expect(e('status')).to_contain_text('CT19/2')
            expect(e('export')).to_be_disabled()
            expect(e('proof').locator('li')).to_have_count(0)
            assert page.evaluate("u=>window.qaRevoked.includes(u)", before_url)
            print(f'B {code}: rejects invalid code and clears prior output.')
        page.evaluate('window.restoreQACashSource()')
        e('run').click()
        expect(e('export')).to_be_enabled()
        e('export').click()
        e('xlsx').click()
        expect(e('downloads').locator('a')).to_have_count(3)
    assert [hashlib.sha256(x.read_bytes()).digest() for x in before] == source_hashes
    altered = root / 'test-edited.xlsx'
    altered.write_bytes(before[0].read_bytes() + b'changed')
    e(0).set_input_files(altered)
    expect(e('export')).to_be_disabled()
    expect(e('downloads').locator('a')).to_have_count(0)
    expect(e('proof').locator('li')).to_have_count(0)
    e('run').click()
    expect(e('status')).to_contain_text('không đúng bản giả lập')
    expect(e('export')).to_be_disabled()
    assert not errors and not outside, (errors, outside)
    print('Three Excel downloads opened in openpyxl; shape, XML parts, formulas, styles, caches and fail-closed verified.')
