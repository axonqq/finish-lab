import { chromium } from 'playwright';
import { listen } from './serve.mjs';

export async function inStudio(params,job) {
  const {server,origin}=await listen();
  let browser;
  try {
    browser=await chromium.launch({
      executablePath:process.env.CHROMIUM_PATH||undefined,
      headless:true,
      args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader']
    });
    const page=await browser.newPage({viewport:{width:1280,height:840},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route(/^https?:/,route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await page.goto(origin+'/?'+new URLSearchParams(params));
    await page.waitForSelector('html[data-ready=true]',{timeout:30000});
    if(await page.locator('html').getAttribute('data-mode')!=='live')throw new Error('The renderer needs WebGL 2. Install Playwright Chromium with SwiftShader support.');
    const result=await job(page,origin);
    if(errors.length)throw new Error(errors.join('\n'));
    return result;
  }finally{
    await browser?.close();
    server.close();
  }
}
