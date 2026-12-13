"""Pruebas de navegación, vistas, partidas completas y almacenamiento en un perfil aislado."""

import functools
import http.server
import json
import os
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "data.json").read_text(encoding="utf8"))


class StaticFiles(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == getattr(self.server, "interrupt_once", None):
            self.server.interrupt_once = None
            self.send_error(503)
            return
        super().do_GET()

    def log_message(self, *args):
        pass


class Pokedex(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(StaticFiles, directory=str(ROOT))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = "http://127.0.0.1:%d/" % cls.server.server_port
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH"),
            args=["--enable-unsafe-swiftshader"],
        )

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.errors = []
        self.page = self.browser.new_page(
            locale="es-AR",
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            reduced_motion="reduce",
        )
        self.page.set_default_timeout(9000)
        self.page.on("pageerror", lambda err: self.errors.append(str(err)))
        self.page.on("response", lambda r: self.errors.append(r.url) if r.status >= 400 else None)
        self.page.on(
            "request",
            lambda req: (
                self.errors.append(req.url)
                if req.url.startswith("http") and not req.url.startswith(self.url)
                else None
            ),
        )
        self.loc = self.page.locator

    def tearDown(self):
        self.page.close()
        self.assertEqual(self.errors, [])

    def visit(self, view):
        self.page.goto(self.url + "#" + view)
        self.loc("#loading").wait_for(state="hidden")

    def test_data(self):
        self.assertEqual([p[0] for p in DATA], list(range(1, 1026)))
        packs = {g: json.loads((ROOT / f"cry/g{g}.json").read_text()) for g in range(1, 10)}
        for p in DATA:
            i = p[0] - 1
            self.assertIn(str(p[0]), packs[p[3]])
            for asset in [f"hd/n{i//32}.webp", f"hd/s{i//32}.webp", f"sp/s{i//64}.webp"]:
                self.assertTrue((ROOT / asset).is_file(), asset)

    def test_ipad_install(self):
        """Safari en modo escritorio debe ofrecer la guía. La app usa íconos cuadrados."""
        p = self.page
        p.add_init_script("""Object.defineProperties(navigator, {
            platform: {value:'MacIntel'}, maxTouchPoints:{value:5}, standalone:{value:false}
        })""")
        p.set_viewport_size({"width": 820, "height": 1180})
        self.visit("inicio")
        self.loc("#installGuide summary").tap()
        self.loc("#installGuide ol").wait_for()
        self.assertIn("iPad", self.loc("#installTitle").inner_text())
        self.assertEqual(
            self.loc("link[rel=manifest]").get_attribute("href"), "manifest.webmanifest"
        )
        info = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf8"))
        self.assertEqual(
            (info["display"], info["start_url"], info["scope"]), ("standalone", "./", "./")
        )
        icons = self.loc('link[rel="apple-touch-icon"]').evaluate_all(
            "links=>links.map(l=>({src:l.getAttribute('href'),sizes:l.sizes.value}))"
        )
        self.assertIn("167x167", [ic["sizes"] for ic in icons])
        for icon in icons + info["icons"]:
            size = p.evaluate(
                """async path => {
                const img = new Image(); img.src = path; await img.decode();
                return img.naturalWidth+'x'+img.naturalHeight;
            }""",
                icon["src"],
            )
            self.assertEqual(size, icon["sizes"])
        self.assertTrue(self.loc("#offlineStatus").is_hidden())

    def test_ipad_offline(self):
        """Interrumpir la descarga y reabrir la app sin red después de reanudarla."""
        p = self.page
        p.set_viewport_size({"width": 820, "height": 1180})
        p.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
        self.server.interrupt_once = "/hd/s32.webp"
        self.visit("inicio")
        self.assertTrue(self.loc("#installGuide").is_hidden())
        self.loc("#offlineRetry").wait_for(timeout=30000)
        self.assertTrue(self.loc("#offlineReady").is_hidden())
        self.assertGreater(self.loc("#offlineProgress").evaluate("p=>p.value"), 70)
        self.loc("#offlineRetry").tap()
        self.loc("#offlineReady").wait_for(timeout=30000)
        self.assertIn("Lista para jugar sin conexión", self.loc("#offlineText").text_content())
        cached = p.evaluate("""async () => {
            const paths=[];
            for(const key of await caches.keys()) {
                for(const req of await (await caches.open(key)).keys()) paths.push(new URL(req.url).pathname);
            }
            return paths;
        }""")
        for folder in ("hd", "sp", "cry"):
            for asset in (ROOT / folder).iterdir():
                self.assertIn("/" + asset.relative_to(ROOT).as_posix(), cached)
        p.context.set_offline(True)
        p.goto("about:blank")
        p.set_viewport_size({"width": 1180, "height": 820})
        self.visit("pokemon-1025")
        self.loc("#dShiny").tap()
        self.assert_portrait("#bigstage", 1025, True)
        self.assertTrue(p.evaluate("""async () => {
            const image = new Image(); image.src='hd/s32.webp'; await image.decode();
            const cries = await (await fetch('cry/g9.json')).json();
            return image.naturalWidth>0 && !!cries[1025];
        }"""))
        self.loc("#dClose").tap()
        self.loc('nav [data-v="juegos"]').tap()
        self.loc('[data-game="memory"]').tap()
        self.assertEqual(self.loc(".mc .f:visible").count(), 0)
        self.loc(".mc button").first.tap()
        self.assertEqual(self.loc(".mc .f:visible").count(), 1)
        self.assertEqual(self.loc(".mc .b:visible").count(), 11)
        for kind in ["shadow", "meadow", "duel"]:
            self.loc("#leaveGame").tap()
            self.loc(f'[data-game="{kind}"]').tap()
            self.loc("[data-answer]").first.tap()
            self.loc("button.correct").wait_for()

    def assert_portrait(self, stage, pid, shiny=False):
        art = self.loc(f'{stage} [data-cre="{pid}"] .hd.csp')
        art.wait_for()
        self.assertEqual(art.get_attribute("aria-label"), DATA[pid - 1][1])
        url, x, y = art.evaluate("""el => [
            el.style.backgroundImage,
            parseFloat(el.style.backgroundPositionX),
            parseFloat(el.style.backgroundPositionY)
        ]""")
        n = pid - 1
        prefix = "s" if shiny else "n"
        self.assertIn(f"hd/{prefix}{n // 32}.webp", url)
        self.assertAlmostEqual(x, n % 4 * 100 / 3, places=3)
        self.assertAlmostEqual(y, n % 32 // 4 * 100 / 7, places=3)
        self.assertEqual(self.loc(stage + " canvas").count(), 0)

    def test_original_pichu(self):
        """Los ajustes de la versión anterior deben abrir el retrato original de Pichu."""
        self.page.add_init_script("""localStorage.setItem('pkj-buddy','172');
          localStorage.setItem('pkj-view3',JSON.stringify('model'))""")
        self.visit("inicio")
        self.assert_portrait("#heroStar", 172)
        self.loc("#buddy").tap()
        self.assert_portrait("#bigstage", 172)
        self.loc("#dShiny").tap()
        self.assert_portrait("#bigstage", 172, True)
        self.loc("#dMode").tap()
        self.loc(".holo .front").wait_for()
        self.assertTrue(self.loc(".holo .back").is_hidden())
        self.loc(".holo").tap()
        self.loc(".holo.flip").wait_for()
        self.loc(".holo .back").wait_for()
        self.assertTrue(self.loc(".holo .front").is_hidden())
        self.loc("#dMode").tap()
        self.assert_portrait("#bigstage", 172, True)
        self.assertFalse(
            self.page.evaluate(
                "performance.getEntriesByType('resource').some(r=>r.name.includes('/viewer.js'))"
            )
        )

    def drag(self, selector):
        area = self.loc(selector).bounding_box()
        x, y = area["x"] + area["width"] * 0.75, area["y"] + area["height"] * 0.45
        mouse = self.page.mouse
        mouse.move(x, y)
        mouse.down()
        mouse.move(x - area["width"] * 0.5, y + 20, steps=5)
        mouse.up()

    def test_interaction(self):
        """El gesto cambia de compañero en Inicio e inclina el relieve en la ficha."""
        p = self.page
        p.emulate_media(reduced_motion="no-preference")
        p.set_viewport_size({"width": 1280, "height": 832})
        self.visit("inicio")
        self.assert_portrait("#heroStar", 25)
        self.drag("#heroStar .buddy-art")
        self.assert_portrait("#heroStar", 133)
        self.loc("#heroStar .buddy-art").press("ArrowLeft")
        self.assert_portrait("#heroStar", 25)
        self.loc("#heroStar .buddy-art").click()
        self.loc("#buddy").click()
        self.assert_portrait("#bigstage", 25)
        self.loc("#dModel").click()
        self.loc("#bigstage .rendered canvas").wait_for()
        self.drag("#bigstage .model")
        self.loc("#bigstage .turned").wait_for()
        self.loc("#bigstage [data-center]").click()
        self.assertEqual(self.loc("#bigstage .turned").count(), 0)
        self.loc("#bigstage .model").press("ArrowLeft")
        self.assertTrue(p.url.endswith("#pokemon-25"))
        self.loc("#dShiny").click()
        self.loc("#bigstage .rendered canvas").wait_for()
        self.loc("#dMode").click()
        self.loc(".holo").wait_for()
        self.loc("#dMode").click()
        self.assert_portrait("#bigstage", 25, True)
        self.loc("#dShiny").click()
        self.loc("#dClose").click()
        self.assert_portrait("#heroStar", 25)
        self.loc("nav [data-v=pokedex]").click()
        self.loc("[data-filter=featured]").click()
        self.loc('[data-id="1"].pk').click()
        self.assert_portrait("#bigstage", 1)
        self.loc('.dbar [aria-label^="Siguiente"]').click()
        self.loc(".dname h2").filter(has_text="Charmander").wait_for()
        self.assert_portrait("#bigstage", 4)
        self.loc("#makeBuddy").click()
        self.assert_portrait("#heroStar", 4)
        self.assertEqual(self.loc("#buddy").inner_text(), "Charmander")
        self.loc("#surprise").click()
        self.loc("#dEyebrow").filter(has_text="Sorpresa").wait_for()
        self.loc("#dSee").click()
        self.loc("#sheet.on").wait_for()
        self.loc("#dClose").click()
        self.loc("#sheet").wait_for(state="hidden")
        self.loc("nav [data-v=juegos]").click()
        self.loc("[data-game=memory]").click()
        self.loc(".mc").first.click()
        self.loc(".mc").nth(1).click()
        self.loc("#leaveGame").click()
        self.loc("[data-game=memory]").click()
        p.wait_for_timeout(1200)
        self.assertEqual(self.loc(".mc.open,.mc.done").count(), 0)
        self.assertEqual(self.loc("#score").inner_text(), "0 intentos")

    def test_sizes(self):
        self.visit("juegos")
        for w, h in [(320, 568), (360, 740), (390, 844), (768, 1024), (1024, 768), (1440, 900)]:
            self.page.set_viewport_size({"width": w, "height": h})
            for tab in ["inicio", "coleccion", "pokedex", "juegos"]:
                self.loc('nav [data-v="' + tab + '"]').click()
                self.loc("#v-" + tab + ".on").wait_for()
                if tab == "inicio" and w <= 900:
                    selector = self.loc(".selector").bounding_box()
                    nav_top = self.loc("nav.tabs").bounding_box()["y"]
                    self.assertLess(selector["y"] + selector["height"], nav_top, (w, h))
                self.assertTrue(
                    self.page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                )
                self.assertTrue(
                    self.page.evaluate(
                        """Array.from(document.querySelectorAll('.tabs a')).every(a=>{
                  const r=a.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
                })"""
                    )
                )

    def test_views(self):
        self.visit("inicio")
        self.assert_portrait("#heroStar", 25)
        self.assertEqual(self.loc("#buddy").inner_text(), "Pikachu")
        self.loc('[data-hero="1"]').tap()
        self.assert_portrait("#heroStar", 133)
        self.assertEqual(self.loc("#buddy").inner_text(), "Eevee")
        self.page.reload()
        self.assert_portrait("#heroStar", 133)
        self.assertEqual(self.loc("#buddy").inner_text(), "Eevee")
        self.loc('.tabs [data-v="pokedex"]').tap()
        self.loc("[data-filter=featured]").tap()
        cards = self.loc("#grid .pk")
        self.assertEqual(cards.count(), 18)
        for pid in cards.evaluate_all("rows => rows.map(r=>Number(r.dataset.id))"):
            self.page.evaluate("id=>location.hash='pokemon-'+id", pid)
            self.assert_portrait("#bigstage", pid)
            self.assertEqual(self.loc(".dname h2").inner_text(), DATA[pid - 1][1])
            self.assertEqual(self.loc("#dModel").inner_text(), "Relieve")
            self.loc("#dShiny").click()
            self.assert_portrait("#bigstage", pid, True)
            self.loc("#dShiny").click()
            self.loc("#dClose").click()
            self.loc("#sheet").wait_for(state="hidden")
        self.loc("#clearFilters").tap()
        self.loc("#q").fill("#1025")
        self.loc('.pk[data-id="1025"]').click()
        self.assert_portrait("#bigstage", 1025)
        self.loc('[aria-label^="Siguiente:"]').tap()
        self.assert_portrait("#bigstage", 1)
        self.loc('[aria-label^="Anterior:"]').tap()
        self.assert_portrait("#bigstage", 1025)
        self.loc("#makeBuddy").tap()
        self.assert_portrait("#heroStar", 1025)
        self.page.reload()
        self.assert_portrait("#heroStar", 1025)
        self.loc('[data-hero="1"]').tap()
        self.assert_portrait("#heroStar", 25)

    def test_no_webgl_and_collection(self):
        self.page.add_init_script("""const ctx=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...params){
            return type==='webgl2'?null:ctx.call(this,type,...params)
          }""")
        self.visit("inicio")
        self.loc(".buddy-art").tap()
        self.loc("#buddy").tap()
        self.loc("#bigstage .cre").wait_for()
        self.loc("#dModel").tap()
        self.loc("#dModel").wait_for(state="hidden")
        self.assert_portrait("#bigstage", 25)
        self.loc("#dHeart").tap()
        self.loc("#dOwn").tap()
        self.page.wait_for_function("document.querySelector('#dOwn').textContent.includes('★')")
        self.loc("#dClose").click()
        self.loc(".tabs [data-v=coleccion]").tap()
        self.loc('#myMons a[href="#pokemon-25"]').wait_for()
        self.loc("#fileIn").set_input_files(str(ROOT / "assets/valle.webp"))
        self.loc('#picks [data-id="133"]').click()
        self.loc("#pSave").click()
        self.loc(".ph").wait_for()
        self.page.reload()
        self.loc(".ph").click()
        self.assertEqual(self.loc("#colBig").inner_text(), "2")
        self.assertEqual(self.loc("#modalTitle").inner_text(), "Eevee")
        self.assertGreater(self.loc(".prev").evaluate("el=>el.naturalWidth"), 0)
        self.loc("#mDel").click()
        self.loc("#mNo").click()
        self.assertEqual(self.loc(".ph").count(), 1)
        self.loc(".ph").click()
        self.loc("#mDel").click()
        self.loc("#mYes").click()
        self.loc(".ph").wait_for(state="hidden")
        self.assertEqual(self.loc("#colBig").inner_text(), "1")
        self.loc(".tabs [data-v=pokedex]").tap()
        self.loc("[data-filter=heart]").tap()
        self.assertEqual(self.loc(".pk").count(), 1)
        self.assertEqual(self.loc(".pk .nm").inner_text(), "Pikachu")
        self.loc("[data-filter=own]").tap()
        self.loc(".pk").click()
        self.loc("#dHeart").tap()
        self.loc("#dClose").tap()
        self.loc("#empty").wait_for()
        self.loc("#resetEmpty").tap()
        self.loc("#q").fill("Mr Mime")
        self.loc('.pk[data-id="122"]').wait_for()

    def test_games(self):
        self.visit("juegos")
        self.loc("#sound").click()
        self.page.evaluate("localStorage.setItem('pkj-best1','10')")
        for level in range(3):
            self.loc(f'[data-level="{level}"]').click()
            for kind in ["memory", "meadow", "shadow", "duel"]:
                self.loc(f'[data-game="{kind}"]').click()
                if kind == "memory":
                    pairs = [6, 8, 10][level]
                    self.assertEqual(self.loc(".mc").count(), 2 * pairs)
                    if not level:
                        self.loc("#peek").click()
                        self.loc("#leaveGame").click()
                        self.loc("[data-game=memory]").click()
                        self.loc(".mc").first.click()
                        self.page.wait_for_timeout(2100)
                        self.assertEqual(self.loc(".mc.open").count(), 1)
                        self.loc("#leaveGame").click()
                        self.loc("[data-game=memory]").click()
                    cards = self.loc(".mc .sp").evaluate_all(
                        "rows=>rows.map(r=>r.getAttribute('style'))"
                    )
                    for j, art in enumerate(dict.fromkeys(cards)):
                        for i, v in enumerate(cards):
                            if art == v:
                                self.loc(".mc button").nth(i).click()
                        self.page.wait_for_function(
                            "n=>document.querySelectorAll('.mc.done').length===n", arg=(j + 1) * 2
                        )
                else:
                    for i in range(10):
                        options = self.loc("[data-answer]")
                        ids = options.evaluate_all("rows=>rows.map(r=>Number(r.dataset.answer))")
                        self.assertEqual(len(set(ids)), len(ids))
                        if kind == "duel":
                            a, b = [DATA[k - 1] for k in ids]
                            vals = [
                                (p[5], p[6], p[7][5], sum(p[7]), p[7][2], p[7][1]) for p in (a, b)
                            ]
                            stat = i % [3, 4, 6][level]
                            self.assertNotEqual(vals[0][stat], vals[1][stat])
                            right = int(vals[1][stat] > vals[0][stat])
                        elif kind == "meadow":
                            name = self.loc(".wanted b").inner_text()
                            right = next(j for j, k in enumerate(ids) if DATA[k - 1][1] == name)
                        else:
                            if i == 0:
                                self.loc("#hint").click()
                                self.assertEqual(self.loc(".discard").count(), 2)
                            right = options.evaluate_all("""bs=>bs.findIndex(b=>{
                              const i=+b.dataset.answer-1, s=document.querySelector('.silhouette').style;
                              return s.backgroundImage.includes('/s'+Math.floor(i/64)+'.webp') &&
                                Math.abs(parseFloat(s.backgroundPositionX)-(i%8)*100/7)<.01 &&
                                Math.abs(parseFloat(s.backgroundPositionY)-Math.floor(i%64/8)*100/7)<.01;
                            })""")
                        self.assertGreaterEqual(right, 0)
                        options.nth(right).click()
                        self.assertEqual(self.loc("button.correct").count(), 1)
                        self.assertIn(str(i + 1), self.loc("#score").inner_text())
                        self.loc("#next").click()
                self.loc(".finish").wait_for()
                self.assertEqual(self.loc(".prize svg").count(), 3)
                self.loc("#again").click()
                self.loc("#leaveGame").click()
                self.assertIn("Récord", self.loc(f'[data-game="{kind}"]').inner_text())
        self.page.reload()
        self.loc("#arcade").wait_for()
        self.assertEqual(self.loc("#starCount").inner_text(), "36")
        self.assertEqual(self.page.evaluate("localStorage.getItem('pkj-best2')"), "6")
        self.assertEqual(self.page.evaluate("localStorage.getItem('pkj-best1')"), "10")


if __name__ == "__main__":
    unittest.main(verbosity=2)
