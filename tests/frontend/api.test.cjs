// Dependency-free API helper unit tests. Run: node --test tests/frontend/api.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../../frontend/js/api.js'),'utf8').replace(/renderNavigation\(\);\s*$/,'');
function fixture(){
 const values=new Map(), flash=new Map(), calls=[], ctx=vm.createContext({
  window:{FLIPPLAY_CONFIG:{API_BASE_URL:'http://localhost:8000/api/',CREATOR_MEDIA_PATH:'/creator/media'}},
  localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
  sessionStorage:{setItem:(k,v)=>flash.set(k,v)},
  location:{replace:target=>calls.push({redirect:target})}, FormData, URL,
  fetch:async (url,options)=>{calls.push({url,options});return ctx.response;}
 });
 vm.runInContext(source,ctx);
 const run=(code)=>vm.runInContext(code,ctx);
 return {ctx,values,flash,calls,run};
}
function response(status,payload){return {status,ok:status>=200&&status<300,json:async()=>payload};}
test('JWT role stored and bearer token attached only to protected requests',async()=>{
 const f=fixture();f.run("setSession('token-a',{name:'User',role:'user'})");
 assert.equal(f.values.get('role'),'user');f.ctx.response=response(200,{data:[]});
 await f.run("apiFetch('/media')");
 assert.equal(f.calls[0].options.headers.Authorization,undefined);
 await f.run("apiFetch('/auth/me',{protectedRoute:true})");
 assert.equal(f.calls[1].options.headers.Authorization,'Bearer token-a');
 assert.equal(f.calls[1].url,'http://localhost:8000/api/auth/me');
});
test('JSON body and multipart boundary handling',async()=>{
 const f=fixture();f.ctx.response=response(201,{data:{}});
 await f.run("apiFetch('/auth/register',{method:'POST',body:{name:'A'}})");
 assert.equal(f.calls[0].options.headers['Content-Type'],'application/json');
 assert.equal(f.calls[0].options.body,'{"name":"A"}');
 await f.run("apiFetch('/creator/media',{method:'POST',body:new FormData(),protectedRoute:true})");
 assert.equal(f.calls[1].options.headers['Content-Type'],undefined);
 assert.ok(f.calls[1].options.body instanceof FormData);
});
test('normal login 401 does not redirect; protected 401 clears and redirects',async()=>{
 const f=fixture();f.ctx.response=response(401,{message:'Wrong credentials'});
 await assert.rejects(f.run("apiFetch('/auth/login',{method:'POST',body:{}})"),/Wrong credentials/);
 assert.equal(f.calls.length,1);
 f.run("setSession('expired',{role:'creator'})");
 await assert.rejects(f.run("apiFetch('/auth/me',{protectedRoute:true})"),/Sesi berakhir/);
 assert.equal(f.values.size,0); assert.equal(f.calls.at(-1).redirect,'login.html');
});
test('403 and 422 messages retain session and field errors',async()=>{
 const f=fixture();f.run("setSession('x',{role:'user'})");
 f.ctx.response=response(403,{});await assert.rejects(f.run("apiFetch('/creator/media',{protectedRoute:true})"),/403/);
 assert.equal(f.values.get('token'),'x');
 f.ctx.response=response(422,{message:'Invalid',errors:{judul:['Required']}});
 await assert.rejects(f.run("apiFetch('/creator/media',{protectedRoute:true})"),e=>e.status===422&&e.errors.judul[0]==='Required');
});
test('creator guard blocks user and verifies role from live backend',async()=>{
 const f=fixture();f.run("setSession('x',{role:'user'})");assert.equal(await f.run('requireCreator()'),false);assert.equal(f.calls.at(-1).redirect,'login.html');
 const c=fixture();c.run("setSession('x',{role:'creator'})");c.ctx.response=response(200,{user:{role:'creator',name:'Creator'}});
 assert.equal(await c.run('requireCreator()'),true);assert.equal(c.calls[0].options.headers.Authorization,'Bearer x');
});
test('auth guard redirects guest and allows authenticated user',async()=>{
 const g=fixture();assert.equal(await g.run('requireAuth()'),false);assert.equal(g.calls.at(-1).redirect,'login.html');
 const u=fixture();u.run("setSession('tok-u',{role:'user',name:'User'})");u.ctx.response=response(200,{user:{role:'user',name:'User'}});
 assert.equal(await u.run('requireAuth()'),true);assert.equal(u.calls[0].options.headers.Authorization,'Bearer tok-u');
});
