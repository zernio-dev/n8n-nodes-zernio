// Convert a copy of an exported workflow offline. Never modify the source file.
const fs = require("node:fs");

function convertWorkflow(workflow) {
  if (!Array.isArray(workflow?.nodes)) throw new Error("Expected a workflow export");
  const nodes = workflow.nodes.map((node) => {
    const match = /^(n8n-nodes-(?:zernio|late))\.zernio(Tool)?$/.exec(node.type);
    if (!match) return node;

    const { typeVersion } = node;
    if (![1, 2, 3].includes(typeVersion)) throw new Error("Unsupported Zernio version");
    return {
      ...node,
      type: `${match[1]}.late${match[2] ?? ""}`,
      // The pre-rebrand v1 slot already belongs to lateApi.
      typeVersion: typeVersion === 1 ? 1.1 : typeVersion,
    };
  });
  return { ...workflow, nodes };
}

module.exports = { convertWorkflow };

if (require.main === module) {
  const [, , source, destination] = process.argv;
  if (!source || !destination) throw new Error("Usage: node scripts/convert-zernio.cjs input.json new.json");
  try {
    const input = JSON.parse(fs.readFileSync(source, "utf8"));
    const output = Array.isArray(input) ? input.map(convertWorkflow) : convertWorkflow(input);
    fs.writeFileSync(destination, JSON.stringify(output, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  } catch {
    // JSON parse errors can include private workflow content.
    console.error("Conversion failed. Check the export, node versions and that the output path is unused.");
    process.exitCode = 1;
  }
}
