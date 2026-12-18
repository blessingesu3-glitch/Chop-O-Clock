const { chromium, devices } = require('playwright');
const B='http://127.0.0.1:3001';
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'ada@example.com',exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000)})+'.c2ln';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{
 const b=await chromium.launch();
 const p=await (await b.newContext({...devices['Pixel 7']})).newPage();
 // Shared phone: someone else's data is still on the device
 await p.goto(B+'/'); await p.evaluate(()=>localStorage.setItem('chop-oclock:v1',JSON.stringify({onboarded:true,ownerId:'99999999-9999-4999-8999-999999999999',preferences:{name:'Previous Person'},decisions:[{id:'x',mealId:'jollof-rice',localDate:'2026-12-10',createdAt:'2026-12-10T18:00:00.000Z',checkIn:{energy:'low',location:'home',ingredients:[]}}],lastCheckIn:null})));
 await p.goto(`${B}/auth/callback#access_token=${jwt}&refresh_token=r1&expires_in=3600&expires_at=${Math.floor(Date.now()/1000)+3600}&token_type=bearer&type=magiclink`);
 await p.waitForURL(/\/(home|onboarding)/,{timeout:15000}).catch(()=>{});
 ok(p.url().endsWith('/home'),'returning account goes straight home, skipping setup ('+p.url()+')');
 const txt=await p.locator('main').innerText();
 ok(/CLOSING TIME, ADA/.test(txt),'uses the account owner name, not the previous person');
 await p.goto(B+'/history'); await p.waitForTimeout(1500);
 ok(!/Simple jollof rice/i.test(await p.locator('main').innerText()),'previous person history NOT merged into this account');
 const log=await (await fetch('http://127.0.0.1:54321/__log')).json();
 ok(!log.some(l=>l.includes('dinner_decisions')&&l.startsWith('POST')&&l.includes('jollof-rice')),'previous person history NOT uploaded');
 await b.close();
})();
