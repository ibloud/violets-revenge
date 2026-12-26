"""Responsive smoke test for the existing public Violet pitch. CI only."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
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
                    page.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
