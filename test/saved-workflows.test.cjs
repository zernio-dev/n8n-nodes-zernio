// Run beside the installed tarballs and n8n host (see ci.yml).
const assert = require("node:assert/strict");
const { before, describe, test } = require("node:test");
const path = require("node:path");
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const { convertWorkflow } = require("../scripts/convert-zernio.cjs");
const { ExecuteContext, PackageDirectoryLoader, RoutingNode } = require("n8n-core");
const { Expression, NodeHelpers, Workflow } = require("n8n-workflow");
const { Tournament } = require("@n8n/tournament");

// The CLI registers the expression evaluator at startup.
Expression.registerLegacyEvaluator?.(Tournament);

const v1 = "https://zernio.com/api/v1";
const v2 = "https://api.zernio.com/v2";
const fixtures = [
  // The verified 0.7.1 package stored "late" even when its display name was Zernio.
  ["late", 1, "lateApi", "profiles", v1],
  ["zernio", 1, "zernioApi", "profiles", v1],
  ["zernio", 2, "zernioApi", "profile", v2],
  ["zernio", 3, "zernioApi", "profile", v2],
  ["zernio", 3, "lateApi", "profile", v2],
];

async function executeList(workflow, node, credential, reference, baseURL) {
  const reads = [];
  const credentialsHelper = {
    isCredentialUsableByNode: (name, type) => name === credential && type === node.type,
    async getDecrypted(_data, saved, name) {
      reads.push({ name, saved });
      return { apiKey: "offline-fixture" };
    },
  };
  const items = [{ json: {} }];
  const input = { main: [items] };
  const context = new ExecuteContext(
    workflow, node, { credentialsHelper }, "manual", { resultData: { runData: {} } },
    0, items, input, { node, data: input, source: null }, [],
  );

  // n8n's CLI executes declarative actions through RoutingNode. Stub only the
  // transport boundary so parameter resolution, routing and response hooks run.
  const action = workflow.nodeTypes.getByNameAndVersion(node.type, node.typeVersion);
  const router = new RoutingNode(context, action);
  const profiles = [{ id: "profile-1", name: "Studio" }];
  const body = baseURL === v1 ? { profiles } : { data: profiles, pagination: { hasMore: false } };
  const requests = [];
  router.rawRoutingRequest = async (_context, { options }, name) => {
    const { baseURL, method, url, qs } = options;
    requests.push({ name, baseURL, method, url, qs });
    return { statusCode: 200, headers: {}, body };
  };
  const output = await router.runNode();
  assert.ok(reads.length > 0);
  for (const read of reads) assert.deepEqual(read, { name: credential, saved: reference });
  const qs = baseURL === v1 ? { includeOverLimit: true } : { limit: 27 };
  assert.deepEqual(requests, [{ name: credential, baseURL, method: "GET", url: "/profiles", qs }]);
  assert.deepEqual(output[0].map((item) => item.json), baseURL === v1 ? [body] : profiles);
}

test("the offline converter writes a separate copy and refuses overwrites", (t) => {
  const dir = fs.mkdtempSync(path.join(__dirname, "conversion-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const src = path.join(dir, "source.json");
  const dest = path.join(dir, "converted.json");
  const run = () => spawnSync(process.execPath, [require.resolve("../scripts/convert-zernio.cjs"), src, dest]);
  const input = [{ nodes: [{ type: "n8n-nodes-zernio.zernio", typeVersion: 1 }] }];
  fs.writeFileSync(src, JSON.stringify(input));
  assert.equal(run().status, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(dest)), [{ nodes: [{ type: "n8n-nodes-zernio.late", typeVersion: 1.1 }] }]);
  assert.deepEqual(JSON.parse(fs.readFileSync(src)), input);
  fs.writeFileSync(dest, "existing file");
  assert.equal(run().status, 1);
  assert.equal(fs.readFileSync(dest, "utf8"), "existing file");
});

for (const packageName of ["n8n-nodes-zernio", "n8n-nodes-late"]) {
  describe(packageName, () => {
    const loader = new PackageDirectoryLoader(
      path.dirname(require.resolve(`${packageName}/package.json`)),
    );
    before(async () => {
      await loader.loadAll();
      assert.equal(loader.packageName, packageName);
    });

    // Match n8n's lookup order. A version cannot stand in for a missing type.
    const nodeTypes = {
      getByNameAndVersion(type, version) {
        const [prefix, name] = type.split(".");
        assert.equal(prefix, loader.packageName);
        return NodeHelpers.getVersionedNodeType(loader.getNode(name).type, version);
      },
    };

    test("the package registers one action, including hidden nodes", () => {
      assert.deepEqual(loader.packageJson.n8n.nodes, ["dist/nodes/Late/Late.node.js"]);
      assert.deepEqual(loader.loadedNodes.map((node) => node.name), ["late"]);
      assert.throws(() => loader.getNode("zernio"), { name: "UnrecognizedNodeTypeError" });
    });

    test("the picker defaults to Zernio v3 under the verified type", () => {
      const current = nodeTypes.getByNameAndVersion(`${packageName}.late`).description;
      assert.equal(current.version, 3);
      assert.equal(current.defaultVersion, current.version);
      const descriptions = JSON.parse(JSON.stringify(loader.types.nodes));
      const visible = descriptions.filter(
        (d) => !d.hidden && d.version === (d.defaultVersion ?? d.version),
      );
      assert.deepEqual(visible.map((d) => [d.name, d.displayName]), [["late", "Zernio"]]);
      assert.equal(descriptions.find((d) => d.version === 1)?.hidden, true);
    });

    test("conversion is scoped to the saved type and fails on unknown versions", () => {
      const other = { type: "other.zernio", typeVersion: 1 };
      const tool = { type: `${packageName}.zernioTool`, typeVersion: 3 };
      const input = { nodes: [other, tool], connections: {} };
      const result = convertWorkflow(input);
      assert.deepEqual(result.nodes, [other, { ...tool, type: `${packageName}.lateTool` }]);
      assert.deepEqual(convertWorkflow(result), result);
      assert.throws(() => convertWorkflow({ nodes: [{ ...tool, typeVersion: 4 }] }), /Unsupported/);
    });

    for (const [name, typeVersion, credential, resource, baseURL] of fixtures) {
      test(`${name} v${typeVersion} executes with saved ${credential}`, async () => {
        const reference = { id: "fixture-id", name: "Fixture" };
        const useLegacy = typeVersion === 3 && credential === "lateApi";
        const saved = {
          id: "fixture-node",
          name: "List profiles",
          position: [0, 0],
          type: `${packageName}.${name}`,
          typeVersion,
          parameters: {
            resource,
            operation: "list",
            ...(useLegacy ? { authentication: credential } : {}),
            ...(typeVersion === 1 ? { includeOverLimit: true } : { returnAll: false, limit: 27 }),
          },
          credentials: { [credential]: { ...reference } },
        };
        const input = { nodes: [saved], connections: {} };
        // Verified workflows must run in place. Only .zernio exports need conversion.
        const converted = name === "late" ? input : convertWorkflow(input);
        const version = name === "zernio" && typeVersion === 1 ? 1.1 : typeVersion;
        const type = `${packageName}.late`;
        assert.deepEqual(converted.nodes, [{ ...saved, type, typeVersion: version }]);
        const workflow = new Workflow({ nodeTypes, ...converted });
        const node = workflow.getNode("List profiles");
        assert.equal(node.type, type);
        assert.equal(node.typeVersion, version);
        const { description, methods } = nodeTypes.getByNameAndVersion(node.type, node.typeVersion);
        assert.equal(description.version, version);
        assert.equal(node.parameters.resource, resource);
        assert.equal(node.parameters.operation, "list");
        if (typeVersion === 3) assert.equal(node.parameters.authentication, credential);
        assert.deepEqual(node.credentials[credential], reference);
        assert.ok(description.credentials.some((c) => c.name === credential && c.required));
        const savedType = loader.getCredential(credential).type;
        assert.equal(savedType.name, credential);
        assert.ok(savedType.properties.some((p) => p.name === "apiKey" && p.typeOptions?.password));
        assert.ok(savedType.authenticate.properties.headers.Authorization.includes("$credentials.apiKey"));
        await executeList(workflow, node, credential, reference, baseURL);

        if (typeVersion === 1) {
          const calls = [];
          await methods.loadOptions.getInstagramAccounts.call({
            helpers: {
              async httpRequestWithAuthentication(name) {
                calls.push(name);
                return { accounts: [] };
              },
            },
          });
          assert.deepEqual(calls, [credential]);
        }
      });
    }
  });
}
