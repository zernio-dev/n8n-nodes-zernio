import type { INodeType, INodeTypeBaseDescription, INodeTypeDescription } from "n8n-workflow";
import { NodeConnectionTypes } from "n8n-workflow";
import { buildZernioLoadOptions, zernioProperties, zernioRequestDefaults } from "../ZernioDescription";

export class ZernioV1 implements INodeType {
  methods = buildZernioLoadOptions("zernioApi");

  description: INodeTypeDescription;

  constructor(baseDescription: INodeTypeBaseDescription) {
    this.description = {
      ...baseDescription,
      version: 1,
      subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
      defaults: { name: "Zernio" },
      usableAsTool: true,
      inputs: [NodeConnectionTypes.Main],
      outputs: [NodeConnectionTypes.Main],
      credentials: [{ name: "zernioApi", required: true }],
      requestDefaults: zernioRequestDefaults,
      properties: zernioProperties,
    };
  }
}
