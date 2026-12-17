import type { INodeType, INodeTypeBaseDescription, INodeTypeDescription } from "n8n-workflow";
import { NodeConnectionTypes } from "n8n-workflow";
import { buildZernioLoadOptions, zernioProperties, zernioRequestDefaults } from "../ZernioDescription";

export class ZernioV1 implements INodeType {
  methods: ReturnType<typeof buildZernioLoadOptions>;

  description: INodeTypeDescription;

  constructor(baseDescription: INodeTypeBaseDescription, version: 1 | 1.1) {
    const credential = version === 1 ? "lateApi" : "zernioApi";
    this.methods = buildZernioLoadOptions(credential);
    this.description = {
      ...baseDescription,
      version,
      ...(version === 1 ? { displayName: "Zernio (Legacy)", hidden: true } : {}),
      subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
      defaults: { name: "Zernio" },
      usableAsTool: true,
      inputs: [NodeConnectionTypes.Main],
      outputs: [NodeConnectionTypes.Main],
      credentials: [{ name: credential, required: true }],
      requestDefaults: zernioRequestDefaults,
      properties: zernioProperties,
    };
  }
}
