// Run beside a clean node_modules containing the packed node and the n8n host (see ci.yml).
const assert = require("node:assert/strict");
const { before, test } = require("node:test");
const path = require("node:path");
const { PackageDirectoryLoader } = require("n8n-core");
const { NodeHelpers, Workflow } = require("n8n-workflow");

const loader = new PackageDirectoryLoader(
  path.dirname(require.resolve("n8n-nodes-zernio/package.json")),
);
before(() => loader.loadAll());

// Match n8n's lookup order for regular actions. Importing the classes directly
// would let an unregistered node pass even when saved workflows cannot load it.
const nodeTypes = {
  getByNameAndVersion(type, version) {
    const [packageName, name] = type.split(".");
    assert.equal(loader.packageName, packageName);
    return NodeHelpers.getVersionedNodeType(loader.getNode(name).type, version);
  },
};

const fixtures = [
  // The verified 0.7.1 package stored "late" even when its display name was Zernio.
  ["n8n-nodes-zernio.late", 1, "lateApi", "profiles", "https://zernio.com/api/v1"],
  ["n8n-nodes-zernio.zernio", 1, "zernioApi", "profiles", "https://zernio.com/api/v1"],
  ["n8n-nodes-zernio.zernio", 2, "zernioApi", "profile", "https://api.zernio.com/v2"],
];

for (const [type, typeVersion, credential, resource, baseURL] of fixtures) {
  test(`${type} v${typeVersion} loads with its saved ${credential} reference`, async () => {
    const reference = { id: "fixture-id", name: "Fixture" };
    const workflow = new Workflow({
      nodeTypes,
      connections: {},
      nodes: [{
        id: "fixture-node",
        name: "List profiles",
        position: [0, 0],
        type,
        typeVersion,
        parameters: { resource, operation: "list" },
        credentials: { [credential]: { ...reference } },
      }],
    });

    const node = workflow.getNode("List profiles");
    const { description, methods } = nodeTypes.getByNameAndVersion(node.type, node.typeVersion);
    assert.equal(description.version, typeVersion);
    assert.equal(description.requestDefaults.baseURL, baseURL);
    assert.equal(node.parameters.resource, resource);
    assert.equal(node.parameters.operation, "list");
    const selector = description.properties.find(
      (p) => p.name === "operation" && p.displayOptions?.show?.resource?.includes(resource),
    );
    const operation = selector?.options.find((o) => o.value === node.parameters.operation);
    assert.ok(operation?.routing?.request, `Missing route for ${resource}.list`);
    assert.equal(operation.routing.request.method, "GET");
    assert.equal(operation.routing.request.url, "/profiles");

    assert.deepEqual(node.credentials[credential], reference);
    assert.ok(description.credentials.some((c) => c.name === credential && c.required));
    const savedType = loader.getCredential(credential).type;
    assert.equal(savedType.name, credential);
    assert.ok(savedType.properties.some((p) => p.name === "apiKey" && p.typeOptions?.password));
    assert.ok(savedType.authenticate.properties.headers.Authorization.includes("$credentials.apiKey"));

    if (typeVersion === 1) {
      // The account picker also selects a credential independently of routing.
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
