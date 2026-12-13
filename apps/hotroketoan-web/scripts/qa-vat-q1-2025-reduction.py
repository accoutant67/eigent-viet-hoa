"""Run against a local HTTP copy, with Chromium from CHROMIUM_PATH."""
import os, sys
from playwright.sync_api import sync_playwright, expect

values = {'22': '1000000', '23': '60000000', '24': '6000000', '25': '6000000',
          '26': '7000000', '29': '20000000', '30': '10000000', '31': '500000',
          'base8': '50000000', 'vat8': '4000000', 'base10': '30000000', 'vat10': '3000000',
          '32a': '3000000', 'annexBase': '50000000', 'annexCut': '1000000'}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                args=['--no-sandbox','--disable-gpu','--single-process'])
    page = browser.new_page(viewport={'width':390, 'height':844})
    status = page.get_by_role('status')
    errors, requests, downloads = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))
    page.on('download', lambda d: downloads.append(d.suggested_filename))
    base = sys.argv[1].rstrip('/')
    page.goto(base+'/vat-q1-2025-reduction.html')
    button = page.get_by_role('button', name='Đối chiếu')
    field = lambda k: page.locator(f'input[name="{k}"]')
    for k,v in values.items(): field(k).fill(v)
    field('scope').check();button.click()
    row = lambda k: page.get_by_text(f'[{k}]', exact=True).locator('xpath=following-sibling::dd[1]')
    for k,v in [('32','80.000.000'),('33','7.000.000'),('40','500.000')]:
        expect(row(k)).to_have_text(v+' ₫')
    field('annexCut').fill('999999')
    expect(page.locator('#vat-q1-result dd')).to_have_count(0)
    button.click()
    expect(status).to_contain_text('lệch cột (4)')
    field('annexCut').fill('');button.click()
    expect(status).to_contain_text('ô trống không phải số 0')
    field('annexCut').fill('1000000');field('vat8').fill('4000001');field('vat10').fill('2999999');button.click()
    expect(status).to_contain_text('không khớp')
    field('vat8').fill('4000000');field('vat10').fill('3000000');button.click()
    expect(row('40')).to_have_text('500.000 ₫')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors and not downloads and all(r.startswith(base+'/') for r in requests)
    print('Replayed valid, invalid annex, missing annex and equal-total bad data; no export or external requests.')
    browser.close()
