import type { INodeType, INodeTypeDescription } from "n8n-workflow";
import { NodeConnectionTypes } from "n8n-workflow";
import {
  buildZernioLoadOptions,
  ZERNIO_NODE_DESCRIPTION,
  zernioProperties,
  zernioRequestDefaults,
} from "./ZernioDescription";

export class Zernio implements INodeType {
  methods = buildZernioLoadOptions("zernioApi");

  description: INodeTypeDescription = {
    displayName: "Zernio",
    name: "zernio",
    icon: { light: "file:../../icons/zernio.svg", dark: "file:../../icons/zernio.svg" },
    group: ["transform"],
    version: 1,
    description: ZERNIO_NODE_DESCRIPTION,
    subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
    defaults: {
      name: "Zernio",
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: "zernioApi",
        required: true,
      },
    ],
    requestDefaults: zernioRequestDefaults,
    properties: zernioProperties,
  };
}
