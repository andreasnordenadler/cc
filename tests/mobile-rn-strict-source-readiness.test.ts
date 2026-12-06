import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("App.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

test("native refs infer mounted instances from their public components under both declaration styles", () => {
  assert.doesNotMatch(source, /useRef<(?:View|ScrollView|TextInput)>/);
  assert.match(source, /type PressableRef = ComponentRef<typeof Pressable>;/);
  assert.match(source, /const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>\(null\);/);
  assert.match(source, /const lichessInputRef = useRef<ComponentRef<typeof TextInput>>\(null\);/);
  assert.match(source, /const chessComInputRef = useRef<ComponentRef<typeof TextInput>>\(null\);/);
  assert.match(source, /createDateTimePickerModalSessionController<Exclude<NativeDateTimePickerTarget, null>, PressableRef \| null>/);
});

test("actual native handle adapter normalizes a missing strict-API result for existing accessibility guards", () => {
  const adapter = ast.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "findNodeHandle");
  assert.ok(adapter?.body);
  const compiled = ts.transpileModule(adapter.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
  const create = new Function("findNativeNodeHandle", `${compiled}\nreturn findNodeHandle;`);
  const target = {};
  for (const [result, expected] of [[undefined, null], [null, null], [12, 12], [0, 0]] as const) {
    let calls = 0;
    const resolve = create((candidate: unknown) => { calls += 1; assert.equal(candidate, target); return result; });
    assert.equal(resolve(target), expected);
    assert.equal(calls, 1);
  }
});

test("StatusBar relies on the supported style prop and matching SDK58 native theme", () => {
  const statusBar = source.match(/<StatusBar\b[^>]*\/>/g);
  assert.deepEqual(statusBar, ['<StatusBar barStyle="light-content" />']);
  const config = JSON.parse(readFileSync(new URL("../apps/mobile/app.json", import.meta.url), "utf8"));
  assert.deepEqual(config.expo.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === "expo-status-bar"), ["expo-status-bar", { hidden: false, style: "light" }]);
  assert.equal(config.expo.userInterfaceStyle, "dark");
  assert.equal(Object.hasOwn(config.expo, "androidStatusBar"), false);
  assert.match(source, /bg: "#060507"/);
});
