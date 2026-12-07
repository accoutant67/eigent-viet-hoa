"""TT133 B03-DNN 2025 internal check: reviewed AR versus capex AP offsets only."""
from argparse import ArgumentParser
from datetime import date
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile
from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

reader = import_module("check-b03-financing-cash")
common = reader.shared
SCOPE = {**common.SCOPE, "approvedCrossOffsetOnly": True}
HEADERS = {
    "ButToanDoiUng": ("docRef", "partnerId", "bookedDate", "type", "availableVND", "reviewProof"),
    "BienBanBuTru": ("offsetId", "partnerId", "effectiveDate", "receivableRef", "payableRef", "matchedVND", "signedProof"),
    "ChiTieu": common.HEADER["ChiTieu"],
}
CODES = ("01", "20", "21", "30", "40", "50")


def iso(text):
    if not isinstance(text,str) or date.fromisoformat(text).isoformat()!=text:
        raise ValueError("Ngày phải là YYYY-MM-DD")
    return text


def run(ledger, evidence, report, output):
    if output.suffix.lower() != ".xlsx" or output.is_symlink() or output.exists():
        raise ValueError("Chọn tên XLSX mới, không ghi đè")
    parts = [reader.read_source(path,(sheet,),headers=HEADERS,required=SCOPE)
             for path,sheet in zip((ledger,evidence,report),HEADERS)]
    for key in ("entity","cashScope"):
        if len({p[0][key] for p in parts})!=1:
            raise ValueError("Nguồn khác đơn vị hoặc phạm vi")
    if len({p[0]["ref"] for p in parts})!=3 or len({p[1] for p in parts})!=3:
        raise ValueError("Cần ba nguồn độc lập")
    balance = {}
    for row in parts[0][2]["ButToanDoiUng"]:
        ref, partner, booked, kind, _, proof = (c.value for c in row)
        ref, partner, proof, booked = common.identifier(ref), common.identifier(partner), common.identifier(proof), iso(booked)
        if ref in balance or kind not in ("TRADE_AR","CAPEX_AP") or booked>SCOPE["end"]:
            raise ValueError("Trùng chứng từ, sai kỳ hoặc không thuộc loại phải thu bán hàng/phải trả TSCĐ")
        balance[ref] = (partner, booked, kind, common.money(row[4]), proof)
    used, offsets, detail = set(), set(), []
    expected = dict.fromkeys(CODES,0)
    for row in parts[1][2]["BienBanBuTru"]:
        ident, partner, settled, ar, ap, _, signed = (c.value for c in row)
        ident, partner, ar, ap, signed = map(common.identifier, (ident,partner,ar,ap,signed))
        settled, amount = iso(settled), common.money(row[5])
        if ident in offsets or ar==ap or ar in used or ap in used:
            raise ValueError("Trùng biên bản hoặc dùng lại chứng từ")
        if not SCOPE["start"]<=settled<=SCOPE["end"]:
            raise ValueError("Ngày bù trừ ngoài kỳ")
        receive, pay = balance.get(ar), balance.get(ap)
        if not receive or not pay or (receive[2],pay[2])!=("TRADE_AR","CAPEX_AP"):
            raise ValueError("Thiếu một vế hoặc sai thứ tự bản chất giao dịch")
        if receive[0]!=partner or pay[0]!=partner:
            raise ValueError("Hai vế bù trừ không cùng đối tượng")
        if any(s[1]>settled or s[3]<amount for s in (receive,pay)):
            raise ValueError("Bù trừ trước ngày ghi nhận hoặc vượt số dư đã duyệt")
        offsets.add(ident)
        used.update((ar,ap))
        expected["01"]+=amount
        expected["21"]-=amount
        detail.append((ident,partner,settled,ar,ap,amount,-amount,signed,receive[4],pay[4]))
    if not detail or used!=set(balance):
        raise ValueError("Tập chứng từ chưa đối chiếu đầy đủ")
    expected["20"],expected["30"]=expected["01"],expected["21"]
    expected["50"]=expected["20"]+expected["30"]+expected["40"]
    actual={}
    for code,amount in parts[2][2]["ChiTieu"]:
        if code.value not in CODES or code.value in actual:
            raise ValueError("Mã chỉ tiêu trùng hoặc ngoài phạm vi")
        actual[code.value]=common.money(amount,-common.MAX)
    if set(actual)!=set(CODES):
        raise ValueError("Thiếu chỉ tiêu, phải ghi rõ 0")
    for code in CODES:
        if expected[code]!=actual[code] or abs(expected[code])>common.MAX:
            raise ValueError(f"B03 [{code}] khai {actual[code]}, đối chứng {expected[code]} VND")
    w=Workbook()
    ws=w.active
    ws.title="SoatXet"
    ws.append(("B03-DNN TT133 2025 | Riêng luồng bù trừ chéo hoạt động | Không phải mẫu nộp",))
    ws.append(("Mã chỉ tiêu","Bản soát VND","Đối chứng VND"))
    for code in CODES:
        ws.append((code,actual[code],expected[code]))
    ws=w.create_sheet("DauVetDong")
    ws.append(("Biên bản","Đối tượng","Ngày hiệu lực","Phải thu","Phải trả","Thu [01]","Chi [21]",
               "Chứng cứ đã xác nhận","Nguồn phải thu","Nguồn phải trả"))
    for row in detail:
        ws.append(row)
    ws=w.create_sheet("Nguon")
    ws.append(("Mã nguồn","SHA-256"))
    for meta,digest,_ in parts:
        ws.append((meta["ref"],digest))
    binary=BytesIO()
    w.save(binary)
    with output.open("xb") as f:
        f.write(binary.getbuffer())


if __name__=="__main__":
    p=ArgumentParser(description=__doc__)
    for name in ("ledger","evidence","report","output"):
        p.add_argument(name,type=Path)
    args=p.parse_args()
    try:
        run(args.ledger,args.evidence,args.report,args.output)
    except (ValueError,OSError,BadZipFile,InvalidFileException) as e:
        p.exit(2,f"Chưa đạt: {e}\n")
