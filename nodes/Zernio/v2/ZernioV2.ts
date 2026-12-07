import type { INodeType, INodeTypeBaseDescription, INodeTypeDescription } from "n8n-workflow";
import { NodeConnectionTypes } from "n8n-workflow";
import { zernioV2Properties, zernioV2RequestDefaults } from "./description";

export class ZernioV2 implements INodeType {
  description: INodeTypeDescription;

  constructor(baseDescription: INodeTypeBaseDescription) {
    this.description = {
      ...baseDescription,
      version: 2,
      subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
      defaults: { name: "Zernio" },
      usableAsTool: true,
      inputs: [NodeConnectionTypes.Main],
      outputs: [NodeConnectionTypes.Main],
      credentials: [{ name: "zernioApi", required: true }],
      requestDefaults: zernioV2RequestDefaults,
      properties: zernioV2Properties,
    };
  }
}
