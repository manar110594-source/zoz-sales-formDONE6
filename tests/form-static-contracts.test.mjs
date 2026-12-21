import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const html = await readFile(new URL("../zoz-outdoor-sales-bilingual.html", import.meta.url), "utf8");

test("standalone HR panel opens from the direct button", () => {
  assert.match(html, /id="hrOpenButton"/);
  assert.match(html, /document\.getElementById\('hrOpenButton'\)\?\.addEventListener\('click',openHR\)/);
  assert.match(html, /function openHR\(\)/);
});

test("HR login works from both click and Enter", () => {
  assert.match(html, /id="hrLoginButton"/);
  assert.match(html, /document\.getElementById\('hrLoginButton'\)\?\.addEventListener\('click',loginHR\)/);
  assert.match(html, /document\.getElementById\('hrPassword'\)\?\.addEventListener\('keydown',event=>\{if\(event\.key==='Enter'\)/);
  assert.match(html, /async function loginHR\(\)/);
});

test("HR password is verified server-side through the password-login function", () => {
  assert.match(html, /functions\/v1\/zoz-hr-password-login/);
  assert.match(html, /fetchCentralApplications\(password\)/);
  assert.match(html, /headers:\{'Content-Type':'application\/json','apikey':SUPABASE_KEY\}/);
  assert.doesNotMatch(html, /SUPABASE_SERVICE_ROLE_KEY|service_role|ZOZ_HR_PASSWORD/);
});

test("public applications are sent to the tenant-scoped recruitment Edge Function", () => {
  assert.match(html, /functions\/v1\/zoz-recruitment-submit/);
  assert.match(html, /method:'POST'/);
  assert.doesNotMatch(html, /SUPABASE_SERVICE_ROLE_KEY|service_role/);
});

test("HR panel uses password-only access and keeps the bilingual form toggle", () => {
  assert.match(html, /id="hrPassword" type="password"/);
  assert.match(html, /id="zozLangToggle"/);
  assert.match(html, /function apply\(\)/);
});


test("all inline ZOZ form JavaScript blocks parse without syntax errors", () => {
  const blocks = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
  const scripts = blocks.filter(([, attrs, body]) =>
    !/\\bsrc\\s*=/.test(attrs) &&
    !/\\btype\\s*=\\s*["']?(?:application\\/json|application\\/ld\\+json|text\\/template)/i.test(attrs) &&
    body.trim()
  );
  assert.ok(scripts.length > 0, "inline JavaScript blocks exist");
  scripts.forEach(([, , body], index) => new vm.Script(body, { filename: `zoz-form-inline-${index}.js` }));
});
