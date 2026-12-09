import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
describe("132 — política produtiva não depende de flag opt-in", () => {
  it.each([
    ["production", undefined, true], ["production", "false", true], ["production", "true", true],
    ["production", "TRUE", true], ["development", undefined, false], ["development", "false", false],
    ["development", "true", true], ["test", undefined, false], ["test", "true", true],
  ] as const)("NODE_ENV=%s, flag=%s exige versão=%s", async (nodeEnv, flag, expected) => {
    vi.stubEnv("NODE_ENV", nodeEnv); vi.stubEnv("ENABLE_SESSION_REVOCATION", flag); vi.resetModules();
    const { ENV } = await import("./_core/env");
    expect(ENV.enableSessionRevocation).toBe(expected);
    expect(ENV.isProduction).toBe(nodeEnv === "production");
  });
});

import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
describe("132 — saúde expõe o booleano efetivo sem consulta/segredo", () => {
  it.each([true, false])("handler real preserva no-store e informa sessão versionada=%s", (enabled) => {
    const text=readFileSync(new URL("./_core/index.ts",import.meta.url),"utf8");
    const file=ts.createSourceFile("index.ts",text,ts.ScriptTarget.Latest,true);let handler:ts.Node|undefined;
    const visit=(node:ts.Node)=>{if(ts.isCallExpression(node)&&node.expression.getText(file)==="app.get"&&node.arguments[0]?.getText(file)==="'/api/health'")handler=node.arguments[1];ts.forEachChild(node,visit);};visit(file);expect(handler).toBeDefined();
    const module=ts.transpileModule("export const health132="+handler!.getText(file),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
    const exports:any={};runInNewContext(module,{exports,ENV:{enableSessionRevocation:enabled},getDrainMetrics131:()=>({fixture:true})});
    const r:any={set:vi.fn(),status:vi.fn(()=>r),json:vi.fn()};exports.health132({},r);
    expect(r.set).toHaveBeenCalledWith("Cache-Control","no-store");expect(r.status).toHaveBeenCalledWith(200);
    expect(r.json).toHaveBeenCalledWith({ok:true,service:"cobrapro",drain131:{fixture:true},auth132:{policy:"APP132-VERSIONED-HUMAN-CRON-SEPARATE-01",sessionRevocation:enabled}});
  });
});
