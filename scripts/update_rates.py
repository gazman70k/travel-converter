"""Daily rate updater, run by GitHub Actions (see .github/workflows/update-rates.yml).

It reads data.json, downloads any missing days of exchange rates from the free
@fawazahmed0/currency-api package on npm, keeps one year of history, and writes
data.json back. Recent days are kept daily; older days every third day, to keep
the file small.
"""
import datetime, io, json, tarfile, urllib.request

CURRENCIES = ("HKD SGD AUD USD EUR GBP JPY CNY KRW TWD THB MYR IDR PHP VND INR NZD CAD CHF "
              "AED SAR QAR TRY ZAR MXN BRL SEK NOK DKK PLN CZK HUF ILS EGP LKR NPR KHR LAK "
              "MOP BND FJD MVR").split()
KEEP_DAILY = 60     # days of daily history
KEEP_TOTAL = 372    # days of history in total
REGISTRY = "https://registry.npmjs.org/@fawazahmed0/currency-api"

def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()

def rates_for(version_info):
    tgz = get(version_info["dist"]["tarball"])
    with tarfile.open(fileobj=io.BytesIO(tgz)) as t:
        usd = json.load(t.extractfile("package/v1/currencies/usd.min.json"))["usd"]
    return {c: float("%.6g" % usd[c.lower()]) for c in CURRENCIES if c.lower() in usd}

def main():
    try:
        old = json.load(open("data.json"))
    except FileNotFoundError:
        old = {"dates": [], "usd": {c: [] for c in CURRENCIES}}
    days = {d: {c: old["usd"][c][i] for c in CURRENCIES if c in old["usd"]}
            for i, d in enumerate(old["dates"])}

    meta = json.loads(get(REGISTRY))
    versions = {}
    for v in meta["versions"]:
        p = v.split(".")
        if len(p) == 3 and p[0].startswith("20"):
            versions[datetime.date(int(p[0]), int(p[1]), int(p[2]))] = v
    newest = max(versions)

    def wanted(d):
        age = (newest - d).days
        return age <= KEEP_TOTAL and (age <= KEEP_DAILY or d.toordinal() % 3 == 0)

    for d in sorted(versions):
        if wanted(d) and d.isoformat() not in days:
            r = rates_for(meta["versions"][versions[d]])
            if all(c in r for c in CURRENCIES):
                days[d.isoformat()] = r
                print("added", d)

    keep = sorted(k for k in days if wanted(datetime.date.fromisoformat(k)))
    out = {"dates": keep, "usd": {c: [days[k][c] for k in keep] for c in CURRENCIES}}
    with open("data.json", "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print(len(keep), "days, newest", keep[-1])

if __name__ == "__main__":
    main()
