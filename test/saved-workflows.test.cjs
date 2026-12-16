// Run beside the installed tarballs and n8n host (see ci.yml).
const assert = require("node:assert/strict");
const { before, describe, test } = require("node:test");
const path = require("node:path");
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

    test("editor metadata exposes one default and retains hidden Late v1", () => {
      const current = nodeTypes.getByNameAndVersion(`${packageName}.zernio`).description;
      assert.equal(current.version, 3);
      assert.equal(current.defaultVersion, current.version);
      const descriptions = JSON.parse(JSON.stringify(loader.types.nodes));
      const visible = descriptions.filter(
        (d) => !d.hidden && d.version === (d.defaultVersion ?? d.version),
      );
      assert.deepEqual(visible.map((d) => d.name), ["zernio"]);
      assert.equal(descriptions.find((d) => d.name === "late")?.hidden, true);
    });

    for (const [name, typeVersion, credential, resource, baseURL] of fixtures) {
      test(`${name} v${typeVersion} loads and executes with saved ${credential}`, async () => {
        const type = `${packageName}.${name}`;
        const reference = { id: "fixture-id", name: "Fixture" };
        // Simulate adding the current action from the picker. Use the actual
        // default and only select authentication explicitly for legacy credentials.
        const version = typeVersion === 3
          ? nodeTypes.getByNameAndVersion(type).description.version
          : typeVersion;
        const useLegacy = version === 3 && credential === "lateApi";
        const workflow = new Workflow({
          nodeTypes,
          connections: {},
          nodes: [{
            id: "fixture-node",
            name: "List profiles",
            position: [0, 0],
            type,
            typeVersion: version,
            parameters: {
              resource,
              operation: "list",
              ...(useLegacy ? { authentication: credential } : {}),
              ...(typeVersion === 1 ? { includeOverLimit: true } : { returnAll: false, limit: 27 }),
            },
            credentials: { [credential]: { ...reference } },
          }],
        });

        const node = workflow.getNode("List profiles");
        assert.equal(node.type, type);
        assert.equal(node.typeVersion, typeVersion);
        const { description, methods } = nodeTypes.getByNameAndVersion(node.type, node.typeVersion);
        assert.equal(description.version, typeVersion);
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
