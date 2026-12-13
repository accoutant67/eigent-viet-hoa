"""Build a customer release without public sample generation; keep QA fixtures in source."""
from pathlib import Path as P
from zipfile import ZipFile
from hashlib import sha256
from copy import copy
import argparse
import re
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline',type=P,help='Exact approved production ZIP')
parser.add_argument('output',type=P,help='Destination for the patched ZIP')
args=parser.parse_args()
src=args.baseline
if src.resolve()==args.output.resolve(): parser.error('Use a new ZIP destination.')
assert sha256(src.read_bytes()).hexdigest()=='68a039e9579db278da6aa4d3b912d269b2cad95c254ea038c7aa4adc87b597d6'
out=args.output
# (production page, controller, DOM IDs of test-only buttons).
modules={
 'aging':('aging-ui',['aging-demo']),
 'bank':('bank-ui',['bank-example','bank-balance-demo']),
 'bctc':('bctc-ui',['bctc-demo','bctc-demo-fill']),
 'cash-forecast':('cash-forecast-ui',['cash-sample']),
 'inventory':('inventory-ui',['inv-sample']),
 'invoice':('invoice-ui',['inv-sample']),
 'journal':('journal-ui',['jour-use-seed']),
 'master-data':('master-data-ui',['master-demo']),
 'merge':('merge-ui',['mg-sample']),
 'payroll':('payroll-ui',['payroll-demo']),
 'shifts':('shift-ui',['shift-demo']),
 'tncn':('tncn-ui',['tncn-sample']),
 'tndn':('tndn-ui',['tndn-sample']),
 'vat':('vat',['vat-example'])
}
def sub(s, pattern, new=''):
    out,n=re.subn(pattern,lambda m:new,s,flags=re.M|re.S)
    if n!=1: raise ValueError((pattern,n))
    return out
def rep(s, old, new=''):
    if s.count(old)!=1: raise ValueError((old,s.count(old)))
    return s.replace(old,new)
def line(s,x): return sub(s,r'^ *'+re.escape(x)+r'[^\n]*\n')
def block(s,x,close='};'):
    return sub(s,r'^ *'+re.escape(x)+r'[^\n]*\n.*?^ *'+re.escape(close)+r' *\n')
def onclick(s,name,func='$'):
    return line(s,func+"('"+name+"').onclick=")
def stamp(s,js):
    return sub(s,r'(?:src="/'+re.escape(js)+r'\.js)(?:\?[^"]*)?"',f'src="/{js}.js?v=khong-du-lieu-gia-20261207"')
with ZipFile(src) as old:
    changes={}
    js={n:old.read(js+'.js').decode() for n,(js,_) in modules.items()}
    for page,(name,ids) in modules.items():
        s=old.read(page+'.html').decode()
        for id in ids: s=sub(s,rf'<button\b[^>]*\bid="{id}"[^>]*>[^<]*</button>')
        for message, replacement in {
            'Tải Excel giả lập':'Tải mẫu Excel trống',
            'Chưa có kết quả. Thử dữ liệu giả hoặc chọn tệp của bạn.':'Chưa có kết quả. Chọn bảng kê Excel của bạn.',
        }.items(): s=s.replace(message,replacement)
        if page=='vat': s=stamp(s,'vat-session-ui')
        changes[page+'.html']=stamp(s,name).encode()
    # Remove event handlers rather than only hiding the buttons. Keep headers
    # from existing validated schemas; no real or test records in templates.
    n='aging'; s=block(js[n],"$('aging-demo').onclick=")
    s=rep(rep(s,"data()[0]","[L.invoiceHeaders]"),"data()[1]","[L.paymentHeaders]"); js[n]=s
    n='bank'; s=onclick(js[n],'bank-example')
    s=block(s,"$('bank-balance-demo').onclick=")
    for a,b in [
        ("'sao_ke_gia_lap.xlsx','Sao ke',[L.headers,...L.samples.bank]","'Mau-sao-ke-trong.xlsx','Sao ke',[L.headers]"),
        ("'hoa_don_cong_no_gia_lap.xlsx','Cong no',[L.headers,...L.samples.invoices]","'Mau-hoa-don-cong-no-trong.xlsx','Cong no',[L.headers]"),
        ("'sao_ke_kiem_so_du_gia_lap.xlsx','Kiem so du',[L.balanceHeaders,...L.balanceSample]","'Mau-sao-ke-kiem-so-du-trong.xlsx','Kiem so du',[L.balanceHeaders]")]:
        s=rep(s,a,b)
    js[n]=s
    n='bctc'; s=block(js[n],"$('demo').onclick=")
    s=onclick(s,'demo-fill');s=line(line(s,"$('demo-fill').hidden"),"$('demo-fill').disabled")
    s=rep(rep(s,"'can_doi_phat_sinh_gia_lap.xlsx',{'Can doi':[B.sourceCols,...sourceDemo]}","'Mau-can-doi-phat-sinh-trong.xlsx',{'Can doi':[B.sourceCols]}"),
          "'phan_loai_tai_khoan_gia_lap.xlsx',{'Phan loai':[B.mappingCols,...mapDemo]}","'Mau-phan-loai-tai-khoan-trong.xlsx',{'Phan loai':[B.mappingCols]}")
    js[n]=s
    n='cash-forecast';s=block(js[n],"$('sample').onclick=")
    js[n]=rep(s,"{DuKien:demo}","{DuKien:[cols]}")
    n='inventory';s=onclick(js[n],'inv-sample')
    js[n]=rep(rep(s,"{TonDau:demo[0]}","{TonDau:[demo[0][0]]}"),"{NhapXuat:demo[1]}","{NhapXuat:[demo[1][0]]}")
    n='invoice';s=block(js[n],"get('sample').addEventListener(", "});")
    js[n]=rep(s,"'HOA_DON_GIA_LAP.xlsx','HoaDon',sampleRows(InvoiceCore.sample)","'Mau-hoa-don-trong.xlsx','HoaDon',sampleRows([])")
    n='journal';s=onclick(js[n],'jour-use-seed')
    s=rep(rep(s,"'nhat_ky_mau_gia_lap.xlsx',[Journal.cols,...Journal.seedPosts]","'Mau-nhat-ky-trong.xlsx',[Journal.cols]"),
          "'tai_khoan_mau_gia_lap.xlsx',[Journal.accounts,...Journal.seedAccounts]","'Mau-tai-khoan-trong.xlsx',[Journal.accounts]")
    s=sub(s,r"^if\(\$\('jour-sample-legs'\)\)\$\('jour-sample-legs'\).onclick=[^\n]*",
          "if($('jour-sample-legs'))$('jour-sample-legs').onclick=()=>save('Mau-nhat-ky-nhieu-dong-trong.xlsx',[Journal.legCols],'Nhat ky');")
    js[n]=s
    n='master-data';s=onclick(js[n],'demo')
    js[n]=rep(rep(s,"'DauVao',demoRows","'DauVao',[cols]"),"'DanhMuc',catalogRows","'DanhMuc',[cols]")
    n='merge';js[n]=onclick(js[n],'sample','f')
    n='payroll';s=onclick(js[n],'demo')
    js[n]=rep(s,"'bang_luong_gia_lap.xlsx',{[sheet]:[heads,...demoRows]}","'Mau-bang-luong-trong.xlsx',{[sheet]:[heads]}")
    n='shifts';s=onclick(js[n],'demo');js[n]=rep(s,"{CaLam:sample}","{CaLam:[headers]}")
    n='tncn';s=block(js[n],"get('sample').onclick=")
    js[n]=rep(s,"'TNCN_NGUON_LUONG_GIA_LAP.xlsx',[TncnCore.header,...TncnCore.sample]","'Mau-TNCN-nguon-luong-trong.xlsx',[TncnCore.header]")
    n='tndn';s=block(js[n],"get('sample').onclick=")
    js[n]=rep(s,"'TNDN_NGUON_GIA_LAP.xlsx',[TndnCore.header,...TndnCore.sample]","'Mau-TNDN-nguon-trong.xlsx',[TndnCore.header]")
    n='vat';s=onclick(js[n],'example','f')
    s=rep(rep(s,"'MUA_VAO_GIA_LAP.xlsx','Mua vào',VatDraft.sample.slice(2)","'Mau-mua-vao-trong.xlsx','Mua vào',[]"),
          "'BAN_RA_GIA_LAP.xlsx','Bán ra',VatDraft.sample.slice(0,2)","'Mau-ban-ra-trong.xlsx','Bán ra',[]")
    s=sub(s,r"^  else if\(sample\)\{[^\n]*\}\n")
    js[n]=s
    v=old.read('vat-session-ui.js').decode()
    v=rep(v,"  try{\n   if(body.source", "  try{\n   if(body.sample)throw Error('Đây là phiên thử cũ. Hãy chọn Excel thực tế để lập kỳ mới. Phiên đã lưu không bị xóa.');\n   if(body.source")
    changes['vat-session-ui.js']=v.encode()
    # Protected BHXH: only delete the run-a-demo sentence from the guidance;
    # no form, storage, VNPT template, or script edits.
    s=rep(old.read('bhxh.html').decode()," Với dữ liệu giả, chỉ thử đọc file rồi xóa nháp.","")
    changes['bhxh.html']=s.encode()
    for page,s in js.items(): changes[modules[page][0]+'.js']=s.encode()
    assert len(changes)==30
    with ZipFile(out,'w') as new:
        for f in old.infolist():
            new.writestr(copy(f),changes.get(f.filename,old.read(f.filename)))
    with ZipFile(out) as new:
        assert new.testzip() is None and old.namelist()==new.namelist() and len(new.namelist())==328
        assert {n for n in new.namelist() if new.read(n)!=old.read(n)}==set(changes)
print(sha256(out.read_bytes()).hexdigest())
