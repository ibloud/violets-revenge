"""Responsive smoke test for the existing public Violet pitch. CI only."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import hashlib
from playwright.sync_api import sync_playwright

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/pitch/"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel="chrome", args=["--no-sandbox"])
            for width in (320, 820, 1024, 1440):
                for scale in (100, 200):
                    page = browser.new_page(viewport={"width": width, "height": 900})
                    page.goto(url)
                    page.locator(".hero-mark img").wait_for()
                    page.evaluate("(scale) => document.documentElement.style.fontSize = scale + '%'", scale)
                    result = page.evaluate("""() => {
                        const rect = selector => {
                            const r = document.querySelector(selector).getBoundingClientRect();
                            return {top:r.top, bottom:r.bottom, left:r.left, right:r.right, width:r.width};
                        };
                        const title = document.querySelector('#hero-title em');
                        const range = document.createRange(); range.selectNodeContents(title);
                        const img = document.querySelector('.hero-mark img');
                        const css = getComputedStyle(document.querySelector('.hero-note'));
                        return {copy:rect('.hero-copy'), art:rect('.hero-mark'),
                            stamp:getComputedStyle(document.querySelector('.evidence-stamp')).position,
                            titleLines:range.getClientRects().length, image:img.complete && img.naturalWidth > 0,
                            font:css.fontSize, leading:css.lineHeight,
                            styles:[...document.styleSheets].map(s=>s.href),
                            viewport:document.documentElement.clientWidth,
                            scrollWidth:document.documentElement.scrollWidth};
                    }""")
                    print(width, scale, result, flush=True)
                    assert result["stamp"] == "absolute", "decorative stamp must not occupy a grid cell"
                    assert result["titleLines"] == 1, "Revenge must not split across lines"
                    assert result["image"], "approved hero artwork must render"
                    assert len(result["styles"]) == 1 and result["styles"][0].endswith("/assets/css/presentation.css")
                    assert result["font"] == ("20px" if scale == 100 else "40px")
                    if width > 768:
                        assert result["art"]["left"] >= result["copy"]["right"] - 1, "art belongs at the right"
                        assert result["art"]["top"] < result["copy"]["bottom"], "art belongs in the hero row"
                    else:
                        assert result["art"]["top"] >= result["copy"]["bottom"] - 1, "art follows copy on narrow screens"
                    assert result["scrollWidth"] <= result["viewport"] + 1, "page must reflow without horizontal overflow"
                    link = page.locator("#story .section-heading a.text-link")
                    for state in ("normal", "hover", "focus"):
                        if state == "hover":
                            link.hover()
                        elif state == "focus":
                            link.focus()
                        contrast = link.evaluate("""node => {
                            const fg = getComputedStyle(node);
                            const bg = getComputedStyle(node.closest(".section-heading"));
                            const lum = color => {const rgb = color.match(/[0-9.]+/g).slice(0,3).map(Number);
                                return rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
                                    .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);};
                            const values = [lum(fg.color), lum(bg.backgroundColor)].sort((a,b)=>b-a);
                            return {ratio:(values[0]+.05)/(values[1]+.05), underline:fg.textDecorationLine.includes("underline"), href:node.getAttribute("href")};
                        }""")
                        print("story link", width, scale, state, contrast, flush=True)
                        assert contrast["ratio"] >= 7, "paper link must strongly contrast against ivory"
                        assert contrast["underline"], "link must be identifiable without color"
                        assert contrast["href"] == "../story/right-to-live.html"
                    if width == 820 and scale == 100:
                        source = Path("pitch/presentation.js").read_bytes()
                        git_blob = str(len(source)).encode()
                        version = hashlib.sha1(b"blob " + git_blob + b"\\0" + source).hexdigest()[:12]
                        script = page.locator(\'script[src^="./presentation.js"]\').get_attribute("src")
                        assert script == "./presentation.js?v=" + version, "script URL must change when calculator code changes"
                        def assert_money(**expected):
                            actual = {key: page.locator("#" + key).inner_text() for key in expected}
                            print("USD waterfall", actual, flush=True)
                            assert actual == expected
                        assert_money(grossOut="$60,000.00", deductionsOut="−$9,000.00",
                                     netOut="$51,000.00", costsOut="$48,625.00", recoupOut="$48,625.00",
                                     shortfallOut="$0.00", breakEvenOut="$57,206.00", poolOut="$2,375.00")
                        page.locator("#grossInput").fill("0")
                        assert_money(deductionsOut="$0.00", recoupOut="$0.00",
                                     shortfallOut="$48,625.00", poolOut="$0.00")
                        page.locator("#grossInput").fill("1000")
                        assert_money(netOut="$850.00", recoupOut="$850.00",
                                     shortfallOut="$47,775.00", poolOut="$0.00")
                        page.locator("#grossInput").fill("57205")
                        assert_money(netOut="$48,624.25", shortfallOut="$0.75", poolOut="$0.00")
                        page.locator("#grossInput").fill("57206")
                        assert_money(netOut="$48,625.10", shortfallOut="$0.00", poolOut="$0.10")
                        page.locator("#grossInput").fill("60000")
                        page.locator("#discoveryInput").fill("0")
                        assert_money(costsOut="$43,125.00", breakEvenOut="$50,736.00", poolOut="$7,875.00")
                        page.locator("#discoveryInput").fill("5500")
                        page.locator("#distInput").press("Home")
                        page.locator("#collectInput").press("Home")
                        assert_money(deductionsOut="$0.00", breakEvenOut="$48,625.00", poolOut="$11,375.00")
                        page.locator("#distInput").press("End")
                        page.locator("#collectInput").press("End")
                        assert_money(deductionsOut="−$30,000.00", netOut="$30,000.00",
                                     breakEvenOut="$97,250.00", shortfallOut="$18,625.00", poolOut="$0.00")
                    page.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
