"""Verify the shared brand asset fits real Home controls across iPhone sizes."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from praxis_test_acceptance import goto_accepted
root=Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.webkit.launch()
    context=browser.new_context(**dict(p.devices['iPhone 15 Pro Max'],viewport={'width':430,'height':932}))
    page=context.new_page()
    page.add_init_script("try {localStorage.setItem('praxis_tour_seen_v1','1')} catch(e){}")
    goto_accepted(page,url,wait_until='load')
    def check(width,height,demo=False):
        page.set_viewport_size({'width':width,'height':height})
        page.get_by_role('heading',name='Stamilevo: Living',exact=True).wait_for()
        assert page.evaluate("""() => {
          const box=s=>document.querySelector(s).getBoundingClientRect();
          const img=document.querySelector('.home-wordmark .stamilevo-shared-wordmark');
          const icon=box('.home-brand-mark'),word=box('.home-wordmark .stamilevo-shared-wordmark'),controls=box('.hdr .rt');
          return img.complete&&img.naturalWidth>0&&icon.width===40&&icon.height===40
            && Math.abs(word.left-icon.right-8)<0.3&&word.width<=135.5
            && word.right<=controls.left&&controls.right<=innerWidth
            && document.documentElement.scrollWidth<=innerWidth;
        }""")
        assert page.locator('.home-tagline').inner_text()=='Your life, in every tense.'
        assert page.get_by_role('button',name='Settings',exact=True).is_visible()
        if demo:
            assert page.get_by_role('button',name='Exit demo').is_visible()
        else:
            assert page.locator('[data-privacy-eye]').is_visible()
    for w,h in [(430,932),(393,852),(375,667),(320,568)]:check(w,h)
    page.locator('[data-privacy-eye]').click()
    assert page.get_by_role('button',name='Reveal personal details').is_visible()
    check(320,568)
    page.locator('[data-privacy-eye]').click()
    assert page.get_by_role('button',name='Hide personal details').is_visible()
    page.get_by_role('button',name='Settings',exact=True).click()
    page.get_by_role('heading',name='Settings',exact=True).wait_for()
    page.locator('[data-praxis-legal]').click()
    assert page.locator('.praxis-legal-brand .stamilevo-shared-wordmark').get_attribute('alt')=='Stamilevo: Living'
    assert page.locator('.praxis-legal-brand .stamilevo-shared-wordmark').is_visible()
    page.goto(url+'?demo=1',wait_until='load')
    page.wait_for_function('window.__praxisStarted===true')
    for w,h in [(430,932),(393,852),(375,667),(320,568)]:check(w,h,True)
    browser.close()
server.shutdown()
print('PASS: shared wordmark in Home and legal mastheads; actual privacy/settings controls and responsive header fit.')
